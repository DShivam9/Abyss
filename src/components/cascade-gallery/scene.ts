import gsap from "gsap";
import * as THREE from "three";

import { CAMERA_Z, CASCADE_CONSTANTS } from "./config";

export interface CardObject {
  group: THREE.Group;
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  index: number;
  localPitch: number;
  hoverLift: number;
  introPitch: number;
  introFade: number;
  introThermal: number;
  introOffset?: number;
}

const GLASS_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const GLASS_FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  uniform float uBlur;
  uniform float uAspect;
  uniform float uDepthAlpha;
  uniform float uIntroFade;
  uniform float uThermalNeg;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    vec2 size = vec2(uAspect * 0.5, 0.5);
    float radius = 0.0;

    float dist = roundedBoxSDF(p, size, radius);
    float edgeAlpha = smoothstep(0.0015, -0.0015, dist);
    if (edgeAlpha <= 0.0) discard;

    vec2 uv = vUv;
    float blur = uBlur * 0.0012;
    vec4 col = texture2D(uTexture, uv);
    if (blur > 0.0001) {
      col = texture2D(uTexture, uv) * 0.40
          + texture2D(uTexture, uv + vec2(blur, blur)) * 0.15
          + texture2D(uTexture, uv + vec2(-blur, blur)) * 0.15
          + texture2D(uTexture, uv + vec2(blur, -blur)) * 0.15
          + texture2D(uTexture, uv + vec2(-blur, -blur)) * 0.15;
    }

    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - max(dot(viewDir, vNormal), 0.0), 3.0) * 0.06;

    vec3 finalColor = col.rgb;

    if (uThermalNeg > 0.001) {
      vec3 inverted = vec3(1.0) - finalColor;
      vec3 thermal = vec3(inverted.r * 0.2, inverted.g * 0.8, inverted.b * 1.2);
      finalColor = mix(finalColor, thermal, uThermalNeg);
    }

    finalColor += vec3(fresnel);
    float alpha = edgeAlpha * 0.98 * uDepthAlpha * uIntroFade;

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

function createCard(
  texture: THREE.Texture,
  cardGeometry: THREE.PlaneGeometry,
  scene: THREE.Scene,
): { group: THREE.Group; mesh: THREE.Mesh; mat: THREE.ShaderMaterial } {
  const { cardWidth, cardHeight } = CASCADE_CONSTANTS;
  const mat = new THREE.ShaderMaterial({
    vertexShader: GLASS_VERTEX_SHADER,
    fragmentShader: GLASS_FRAGMENT_SHADER,
    uniforms: {
      uTexture: { value: texture },
      uBlur: { value: 2.8 },
      uAspect: { value: cardWidth / cardHeight },
      uDepthAlpha: { value: 1.0 },
      uIntroFade: { value: 0.0 },
      uThermalNeg: { value: 0.0 },
    },
    transparent: true,
    side: THREE.DoubleSide,
    depthTest: true,
    depthWrite: true,
  });

  const mesh = new THREE.Mesh(cardGeometry, mat);
  const group = new THREE.Group();
  group.rotation.set(0.14, -0.84, -0.15);
  group.add(mesh);
  scene.add(group);
  return { group, mesh, mat };
}

export function loadCardsAndTextures(
  images: string[],
  cardGeometry: THREE.PlaneGeometry,
  proxyGeometry: THREE.PlaneGeometry,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  hitProxies: THREE.Mesh[],
  cards: CardObject[],
  introBloom: { fade: number; blur: number },
  onReady: () => void,
): () => void {
  let isDisposed = false;
  const textureLoader = new THREE.TextureLoader();
  const loadPromises = images.map(
    (src) =>
      new Promise<THREE.Texture>((resolve) => {
        textureLoader.load(src, (texture) => {
          texture.generateMipmaps = true;
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          resolve(texture);
        });
      }),
  );

  Promise.all(loadPromises).then((loadedTextures) => {
    if (isDisposed) {
      loadedTextures.forEach((texture) => texture.dispose());
      return;
    }
    const { totalCards } = CASCADE_CONSTANTS;
    const sharedProxyMaterial = new THREE.MeshBasicMaterial({ visible: false });

    for (let i = 0; i < totalCards; i++) {
      const texture = loadedTextures[i % loadedTextures.length];
      const cardObject = createCard(texture, cardGeometry, scene);

      const proxyMesh = new THREE.Mesh(proxyGeometry, sharedProxyMaterial);
      proxyMesh.userData = { cardIndex: i };
      cardObject.group.add(proxyMesh);
      hitProxies.push(proxyMesh);

      cards.push({
        ...cardObject,
        index: i,
        localPitch: 0,
        hoverLift: 0,
        introPitch: 0.15,
        introFade: 0.0,
        introThermal: 1.0,
        introOffset: 0,
      });
    }

    cards.forEach((card, idx) => {
      const cardOrder = idx % 24;
      const delay = 0.03 + cardOrder * 0.032;

      gsap.to(card, {
        introThermal: 0.0,
        introPitch: 0.0,
        introFade: 1.0,
        duration: 1.75,
        delay,
        ease: "power3.out",
      });
    });

    gsap.to(introBloom, {
      fade: 1.0,
      blur: 0.0,
      duration: 2.1,
      ease: "power3.out",
    });

    gsap.fromTo(
      camera.position,
      { z: 47, y: -0.8 },
      { z: CAMERA_Z, y: 0.0, duration: 2.1, ease: "power3.out" },
    );

    gsap.fromTo(
      ".cascade-hud",
      { opacity: 0, y: -12 },
      { opacity: 1, y: 0, duration: 1.2, delay: 0.35, ease: "power2.out" },
    );

    onReady();
  });

  return () => {
    isDisposed = true;
  };
}

export function disposeCascadeScene(
  cardGeometry: THREE.PlaneGeometry,
  proxyGeometry: THREE.PlaneGeometry,
  hitProxies: THREE.Mesh[],
  cards: CardObject[],
  renderer: THREE.WebGLRenderer,
): void {
  cardGeometry.dispose();
  proxyGeometry.dispose();

  const disposedTextures = new Set<THREE.Texture>();
  cards.forEach((card) => {
    const texture = card.mat?.uniforms?.uTexture?.value as THREE.Texture | undefined;
    if (texture && !disposedTextures.has(texture)) {
      disposedTextures.add(texture);
      texture.dispose();
    }
    if (card.mat) card.mat.dispose();
  });

  const disposedProxyMaterials = new Set<THREE.Material>();
  hitProxies.forEach((proxy) => {
    const material = proxy.material as THREE.Material | undefined;
    if (material && !disposedProxyMaterials.has(material)) {
      disposedProxyMaterials.add(material);
      material.dispose();
    }
  });

  const gl = renderer.getContext();
  const canvas = renderer.domElement;
  renderer.dispose();
  if (!canvas.isConnected) {
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
