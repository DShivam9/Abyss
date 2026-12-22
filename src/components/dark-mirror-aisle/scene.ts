import * as THREE from "three";

import {
  BASE_PROPORTIONS,
  CORRIDOR_CONFIG,
  MAX_CLICK_WAVES,
  SELECT_RAIL_CONFIG,
  STAGE_BG_HEX,
  VIDEO_MICRO_SHARPEN,
  WATER_SIM_DAMPING,
  WATER_SIM_HALF_WIDTH,
  WATER_SIM_MAX_Z,
  WATER_SIM_MIN_Z,
  WATER_SIM_RESOLUTION,
  WATER_SIM_WAVE_SPEED,
} from "./config";

// ---------------------------------------------------------------------------
// Scene Data Structures
// ---------------------------------------------------------------------------

/** One card slot on the center-stage horizontal water rail used in Select Mode. */
export interface HeroRailSlot {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  slotIndex: number;
  videoIndex: number;
  exitOrder: number;
  exitRippleStage: number;
}

/** One left/right pair of curved video plates along the infinite corridor. */
export interface CorridorColumn {
  leftMesh: THREE.Mesh;
  leftHitbox: THREE.Mesh;
  rightMesh: THREE.Mesh;
  rightHitbox: THREE.Mesh;
  restingZ: number;
  leftVideoIndex: number;
  rightVideoIndex: number;
  leftWidth: number;
  rightWidth: number;
  leftHeight: number;
  rightHeight: number;
  leftBaseY: number;
  rightBaseY: number;
  leftDepthOffset: number;
  rightDepthOffset: number;
  leftBaseScale: number;
  rightBaseScale: number;
  leftFocus: number;
  rightFocus: number;
  leftHoverLift: number;
  rightHoverLift: number;
  leftBreachStage: number;
  rightBreachStage: number;
  lastWrapCount: number;
}

/** GPU ping-pong shallow-water heightfield simulation (192x192 HalfFloat FBOs). */
export interface WaterSimulation {
  targetA: THREE.WebGLRenderTarget;
  targetB: THREE.WebGLRenderTarget;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  material: THREE.ShaderMaterial;
  readFromA: boolean;
}

// ---------------------------------------------------------------------------
// 1. Curved Video Wall Shaders
// ---------------------------------------------------------------------------

const CURVED_WALL_VERTEX_SHADER = /* glsl */ `
  uniform float isLeft;
  uniform float uCurvePower;
  uniform float uFlexBend;
  varying vec2 vUv;
  varying float vFogDepth;
  varying float vWorldY;
  varying float vWorldZ;

  void main() {
    vUv = uv;
    vec3 localPos = position;

    // Supple film-flex bow during glides and front-funnel scroll surges
    float centeredU = uv.x - 0.5;
    localPos.z -= (centeredU * centeredU - 0.08) * uFlexBend;

    vec4 worldPos = modelMatrix * vec4(localPos, 1.0);
    vWorldZ = worldPos.z;

    // Gentle vertical rise as far plates materialize out of the back darkness
    float farEmerge = smoothstep(-49.0, -32.0, worldPos.z);
    worldPos.y -= (1.0 - farEmerge) * (1.0 - farEmerge) * 0.75;
    vWorldY = worldPos.y;

    // Continuous panoramic front-corridor funnel curve (flares outward + subtly wraps around lens)
    float t = clamp((worldPos.z + 10.5) / 17.5, 0.0, 1.0);
    float smoothT = t * t * (3.0 - 2.0 * t);
    float flare = pow(smoothT, 1.45) * uCurvePower;
    float sideSign = (isLeft > 0.5) ? -1.0 : 1.0;
    worldPos.x += sideSign * flare;
    worldPos.z -= pow(smoothT, 2.2) * uCurvePower * 0.14;

    vec4 viewPos = viewMatrix * worldPos;
    vFogDepth = -viewPos.z;
    gl_Position = projectionMatrix * viewPos;
  }
`;

