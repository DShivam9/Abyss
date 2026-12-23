import {
  ASCII_GLYPH_RAMP,
  ATLAS_CELL_PX,
  ATLAS_COLS,
  FLUID_DYE_RES,
  FLUID_SIM_RES,
} from "./config";

/**
 * Renders a 32-character pure-symbol ASCII luminance ramp (sparse -> dense)
 * into a crisp horizontal WebGL atlas (2048x64px) with bold glyph stroke weight
 * so bright subjects, iris catchlights, and skies read clearly on the dark canvas.
 */
export function createAsciiRampAtlas(): HTMLCanvasElement {
  const atlas = document.createElement("canvas");
  atlas.width = ATLAS_COLS * ATLAS_CELL_PX;
  atlas.height = ATLAS_CELL_PX;

  const ctx = atlas.getContext("2d");
  if (!ctx) return atlas;

  ctx.clearRect(0, 0, atlas.width, atlas.height);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${Math.round(ATLAS_CELL_PX * 0.84)}px 'JetBrains Mono', ui-monospace, SFMono-Regular, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const count = Math.min(ATLAS_COLS, ASCII_GLYPH_RAMP.length);
  for (let i = 0; i < count; i++) {
    const ch = ASCII_GLYPH_RAMP[i];
    if (ch === " ") continue;
    const cx = i * ATLAS_CELL_PX + ATLAS_CELL_PX * 0.5;
    const cy = ATLAS_CELL_PX * 0.52;
    ctx.fillText(ch, cx, cy);
  }

  return atlas;
}

/** Precomputes exact 1:1 object-fit: cover UV scale factors on the CPU (zero per-fragment division). */
export function computeCoverScale(
  screenWidth: number,
  screenHeight: number,
  mediaWidth: number,
  mediaHeight: number,
  target: { set: (x: number, y: number) => void },
): void {
  const screenAspect = screenWidth / Math.max(screenHeight, 1);
  const mediaAspect = mediaWidth / Math.max(mediaHeight, 1);
  if (screenAspect > mediaAspect) {
    target.set(1, mediaAspect / screenAspect);
  } else {
    target.set(screenAspect / mediaAspect, 1);
  }
}

export const FULLSCREEN_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const FULLSCREEN_VERTEX_SHADER_GLSL3 = /* glsl */ `
  out vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const FLUID_SPLAT_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uTarget;
  uniform float uAspect;
  uniform vec2 uPoint;
  uniform vec2 uDir;
  uniform vec3 uColor;
  uniform float uRadius;

  void main() {
    vec2 p = vUv - uPoint;
    p.x *= uAspect;

    // Soft natural directional ribbon (~1.6:1 silk taper — neither round ball nor harsh needle)
    float dirLen = length(uDir);
    vec2 axis = dirLen > 0.001 ? (uDir / dirLen) : vec2(1.0, 0.0);
    vec2 perp = vec2(-axis.y, axis.x);
    float along = dot(p, axis) * 0.72;
    float across = dot(p, perp) * 1.18;
    float anisoDist2 = along * along + across * across;

    float splat = exp(-anisoDist2 / max(uRadius, 0.0001));
    vec3 base = texture2D(uTarget, vUv).xyz;
    gl_FragColor = vec4(base + splat * uColor, 1.0);
  }
`;

export const FLUID_CURL_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;

  void main() {
    float L = texture2D(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).y;
    float R = texture2D(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).y;
    float T = texture2D(uVelocity, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uVelocity, vUv - vec2(0.0, uTexelSize.y)).x;
    float vorticity = R - L - T + B;
    gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
  }
`;

export const FLUID_VORTICITY_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform vec2 uTexelSize;
  uniform float uCurlStrength;
  uniform float uDt;

  void main() {
    float L = texture2D(uCurl, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uCurl, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uCurl, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uCurl, vUv - vec2(0.0, uTexelSize.y)).x;
    float C = texture2D(uCurl, vUv).x;

    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 0.0001;
    force *= uCurlStrength * C;
    force.y *= -1.0;

    vec2 vel = texture2D(uVelocity, vUv).xy;
    vel += force * uDt;
    vel = clamp(vel, -10.0, 10.0);
    gl_FragColor = vec4(vel, 0.0, 1.0);
  }
`;

