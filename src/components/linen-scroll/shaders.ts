/**
 * GLSL Shaders for Directional Press Curve + Majestic Velvet Banner Idle + Compression-Buckle Cloth
 */

export const LINEN_VERTEX_SHADER = /* glsl */ `
  uniform sampler2D uClothMap;
  uniform float uClothEncoded;
  uniform vec2 uViewport;
  uniform vec2 uPlaneSize;
  uniform float uCurvature;
  uniform float uClothIntensity;
  uniform float uMomentumFlex;
  uniform float uVelocity;
  uniform float uExhaleLag;
  uniform float uDriftDir;
  uniform float uIdleTime;
  uniform float uIdleBlend;
  uniform float uReveal;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vRidgeHeight;
  varying float vBendDepth;

  const float PI = 3.14159265;
  const float CAMERA_Z = 960.0;

  vec4 sampleClothField(vec2 uv) {
    vec4 raw = texture2D(uClothMap, clamp(uv, 0.0, 1.0));
    if (uClothEncoded > 0.5) {
      return vec4(raw.rg * 2.0 - 1.0, raw.b, raw.a);
    }
    return raw;
  }

  vec3 deformPaperPoint(
    vec2 localUv,
    float normalReliefBoost,
    out float outRidgeHeight,
    out float outBendDepth
  ) {
    float x = (localUv.x - 0.5) * uPlaneSize.x;
    float y = (localUv.y - 0.5) * uPlaneSize.y;

    vec4 baseWorld4 = modelMatrix * vec4(x, y, 0.0, 1.0);
    float halfH = max(uViewport.y * 0.5, 1.0);
    float halfW = max(uViewport.x * 0.5, 1.0);
    float screenY = baseWorld4.y / halfH;
    float screenX = baseWorld4.x / halfW;

    float rollRadius = uViewport.y * 0.46;

    float dx = 0.0;
    float dy = 0.0;
    float dz = 0.0;

    // 1. Per-plate directional cylindrical curve (-45 deg, +45 deg, or 0 deg vertical)
    vec2 rollAxis = normalize(vec2(-uDriftDir * 0.85, 1.0));
    float diagScreen = dot(vec2(screenX, screenY), rollAxis);

    float enterT = smoothstep(-0.28, -1.04, diagScreen);
    float enterAngle = enterT * enterT * uCurvature * 1.24;

    float exitT = smoothstep(0.30, 1.04, diagScreen);
    float exitAngle = exitT * exitT * uCurvature * 0.94;

    dz -= sin(enterAngle) * rollRadius * 0.72;
    dx += (1.0 - cos(enterAngle)) * rollRadius * 0.28 * rollAxis.x;
    dy += (1.0 - cos(enterAngle)) * rollRadius * 0.28 * rollAxis.y;

    dz -= sin(exitAngle) * rollRadius * 0.66;
    dx -= (1.0 - cos(exitAngle)) * rollRadius * 0.26 * rollAxis.x;
    dy -= (1.0 - cos(exitAngle)) * rollRadius * 0.26 * rollAxis.y;

    // 2. Directional weighted paper momentum belly + exhale settle + curved glide-in arch
    float axisUv = clamp(dot(localUv - 0.5, rollAxis) + 0.5, 0.0, 1.0);
    float clampedVel = clamp(uVelocity, -1.8, 1.8);
    float clampedExhale = clamp(uExhaleLag, -1.4, 1.4);
    float belly = sin(axisUv * PI) * (clampedVel * 96.0 + clampedExhale * 72.0) * uMomentumFlex;
    float trailingLag = (axisUv - 0.5) * (clampedVel * 48.0 - clampedExhale * 40.0) * uMomentumFlex;

    float loadRem = 1.0 - uReveal;
    float loadArch = loadRem * loadRem * (0.55 + uCurvature * 0.85) * (0.45 + 0.55 * (1.0 - axisUv));
    dz -= sin(loadArch) * rollRadius * 0.55;
    dx += (1.0 - cos(loadArch)) * rollRadius * 0.22 * rollAxis.x;
    dy += (1.0 - cos(loadArch)) * rollRadius * 0.22 * rollAxis.y;
    float loadBelly = sin(axisUv * PI) * sin(uReveal * PI) * 44.0 * (1.0 - uReveal * 0.4);

    dz += belly - trailingLag + loadBelly;

    outBendDepth = clamp(-dz / 240.0, 0.0, 1.0);

    // 3. Smooth unpinned velvety idle wave — balanced poise, zero flagpole flapping
    float idleScale = uClothIntensity * uIdleBlend;
    float gust = 0.86 + 0.18 * sin(uIdleTime * 0.45);
    float wavePhase = localUv.x * 3.4 + localUv.y * 2.1 - uIdleTime * 1.05;
    float primarySwell = sin(wavePhase) * 0.82;
    float silkHarmonic = sin(wavePhase * 1.65 - localUv.y * 0.8 - 0.3) * 0.18;
    float idleWaveZ = (primarySwell + silkHarmonic) * 38.0 * gust * idleScale;
    float idleSwayY = sin(wavePhase - 0.5) * 4.5 * gust * idleScale;
    float idleSwayX = cos(wavePhase - 0.3) * 2.5 * gust * idleScale;

    // 4. Horizontal push/pull -> compression-buckled tabletop folds (zero Z-stamp, zero box edges)
    vec4 cloth = sampleClothField(localUv);
    float pullX = cloth.r * 28.0 * uClothIntensity;
    float pullY = cloth.g * 28.0 * uClothIntensity;
    float buckleZ = max(cloth.b, 0.0) * 46.0 * uClothIntensity;

    float surfaceZ = (idleWaveZ + buckleZ) * normalReliefBoost;

    // Compensate perspective magnification so +Z folds & banner waves NEVER expand/inflate the image
    float perspComp = 1.0 - (surfaceZ / CAMERA_Z) * 0.92;
    float compX = x * perspComp;
    float compY = y * perspComp;

    dx += idleSwayX + pullX;
    dy += idleSwayY + pullY;
    dz += surfaceZ;

    outRidgeHeight = clamp((abs(idleWaveZ) * 0.55 + buckleZ) / 56.0, 0.0, 1.4);

    return vec3(compX + dx, compY + dy, dz);
  }

  void main() {
    vUv = uv;

    float ridgeHeight = 0.0;
    float bendDepth = 0.0;
    vec3 displaced = deformPaperPoint(uv, 1.0, ridgeHeight, bendDepth);

    // Exaggerate surface relief slightly for analytical normal pass so non-expanding folds gleam cleanly
    float eps = 0.015;
    float dR = 0.0;
    float dB = 0.0;
    vec3 p0 = deformPaperPoint(uv, 2.2, dR, dB);
    vec3 sampleX = deformPaperPoint(uv + vec2(eps, 0.0), 2.2, dR, dB);
    vec3 sampleY = deformPaperPoint(uv + vec2(0.0, eps), 2.2, dR, dB);
    vec3 localNormal = normalize(cross(sampleX - p0, sampleY - p0));

    vNormal = normalize(mat3(modelMatrix) * localNormal);
    vRidgeHeight = ridgeHeight;
    vBendDepth = bendDepth;

    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(displaced, 1.0);
  }
`;