const CURVED_WALL_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D map;
  uniform float uFocus;
  uniform float uOpacity;
  uniform float uReflectionOpacity;
  uniform float uIsReflectionPass;
  uniform float uPlaneAspect;
  uniform float uMediaAspect;
  uniform vec2 uMediaTexel;
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec2 vUv;
  varying float vFogDepth;
  varying float vWorldY;
  varying float vWorldZ;

  // Aspect-preserving cover UV so video clips never stretch on portrait or anamorphic frames
  vec2 computeCoverUv(vec2 uv, float planeAspect, float mediaAspect) {
    vec2 scale = vec2(1.0);
    if (planeAspect > mediaAspect) {
      scale.y = mediaAspect / planeAspect;
    } else {
      scale.x = planeAspect / mediaAspect;
    }
    return (uv - 0.5) * scale + 0.5;
  }

  void main() {
    vec2 coverUv = computeCoverUv(vUv, uPlaneAspect, uMediaAspect);
    vec4 texColor = texture2D(map, coverUv);

    // Distance-attenuated contrast-adaptive micro-sharpen on main pass for crisp HD video clarity
    if (uIsReflectionPass < 0.5 && vFogDepth < 24.0) {
      float sharpWeight = ${VIDEO_MICRO_SHARPEN.toFixed(2)} * (1.0 - smoothstep(6.0, 24.0, vFogDepth));
      vec3 cN = texture2D(map, coverUv + vec2(0.0, uMediaTexel.y)).rgb;
      vec3 cS = texture2D(map, coverUv - vec2(0.0, uMediaTexel.y)).rgb;
      vec3 cE = texture2D(map, coverUv + vec2(uMediaTexel.x, 0.0)).rgb;
      vec3 cW = texture2D(map, coverUv - vec2(uMediaTexel.x, 0.0)).rgb;
      vec3 blurAvg = (cN + cS + cE + cW) * 0.25;
      vec3 detail = clamp(texColor.rgb - blurAvg, vec3(-0.14), vec3(0.14));
      texColor.rgb = clamp(texColor.rgb + detail * sharpWeight * 2.2, vec3(0.0), vec3(1.0));
    }

    texColor.rgb *= uFocus;

    float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    fogFactor = clamp(fogFactor, 0.0, 1.0);

    // Clip submerged geometry cleanly right at the waterline for buoyant rise and leaf submergence
    float waterlineClip = smoothstep(
      ${(CORRIDOR_CONFIG.FLOOR_Y - 0.04).toFixed(2)},
      ${(CORRIDOR_CONFIG.FLOOR_Y + 0.08).toFixed(2)},
      vWorldY
    );

    float farFade = smoothstep(-52.0, -30.0, vWorldZ);
    float nearFade = 1.0 - smoothstep(4.6, 6.4, vWorldZ);
    float passOpacity = mix(uOpacity, uOpacity * uReflectionOpacity, uIsReflectionPass);
    float alpha = texColor.a * waterlineClip * farFade * nearFade * passOpacity;
    if (alpha < 0.004) discard;

    gl_FragColor = vec4(mix(texColor.rgb, fogColor, fogFactor), alpha);
  }
`;

// ---------------------------------------------------------------------------
// 2. GPU Ping-Pong Shallow-Water Simulation Shaders
// ---------------------------------------------------------------------------

const WATER_SIM_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const WATER_SIM_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D tPrev;
  uniform vec2 uTexelSize;
  uniform float uWaveSpeed;
  uniform float uDamping;
  uniform vec2 uPointerPrev;
  uniform vec2 uPointerCurr;
  uniform float uPointerStrength;
  uniform float uPointerRadius;
  uniform vec2 uDropPos;
  uniform vec2 uDropEnd;
  uniform float uDropStrength;
  uniform float uDropRadius;
  varying vec2 vUv;

  float segmentDistance(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.000001), 0.0, 1.0);
    return length(pa - ba * h);
  }

  void main() {
    vec2 curr = texture2D(tPrev, vUv).rg;
    float hL = texture2D(tPrev, vUv - vec2(uTexelSize.x, 0.0)).r;
    float hR = texture2D(tPrev, vUv + vec2(uTexelSize.x, 0.0)).r;
    float hD = texture2D(tPrev, vUv - vec2(0.0, uTexelSize.y)).r;
    float hU = texture2D(tPrev, vUv + vec2(0.0, uTexelSize.y)).r;

    // 2D discrete wave equation (Courant-stable for uWaveSpeed <= 0.25)
    float laplacian = (hL + hR + hD + hU) - 4.0 * curr.r;
    float nextH = (2.0 * curr.r - curr.g) + uWaveSpeed * laplacian;
    nextH *= uDamping;

    // Continuous capsule wake along pointer trail so fast cursor sweeps never stamp discrete dots
    if (uPointerStrength > 0.0001) {
      float d = segmentDistance(vUv, uPointerPrev, uPointerCurr);
      float push = exp(-(d * d) / max(uPointerRadius * uPointerRadius, 0.00001));
      nextH -= push * uPointerStrength;
    }

    // Point or full-width line-segment impulse (clicks, scroll wakes, domino water kiss)
    if (uDropStrength > 0.0001) {
      float dDrop = segmentDistance(vUv, uDropPos, uDropEnd);
      float r = max(uDropRadius, 0.015);
      float dropPush = exp(-(dDrop * dDrop) / (r * r));
      nextH -= dropPush * uDropStrength;
    }

    // Soft absorbing boundary sponge prevents artificial box-edge wave bounce
    float edgeMask =
      smoothstep(0.0, 0.075, vUv.x) *
      smoothstep(1.0, 0.925, vUv.x) *
      smoothstep(0.0, 0.075, vUv.y) *
      smoothstep(1.0, 0.925, vUv.y);
    nextH *= mix(0.92, 1.0, edgeMask);
    nextH = clamp(nextH, -1.5, 1.5);

    gl_FragColor = vec4(nextH, curr.r, 0.0, 1.0);
  }
`;

// ---------------------------------------------------------------------------
// 3. Two-Layer Liquid Water Floor Shaders (Planar FBO + Sim + Click Waves)
// ---------------------------------------------------------------------------

const LIQUID_WATER_VERTEX_SHADER = /* glsl */ `
  uniform mat4 uTextureMatrix;
  varying vec3 vWorldPos;
  varying vec4 vReflCoord;
  varying float vFogDepth;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vReflCoord = uTextureMatrix * worldPos;
    vec4 viewPos = viewMatrix * worldPos;
    vFogDepth = -viewPos.z;
    gl_Position = projectionMatrix * viewPos;
  }
`;