export const FLUID_DIVERGENCE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;

  void main() {
    float L = texture2D(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uVelocity, vUv + vec2(0.0, uTexelSize.y)).y;
    float B = texture2D(uVelocity, vUv - vec2(0.0, uTexelSize.y)).y;

    if (vUv.x - uTexelSize.x < 0.0) L = 0.0;
    if (vUv.x + uTexelSize.x > 1.0) R = 0.0;
    if (vUv.y + uTexelSize.y > 1.0) T = 0.0;
    if (vUv.y - uTexelSize.y < 0.0) B = 0.0;

    float div = 0.5 * (R - L + T - B);
    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
  }
`;

export const FLUID_PRESSURE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;
  uniform vec2 uTexelSize;

  void main() {
    float L = texture2D(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    float div = texture2D(uDivergence, vUv).x;
    float pressure = (L + R + B + T - div) * 0.25;
    gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
  }
`;

export const FLUID_GRADIENT_SUBTRACT_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uPressure;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;

  void main() {
    float L = texture2D(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    vec2 vel = texture2D(uVelocity, vUv).xy;
    vel -= vec2(R - L, T - B);
    gl_FragColor = vec4(vel, 0.0, 1.0);
  }
`;

export const FLUID_ADVECT_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform float uDt;
  uniform float uDissipation;

  void main() {
    vec2 vel = texture2D(uVelocity, vUv).xy;
    vec2 coord = vUv - uDt * vel * 0.45;
    vec4 result = texture2D(uSource, clamp(coord, 0.001, 0.999));
    gl_FragColor = result * uDissipation;
  }
`;

/**
 * Pass 1 (WebGL2 MRT Cell Pass): runs at exact ASCII grid resolution (e.g. 192x108 = ~20K cells
 * instead of 8.3M 4K pixels — ~400x fewer texture fetches and ALU ops with bit-identical visuals).
 */
export const ASCII_CELL_FRAGMENT_SHADER_GLSL3 = /* glsl */ `
  precision highp float;
  in vec2 vUv;

  layout(location = 0) out vec4 outFgGlyph;
  layout(location = 1) out vec4 outBgPresence;
  layout(location = 2) out vec4 outMotion;

  uniform sampler2D uVideoMedia;
  uniform sampler2D uImageMedia;
  uniform sampler2D uFluidVel;
  uniform sampler2D uFluidDye;
  uniform vec2 uResolution;
  uniform vec2 uCellCount;
  uniform vec2 uVideoCoverScale;
  uniform vec2 uImageCoverScale;
  uniform float uMediaMix;
  uniform float uGlyphCount;
  uniform float uTime;
  uniform float uWakeIntensity;
  uniform float uFluidActive;
  uniform float uReveal;
  uniform vec2 uPointerUv;
  uniform float uPointerHover;
  uniform float uEyeOpen;

  float cellHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  vec2 cellHash2(vec2 p) {
    return vec2(
      fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123),
      fract(sin(dot(p, vec2(269.5, 183.3))) * 43758.5453123)
    );
  }

  // Calm environmental ASCII dust specks floating strictly in dark ambient air (never on bright skin):
  // Pure linear drift (zero bouncy sine oscillation), tiny dot glyphs (.,:), whisper-light air breeze from pointer
  vec2 evaluateAsciiParticles(
    vec2 cellCenterUv,
    vec2 cellCount,
    vec2 fluidVel,
    float centerDist,
    float mediaLum,
    float t
  ) {
    // Confine strictly to dark outer ambient air around the subject (zero dots on lit skin/iris)
    float airMask = smoothstep(0.28, 0.58, centerDist) * (1.0 - smoothstep(0.10, 0.28, mediaLum));
    if (airMask <= 0.001) return vec2(0.0);

    float totalWeight = 0.0;
    float depthTier = 0.0;

    // Far air plane: faintest slow dust specks
    vec2 uvFar = cellCenterUv - fluidVel * 0.002 + vec2(-t * 0.0035, -t * 0.005);
    vec2 gridFar = uvFar * vec2(14.0, 9.0);
    vec2 tileFar = floor(gridFar);
    vec2 fFar = fract(gridFar);
    vec2 rndFar = cellHash2(tileFar + 19.3);
    if (rndFar.x > 0.74) {
      vec2 posFar = vec2(0.2 + 0.6 * rndFar.x, 0.2 + 0.6 * rndFar.y);
      float dFar = length((fFar - posFar) * vec2(cellCount.x / 14.0, cellCount.y / 9.0));
      float wFar = smoothstep(0.75, 0.0, dFar) * 0.45;
      if (wFar > totalWeight) {
        totalWeight = wFar;
        depthTier = 0.2;
      }
    }

    // Mid air plane: quiet drifting ambient dot specks
    vec2 uvMid = cellCenterUv - fluidVel * 0.005 + vec2(t * 0.0025, -t * 0.009);
    vec2 gridMid = uvMid * vec2(9.5, 6.0);
    vec2 tileMid = floor(gridMid);
    vec2 fMid = fract(gridMid);
    vec2 rndMid = cellHash2(tileMid + 53.1);
    if (rndMid.y > 0.72) {
      vec2 posMid = vec2(0.2 + 0.6 * rndMid.x, 0.2 + 0.6 * rndMid.y);
      float dMid = length((fMid - posMid) * vec2(cellCount.x / 9.5, cellCount.y / 6.0));
      float wMid = smoothstep(0.85, 0.0, dMid) * 0.68;
      if (wMid > totalWeight) {
        totalWeight = wMid;
        depthTier = 0.55;
      }
    }

    // Near air plane: crisp small dot specks with whisper-gentle breeze response
    vec2 uvNear = cellCenterUv - fluidVel * 0.009 + vec2(-t * 0.004, -t * 0.013);
    vec2 gridNear = uvNear * vec2(6.5, 4.2);
    vec2 tileNear = floor(gridNear);
    vec2 fNear = fract(gridNear);
    vec2 rndNear = cellHash2(tileNear + 97.7);
    if (rndNear.x > 0.78) {
      vec2 posNear = vec2(0.2 + 0.6 * rndNear.x, 0.2 + 0.6 * rndNear.y);
      float dNear = length((fNear - posNear) * vec2(cellCount.x / 6.5, cellCount.y / 4.2));
      float wNear = smoothstep(0.92, 0.0, dNear) * 0.85;
      if (wNear > totalWeight) {
        totalWeight = wNear;
        depthTier = 0.9;
      }
    }

    return vec2(totalWeight * airMask, depthTier);
  }

  // Smooth 6-tone cinema iris spectrum driven by cursor angle around the eye
  vec3 sampleIrisSpectrum(float angleNorm) {
    float t = fract(angleNorm) * 6.0;
    vec3 c0 = vec3(0.24, 0.62, 0.96); // Sapphire blue
    vec3 c1 = vec3(0.18, 0.84, 0.86); // Glacial cyan
    vec3 c2 = vec3(0.24, 0.82, 0.54); // Emerald jade
    vec3 c3 = vec3(0.94, 0.68, 0.26); // Warm amber gold
    vec3 c4 = vec3(0.90, 0.34, 0.46); // Rose crimson
    vec3 c5 = vec3(0.58, 0.40, 0.94); // Violet indigo
    if (t < 1.0) return mix(c0, c1, t);
    if (t < 2.0) return mix(c1, c2, t - 1.0);
    if (t < 3.0) return mix(c2, c3, t - 2.0);
    if (t < 4.0) return mix(c3, c4, t - 3.0);
    if (t < 5.0) return mix(c4, c5, t - 4.0);
    return mix(c5, c0, t - 5.0);
  }

  vec3 gradeMediaColor(vec3 col) {
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    float maxC = max(col.r, max(col.g, col.b));
    float minC = min(col.r, min(col.g, col.b));
    float sat = (maxC - minC) / max(maxC, 0.001);

    float warmMask = smoothstep(0.06, 0.24, min(col.r, col.g) - col.b)
      * smoothstep(0.20, 0.45, sat)
      * (1.0 - smoothstep(0.62, 0.85, lum));

    vec3 greenGrass = vec3(
      col.r * 0.56,
      min(1.0, max(col.g, col.r) * 1.18 + 0.08),
      col.b * 0.72 + 0.04
    );
    vec3 graded = mix(col, greenGrass, warmMask);

    float skyMask = smoothstep(0.03, 0.14, col.b - col.r) * smoothstep(0.22, 0.65, lum);
    graded = mix(graded, vec3(graded.r * 0.92, graded.g * 1.02, min(1.0, graded.b * 1.12)), skyMask * 0.65);

    graded = pow(max(graded, vec3(0.0)), vec3(0.84)) * 1.06;
    return clamp(graded, 0.0, 1.0);
  }

  void main() {
    vec2 cellId = floor(vUv * uCellCount);
    vec2 cellCenterUv = (cellId + 0.5) / uCellCount;

    float h = cellHash(cellId);

    // Almond / eyelid-shaped aperture reveal synced directly to the eye opening
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = cellCenterUv - 0.5;
    vec2 centered = p * vec2(min(aspect, 1.65), 1.0);
    float centerDist = length(centered);

    vec2 almondVec = vec2(p.x * 0.72 * min(aspect, 1.55), p.y * (1.28 + abs(p.x) * 0.95));
    float organicEdge = sin(p.x * 7.5 + p.y * 5.0) * 0.022 + (h - 0.5) * 0.035;
    float almondDist = length(almondVec) + organicEdge;

    float masterIn = smoothstep(0.0, 0.10, uReveal);
    float act1Awaken = smoothstep(0.0, 0.26, uReveal) * smoothstep(0.32, 0.0, almondDist) * masterIn;
    float apertureFront = mix(-0.14, 1.18, uReveal);
    float cellReveal = smoothstep(almondDist - 0.24, almondDist + 0.08, apertureFront) * masterIn;

    float edgeBreath = smoothstep(0.16, 0.0, abs(apertureFront - almondDist))
      * masterIn
      * (1.0 - smoothstep(0.84, 1.0, uReveal));

    // Warp-coherent guard: skip all 10 fluid texture fetches completely when fluid is settled
    vec2 velSmooth = vec2(0.0);
    float fluidEnergy = 0.0;
    if (uFluidActive > 0.001) {
      vec2 dyeOff = 1.5 / vec2(${FLUID_DYE_RES.toFixed(1)});
      vec2 velOff = 1.5 / vec2(${FLUID_SIM_RES.toFixed(1)});
      velSmooth =
        texture(uFluidVel, cellCenterUv).xy * 0.4 +
        (texture(uFluidVel, clamp(cellCenterUv + vec2(velOff.x, 0.0), 0.001, 0.999)).xy +
          texture(uFluidVel, clamp(cellCenterUv - vec2(velOff.x, 0.0), 0.001, 0.999)).xy +
          texture(uFluidVel, clamp(cellCenterUv + vec2(0.0, velOff.y), 0.001, 0.999)).xy +
          texture(uFluidVel, clamp(cellCenterUv - vec2(0.0, velOff.y), 0.001, 0.999)).xy) * 0.15;
      float dyeSmooth =
        texture(uFluidDye, cellCenterUv).r * 0.4 +
        (texture(uFluidDye, clamp(cellCenterUv + vec2(dyeOff.x, 0.0), 0.001, 0.999)).r +
          texture(uFluidDye, clamp(cellCenterUv - vec2(dyeOff.x, 0.0), 0.001, 0.999)).r +
          texture(uFluidDye, clamp(cellCenterUv + vec2(0.0, dyeOff.y), 0.001, 0.999)).r +
          texture(uFluidDye, clamp(cellCenterUv - vec2(0.0, dyeOff.y), 0.001, 0.999)).r) * 0.15;
      fluidEnergy = clamp(dyeSmooth * uWakeIntensity * uFluidActive, 0.0, 1.0);
      velSmooth *= uFluidActive;
    }

    // Sample video & image at precomputed cover scales and cross-dissolve smoothly via uMediaMix
    vec2 texel = 0.5 / uCellCount;
    vec3 videoRaw = vec3(0.0);
    vec3 imageRaw = vec3(0.0);

    if (uMediaMix < 0.999) {
      vec2 vUvMedia = clamp((cellCenterUv - 0.5) * uVideoCoverScale + 0.5, 0.001, 0.999);
      videoRaw = texture(uVideoMedia, vUvMedia).rgb * 0.6
        + (texture(uVideoMedia, clamp(vUvMedia + vec2(texel.x, 0.0), 0.001, 0.999)).rgb
          + texture(uVideoMedia, clamp(vUvMedia - vec2(texel.x, 0.0), 0.001, 0.999)).rgb
          + texture(uVideoMedia, clamp(vUvMedia + vec2(0.0, texel.y), 0.001, 0.999)).rgb
          + texture(uVideoMedia, clamp(vUvMedia - vec2(0.0, texel.y), 0.001, 0.999)).rgb) * 0.1;
    }

    if (uMediaMix > 0.001) {
      vec2 iUvMedia = clamp((cellCenterUv - 0.5) * uImageCoverScale + 0.5, 0.001, 0.999);
      imageRaw = texture(uImageMedia, iUvMedia).rgb * 0.6
        + (texture(uImageMedia, clamp(iUvMedia + vec2(texel.x, 0.0), 0.001, 0.999)).rgb
          + texture(uImageMedia, clamp(iUvMedia - vec2(texel.x, 0.0), 0.001, 0.999)).rgb
          + texture(uImageMedia, clamp(iUvMedia + vec2(0.0, texel.y), 0.001, 0.999)).rgb
          + texture(uImageMedia, clamp(iUvMedia - vec2(0.0, texel.y), 0.001, 0.999)).rgb) * 0.1;
    }

    float dissolveWave = cellCenterUv.x * 0.22 + (h - 0.5) * 0.18;
    float cellMix = smoothstep(dissolveWave - 0.12, dissolveWave + 0.24, mix(-0.21, 0.55, uMediaMix));
    vec3 mediaRaw = mix(videoRaw, imageRaw, cellMix);

    float vignette = mix(0.66, 1.0, smoothstep(0.98, 0.30, centerDist));
    float breath = 1.0 + sin(uTime * 1.15) * 0.022;
    vec3 graded = gradeMediaColor(mediaRaw) * vignette * breath;

    float lum = dot(mediaRaw, vec3(0.299, 0.587, 0.114));

    // Cursor-reactive 360° iris & sclera color strictly when eyelid is open (uEyeOpen)
    float videoWeight = (1.0 - cellMix) * uEyeOpen;
    if (videoWeight > 0.01) {
      // Exact dead-center of black pupil in eye-loop.mp4 (WebGL UV 0.498, 0.504)
      vec2 pupilScreenUv = (vec2(0.498, 0.504) - 0.5) / max(uVideoCoverScale, vec2(0.01)) + 0.5;
      vec2 irisOffset = (cellCenterUv - pupilScreenUv) * vec2(aspect, 1.0);
      float irisRadius = length(irisOffset);

      // Tight iris ring: excludes pitch-black central pupil and eyelid skin
      float irisZone = smoothstep(0.23, 0.115, irisRadius) * smoothstep(0.055, 0.095, irisRadius);
      float irisLumMask = smoothstep(0.10, 0.24, lum) * (1.0 - smoothstep(0.56, 0.76, lum));
      float irisMask = irisZone * irisLumMask * videoWeight;

      // Subtle sclera highlight around the iris
      float eyeballZone = smoothstep(0.42, 0.17, length((cellCenterUv - pupilScreenUv) * vec2(aspect * 0.65, 1.45)));
      float scleraMask = eyeballZone * smoothstep(0.46, 0.72, lum) * (1.0 - irisZone * 0.75) * videoWeight;

      // Full 360° orbital spectrum around the eye + radial distance depth
      vec2 ptrVec = (uPointerUv - pupilScreenUv) * vec2(aspect, 1.0);
      float ptrAngle = atan(ptrVec.y, ptrVec.x) / 6.2831853 + 0.5;
      vec3 targetHue = sampleIrisSpectrum(ptrAngle);
      vec3 secondaryHue = sampleIrisSpectrum(ptrAngle + 0.16);

      float glintAlign = max(0.0, dot(normalize(irisOffset + 0.0001), normalize(ptrVec + 0.0001)));
      float irisGlint = pow(glintAlign, 2.0) * uPointerHover * 0.34;
      vec3 blendedHue = mix(targetHue, secondaryHue, smoothstep(0.08, 0.22, irisRadius));

      vec3 coloredIris = graded * mix(vec3(0.58, 0.80, 0.98), blendedHue * 1.38, 0.45 + uPointerHover * 0.55)
        + blendedHue * (0.14 + irisGlint) * lum;
      vec3 tintedSclera = graded * mix(vec3(0.95, 0.98, 1.02), mix(vec3(0.94), blendedHue * 0.35 + vec3(0.75), uPointerHover * 0.45), 0.75);

      graded = mix(graded, tintedSclera, scleraMask * 0.55);
      graded = mix(graded, coloredIris, irisMask * 0.88);
    }

    vec2 particle = cellReveal > 0.001
      ? evaluateAsciiParticles(cellCenterUv, uCellCount, velSmooth, centerDist, lum, uTime)
      : vec2(0.0);
    float mote = particle.x * cellReveal;
    float moteDepth = particle.y;

    float smoothWake = smoothstep(0.04, 0.90, fluidEnergy);
    float wakeDelta = mix(0.26, -0.20, smoothstep(0.55, 0.85, lum));
    float targetDensity = clamp(0.08 + pow(lum, 0.88) * 0.82 + smoothWake * wakeDelta, 0.05, 0.99);

    float presence = max(cellReveal, act1Awaken * 0.32);
    float density = mix(0.06, targetDensity, cellReveal) + edgeBreath * 0.06;
    float glyphFloat = density * (uGlyphCount - 1.0) + (h - 0.5) * 2.0 * presence;

    // Small delicate dot specks only ('.', ',', ':') for environmental dust
    float moteGlyph = mix(1.0, 3.0, moteDepth);
    float finalGlyphFloat = mix(glyphFloat, moteGlyph, smoothstep(0.20, 0.72, mote));

    float glyphIndex = clamp(floor(finalGlyphFloat + 0.5), 1.0, uGlyphCount - 1.0);
    vec2 glyphNudge = clamp(velSmooth * 0.13 * uWakeIntensity, vec2(-0.15), vec2(0.15)) * smoothWake;
    float glyphScale = 1.0 + smoothWake * 0.10;

    vec3 particleColor = mix(vec3(0.45, 0.50, 0.56), vec3(0.86, 0.90, 0.95), moteDepth);
    vec3 inkColor = graded * (1.0 + smoothWake * 0.14);
    vec3 fg = mix(inkColor, particleColor, mote * 0.72) + vec3(0.045, 0.052, 0.060) * edgeBreath;
    vec3 bg = vec3(0.014, 0.016, 0.018) + graded * 0.15 * cellReveal;

    // Normalize MRT outputs to [0, 1] so UnsignedByteType fallback behaves identically to HalfFloatType
    outFgGlyph = vec4(fg, (glyphIndex + 0.5) / uGlyphCount);
    outBgPresence = vec4(bg, presence);
    outMotion = vec4(glyphNudge * 0.5 + 0.5, glyphScale * 0.5, 0.0);
  }
`;

/**
 * Pass 2 (Full-Resolution Glyph Composite): ultra-lightweight screen pass (4 cached texture fetches,
 * ~10 ALU ops) that draws razor-sharp DPR 2 glyphs using the precomputed Cell-Grid MRT.
 */
export const ASCII_COMPOSITE_FRAGMENT_SHADER_GLSL3 = /* glsl */ `
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;

  uniform sampler2D uCellFgGlyph;
  uniform sampler2D uCellBgPresence;
  uniform sampler2D uCellMotion;
  uniform sampler2D uAtlas;
  uniform vec2 uCellCount;
  uniform float uGlyphCount;

  void main() {
    vec2 gridUv = vUv * uCellCount;
    vec2 cellCenterUv = (floor(gridUv) + 0.5) / uCellCount;
    vec2 localCellUv = fract(gridUv);

    vec4 fgGlyph = texture(uCellFgGlyph, cellCenterUv);
    vec4 bgPresence = texture(uCellBgPresence, cellCenterUv);
    vec4 motion = texture(uCellMotion, cellCenterUv);

    float glyphIndex = floor(fgGlyph.a * uGlyphCount);
    vec2 glyphNudge = motion.xy * 2.0 - 1.0;
    float glyphScale = max(motion.z * 2.0, 0.5);

    vec2 cellSampleUv = (localCellUv - 0.5 - glyphNudge) / glyphScale + 0.5;
    float inGlyphCell =
      step(0.0, cellSampleUv.x) * step(cellSampleUv.x, 1.0) *
      step(0.0, cellSampleUv.y) * step(cellSampleUv.y, 1.0);

    vec2 atlasUv = vec2(
      (glyphIndex + clamp(cellSampleUv.x, 0.0, 1.0)) / uGlyphCount,
      clamp(cellSampleUv.y, 0.0, 1.0)
    );
    float glyphMask = texture(uAtlas, atlasUv).a * inGlyphCell * bgPresence.a;

    fragColor = vec4(mix(bgPresence.rgb, fgGlyph.rgb, glyphMask), 1.0);
  }
`;
