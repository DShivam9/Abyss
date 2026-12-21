import * as THREE from "three";

import { MOTION_CONFIG, SPHERE_BANDS, type SphereGalleryItem } from "./config";

// Full-size connected curved cards (tiny 0.014 seam between neighbors); each photo fits natively inside
export const CARD_HALF = 0.486;

export interface DomeCell {
  index: number;
  bandIndex: number;
  slotIndex: number;
  bandCount: number;
  photoMesh: THREE.Mesh;
  direction: THREE.Vector3;
  baseYaw: number;
  midPitch: number;
  dismissDelay: number;
  hoverValue: number;
  focusRaw: number;
  hoverUniform: THREE.IUniform<number>;
  focusUniform: THREE.IUniform<number>;
  dismissUniform: THREE.IUniform<number>;
  slideOpacityUniform: THREE.IUniform<number>;
}

export interface PostPassUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uSceneTex: THREE.IUniform<THREE.Texture | null>;
  uResolution: THREE.IUniform<THREE.Vector2>;
  uBlurStrength: THREE.IUniform<number>;
  uInsideMix: THREE.IUniform<number>;
  uIntroDefocus: THREE.IUniform<number>;
  uTransitWarp: THREE.IUniform<number>;
  uFocusCrawl: THREE.IUniform<number>;
  uPointerNdc: THREE.IUniform<THREE.Vector2>;
}

export interface SphereSceneBuild {
  sphereGroup: THREE.Group;
  cells: DomeCell[];
  hitMeshes: THREE.Object3D[];
  revealUniform: THREE.IUniform<number>;
  postScene: THREE.Scene;
  postCamera: THREE.OrthographicCamera;
  postUniforms: PostPassUniforms;
  textures: THREE.Texture[];
  texturesReady: Promise<void>;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

// Morphs smoothly between curved dome patch (uFocus = 0) and plumb upright flat gallery plate (uFocus = 1),
// and passes camera-space depth so outer shell tiles fade softly during the 5s plunge.
const TILE_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aFlatPosition;

  uniform float uFocus;
  uniform float uDismiss;

  varying vec2 vUv;
  varying float vCameraDist;