const LIQUID_WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D tReflection;
  uniform sampler2D tWaterSim;
  uniform vec2 uSimTexel;
  uniform float uTime;
  uniform float uWaveScale;
  uniform float uSheen;
  uniform float uIntroEase;
  uniform vec4 uClickWaves[${MAX_CLICK_WAVES}];
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec3 vWorldPos;
  varying vec4 vReflCoord;
  varying float vFogDepth;

  vec3 sampleRefl(vec2 uv) {
    return texture2D(tReflection, clamp(uv, vec2(0.004), vec2(0.996))).rgb;
  }

  void main() {
    vec2 projUv = vReflCoord.xy / max(vReflCoord.w, 0.0001);
    float depthNorm = clamp(vFogDepth / 42.0, 0.0, 1.0);

    // Map world floor point into the 2D shallow-water simulation UV space
    vec2 simUv = vec2(
      (vWorldPos.x + ${WATER_SIM_HALF_WIDTH.toFixed(2)}) / ${(WATER_SIM_HALF_WIDTH * 2).toFixed(2)},
      (vWorldPos.z - (${WATER_SIM_MIN_Z.toFixed(2)})) / ${(WATER_SIM_MAX_Z - WATER_SIM_MIN_Z).toFixed(2)}
    );

    float inSim =
      smoothstep(0.0, 0.06, simUv.x) *
      smoothstep(1.0, 0.94, simUv.x) *
      smoothstep(0.0, 0.06, simUv.y) *
      smoothstep(1.0, 0.94, simUv.y);

    // Crisp 1-texel heightfield gradient for sharp, sculpted wake & ripple ridge definition
    float hL = texture2D(tWaterSim, clamp(simUv - vec2(uSimTexel.x, 0.0), 0.002, 0.998)).r;
    float hR = texture2D(tWaterSim, clamp(simUv + vec2(uSimTexel.x, 0.0), 0.002, 0.998)).r;
    float hD = texture2D(tWaterSim, clamp(simUv - vec2(0.0, uSimTexel.y), 0.002, 0.998)).r;
    float hU = texture2D(tWaterSim, clamp(simUv + vec2(0.0, uSimTexel.y), 0.002, 0.998)).r;
    vec2 simGrad = vec2(hR - hL, hU - hD) * 0.72 * inSim;

    // Continuous flowing long-wavelength liquid swells (visibly alive at idle)
    vec2 p = vWorldPos.xz;
    vec2 swellGrad = vec2(0.0);
    swellGrad += vec2(0.84, 0.54) * cos(dot(p, vec2(0.84, 0.54)) * 0.44 + uTime * 1.15) * 0.048;
    swellGrad += vec2(-0.48, 0.88) * cos(dot(p, vec2(-0.48, 0.88)) * 0.72 - uTime * 0.92) * 0.036;
    swellGrad += vec2(0.24, 0.97) * cos(dot(p, vec2(0.24, 0.97)) * 1.25 + uTime * 1.38 + sin(p.x * 0.35) * 0.55) * 0.022;

    // Soft travelling capillary ripples for subtle micro-surface life
    vec2 capGrad = vec2(0.0);
    capGrad += vec2(0.32, 0.95) * cos(dot(p, vec2(0.32, 0.95)) * 2.35 - uTime * 1.65 + sin(p.x * 0.8) * 0.6) * 0.024;
    capGrad += vec2(-0.28, 0.96) * cos(dot(p, vec2(-0.28, 0.96)) * 3.70 + uTime * 1.95 + cos(p.y * 0.5) * 0.6) * 0.017;

    float distAtten = 1.0 / (1.0 + vFogDepth * 0.028);
    float capAtten = 1.0 / (1.0 + vFogDepth * 0.045);

    // Taper refraction cleanly near texture borders so bottom edge never clamps into vertical streaks
    float edgeSafe =
      smoothstep(0.01, 0.10, projUv.y) *
      smoothstep(0.99, 0.90, projUv.y) *
      smoothstep(0.01, 0.08, projUv.x) *
      smoothstep(0.99, 0.92, projUv.x);

    // Corridor-wide expanding click waves that sweep across the full floor & bloom reflections
    vec2 clickWaveGrad = vec2(0.0);
    float clickWaveCrest = 0.0;
    for (int i = 0; i < ${MAX_CLICK_WAVES}; i++) {
      vec4 cw = uClickWaves[i];
      float age = uTime - cw.z;
      if (age > 0.0 && age < 4.8 && cw.w > 0.001) {
        vec2 toFrag = vWorldPos.xz - cw.xy;
        float dist = length(toFrag);
        float radius = age * 6.2;
        float delta = dist - radius;

        float ringWidth = 0.55 + age * 0.14;
        float ringPacket = exp(-(delta * delta) / (ringWidth * ringWidth));
        float fadeIn = smoothstep(0.0, 0.08, age);
        float fadeOut = exp(-age * 0.42) * smoothstep(4.8, 3.2, age);
        float env = ringPacket * fadeIn * fadeOut * cw.w;

        if (env > 0.0005 && dist > 0.001) {
          vec2 radialDir = toFrag / dist;
          float phase = delta * 3.8;
          clickWaveGrad += radialDir * cos(phase) * env * 0.24;
          clickWaveCrest += (0.55 + 0.45 * sin(phase)) * env;
        }
      }
    }

    vec2 surfaceGrad = (swellGrad * uWaveScale + simGrad + clickWaveGrad) * distAtten;
    vec2 detailGrad = surfaceGrad + capGrad * uWaveScale * capAtten;
    vec3 surfaceNormal = normalize(vec3(-surfaceGrad.x, 1.0, -surfaceGrad.y));
    vec3 detailNormal = normalize(vec3(-detailGrad.x, 1.0, -detailGrad.y));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);

    // Optical Layer 1: Crisp surface skin mirror reflection
    vec2 surfaceRefract = vec2(surfaceNormal.x * 0.080, surfaceNormal.z * 0.125) * distAtten * edgeSafe;
    vec2 surfaceUv = projUv + surfaceRefract;

    // Optical Layer 2: Deeper subsurface parallax volume refracted into the dark liquid
    vec3 refractedRay = refract(-viewDir, detailNormal, 0.75);
    vec2 deepParallaxUv =
      projUv +
      (surfaceRefract * 1.75 + vec2(refractedRay.x * 0.022, refractedRay.z * 0.032) * distAtten * edgeSafe);

    float wakeEnergy = length(simGrad);
    float blurY = mix(0.0014, 0.0068, depthNorm) + wakeEnergy * 0.008;
    float blurX = blurY * 0.36;

    // Optimized 4-tap diagonal tent blur for silky liquid reflection softening
    vec3 skinCrisp = sampleRefl(surfaceUv);
    vec3 skinSoft =
      (sampleRefl(surfaceUv + vec2(blurX, blurY)) +
       sampleRefl(surfaceUv + vec2(-blurX, blurY)) +
       sampleRefl(surfaceUv + vec2(blurX, -blurY)) +
       sampleRefl(surfaceUv + vec2(-blurX, -blurY))) * 0.25;
    vec3 surfaceMirror = mix(skinCrisp, skinSoft, clamp(0.24 + depthNorm * 0.42 + wakeEnergy * 0.42, 0.24, 0.74));

    // 3-tap subsurface parallax scatter creates genuine two-plane liquid depth
    float deepSpread = mix(0.012, 0.024, depthNorm) * edgeSafe;
    vec3 subsurfaceGlow =
      (sampleRefl(deepParallaxUv + vec2(deepSpread, deepSpread * 0.6)) +
       sampleRefl(deepParallaxUv + vec2(-deepSpread, deepSpread * 0.6)) +
       sampleRefl(deepParallaxUv - vec2(0.0, deepSpread * 1.4))) * 0.3333;

    // Physical Schlick Fresnel: steep angles peer into dark liquid volume; grazing angles mirror cleanly
    float ndotv = clamp(dot(detailNormal, viewDir), 0.0, 1.0);
    float fresnel = mix(0.28, 0.96, pow(1.0 - ndotv, 2.75));
    vec3 deepVolume = subsurfaceGlow * vec3(0.32, 0.34, 0.38) * (0.45 + 0.55 * ndotv);

    // Optical Layer 3: Video-lit crest highlights + luminous click-wave reflection bloom
    float luma = dot(skinCrisp, vec3(0.299, 0.587, 0.114));
    float slopeCatch = clamp(length(detailGrad) * 6.0, 0.0, 1.0);
    vec3 liquidHighlight =
      skinCrisp * smoothstep(0.38, 0.85, luma) * slopeCatch * (0.36 + wakeEnergy * 0.80) +
      surfaceMirror * clickWaveCrest * 0.58;

    // Razor-thin specular crest definition (minimal brightness, crisp 3D liquid ridge)
    vec3 wakeHalf = normalize(viewDir + normalize(vec3(0.0, 0.38, -1.0)));
    float wakeRim = pow(clamp(dot(detailNormal, wakeHalf), 0.0, 1.0), 165.0);
    float combinedMotion = wakeEnergy + clickWaveCrest * 0.45 + length(swellGrad) * 0.36 * uWaveScale;
    float activeWaveMask = smoothstep(0.015, 0.12, combinedMotion);
    vec3 breachWaterSheen =
      vec3(0.28, 0.30, 0.34) *
      activeWaveMask *
      (0.012 + wakeRim * (0.24 + clickWaveCrest * 0.32)) *
      distAtten;

    // Sculptural trough shadow vs glossy crest relief for clear 3D ripple definition
    float reliefShade = clamp(0.92 + detailNormal.z * 0.28, 0.72, 1.12);

    vec3 surfaceRgb =
      (mix(deepVolume, surfaceMirror * 1.12, clamp(fresnel * uSheen, 0.0, 0.96)) +
        liquidHighlight +
        breachWaterSheen) *
      reliefShade *
      uSheen;

    float waterFogDensity = fogDensity * 0.82;
    float fogFactor = 1.0 - exp(-waterFogDensity * waterFogDensity * vFogDepth * vFogDepth);
    fogFactor = clamp(fogFactor, 0.0, 1.0);

    vec3 finalRgb = mix(surfaceRgb, fogColor, fogFactor);
    gl_FragColor = vec4(finalRgb * mix(0.25, 1.0, uIntroEase), 1.0);
  }
