import * as THREE from "three";

import { BASE_PROPORTIONS, CORRIDOR_CONFIG } from "./config";

export interface CorridorItem {
  meshL: THREE.Mesh;
  meshL_hit: THREE.Mesh;
  meshL_refl: THREE.Mesh;
  meshR: THREE.Mesh;
  meshR_hit: THREE.Mesh;
  meshR_refl: THREE.Mesh;
  restingZ: number;
  initialZ: number;
  idxL: number;
  idxR: number;
  lY: number;
  rY: number;
  lOffset: number;
  rOffset: number;
  baseScaleL: number;
  baseScaleR: number;
  focusL: number;
  focusR: number;
  hoverPopL: number;
  hoverPopR: number;
  lastWrapCount: number;
}

const CURVED_WALL_VERTEX_SHADER = /* glsl */ `
  uniform float isLeft;
  uniform float uCurvePower;
  varying vec2 vUv;
  varying float vFogDepth;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    float t = clamp((worldPos.z + 7.5) / 14.5, 0.0, 1.0);
    float flare = pow(t, 2.1) * uCurvePower;
    worldPos.x += (isLeft > 0.5) ? -flare : flare;
    vec4 viewPos = viewMatrix * worldPos;
    vFogDepth = -viewPos.z;
    gl_Position = projectionMatrix * viewPos;
  }
`;

const CURVED_WALL_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D map;
  uniform float uFocus;
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec2 vUv;
  varying float vFogDepth;

  void main() {
    vec4 texColor = texture2D(map, vUv);
    texColor.rgb *= uFocus;
    float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    fogFactor = clamp(fogFactor, 0.0, 1.0);
    gl_FragColor = vec4(mix(texColor.rgb, fogColor, fogFactor), texColor.a);
  }
`;

const REFLECTED_FLOOR_VERTEX_SHADER = /* glsl */ `
  uniform float isLeft;
  uniform float uCurvePower;
  varying vec2 vUv;
  varying float vFogDepth;
  varying float vWorldY;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    float t = clamp((worldPos.z + 7.5) / 14.5, 0.0, 1.0);
    float flare = pow(t, 2.1) * uCurvePower;
    worldPos.x += (isLeft > 0.5) ? -flare : flare;
    vWorldY = worldPos.y;
    vec4 viewPos = viewMatrix * worldPos;
    vFogDepth = -viewPos.z;
    gl_Position = projectionMatrix * viewPos;
  }
`;

const REFLECTED_FLOOR_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D map;
  uniform float uFocus;
  uniform float uSheen;
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec2 vUv;
  varying float vFogDepth;
  varying float vWorldY;

  void main() {
    vec2 reflUv = vec2(vUv.x, 1.0 - vUv.y);

    float bx = 0.0055;
    float by = 0.0022;
    vec4 col = texture2D(map, reflUv) * 0.36;
    col += texture2D(map, reflUv + vec2(-bx, -by)) * 0.16;
    col += texture2D(map, reflUv + vec2( bx, -by)) * 0.16;
    col += texture2D(map, reflUv + vec2(-bx * 1.4, by)) * 0.16;
    col += texture2D(map, reflUv + vec2( bx * 1.4, by)) * 0.16;

    float floorLevel = -2.60;
    float distBelow = max(0.0, floorLevel - vWorldY);
    float verticalFalloff = 1.0 - clamp(distBelow / 3.4, 0.0, 1.0);
    verticalFalloff = pow(verticalFalloff, 1.2);

    float reflFogDensity = fogDensity * 0.52;
    float fogFactor = 1.0 - exp(-reflFogDensity * reflFogDensity * vFogDepth * vFogDepth);
    fogFactor = clamp(fogFactor, 0.0, 1.0);

    float reflMultiplier = max(1.0, uFocus);
    vec3 reflectedRgb = mix(col.rgb * uSheen * reflMultiplier, fogColor, fogFactor);
    float alpha = verticalFalloff * 0.72 * (1.0 - fogFactor * 0.6);

    gl_FragColor = vec4(reflectedRgb, alpha);
  }
`;

