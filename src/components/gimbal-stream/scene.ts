import * as THREE from "three";

import {
  GIMBAL_LAYOUT,
  IMAGE_LIST,
  TIER_CONFIGS,
  TIER_IMAGE_INDICES,
  type TierConfig,
} from "./config";

export interface TierData {
  config: TierConfig;
  axis: THREE.Group;
  cards: THREE.Mesh[];
}

export interface GimbalSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  backGlow: THREE.PointLight;
  logoMount: THREE.Group;
  logoSpinner: THREE.Group;
  chamberMat: THREE.ShaderMaterial;
  customUniforms: { uTime: { value: number } };
  voyageRoot: THREE.Group;
  tiers: TierData[];
  allCardMeshes: THREE.Mesh[];
  sharedMaterials: THREE.MeshBasicMaterial[];
}

const CHAMBER_VERTEX_SHADER = `
  varying vec3 vLocalPos;
  varying vec3 vWorldPos;
  varying vec3 vViewDir;
  void main() {
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const CHAMBER_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uScrollY;
  uniform float uScrollEnergy;
  uniform float uChamberAwake;
  uniform vec3 uMorphWeights;
  uniform float uWaveBrightness;
  uniform float uCellSize;
  uniform float uCylinderRadius;
  uniform vec3 uBgDark;
  uniform vec3 uBgMid;
  uniform vec3 uCausticColor;
  uniform vec3 uWireColor;
  uniform vec3 uWireGlow;

  varying vec3 vLocalPos;
  varying vec3 vWorldPos;
  varying vec3 vViewDir;

  const float PI = 3.14159265359;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise3D(vec3 x) {
    vec3 p = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    vec3 u = f;
    return mix(
      mix(mix(hash(p + vec3(0,0,0)), hash(p + vec3(1,0,0)), u.x),
          mix(hash(p + vec3(0,1,0)), hash(p + vec3(1,1,0)), u.x), u.y),
      mix(mix(hash(p + vec3(0,0,1)), hash(p + vec3(1,0,1)), u.x),
          mix(hash(p + vec3(0,1,1)), hash(p + vec3(1,1,1)), u.x), u.y), u.z
    );
  }

  float getSurfaceHeight(vec3 normPos, float scrollY, float t) {
    vec3 p = vec3(normPos.x * 2.2, normPos.y * 2.2 + scrollY * 0.20, normPos.z * 2.2);
    float w1 = sin(p.x * 2.5 + t * 0.85 + sin(p.y * 2.0));
    float w2 = cos(p.y * 3.0 - t * 0.75 + cos(p.z * 2.2));
    float n = noise3D(p * 1.5 + vec3(0.0, 0.0, t * 0.32));
    return smoothstep(-0.25, 0.65, (w1 + w2) * 0.35 + n * 0.4);
  }

  float hexDist(vec2 p) {
    p = abs(p);
    float c = dot(p, normalize(vec2(1.0, 1.7320508)));
    return max(c, p.x);
  }

  void main() {
    vec3 normPos = normalize(vLocalPos);

    float lon = atan(vLocalPos.x, -vLocalPos.z);
    float arcLength = (lon / (2.0 * PI) + 0.5) * (2.0 * PI * uCylinderRadius);
    float yPos = vLocalPos.y + uScrollY * 120.0;

    vec2 gridUV = vec2(arcLength / uCellSize, yPos / uCellSize);

    float h = getSurfaceHeight(normPos, uScrollY, uTime);

    float eps = 0.02;
    float hX = getSurfaceHeight(normalize(vLocalPos + vec3(eps, 0.0, 0.0)), uScrollY, uTime);
    float hY = getSurfaceHeight(normalize(vLocalPos + vec3(0.0, eps, 0.0)), uScrollY, uTime);

    vec3 geomNormal = -normPos;
    vec3 surfNormal = normalize(geomNormal + vec3((h - hX), (h - hY), 0.0) * 1.8);

    vec3 keyLightDir = normalize(vec3(0.1, 0.6, 0.8));
    float diffuse = max(dot(surfNormal, keyLightDir), 0.0);
    float fresnel = pow(1.0 - max(dot(geomNormal, vViewDir), 0.0), 3.0);

    vec2 cellId = floor(gridUV);
    float cellPhase = hash(vec3(cellId, 17.3)) * 6.2831853;

    // Pattern A: Plus crosshairs
    vec2 cellFract = abs(fract(gridUV) - 0.5);
    vec2 fw = fwidth(gridUV);
    float armY = 0.14 * (1.0 + uScrollEnergy * 0.35);
    float hArm = step(cellFract.y, fw.y * 1.1) * (1.0 - step(0.14, cellFract.x));
    float vArm = step(cellFract.x, fw.x * 1.1) * (1.0 - step(armY, cellFract.y));
    float plusShimmer = 0.92 + 0.16 * sin(uTime * 1.2 + cellPhase);
    float alphaPlus = max(hArm, vArm) * 0.35 * plusShimmer;

    // Pattern B: Stippled grid lines
    vec2 ghostUV = vec2(gridUV.x, gridUV.y + uTime * 0.05 * (1.0 + uScrollEnergy * 1.5));
    vec2 grid = abs(fract(ghostUV - 0.5) - 0.5) / fwidth(ghostUV);
    float dotCadenceX = step(0.40, fract(ghostUV.x * 5.0));
    float dotCadenceY = step(0.40, fract(ghostUV.y * 5.0 - uScrollY * 0.08));
    float hLine = (1.0 - clamp(grid.y, 0.0, 1.0)) * dotCadenceX;
    float vLine = (1.0 - clamp(grid.x, 0.0, 1.0)) * dotCadenceY;
    float alphaGhost = max(hLine, vLine) * (0.08 + pow(h, 2.0) * 0.40);

    // Pattern C: Hexagonal lattice with normal displacement
    vec2 hexUV = vec2(arcLength / (uCellSize * 1.4), yPos / (uCellSize * 1.4)) + (surfNormal.xy - geomNormal.xy) * 0.28;
    vec2 r = vec2(1.0, 1.7320508);
    vec2 hR = r * 0.5;
    vec2 a = mod(hexUV, r) - hR;
    vec2 b = mod(hexUV - hR, r) - hR;
    vec2 gv = dot(a, a) < dot(b, b) ? a : b;
    float d = hexDist(gv);
    float hexEdge = abs(d - 0.5);
    float hexShimmer = 0.94 + 0.12 * sin(uTime * 1.0 + cellPhase);
    float alphaHex = (1.0 - clamp(hexEdge / (fwidth(d) * 1.3), 0.0, 1.0)) * (0.18 + fresnel * 0.25) * hexShimmer;

    float patternAlpha = (alphaPlus * uMorphWeights.x + alphaGhost * uMorphWeights.y + alphaHex * uMorphWeights.z) * (0.25 + uChamberAwake * 0.75);

    float microGrain = hash(vLocalPos * 0.12) * 0.024;
    float microWeave = (sin(gridUV.x * 32.0 + gridUV.y * 16.0) * 0.5 + 0.5) * 0.018;
    vec3 surfaceGrain = vec3(0.04, 0.07, 0.12) * (microGrain + microWeave) * (1.0 - h * 0.5);

    vec3 chamberSurface = mix(uBgDark, uBgMid, h) + surfaceGrain;
    chamberSurface += uCausticColor * pow(h, 2.2) * (diffuse * 0.7 + 0.3) * (0.15 + uChamberAwake * 0.30) * uWaveBrightness;
    chamberSurface += uCausticColor * fresnel * (0.10 + uChamberAwake * 0.15) * uWaveBrightness;

    vec3 wireCol = mix(uWireColor, uWireGlow * 0.85, h * 0.7 + diffuse * 0.3);
    vec3 finalColor = mix(chamberSurface, wireCol, patternAlpha);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

function injectCurvatureShader(
  shader: { uniforms: Record<string, THREE.IUniform>; vertexShader: string },
  cardBendUniform: { uCardBend: { value: number } },
) {
  shader.uniforms.uCardBend = cardBendUniform.uCardBend;
  shader.vertexShader = `
    uniform float uCardBend;
    ${shader.vertexShader}
  `;
  shader.vertexShader = shader.vertexShader.replace(
    "#include <begin_vertex>",
    `
    #include <begin_vertex>
    float normY = position.y / 16.72;
    float normX = position.x / 12.32;
    float curveFactor = (1.0 - (normY * normY * 1.6 + normX * normX * 2.8));
    transformed.z += curveFactor * uCardBend * 6.5;
    `,
  );
}

function injectMercuryShader(
  shader: {
    uniforms: Record<string, THREE.IUniform>;
    vertexShader: string;
    fragmentShader: string;
  },
  customUniforms: { uTime: { value: number } },
) {
  shader.uniforms.uTime = customUniforms.uTime;

  shader.vertexShader = `
    varying vec3 vWorldNormal;
    varying vec3 vWorldPos;
    ${shader.vertexShader}
  `;
  shader.vertexShader = shader.vertexShader.replace(
    "#include <worldpos_vertex>",
    `
    #include <worldpos_vertex>
    vWorldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
    `,
  );

  shader.fragmentShader = `
    uniform float uTime;
    varying vec3 vWorldNormal;
    varying vec3 vWorldPos;
    ${shader.fragmentShader}
  `;

  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <dithering_fragment>",
    `
    #include <dithering_fragment>

    vec2 waveCoord = vWorldPos.xy * 0.04 + vec2(uTime * 0.40, -uTime * 0.32);
    float fluidField = (sin(waveCoord.x) + cos(waveCoord.y) + sin(dot(vWorldPos.xy, vec2(0.03)) + uTime * 0.25)) * 0.333;

    vec3 iridA = vec3(0.5, 0.5, 0.5);
    vec3 iridB = vec3(0.5, 0.5, 0.5);
    vec3 iridC = vec3(1.0, 1.0, 1.0);
    vec3 iridD = vec3(0.00, 0.33, 0.67);
    vec3 iridColor = iridA + iridB * cos(6.28318 * (iridC * (fluidField * 2.0 + uTime * 0.12) + iridD));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = 1.0 - max(0.0, dot(viewDir, vWorldNormal));

    float iridBlend = (smoothstep(-0.2, 0.7, fluidField) * 0.16 + pow(fresnel, 1.6) * 0.24) * 0.55;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * iridColor * 1.5, iridBlend);
    `,
  );
}

function createStarburstShape(): THREE.Shape {
  const relativeCommands = [
    [50, 7.5234],
    [2.2461, 29.645],
    [5.9648, -15.68],
    [-5.2891, 24.566],
    [0.089844, 1.0898],
    [37.09, -22.633],
    [-27.855, 22.355],
    [20.266, -5.3906],
    [-24.645, 10.09],
    [42.133, 11.113],
    [-39.566, -5.5469],
    [21.109, 12.812],
    [-25.188, -11.445],
    [15.898, 34.777],
    [-19.363, -30.055],
    [3.1523, 22.242],
    [-7.2656, -24.844],
    [-21.031, 32.656],
    [14.41, -31.531],
    [-16.945, 14.586],
    [17.043, -19.578],
    [-42.254, 5.9141],
    [36.457, -9.6016],
    [-24.191, -3.6328],
    [29.801, 0.89844],
    [-32.168, -25.82],
    [28.945, 17.656],
    [-11.887, -17.145],
    [19.934, 22.055],
    [0.097656, 0.066406],
  ];

  const scale = 0.046;
  const shape = new THREE.Shape();
  let cursorX = relativeCommands[0][0];
  let cursorY = relativeCommands[0][1];

  shape.moveTo((cursorX - 50) * scale, -(cursorY - 50) * scale);

  for (let i = 1; i < relativeCommands.length; i++) {
    cursorX += relativeCommands[i][0];
    cursorY += relativeCommands[i][1];
    shape.lineTo((cursorX - 50) * scale, -(cursorY - 50) * scale);
  }

  shape.closePath();
  return shape;
}

// Bake procedural studio softbox reflections into a PMREM cubemap, then free temp meshes
function createLiquidMercuryStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const envScene = new THREE.Scene();

  const envGeometry = new THREE.SphereGeometry(90, 32, 16);
  const envMaterial = new THREE.MeshBasicMaterial({ color: 0x050508, side: THREE.BackSide });
  envScene.add(new THREE.Mesh(envGeometry, envMaterial));

  const softboxMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
  });

  const topSoftbox = new THREE.Mesh(new THREE.CircleGeometry(50, 24), softboxMaterial);
  topSoftbox.position.set(0, 60, 0);
  topSoftbox.rotation.x = Math.PI / 2;
  envScene.add(topSoftbox);

  const frontSoftbox = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), softboxMaterial);
  frontSoftbox.position.set(0, 0, 55);
  frontSoftbox.lookAt(0, 0, 0);
  envScene.add(frontSoftbox);

  const barGeometry = new THREE.PlaneGeometry(28, 95);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const bar = new THREE.Mesh(barGeometry, softboxMaterial);
    bar.position.set(Math.cos(angle) * 55, i % 2 === 0 ? 15 : -15, Math.sin(angle) * 55);
    bar.lookAt(0, 0, 0);
    envScene.add(bar);
  }

  const horizonStrip = new THREE.Mesh(new THREE.RingGeometry(45, 52, 32), softboxMaterial);
  horizonStrip.rotation.x = Math.PI / 2;
  envScene.add(horizonStrip);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envMap = pmremGenerator.fromScene(envScene, 0.04).texture;
  pmremGenerator.dispose();

  envGeometry.dispose();
  envMaterial.dispose();
  topSoftbox.geometry.dispose();
  frontSoftbox.geometry.dispose();
  barGeometry.dispose();
  horizonStrip.geometry.dispose();
  softboxMaterial.dispose();

  return envMap;
}

export function setupGimbalScene(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  tier: "low" | "medium" | "high",
  dpr: number,
  onLoaded: () => void,
): GimbalSceneContext {
  const isLow = tier === "low";
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(65, width / height, 0.1, 6000);
  camera.position.set(0, 0, 0);
  scene.add(camera);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isLow,
    powerPreference: "high-performance",
    precision: isLow ? "mediump" : "highp",
  });
  renderer.setSize(width, height, false);
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  // Studio lighting and reflection map
  const cameraKeyLight = new THREE.DirectionalLight(0xffffff, 2.5);
  cameraKeyLight.position.set(0, 4, 7);
  camera.add(cameraKeyLight);

  const cameraRimLight = new THREE.DirectionalLight(0xffffff, 1.8);
  cameraRimLight.position.set(0, -4, 5);
  camera.add(cameraRimLight);

  const backGlow = new THREE.PointLight(0x7ec8f8, 1.8, 700);
  backGlow.position.set(0, 0, -260);
  scene.add(backGlow);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
  scene.add(ambientLight);

  const studioEnvMap = createLiquidMercuryStudioEnvironment(renderer);
  scene.environment = studioEnvMap;

  // Starburst centerpiece
  const logoShape = createStarburstShape();
  const logoGeometry = new THREE.ExtrudeGeometry(logoShape, {
    steps: 1,
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.12,
    bevelSegments: isLow ? 4 : 14,
    curveSegments: isLow ? 8 : 24,
  });
  logoGeometry.center();
  logoGeometry.computeVertexNormals();

  const logoMount = new THREE.Group();
  logoMount.position.set(0, 0, -180);
  logoMount.scale.set(8, 8, 8);
  scene.add(logoMount);

  const logoSpinner = new THREE.Group();
  logoMount.add(logoSpinner);

  const customUniforms = { uTime: { value: 0.0 } };
  const liquidMercuryMaterial = new THREE.MeshStandardMaterial({
    color: 0xf5f8fc,
    metalness: 0.88,
    roughness: 0.12,
    envMap: studioEnvMap,
    envMapIntensity: 2.5,
  });
  liquidMercuryMaterial.onBeforeCompile = (shader) => injectMercuryShader(shader, customUniforms);
  logoSpinner.add(new THREE.Mesh(logoGeometry, liquidMercuryMaterial));

  // Cylindrical chamber backdrop
  const cylinderGeometry = new THREE.CylinderGeometry(
    GIMBAL_LAYOUT.cylinderRadius,
    GIMBAL_LAYOUT.cylinderRadius,
    GIMBAL_LAYOUT.cylinderHeight,
    96,
    64,
    true,
  );
  const chamberMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uScrollY: { value: 0 },
      uScrollEnergy: { value: 0 },
      uChamberAwake: { value: 0.2 },
      uMorphWeights: { value: new THREE.Vector3(1.0, 0.0, 0.0) },
      uWaveBrightness: { value: 1.0 },
      uCellSize: { value: 68.0 },
      uCylinderRadius: { value: 1050.0 },
      uBgDark: { value: new THREE.Color(0x020305) },
      uBgMid: { value: new THREE.Color(0x0c1e30) },
      uCausticColor: { value: new THREE.Color(0x7ec8f8) },
      uWireColor: { value: new THREE.Color(0x101522) },
      uWireGlow: { value: new THREE.Color(0x9be5fb) },
    },
    vertexShader: CHAMBER_VERTEX_SHADER,
    fragmentShader: CHAMBER_FRAGMENT_SHADER,
  });
  const chamberMesh = new THREE.Mesh(cylinderGeometry, chamberMat);
  chamberMesh.position.set(0, 0, -420);
  scene.add(chamberMesh);

  // Preload card textures and assemble orbital gimbal tiers
  const loadingManager = new THREE.LoadingManager();
  loadingManager.onLoad = onLoaded;

  const textureLoader = new THREE.TextureLoader(loadingManager);
  const cardBendUniform = { uCardBend: { value: 0.0 } };
  const sharedMaterials = IMAGE_LIST.map((url) => {
    const texture = textureLoader.load(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide,
      transparent: false,
      opacity: 1.0,
      toneMapped: false,
    });
    material.onBeforeCompile = (shader) => injectCurvatureShader(shader, cardBendUniform);
    return material;
  });

  const voyageRoot = new THREE.Group();
  voyageRoot.position.set(0, 0, -180);
  scene.add(voyageRoot);

  const cardGeometry = new THREE.PlaneGeometry(
    GIMBAL_LAYOUT.cardWidth,
    GIMBAL_LAYOUT.cardHeight,
    18,
    18,
  );
  const allCardMeshes: THREE.Mesh[] = [];

  const tiers: TierData[] = TIER_CONFIGS.map((tierConfig, tierIndex) => {
    const gimbalAxis = new THREE.Group();
    voyageRoot.add(gimbalAxis);
    const ringRotator = new THREE.Group();
    gimbalAxis.add(ringRotator);

    const cardMeshes: THREE.Mesh[] = [];
    const tierIndices = TIER_IMAGE_INDICES[tierIndex % TIER_IMAGE_INDICES.length];

    for (let cardIndex = 0; cardIndex < GIMBAL_LAYOUT.uniformCards; cardIndex++) {
      const imageIdx = tierIndices[cardIndex % tierIndices.length];
      const mesh = new THREE.Mesh(cardGeometry, sharedMaterials[imageIdx]);
      mesh.userData = {
        baseAngle: (cardIndex / GIMBAL_LAYOUT.uniformCards) * Math.PI * 2 + tierConfig.phaseOffset,
        imageIdx,
        hoverScale: 1.0,
      };
      ringRotator.add(mesh);
      cardMeshes.push(mesh);
      allCardMeshes.push(mesh);
    }
    return { config: tierConfig, axis: gimbalAxis, cards: cardMeshes };
  });

  return {
    scene,
    camera,
    renderer,
    backGlow,
    logoMount,
    logoSpinner,
    chamberMat,
    customUniforms,
    voyageRoot,
    tiers,
    allCardMeshes,
    sharedMaterials,
  };
}

export function disposeGimbalScene(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  sharedMaterials: THREE.MeshBasicMaterial[],
  container?: HTMLElement,
): void {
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

  if (scene.environment) {
    scene.environment.dispose();
  }

  sharedMaterials.forEach((material) => {
    if (material.map) material.map.dispose();
    material.dispose();
  });

  const gl = renderer.getContext();
  const canvas = renderer.domElement;
  renderer.dispose();
  if (container && container.contains(canvas)) {
    container.removeChild(canvas);
  }
  if (!canvas.isConnected) {
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