`;

// ---------------------------------------------------------------------------
// 4. Low-Water Atmospheric Mist Veil Shaders
// ---------------------------------------------------------------------------

const LOW_WATER_MIST_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const LOW_WATER_MIST_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uScrollPhase;
  uniform float uIntensity;
  uniform float uLayerOffset;
  varying vec3 vWorldPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float mistFbm(vec2 p) {
    float v = valueNoise(p) * 0.62;
    v += valueNoise(p * 2.08 + vec2(4.7, 1.9)) * 0.38;
    return v;
  }

  void main() {
    float z = vWorldPos.z;
    float x = vWorldPos.x;

    float nearMask = smoothstep(0.5, -6.5, z);
    float farMask = smoothstep(-42.0, -18.0, z);
    float sideMask = exp(-(x * x) * 0.022);

    vec2 driftUv = vec2(
      x * 0.16 + uTime * (0.045 + uLayerOffset * 0.02),
      (z - uScrollPhase * 0.22) * 0.11 - uTime * (0.032 - uLayerOffset * 0.015)
    );
    float n1 = mistFbm(driftUv + vec2(uLayerOffset * 5.3, uLayerOffset * 2.7));
    float n2 = mistFbm(driftUv * 1.45 - vec2(uTime * 0.025, -uTime * 0.02));
    float wisp = smoothstep(0.32, 0.84, n1 * 0.65 + n2 * 0.35);

    float alpha = wisp * nearMask * farMask * sideMask * uIntensity;
    if (alpha < 0.002) discard;

    gl_FragColor = vec4(vec3(0.56, 0.57, 0.60), alpha);
  }
`;