const OBSIDIAN_FLOOR_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying float vFogDepth;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vec4 viewPos = viewMatrix * worldPos;
    vFogDepth = -viewPos.z;
    gl_Position = projectionMatrix * viewPos;
  }
`;

const OBSIDIAN_FLOOR_FRAGMENT_SHADER = /* glsl */ `
  uniform float uScroll;
  uniform float uIntroEase;
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec3 vWorldPos;
  varying float vFogDepth;

  void main() {
    float x = vWorldPos.x;
    float z = vWorldPos.z;

    float dashPeriod = 2.4;
    float dashLength = 1.0;
    float dashCycle = mod(z - uScroll, dashPeriod);
    float dashCap = smoothstep(0.0, 0.08, dashCycle) * smoothstep(dashLength, dashLength - 0.08, dashCycle);
    float dashWidth = smoothstep(0.016, 0.0, abs(x));

    float lineEmergence = smoothstep(0.08, 0.72, uIntroEase);
    float centerDashes = dashWidth * dashCap * 0.45 * lineEmergence;

    float distNorm = clamp(-z / 48.0, 0.0, 1.0);
    float horizonSheen = pow(distNorm, 2.2) * 0.06;

    vec3 surfaceColor = vec3(centerDashes * 0.92) + vec3(horizonSheen * 0.8);

    float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    fogFactor = clamp(fogFactor, 0.0, 1.0);

    vec3 finalRgb = mix(surfaceColor, fogColor, fogFactor);
    gl_FragColor = vec4(finalRgb, 0.30);
  }