export const LINEN_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uOpacity;
  uniform vec2 uPlaneSize;
  uniform float uCenterProgress;
  uniform float uReveal;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vRidgeHeight;
  varying float vBendDepth;

  void main() {
    // Optical inner-frame settle (1.08x -> 1.0x during curved glide-in + subtle scroll counter-zoom)
    float distFromCenter = clamp(abs(uCenterProgress), 0.0, 1.2);
    float scrollZoom = 1.0 + distFromCenter * distFromCenter * 0.065;
    float loadZoom = 1.0 + (1.0 - uReveal) * 0.08;
    vec2 opticalUv = (vUv - 0.5) / (scrollZoom * loadZoom) + 0.5;
    opticalUv.y = clamp(opticalUv.y - clamp(uCenterProgress, -1.0, 1.0) * 0.025, 0.0, 1.0);

    vec4 texColor = texture2D(uTexture, opticalUv);
    float finalAlpha = texColor.a * uOpacity;
    if (finalAlpha <= 0.004) {
      discard;
    }

    vec3 N = normalize(vNormal);

    // Dual-light studio rig: warm key upper-left + cool rim fill lower-right
    vec3 keyDir = normalize(vec3(-0.44, 0.56, 0.702));
    vec3 fillDir = normalize(vec3(0.46, -0.34, 0.82));

    float keyDelta = dot(N, keyDir) - 0.702;
    float fillDelta = dot(N, fillDir) - 0.82;

    float keyHighlight = max(keyDelta, 0.0) * 0.56;
    float foldShadow = max(-keyDelta, 0.0) * 0.72 + vBendDepth * 0.16;
    float rimFill = max(fillDelta, 0.0) * 0.18;

    // Broad velvet grazing luster sweeping along banner waves and compression folds
    float velvetSheen = pow(1.0 - clamp(N.z, 0.0, 1.0), 1.45) * (0.26 + vRidgeHeight * 0.34);

    vec3 shaded = texColor.rgb * (1.0 - foldShadow);
    shaded += vec3(1.0, 0.98, 0.94) * (keyHighlight * 0.46 + velvetSheen * 0.42);
    shaded += vec3(0.88, 0.92, 0.98) * rimFill * 0.30;

    // Crisp 1px inner hairline so pale prints separate cleanly from warm paper
    vec2 pxFromEdge = min(vUv, 1.0 - vUv) * uPlaneSize;
    float borderMask = 1.0 - smoothstep(0.5, 1.35, min(pxFromEdge.x, pxFromEdge.y));
    shaded = mix(shaded, vec3(0.08, 0.075, 0.068), borderMask * 0.14);

    gl_FragColor = vec4(shaded, finalAlpha);
  }
`;