  void main() {
    vUv = uv;
    vec3 morphed = mix(position, aFlatPosition, uFocus);
    vec3 displaced = morphed * (1.0 - uDismiss * 0.10);
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    vCameraDist = -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// Clean, connected obsidian gallery card shader:
// - Full-size dark cards (#0c0c0f resting -> #151519 hover, zero hairlines, smooth rounded corners)
// - Each raw sRGB photograph fits inside its card at its EXACT native aspect ratio (zero cropping mismatch)
// - As uFocus -> 1, the dark mat dissolves away so the unbent plate displays as a pure clean photograph
const TILE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uBandAspect;
  uniform float uImageAspect;
  uniform float uHover;
  uniform float uFocus;
  uniform float uReveal;
  uniform float uDismiss;
  uniform float uSlideOpacity;

  varying vec2 vUv;
  varying float vCameraDist;

  const vec3 STAGE_BG = vec3(0.0235, 0.0235, 0.0314); // #060608 obsidian

  float sdRoundBox(vec2 p, vec2 halfSize, float radius) {
    vec2 q = abs(p) - halfSize + radius;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  }

  void main() {
    // Focused plates bypass near-camera fade so gliding forward never clips or fades out
    float nearFade = mix(smoothstep(240.0, 600.0, vCameraDist), 1.0, uFocus);
    float visibility = (1.0 - uDismiss) * uReveal * nearFade * uSlideOpacity;
    if (visibility <= 0.002) {
      discard;
    }

    vec2 p = vUv - 0.5;

    // Fit each photo at its exact native aspect ratio inside the card (constant shape, zero bezel clip-path)
    float relAspect = max(uImageAspect, 0.1) / max(uBandAspect, 0.1);
    float maxHalf = 0.415;
    vec2 photoHalf = relAspect >= 1.0
      ? vec2(maxHalf, max(maxHalf / relAspect, 0.16))
      : vec2(max(maxHalf * relAspect, 0.16), maxHalf);

    vec2 cardHalf = vec2(0.486);
    float cardRadius = 0.028;

    float dCard = sdRoundBox(p, cardHalf, cardRadius);
    if (dCard > 0.004) {
      discard;
    }

    float cardEdgeAlpha = 1.0 - smoothstep(-0.004, 0.004, dCard);

    // Quiet dark card mat fades cleanly out as plate focuses so only the pure photograph remains
    vec3 matColor = mix(vec3(0.048, 0.048, 0.058), vec3(0.082, 0.082, 0.098), uHover * (1.0 - uFocus));
    float matAlpha = cardEdgeAlpha * (1.0 - smoothstep(0.15, 0.72, uFocus));

    float photoRadius = mix(0.016, 0.008, uFocus);
    float dPhoto = sdRoundBox(p, photoHalf, photoRadius);
    float photoMask = 1.0 - smoothstep(-0.0035, 0.0035, dPhoto);

    vec3 finalColor = matColor;
    float finalAlpha = max(matAlpha, photoMask);

    if (dPhoto < 0.004) {
      vec2 photoUv = (p / (photoHalf * 2.0)) + 0.5;
      vec3 rawColor = texture2D(uMap, clamp(photoUv, 0.001, 0.999)).rgb;
      finalColor = mix(matColor, rawColor, photoMask);
    }

    finalColor = mix(STAGE_BG, finalColor, uReveal);
    finalColor = mix(finalColor, STAGE_BG, uDismiss * 0.88);
    gl_FragColor = vec4(finalColor, finalAlpha * visibility);
  }
`;

const POST_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Orbital Spiral Fresnel Bleed + Focus Iris Crawl Shader:
// - At rest (uFocusCrawl = 0): central 5-7 plates stay 100% razor-sharp raw sRGB while outer rim bleeds along orbital spiral
// - On plate select (uFocusCrawl 0 -> 1): the spiral shader boundary crawls inward from outer edges -> center,
//   swirling and eclipsing surrounding plates into #060608 obsidian while the focused plate renders sharp on Layer 1
// - On close (uFocusCrawl 1 -> 0): retreats outward from center -> rim, uncovering all 71 plates in a spiral reveal
const POST_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uSceneTex;
  uniform vec2 uResolution;
  uniform float uBlurStrength;
  uniform float uInsideMix;
  uniform float uIntroDefocus;
  uniform float uTransitWarp;
  uniform float uFocusCrawl;
  uniform vec2 uPointerNdc;

  varying vec2 vUv;

  const vec3 STAGE_BG = vec3(0.0235, 0.0235, 0.0314); // #060608 obsidian
  const int SAMPLES = 16;

  void main() {
    float crawl = clamp(uFocusCrawl, 0.0, 1.0);
    if (crawl >= 0.999) {
      gl_FragColor = vec4(STAGE_BG, 1.0);
      return;
    }

    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 aspectNorm = vec2(min(aspect, 1.45), 1.0);
    vec2 scaleVec = aspectNorm / max(aspectNorm.x, 1.0);

    vec2 centered = (vUv - 0.5) * 2.0 * scaleVec;
    float r = length(centered);
    vec2 radialDir = r > 0.0001 ? centered / r : vec2(0.0);
    vec2 tangentDir = vec2(-radialDir.y, radialDir.x);

    // Subtle pointer shift of the sharp central optical sweet spot (calms to center during crawl)
    vec2 ptrCentered = (vUv - (0.5 + uPointerNdc * 0.045 * (1.0 - crawl))) * 2.0 * scaleVec;
    float rLens = mix(r, length(ptrCentered), 0.2);

    // Iris crawl: pull spiral shader boundary inward from outer corners -> dead center as uFocusCrawl 0 -> 1
    float rimStart = mix(0.54, -0.18, crawl);
    float rimEnd = mix(1.15, 0.42, crawl);
    float rimMask = smoothstep(rimStart, rimEnd, rLens);
    float rimPow = pow(rimMask, mix(1.35, 1.08, crawl));

    float optics = clamp(uBlurStrength, 0.0, 1.35) * uInsideMix;
    float crawlOptics = max(optics, crawl * 1.12);
    float transit = clamp(uTransitWarp, 0.0, 1.0);
    float defocus = clamp(uIntroDefocus, 0.0, 1.0);

    // Calm, comfortable optical bleed: zero center pinch during 5s crossing; builds organically during iris crawl
    float blurLen =
      rimPow * (0.088 * crawlOptics) +
      crawl * rimMask * 0.048 +
      transit * rimMask * 0.048 +
      defocus * 0.022;

    if (blurLen <= 0.0005 && crawl <= 0.002) {
      gl_FragColor = texture2D(uSceneTex, vUv);
      return;
    }

    // Whisper-subtle concentric Fresnel lens ring micro-refraction strictly on outer/crawling rim
    float fresnelRing = sin(rLens * 42.0) * 0.0028 * rimPow * crawlOptics;
    vec2 startUv = vUv + radialDir * fresnelRing;

    float chromaBase = rimPow * 0.0036 * crawlOptics + transit * rimMask * 0.0032;
    vec3 acc = vec3(0.0);
    float totalW = 0.0;

    // 16 IGN-jittered taps curve along an orbital spiral wake (smoother than 24 unjittered, 33% fewer fetches)
    float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int i = 0; i < SAMPLES; i++) {
      float t = (float(i) + ign) / float(SAMPLES);
      float w = 1.0 - t * 0.55;
      float pull = t * blurLen;

      float swirlK = (0.36 + crawl * 0.24) * t * rimMask;
      vec2 spiralDir = (radialDir + tangentDir * swirlK) * inversesqrt(1.0 + swirlK * swirlK);
      vec2 baseUv = startUv - spiralDir * pull;

      float rC = texture2D(uSceneTex, clamp(baseUv - spiralDir * (pull * 0.13 + chromaBase), 0.001, 0.999)).r;
      float gC = texture2D(uSceneTex, clamp(baseUv, 0.001, 0.999)).g;
      float bC = texture2D(uSceneTex, clamp(baseUv + spiralDir * (pull * 0.13 + chromaBase), 0.001, 0.999)).b;

      acc += vec3(rC, gC, bC) * w;
      totalW += w;
    }

    vec3 blurred = acc / totalW;

    // Inward darkroom eclipse: eats swirled background plates from outer rim -> center into #060608
    float eclipseStart = mix(1.32, -0.08, crawl);
    float eclipseEnd = mix(1.62, 0.56, crawl);
    float eclipseMask = smoothstep(eclipseStart, eclipseEnd, rLens) * smoothstep(0.0, 0.25, crawl);
    float fullBlackout = smoothstep(0.86, 1.0, crawl);
    float darkFactor = clamp(max(eclipseMask * 0.96, fullBlackout) + defocus * 0.22, 0.0, 1.0);

    vec3 finalColor = mix(blurred, STAGE_BG, darkFactor);
    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

function spherePoint(
  yaw: number,
  pitch: number,
  radius: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const cosP = Math.cos(pitch);
  return out.set(
    Math.sin(yaw) * cosP * radius,
    Math.sin(pitch) * radius,
    Math.cos(yaw) * cosP * radius,
  );
}

/**
 * Loads raw untouched sRGB cover-fitted textures with anisotropic filtering so angled 3D tiles stay tack-sharp.
 */
function loadRawTextures(
  sources: string[],
  maxAnisotropy: number,
  onTextureLoaded?: () => void,
): {
  textures: THREE.Texture[];
  aspectUniforms: THREE.IUniform<number>[];
  texturesReady: Promise<void>;
} {
  const loader = new THREE.TextureLoader();

  if (sources.length === 0) {
    return { textures: [], aspectUniforms: [], texturesReady: Promise.resolve() };
  }

  let settledCount = 0;
  let resolveReady: (() => void) | null = null;
  const texturesReady = new Promise<void>((resolve) => {
    resolveReady = resolve;
  });

  const markSettled = () => {
    settledCount += 1;
    if (settledCount >= sources.length && resolveReady) {
      resolveReady();
      resolveReady = null;
    }
  };

  const aspectUniforms: THREE.IUniform<number>[] = [];
  const textures = sources.map((src) => {
    const aspectUniform: THREE.IUniform<number> = { value: 1 };
    aspectUniforms.push(aspectUniform);

    const texture = loader.load(
      src,
      (loaded) => {
        const image = loaded.image as HTMLImageElement | undefined;
        if (image?.width && image?.height) {
          aspectUniform.value = image.width / image.height;
        }
        onTextureLoaded?.();
        markSettled();
      },
      undefined,
      () => {
        markSettled();
      },
    );

    // Keep raw sRGB bytes 1:1 untouched in custom ShaderMaterial (prevents gamma-2.2 shadow crush & oversaturation!)
    texture.colorSpace = THREE.NoColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = maxAnisotropy;
    return texture;
  });

  return { textures, aspectUniforms, texturesReady };
}

/**
 * Builds dual-attribute cell geometry: curved spherical patch (`position`) + plumb upright flat plate (`aFlatPosition`).
 */
function createCurvedCellGeometry(
  pitchMin: number,
  pitchMax: number,
  yawSpan: number,
  radius: number,
): THREE.BufferGeometry {
  const midPitch = (pitchMin + pitchMax) * 0.5;
  const halfYaw = yawSpan * 0.5;

  const center = spherePoint(0, midPitch, radius, new THREE.Vector3());
  const segU = 14;
  const segV = 10;
  const positions: number[] = [];
  const flatPositions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pt = new THREE.Vector3();

  const flatWidth = yawSpan * Math.cos(midPitch) * radius;
  const flatHeight = (pitchMax - pitchMin) * radius;

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const pitch = pitchMin + (pitchMax - pitchMin) * v;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const yaw = (0.5 - u) * (halfYaw * 2);
      spherePoint(yaw, pitch, radius, pt);
      positions.push(pt.x - center.x, pt.y - center.y, pt.z - center.z);

      // Strictly plumb upright flat gallery plate (zero pitch tilt -> zero diagonal roll)
      flatPositions.push((0.5 - u) * flatWidth, (v - 0.5) * flatHeight, 0);
      uvs.push(u, v);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("aFlatPosition", new THREE.Float32BufferAttribute(flatPositions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Constructs the 60-cell obsidian dome + seamless 2D cinema-lens FBO post-processing pass.
 */
export function buildObsidianDomeScene(
  scene: THREE.Scene,
  items: SphereGalleryItem[],
  lensBlur: number,
  initialWidth: number,
  initialHeight: number,
  maxAnisotropy = 8,
  onTextureLoaded?: () => void,
): SphereSceneBuild {
  const radius = MOTION_CONFIG.SPHERE_RADIUS;
  const { textures, aspectUniforms, texturesReady } = loadRawTextures(
    items.map((item) => item.src),
    maxAnisotropy,
    onTextureLoaded,
  );
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const sphereGroup = new THREE.Group();
  sphereGroup.rotation.order = "XYZ";
  scene.add(sphereGroup);

  const revealUniform: THREE.IUniform<number> = { value: 0 };

  const cells: DomeCell[] = [];
  const hitMeshes: THREE.Object3D[] = [];
  let cellIndex = 0;

  for (let bandIdx = 0; bandIdx < SPHERE_BANDS.length; bandIdx++) {
    const band = SPHERE_BANDS[bandIdx];
    const yawSpan = (Math.PI * 2) / band.count;
    const midPitch = (band.pitchMin + band.pitchMax) * 0.5;
    const cellGeo = createCurvedCellGeometry(band.pitchMin, band.pitchMax, yawSpan, radius);
    geometries.push(cellGeo);

    // Physical arc aspect of this latitude band so native image aspect renders 1:1 uncropped
    const bandArcWidth = yawSpan * Math.cos(midPitch) * radius;
    const bandArcHeight = (band.pitchMax - band.pitchMin) * radius;
    const bandAspect = bandArcWidth / Math.max(bandArcHeight, 1);
    // Half-column running-bond stagger breaks rigid vertical grid lines into curved masonry
    const rowStagger = bandIdx % 2 === 1 ? 0.5 : 0;

    for (let slot = 0; slot < band.count; slot++) {
      const yaw = (slot + 0.5 + rowStagger) * yawSpan;
      const dir = spherePoint(yaw, midPitch, 1, new THREE.Vector3()).normalize();
      const texIdx = cellIndex % textures.length;
      const tex = textures[texIdx];
      const imageAspectUniform = aspectUniforms[texIdx];

      const hoverUniform: THREE.IUniform<number> = { value: 0 };
      const focusUniform: THREE.IUniform<number> = { value: 0 };
      const dismissUniform: THREE.IUniform<number> = { value: 0 };
      const slideOpacityUniform: THREE.IUniform<number> = { value: 1 };

      const tileMat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: tex },
          uBandAspect: { value: bandAspect },
          uImageAspect: imageAspectUniform,
          uHover: hoverUniform,
          uFocus: focusUniform,
          uReveal: revealUniform,
          uDismiss: dismissUniform,
          uSlideOpacity: slideOpacityUniform,
        },
        vertexShader: TILE_VERTEX_SHADER,
        fragmentShader: TILE_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
      });
      materials.push(tileMat);

      const photoMesh = new THREE.Mesh(cellGeo, tileMat);
      photoMesh.position.copy(dir).multiplyScalar(radius);
      photoMesh.rotation.order = "YXZ";
      photoMesh.rotation.y = yaw;
      photoMesh.layers.set(0);
      photoMesh.userData.cellIndex = cellIndex;
      sphereGroup.add(photoMesh);
      hitMeshes.push(photoMesh);

      cells.push({
        index: cellIndex,
        bandIndex: bandIdx,
        slotIndex: slot,
        bandCount: band.count,
        photoMesh,
        direction: dir,
        baseYaw: yaw,
        midPitch,
        dismissDelay: 0,
        hoverValue: 0,
        focusRaw: 0,
        hoverUniform,
        focusUniform,
        dismissUniform,
        slideOpacityUniform,
      });

      cellIndex += 1;
    }
  }

  // Full-screen post-processing quad for silky 24-tap radial zoom-blur color bleed
  const postScene = new THREE.Scene();
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postQuadGeo = new THREE.PlaneGeometry(2, 2);
  geometries.push(postQuadGeo);

  const postUniforms: PostPassUniforms = {
    uSceneTex: { value: null },
    uResolution: { value: new THREE.Vector2(initialWidth, initialHeight) },
    uBlurStrength: { value: lensBlur },
    uInsideMix: { value: 0 },
    uIntroDefocus: { value: 1 },
    uTransitWarp: { value: 0 },
    uFocusCrawl: { value: 0 },
    uPointerNdc: { value: new THREE.Vector2(0, 0) },
  };

  const postMat = new THREE.ShaderMaterial({
    uniforms: postUniforms,
    vertexShader: POST_VERTEX_SHADER,
    fragmentShader: POST_FRAGMENT_SHADER,
    depthTest: false,
    depthWrite: false,
  });
  materials.push(postMat);
  postScene.add(new THREE.Mesh(postQuadGeo, postMat));

  return {
    sphereGroup,
    cells,
    hitMeshes,
    revealUniform,
    postScene,
    postCamera,
    postUniforms,
    textures,
    texturesReady,
    geometries,
    materials,
  };
}