// ---------------------------------------------------------------------------
// 5. Material & Simulation Factories
// ---------------------------------------------------------------------------

export function createWaterSimulation(renderer: THREE.WebGLRenderer): WaterSimulation {
  const targetType = renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const options: THREE.RenderTargetOptions = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    type: targetType,
    depthBuffer: false,
    stencilBuffer: false,
  };

  const targetA = new THREE.WebGLRenderTarget(WATER_SIM_RESOLUTION, WATER_SIM_RESOLUTION, options);
  const targetB = new THREE.WebGLRenderTarget(WATER_SIM_RESOLUTION, WATER_SIM_RESOLUTION, options);

  const simScene = new THREE.Scene();
  const simCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const material = new THREE.ShaderMaterial({
    uniforms: {
      tPrev: { value: targetA.texture },
      uTexelSize: { value: new THREE.Vector2(1 / WATER_SIM_RESOLUTION, 1 / WATER_SIM_RESOLUTION) },
      uWaveSpeed: { value: WATER_SIM_WAVE_SPEED },
      uDamping: { value: WATER_SIM_DAMPING },
      uPointerPrev: { value: new THREE.Vector2(-1, -1) },
      uPointerCurr: { value: new THREE.Vector2(-1, -1) },
      uPointerStrength: { value: 0.0 },
      uPointerRadius: { value: 0.021 },
      uDropPos: { value: new THREE.Vector2(0.5, 0.5) },
      uDropEnd: { value: new THREE.Vector2(0.5, 0.5) },
      uDropStrength: { value: 0.0 },
      uDropRadius: { value: 0.024 },
    },
    vertexShader: WATER_SIM_VERTEX_SHADER,
    fragmentShader: WATER_SIM_FRAGMENT_SHADER,
    depthTest: false,
    depthWrite: false,
  });

  simScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  return {
    targetA,
    targetB,
    scene: simScene,
    camera: simCamera,
    material,
    readFromA: true,
  };
}

function createCurvedWallMaterial(
  texture: THREE.Texture,
  isLeft: boolean,
  curvePower: number,
  fogDensity: number,
  planeAspect: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: texture },
      isLeft: { value: isLeft ? 1.0 : 0.0 },
      uCurvePower: { value: curvePower },
      uFlexBend: { value: 0.0 },
      uFocus: { value: 1.0 },
      uOpacity: { value: 1.0 },
      uReflectionOpacity: { value: 1.0 },
      uIsReflectionPass: { value: 0.0 },
      uPlaneAspect: { value: planeAspect },
      uMediaAspect: { value: 16.0 / 9.0 },
      uMediaTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
      fogColor: { value: new THREE.Color(STAGE_BG_HEX) },
      fogDensity: { value: fogDensity },
    },
    vertexShader: CURVED_WALL_VERTEX_SHADER,
    fragmentShader: CURVED_WALL_FRAGMENT_SHADER,
    transparent: true,
    side: THREE.DoubleSide,
  });
}

function createLiquidWaterMaterial(
  reflectionTexture: THREE.Texture,
  waterSimTexture: THREE.Texture,
  initialSheen: number,
  fogDensity: number,
): THREE.ShaderMaterial {
  const initialClickWaves = Array.from(
    { length: MAX_CLICK_WAVES },
    () => new THREE.Vector4(0, 0, -100, 0),
  );

  return new THREE.ShaderMaterial({
    uniforms: {
      tReflection: { value: reflectionTexture },
      tWaterSim: { value: waterSimTexture },
      uSimTexel: { value: new THREE.Vector2(1 / WATER_SIM_RESOLUTION, 1 / WATER_SIM_RESOLUTION) },
      uTextureMatrix: { value: new THREE.Matrix4() },
      uTime: { value: 0.0 },
      uWaveScale: { value: 1.0 },
      uSheen: { value: initialSheen },
      uIntroEase: { value: 0.0 },
      uClickWaves: { value: initialClickWaves },
      fogColor: { value: new THREE.Color(STAGE_BG_HEX) },
      fogDensity: { value: fogDensity },
    },
    vertexShader: LIQUID_WATER_VERTEX_SHADER,
    fragmentShader: LIQUID_WATER_FRAGMENT_SHADER,
  });
}