`;

function createCurvedMaterial(
  texture: THREE.VideoTexture,
  isLeft: boolean,
  curvePower: number,
  fogDensity: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: texture },
      isLeft: { value: isLeft ? 1.0 : 0.0 },
      uCurvePower: { value: curvePower },
      uFocus: { value: 1.0 },
      fogColor: { value: new THREE.Color(0x000000) },
      fogDensity: { value: fogDensity },
    },
    vertexShader: CURVED_WALL_VERTEX_SHADER,
    fragmentShader: CURVED_WALL_FRAGMENT_SHADER,
    side: THREE.DoubleSide,
  });
}

function createReflectedVideoMaterial(
  texture: THREE.VideoTexture,
  isLeft: boolean,
  curvePower: number,
  sheen: number,
  fogDensity: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: texture },
      isLeft: { value: isLeft ? 1.0 : 0.0 },
      uCurvePower: { value: curvePower },
      uSheen: { value: sheen },
      uFocus: { value: 1.0 },
      fogColor: { value: new THREE.Color(0x000000) },
      fogDensity: { value: fogDensity },
    },
    vertexShader: REFLECTED_FLOOR_VERTEX_SHADER,
    fragmentShader: REFLECTED_FLOOR_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function createFloorGlassMaterial(fogDensity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uScroll: { value: 0.0 },
      uIntroEase: { value: 0.0 },
      fogColor: { value: new THREE.Color(0x000000) },
      fogDensity: { value: fogDensity },
    },
    vertexShader: OBSIDIAN_FLOOR_VERTEX_SHADER,
    fragmentShader: OBSIDIAN_FLOOR_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function wrap(value: number, min: number, max: number): number {
  const range = max - min;
  return ((((value - min) % range) + range) % range) + min;
}

export function setupVideoStreams(
  sources: string[],
  renderer: THREE.WebGLRenderer,
  container: HTMLElement,
): { videoElements: HTMLVideoElement[]; videoTextures: THREE.VideoTexture[] } {
  const videoElements: HTMLVideoElement[] = [];
  const videoTextures: THREE.VideoTexture[] = [];

  sources.forEach((src) => {
    const video = document.createElement("video");
    video.src = src;
    video.crossOrigin = "anonymous";
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.autoplay = true;

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        const resume = () => {
          video.play().catch(() => {});
          container.removeEventListener("pointerdown", resume);
          container.removeEventListener("wheel", resume);
        };
        container.addEventListener("pointerdown", resume, { once: true, passive: true });
        container.addEventListener("wheel", resume, { once: true, passive: true });
      });
    }

    const texture = new THREE.VideoTexture(video);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    texture.generateMipmaps = false;

    videoElements.push(video);
    videoTextures.push(texture);
  });

  return { videoElements, videoTextures };
}

export function pickDistinctVideo(
  columnIndex: number,
  isLeft: boolean,
  items: CorridorItem[],
  totalColumns: number,
  totalVideos: number,
): number {
  const forbidden = new Set<number>();
  for (let offset = -3; offset <= 3; offset++) {
    if (offset === 0 && !isLeft && items[columnIndex]) {
      forbidden.add(items[columnIndex].idxL);
    }
    const neighborIndex = (columnIndex + offset + totalColumns) % totalColumns;
    const neighbor = items[neighborIndex];
    if (neighbor) {
      if (neighbor.idxL !== undefined) forbidden.add(neighbor.idxL);
      if (neighbor.idxR !== undefined) forbidden.add(neighbor.idxR);
    }
  }

  const available: number[] = [];
  for (let i = 0; i < totalVideos; i++) {
    if (!forbidden.has(i)) available.push(i);
  }

  const pool = available.length > 0 ? available : [Math.floor(Math.random() * totalVideos)];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function buildCorridor(
  scene: THREE.Scene,
  videoTextures: THREE.VideoTexture[],
  initialFlare: number,
  initialSheen: number,
): {
  items: CorridorItem[];
  primaryPickMeshes: THREE.Mesh[];
  floorGlassMaterial: THREE.ShaderMaterial;
} {
  const items: CorridorItem[] = [];
  const primaryPickMeshes: THREE.Mesh[] = [];

  const { BASE_WALL_X, TOTAL_COLUMNS, Z_STEP, FRONT_WRAP, FLOOR_Y, FOG_DENSITY, SURGE_START_Z } =
    CORRIDOR_CONFIG;

  const totalDepth = TOTAL_COLUMNS * Z_STEP;
  const backWrap = FRONT_WRAP - totalDepth;
  const wrapRange = FRONT_WRAP - backWrap;

  const hitMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const totalVideos = videoTextures.length;

  for (let columnIndex = 0; columnIndex < TOTAL_COLUMNS; columnIndex++) {
    const restingZ = -columnIndex * Z_STEP;
    const initialZ = SURGE_START_Z - columnIndex * Z_STEP;

    const leftProportion = BASE_PROPORTIONS[Math.floor(Math.random() * BASE_PROPORTIONS.length)];
    const rightProportion = BASE_PROPORTIONS[Math.floor(Math.random() * BASE_PROPORTIONS.length)];

    // Left wall card, hitbox, and floor reflection
    const idxL = pickDistinctVideo(columnIndex, true, items, TOTAL_COLUMNS, totalVideos);
    const leftGeometry = new THREE.PlaneGeometry(leftProportion.w, leftProportion.h, 28, 1);
    const leftMaterial = createCurvedMaterial(videoTextures[idxL], true, initialFlare, FOG_DENSITY);
    const meshL = new THREE.Mesh(leftGeometry, leftMaterial);
    meshL.rotation.y = Math.PI / 2;
    meshL.position.set(-BASE_WALL_X, 0, initialZ);
    scene.add(meshL);

    const meshL_hit = new THREE.Mesh(leftGeometry, hitMaterial);
    meshL_hit.userData = { colIndex: columnIndex, isLeft: true };
    scene.add(meshL_hit);
    primaryPickMeshes.push(meshL_hit);

    const leftReflMaterial = createReflectedVideoMaterial(
      videoTextures[idxL],
      true,
      initialFlare,
      initialSheen,
      FOG_DENSITY,
    );
    const meshL_refl = new THREE.Mesh(leftGeometry, leftReflMaterial);
    meshL_refl.rotation.y = Math.PI / 2;
    meshL_refl.position.set(-BASE_WALL_X, FLOOR_Y - 0.8, initialZ);
    scene.add(meshL_refl);

    // Right wall card, hitbox, and floor reflection
    const idxR = pickDistinctVideo(columnIndex, false, items, TOTAL_COLUMNS, totalVideos);
    const rightGeometry = new THREE.PlaneGeometry(rightProportion.w, rightProportion.h, 28, 1);
    const rightMaterial = createCurvedMaterial(
      videoTextures[idxR],
      false,
      initialFlare,
      FOG_DENSITY,
    );
    const meshR = new THREE.Mesh(rightGeometry, rightMaterial);
    meshR.rotation.y = -Math.PI / 2;
    meshR.position.set(+BASE_WALL_X, 0, initialZ);
    scene.add(meshR);

    const meshR_hit = new THREE.Mesh(rightGeometry, hitMaterial);
    meshR_hit.userData = { colIndex: columnIndex, isLeft: false };
    scene.add(meshR_hit);
    primaryPickMeshes.push(meshR_hit);

    const rightReflMaterial = createReflectedVideoMaterial(
      videoTextures[idxR],
      false,
      initialFlare,
      initialSheen,
      FOG_DENSITY,
    );
    const meshR_refl = new THREE.Mesh(rightGeometry, rightReflMaterial);
    meshR_refl.rotation.y = -Math.PI / 2;
    meshR_refl.position.set(+BASE_WALL_X, FLOOR_Y - 0.8, initialZ);
    scene.add(meshR_refl);

    const lY = -0.55 + Math.random() * 1.4;
    const rY = -0.55 + Math.random() * 1.4;
    const lOffset = (Math.random() - 0.5) * 0.16;
    const rOffset = (Math.random() - 0.5) * 0.16;

    const baseScaleL = 0.88 + Math.random() * 0.28;
    const baseScaleR = 0.88 + Math.random() * 0.28;
    meshL.scale.set(baseScaleL, baseScaleL, 1);
    meshL_refl.scale.set(baseScaleL, baseScaleL, 1);
    meshL_hit.scale.set(baseScaleL, baseScaleL, 1);
    meshR.scale.set(baseScaleR, baseScaleR, 1);
    meshR_refl.scale.set(baseScaleR, baseScaleR, 1);
    meshR_hit.scale.set(baseScaleR, baseScaleR, 1);

    const initialWrapCount = Math.floor((restingZ - backWrap) / wrapRange);

    items[columnIndex] = {
      meshL,
      meshL_hit,
      meshL_refl,
      meshR,
      meshR_hit,
      meshR_refl,
      restingZ,
      initialZ,
      idxL,
      idxR,
      lY,
      rY,
      lOffset,
      rOffset,
      baseScaleL,
      baseScaleR,
      focusL: 1.0,
      focusR: 1.0,
      hoverPopL: 0.0,
      hoverPopR: 0.0,
      lastWrapCount: initialWrapCount,
    };
  }

  // Reflective dark glass floor plane
  const floorGlassMaterial = createFloorGlassMaterial(FOG_DENSITY);
  const floorGlassGeometry = new THREE.PlaneGeometry(32, 100);
  const floorGlassMesh = new THREE.Mesh(floorGlassGeometry, floorGlassMaterial);
  floorGlassMesh.rotation.x = -Math.PI / 2;
  floorGlassMesh.position.set(0, FLOOR_Y, -26.0);
  scene.add(floorGlassMesh);

  return { items, primaryPickMeshes, floorGlassMaterial };
}

export function disposeCorridor(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  videoElements: HTMLVideoElement[],
  videoTextures: THREE.VideoTexture[],
  container: HTMLDivElement,
): void {
  videoElements.forEach((video) => {
    video.pause();
    video.removeAttribute("src");
    video.load();
  });

  videoTextures.forEach((texture) => texture.dispose());

  scene.traverse((object) => {
    if ((object as THREE.Mesh).isMesh) {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((material) => material.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    }
  });

  const gl = renderer.getContext();
  const canvas = renderer.domElement;
  renderer.dispose();
  if (canvas && container.contains(canvas)) {
    container.removeChild(canvas);
  }
  if (canvas && !canvas.isConnected) {
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