function createLowWaterMistMaterial(layerOffset: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0.0 },
      uScrollPhase: { value: 0.0 },
      uIntensity: { value: 0.065 },
      uLayerOffset: { value: layerOffset },
    },
    vertexShader: LOW_WATER_MIST_VERTEX_SHADER,
    fragmentShader: LOW_WATER_MIST_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// ---------------------------------------------------------------------------
// 6. Corridor Utilities, Video Streams, Builder & GPU Disposal
// ---------------------------------------------------------------------------

/** Wraps a value seamlessly into the half-open interval [min, max). */
export function wrapCoordinate(value: number, min: number, max: number): number {
  const range = max - min;
  return ((((value - min) % range) + range) % range) + min;
}

/** Anchors a wall plate cleanly above the dark waterline with curated height variation. */
export function computeWaterlineCenterY(plateHeight: number, plateScale: number): number {
  const { FLOOR_Y, WATERLINE_CLEARANCE_MIN, WATERLINE_CLEARANCE_MAX } = CORRIDOR_CONFIG;
  const clearance =
    WATERLINE_CLEARANCE_MIN + Math.random() * (WATERLINE_CLEARANCE_MAX - WATERLINE_CLEARANCE_MIN);
  return FLOOR_Y + clearance + plateHeight * plateScale * 0.5;
}

const IMAGE_URL_PATTERN = /\.(webp|png|jpe?g|avif)(\?.*)?$/i;

/** Mounts muted looping videos and static image textures, pairing each with its native aspect. */
export function setupVideoStreams(
  sources: string[],
  container: HTMLElement,
): {
  videoElements: (HTMLVideoElement | null)[];
  videoTextures: THREE.Texture[];
  videoAspects: number[];
  videoTexels: THREE.Vector2[];
} {
  const videoElements: (HTMLVideoElement | null)[] = [];
  const videoTextures: THREE.Texture[] = [];
  const videoAspects: number[] = [];
  const videoTexels: THREE.Vector2[] = [];
  const textureLoader = new THREE.TextureLoader();
  textureLoader.setCrossOrigin("anonymous");

  sources.forEach((src, index) => {
    videoAspects[index] = 16.0 / 9.0;
    const texel = new THREE.Vector2(1 / 1280, 1 / 720);
    videoTexels[index] = texel;

    if (IMAGE_URL_PATTERN.test(src)) {
      const texture = textureLoader.load(src, (loaded) => {
        const img = loaded.image as
          | { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number }
          | undefined;
        const w = img?.naturalWidth || img?.width || 0;
        const h = img?.naturalHeight || img?.height || 0;
        if (w > 0 && h > 0) {
          videoAspects[index] = w / h;
          texel.set(1 / w, 1 / h);
        }
      });
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.anisotropy = 4;

      videoElements.push(null);
      videoTextures.push(texture);
      return;
    }

    const video = document.createElement("video");
    video.src = src;
    video.crossOrigin = "anonymous";
    video.preload = "auto";
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.autoplay = true;

    video.addEventListener(
      "loadedmetadata",
      () => {
        if (video.videoWidth > 0 && video.videoHeight > 0) {
          videoAspects[index] = video.videoWidth / video.videoHeight;
          texel.set(1 / video.videoWidth, 1 / video.videoHeight);
        }
      },
      { once: true },
    );

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        const resumePlayback = () => {
          video.play().catch(() => {});
          container.removeEventListener("pointerdown", resumePlayback);
          container.removeEventListener("wheel", resumePlayback);
        };
        container.addEventListener("pointerdown", resumePlayback, { once: true, passive: true });
        container.addEventListener("wheel", resumePlayback, { once: true, passive: true });
      });
    }

    const texture = new THREE.VideoTexture(video);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;

    videoElements.push(video);
    videoTextures.push(texture);
  });

  return { videoElements, videoTextures, videoAspects, videoTexels };
}

/** Picks a video index that does not repeat any clip within 3 neighboring corridor columns. */
export function pickDistinctVideo(
  columnIndex: number,
  isLeft: boolean,
  columns: CorridorColumn[],
  totalColumns: number,
  totalVideos: number,
): number {
  const forbidden = new Set<number>();
  for (let offset = -3; offset <= 3; offset++) {
    if (offset === 0 && !isLeft && columns[columnIndex]) {
      forbidden.add(columns[columnIndex].leftVideoIndex);
    }
    const neighborIndex = (columnIndex + offset + totalColumns) % totalColumns;
    const neighbor = columns[neighborIndex];
    if (neighbor) {
      forbidden.add(neighbor.leftVideoIndex);
      forbidden.add(neighbor.rightVideoIndex);
    }
  }

  const available: number[] = [];
  for (let i = 0; i < totalVideos; i++) {
    if (!forbidden.has(i)) available.push(i);
  }

  const pool = available.length > 0 ? available : [Math.floor(Math.random() * totalVideos)];
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Assembles corridor wall columns, horizontal hero rail slots, liquid water plane, and low mist. */
export function buildCorridor(
  scene: THREE.Scene,
  videoTextures: THREE.Texture[],
  reflectionTexture: THREE.Texture,
  waterSimTexture: THREE.Texture,
  initialFlare: number,
  initialSheen: number,
): {
  columns: CorridorColumn[];
  corridorHitMeshes: THREE.Mesh[];
  heroRailSlots: HeroRailSlot[];
  heroRailPickMeshes: THREE.Mesh[];
  waterMesh: THREE.Mesh;
  waterMaterial: THREE.ShaderMaterial;
  mistMeshes: THREE.Mesh[];
  mistMaterials: THREE.ShaderMaterial[];
} {
  const columns: CorridorColumn[] = [];
  const corridorHitMeshes: THREE.Mesh[] = [];
  const { BASE_WALL_X, TOTAL_COLUMNS, Z_STEP, FRONT_WRAP, FLOOR_Y, FOG_DENSITY } = CORRIDOR_CONFIG;

  const totalDepth = TOTAL_COLUMNS * Z_STEP;
  const backWrap = FRONT_WRAP - totalDepth;
  const wrapRange = FRONT_WRAP - backWrap;

  const hitboxMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const totalVideos = videoTextures.length;

  // Share 1 PlaneGeometry per unique proportion (5 VBOs instead of 44) to cut GPU buffer switches
  const sharedWallGeometries = BASE_PROPORTIONS.map(
    (proportion) => new THREE.PlaneGeometry(proportion.width, proportion.height, 24, 1),
  );

  for (let columnIndex = 0; columnIndex < TOTAL_COLUMNS; columnIndex++) {
    const restingZ = -columnIndex * Z_STEP;
    const leftPropIndex = columnIndex % BASE_PROPORTIONS.length;
    const rightPropIndex = (columnIndex + 2) % BASE_PROPORTIONS.length;
    const leftProportion = BASE_PROPORTIONS[leftPropIndex];
    const rightProportion = BASE_PROPORTIONS[rightPropIndex];
    const leftAspect = leftProportion.width / leftProportion.height;
    const rightAspect = rightProportion.width / rightProportion.height;

    // Left wall plate and raycast hitbox
    const leftVideoIndex = pickDistinctVideo(
      columnIndex,
      true,
      columns,
      TOTAL_COLUMNS,
      totalVideos,
    );
    const leftGeometry = sharedWallGeometries[leftPropIndex];
    const leftMaterial = createCurvedWallMaterial(
      videoTextures[leftVideoIndex],
      true,
      initialFlare,
      FOG_DENSITY,
      leftAspect,
    );
    const leftMesh = new THREE.Mesh(leftGeometry, leftMaterial);
    leftMesh.rotation.y = Math.PI / 2;
    leftMesh.position.set(-BASE_WALL_X, 0, restingZ);
    scene.add(leftMesh);

    const leftHitbox = new THREE.Mesh(leftGeometry, hitboxMaterial);
    leftHitbox.userData = { columnIndex, isLeft: true };
    scene.add(leftHitbox);
    corridorHitMeshes.push(leftHitbox);

    // Right wall plate and raycast hitbox
    const rightVideoIndex = pickDistinctVideo(
      columnIndex,
      false,
      columns,
      TOTAL_COLUMNS,
      totalVideos,
    );
    const rightGeometry = sharedWallGeometries[rightPropIndex];
    const rightMaterial = createCurvedWallMaterial(
      videoTextures[rightVideoIndex],
      false,
      initialFlare,
      FOG_DENSITY,
      rightAspect,
    );
    const rightMesh = new THREE.Mesh(rightGeometry, rightMaterial);
    rightMesh.rotation.y = -Math.PI / 2;
    rightMesh.position.set(+BASE_WALL_X, 0, restingZ);
    scene.add(rightMesh);

    const rightHitbox = new THREE.Mesh(rightGeometry, hitboxMaterial);
    rightHitbox.userData = { columnIndex, isLeft: false };
    scene.add(rightHitbox);
    corridorHitMeshes.push(rightHitbox);

    const leftBaseScale = 0.94 + Math.random() * 0.14;
    const rightBaseScale = 0.94 + Math.random() * 0.14;
    const leftBaseY = computeWaterlineCenterY(leftProportion.height, leftBaseScale);
    const rightBaseY = computeWaterlineCenterY(rightProportion.height, rightBaseScale);
    const leftDepthOffset = (Math.random() - 0.5) * 0.14;
    const rightDepthOffset = (Math.random() - 0.5) * 0.14;

    leftMesh.scale.set(leftBaseScale, leftBaseScale, 1);
    leftHitbox.scale.set(leftBaseScale, leftBaseScale, 1);
    rightMesh.scale.set(rightBaseScale, rightBaseScale, 1);
    rightHitbox.scale.set(rightBaseScale, rightBaseScale, 1);

    columns[columnIndex] = {
      leftMesh,
      leftHitbox,
      rightMesh,
      rightHitbox,
      restingZ,
      leftVideoIndex,
      rightVideoIndex,
      leftWidth: leftProportion.width,
      rightWidth: rightProportion.width,
      leftHeight: leftProportion.height,
      rightHeight: rightProportion.height,
      leftBaseY,
      rightBaseY,
      leftDepthOffset,
      rightDepthOffset,
      leftBaseScale,
      rightBaseScale,
      leftFocus: 1.0,
      rightFocus: 1.0,
      leftHoverLift: 0.0,
      rightHoverLift: 0.0,
      leftBreachStage: 0,
      rightBreachStage: 0,
      lastWrapCount: Math.floor((restingZ - backWrap) / wrapRange),
    };
  }

  // Center-stage horizontal rail slots sharing 1 VBO geometry
  const heroRailSlots: HeroRailSlot[] = [];
  const heroRailPickMeshes: THREE.Mesh[] = [];
  const heroAspect = SELECT_RAIL_CONFIG.HERO_WIDTH / SELECT_RAIL_CONFIG.HERO_HEIGHT;
  const heroBaseY =
    FLOOR_Y + SELECT_RAIL_CONFIG.WATERLINE_CLEARANCE + SELECT_RAIL_CONFIG.HERO_HEIGHT * 0.5;

  const sharedHeroGeometry = new THREE.PlaneGeometry(
    SELECT_RAIL_CONFIG.HERO_WIDTH,
    SELECT_RAIL_CONFIG.HERO_HEIGHT,
    24,
    1,
  );

  for (let slotIndex = 0; slotIndex < SELECT_RAIL_CONFIG.SLOT_COUNT; slotIndex++) {
    const videoIndex = slotIndex % totalVideos;
    const heroMaterial = createCurvedWallMaterial(
      videoTextures[videoIndex],
      false,
      0.0,
      FOG_DENSITY * 0.85,
      heroAspect,
    );
    heroMaterial.uniforms.uOpacity.value = 0.0;

    const heroMesh = new THREE.Mesh(sharedHeroGeometry, heroMaterial);
    heroMesh.position.set(0, heroBaseY, SELECT_RAIL_CONFIG.HERO_Z);
    heroMesh.visible = false;
    heroMesh.userData = { isHeroRailSlot: true, slotIndex };
    scene.add(heroMesh);
    heroRailPickMeshes.push(heroMesh);

    heroRailSlots.push({
      mesh: heroMesh,
      material: heroMaterial,
      slotIndex,
      videoIndex,
      exitOrder: slotIndex,
      exitRippleStage: 0,
    });
  }

  // Continuous horizontal liquid water plane sampling the planar reflection FBO + wave sim
  const waterMaterial = createLiquidWaterMaterial(
    reflectionTexture,
    waterSimTexture,
    initialSheen,
    FOG_DENSITY,
  );
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(46, 110), waterMaterial);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, FLOOR_Y, -32.0);
  waterMesh.frustumCulled = false;
  scene.add(waterMesh);

  // Two minimal low-water mist veils skimming just above FLOOR_Y
  const mistGeometry = new THREE.PlaneGeometry(24, 46);
  const mistLayerHeights = [FLOOR_Y + 0.14, FLOOR_Y + 0.52];
  const mistMeshes: THREE.Mesh[] = [];
  const mistMaterials: THREE.ShaderMaterial[] = [];

  mistLayerHeights.forEach((layerY, idx) => {
    const mistMaterial = createLowWaterMistMaterial(idx * 1.0);
    const mistMesh = new THREE.Mesh(mistGeometry, mistMaterial);
    mistMesh.rotation.x = -Math.PI / 2;
    mistMesh.position.set(0, layerY, -21.0);
    mistMesh.renderOrder = 2;
    scene.add(mistMesh);
    mistMeshes.push(mistMesh);
    mistMaterials.push(mistMaterial);
  });

  return {
    columns,
    corridorHitMeshes,
    heroRailSlots,
    heroRailPickMeshes,
    waterMesh,
    waterMaterial,
    mistMeshes,
    mistMaterials,
  };
}

/** Disposes every video element, texture, render target, shared geometry, material, and GL context. */
export function disposeCorridor(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  reflectionTarget: THREE.WebGLRenderTarget,
  waterSim: WaterSimulation,
  videoElements: (HTMLVideoElement | null)[],
  videoTextures: THREE.Texture[],
  container: HTMLDivElement,
): void {
  videoElements.forEach((video) => {
    if (!video) return;
    video.pause();
    video.removeAttribute("src");
    video.load();
  });

  videoTextures.forEach((texture) => texture.dispose());
  reflectionTarget.dispose();
  waterSim.targetA.dispose();
  waterSim.targetB.dispose();

  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();

  const disposeObject = (object: THREE.Object3D) => {
    if ((object as THREE.Mesh).isMesh || (object as THREE.Points).isPoints) {
      const renderable = object as THREE.Mesh | THREE.Points;
      if (renderable.geometry && !disposedGeometries.has(renderable.geometry)) {
        disposedGeometries.add(renderable.geometry);
        renderable.geometry.dispose();
      }
      if (renderable.material) {
        const materials = Array.isArray(renderable.material)
          ? renderable.material
          : [renderable.material];
        materials.forEach((material) => {
          if (!disposedMaterials.has(material)) {
            disposedMaterials.add(material);
            material.dispose();
          }
        });
      }
    }
  };

  waterSim.scene.traverse(disposeObject);
  scene.traverse(disposeObject);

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
