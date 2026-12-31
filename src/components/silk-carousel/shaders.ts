/**
 * GLSL Shaders for Tilted 3D Circular Cloth Orbit (Double-Sided Same Image + Back-Arc Haze)
 */

export const SILK_PLATE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying float vElevation;
  varying float vWorldZ;

  void main() {
    vUv = uv;
    vElevation = position.z;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldZ = worldPosition.z;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const SILK_PLATE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform vec2 uUvScale;
  uniform vec2 uUvOffset;
  uniform vec3 uAtmosphereColor;
  uniform float uWeaveSheen;
  uniform float uOpacity;
  uniform float uDim;
  uniform float uIsFolio;
  uniform float uCardShape;
  uniform vec3 uFolioBg;
  uniform vec3 uFolioAccent;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying float vElevation;
  varying float vWorldZ;

  const vec3 KEY_LIGHT = normalize(vec3(0.48, 0.56, 0.67));
  const vec3 FILL_LIGHT = normalize(vec3(-0.46, -0.32, 0.83));
  const float WRAP = 0.28;
  const float AMBIENT_FILL = 0.36;

  float sdBox2D(vec2 p, vec2 b) {
    vec2 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  }

  float sdRoundBox2D(vec2 p, vec2 b, float r) {
    return sdBox2D(p, b - vec2(r)) - r;
  }

  // 12 disciplined architectural corner signatures (100% straight reading margins, zero text clipping)
  float sdFolioSilhouette(vec2 uv, int shape) {
    vec2 b = vec2(0.4375, 0.5);
    vec2 p = (uv - 0.5) * vec2(0.875, 1.0);

    if (shape == 0) {
      // 0: Pure razor-sharp 90-deg gallery monolith
      return sdBox2D(p, b);
    }
    if (shape == 1) {
      // 1: Delicate 4-corner concave ticket notches
      float dBox = sdBox2D(p, b);
      float dBite = 0.042 - length(abs(p) - b);
      return max(dBox, dBite);
    }
    if (shape == 2) {
      // 2: Refined uniform 4-corner soft radius
      return sdRoundBox2D(p, b, 0.042);
    }
    if (shape == 3) {
      // 3: Opposing soft top-left & bottom-right curves, sharp opposite corners
      bool rounded = (p.x < 0.0 && p.y > 0.0) || (p.x > 0.0 && p.y < 0.0);
      return sdRoundBox2D(p, b, rounded ? 0.072 : 0.006);
    }
    if (shape == 4) {
      // 4: Soft top shoulders, razor-sharp flat base
      float r = p.y > 0.0 ? 0.068 : 0.006;
      return sdRoundBox2D(p, b, r);
    }
    if (shape == 5) {
      // 5: Single crisp top-right 45-deg architectural chamfer
      float dBox = sdBox2D(p, b);
      float chamfer = ((p.x + p.y) - (b.x + b.y - 0.062)) * 0.70710678;
      return max(dBox, chamfer);
    }
    if (shape == 6) {
      // 6: Opposing top-right & bottom-left 45-deg micro-chamfers
      float dBox = sdBox2D(p, b);
      float chamfer = (abs(p.x + p.y) - (b.x + b.y - 0.052)) * 0.70710678;
      return max(dBox, chamfer);
    }
    if (shape == 7) {
      // 7: Single sweeping bottom-right curve, 3 razor-sharp corners
      bool br = (p.x > 0.0 && p.y < 0.0);
      return sdRoundBox2D(p, b, br ? 0.088 : 0.006);
    }
    if (shape == 8) {
      // 8: Taut subtle superellipse (pressurized corners, straight reading edges)
      vec2 q = abs(p) / b;
      float k = 7.5;
      float su = pow(pow(max(q.x, 1e-4), k) + pow(max(q.y, 1e-4), k), 1.0 / k) - 1.0;
      return su * 0.44;
    }
    if (shape == 9) {
      // 9: Crisp 4-corner Swiss micro-chamfer
      float dBox = sdBox2D(p, b);
      float chamfer = (abs(p.x) + abs(p.y) - (b.x + b.y - 0.036)) * 0.70710678;
      return max(dBox, chamfer);
    }
    if (shape == 10) {
      // 10: Opposing soft top-right & bottom-left curves, sharp opposite corners
      bool rounded = (p.x > 0.0 && p.y > 0.0) || (p.x < 0.0 && p.y < 0.0);
      return sdRoundBox2D(p, b, rounded ? 0.072 : 0.006);
    }
    // 11: Soft bottom shoulders, razor-sharp flat top
    float r = p.y < 0.0 ? 0.068 : 0.006;
    return sdRoundBox2D(p, b, r);
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    if (!gl_FrontFacing) {
      N = -N;
    }

    float shapeMask = 1.0;
    float contourLine = 0.0;
    if (uIsFolio > 0.5) {
      float d = sdFolioSilhouette(vUv, int(uCardShape + 0.5));
      float aa = 0.0028;
      shapeMask = 1.0 - smoothstep(-aa, aa, d);
      if (shapeMask <= 0.004) {
        discard;
      }
      contourLine = (1.0 - smoothstep(0.0, 0.0045, abs(d))) * shapeMask;
    }

    vec2 coverUv = vUv * uUvScale + uUvOffset;
    vec4 texSample = texture2D(uTexture, clamp(coverUv, 0.001, 0.999));

    // Poster plates render same photograph on both sides; folio back face matches its artwork-native ground
    vec3 folioBack = mix(uFolioBg, texSample.rgb, 0.06);
    vec3 baseColor = (uIsFolio > 0.5 && !gl_FrontFacing) ? folioBack : texSample.rgb;
    float alpha = texSample.a * uOpacity * shapeMask;
    if (alpha <= 0.004) {
      discard;
    }

    float restFacing = (KEY_LIGHT.z + WRAP) / (1.0 + WRAP);
    float rawFacing = clamp((dot(N, KEY_LIGHT) + WRAP) / (1.0 + WRAP), 0.0, 1.0);
    float light = AMBIENT_FILL + (1.0 - AMBIENT_FILL) * (rawFacing / restFacing);

    float rimFacing = max(dot(N, FILL_LIGHT) - FILL_LIGHT.z, 0.0);
    float grazing = pow(1.0 - clamp(abs(N.z), 0.0, 1.0), 1.6);

    vec3 shaded;
    if (uIsFolio > 0.5) {
      // Matte archival cotton-rag paper shading: soft natural tonal folds, zero glossy/plastic glare
      float softDiffuse = mix(0.84, 1.04, clamp(rawFacing / restFacing, 0.0, 1.15));
      float paperVelvet = grazing * 0.08 * uWeaveSheen;
      shaded = baseColor * softDiffuse + baseColor * paperVelvet + vec3(0.98, 0.96, 0.93) * rimFacing * 0.035;
    } else {
      float foldLuster = grazing * (0.24 + clamp(abs(vElevation) / 90.0, 0.0, 0.36)) * uWeaveSheen;
      float overLight = max(light - 1.0, 0.0);
      shaded = baseColor * clamp(light, 0.48, 1.06) + (vec3(1.0) - baseColor) * overLight * 0.32;
      shaded += vec3(1.0, 0.985, 0.96) * foldLuster * 0.65;
      shaded += vec3(0.92, 0.94, 0.98) * rimFacing * 0.16;

      // Subtle matte edge definition on rectangular poster plates only (folio cards stay 100% borderless)
      float edgeX = min(vUv.x, 1.0 - vUv.x);
      float edgeY = min(vUv.y, 1.0 - vUv.y);
      float edgeHairline = 1.0 - smoothstep(0.0015, 0.0042, min(edgeX, edgeY));
      shaded = mix(shaded, uAtmosphereColor * 0.72, edgeHairline * 0.18);

      // Opaque gallery dimming on focus: desaturate & veil into warm limestone without turning sheets transparent
      if (uDim > 0.001) {
        float luma = dot(shaded, vec3(0.299, 0.587, 0.114));
        vec3 muted = mix(shaded, vec3(luma), uDim * 0.68);
        shaded = mix(muted, uAtmosphereColor * 0.94, uDim * 0.72);
      }
    }

    gl_FragColor = vec4(shaded, alpha);
  }
`;

export const TITLE_BANNER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAnchorSide;
  uniform vec2 uCardSize;
  uniform float uWaveAmp;
  uniform float uWaveBoost;
  uniform float uCatchPhase;
  uniform float uCatchAmp;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying float vWaveZ;

  float computeBannerZ(vec2 uvc) {
    float distFromPin = uAnchorSide < 0.5 ? uvc.x : (1.0 - uvc.x);
    float pinMask = smoothstep(0.05, 0.25, distFromPin) * pow(max(distFromPin, 0.0), 1.12);
    float gust = 0.76 + 0.24 * sin(uTime * 0.52 + uAnchorSide * 2.4) + uWaveBoost * 0.65;
    float diag = (uvc.y - 0.5) * (uAnchorSide < 0.5 ? 1.55 : -1.55);

    float w1 = sin(distFromPin * 5.6 - uTime * 2.25 + diag + uAnchorSide * 1.9) * 14.5;
    float w2 = sin(distFromPin * 9.2 - uTime * 3.15 - diag * 1.45) * 4.8;
    float w3 = sin(distFromPin * 15.0 - uTime * 4.6 + diag * 1.9) * 1.9 * smoothstep(0.42, 1.0, distFromPin);

    // Single traveling silk whip-pulse radiating outward from the punched eyelet on pin-catch
    float pulseEnv = exp(-pow((distFromPin - uCatchPhase) / 0.24, 2.0));
    float catchPulse = pulseEnv * sin((distFromPin - uCatchPhase) * 9.5 + 1.1) * 26.0 * uCatchAmp;

    return ((w1 + w2 + w3) * gust + catchPulse) * pinMask * uWaveAmp;
  }

  void main() {
    vUv = uv;
    float z0 = computeBannerZ(uv);
    vWaveZ = z0;

    float eps = 0.008;
    float dzdu = (computeBannerZ(uv + vec2(eps, 0.0)) - computeBannerZ(uv - vec2(eps, 0.0))) / max(2.0 * eps * uCardSize.x, 1.0);
    float dzdv = (computeBannerZ(uv + vec2(0.0, eps)) - computeBannerZ(uv - vec2(0.0, eps))) / max(2.0 * eps * uCardSize.y, 1.0);

    vec3 combinedLocalNormal = normalize(normal + vec3(-dzdu, -dzdv, 0.0));
    float pinDir = uAnchorSide < 0.5 ? -1.0 : 1.0;
    float foreshorten = (z0 * z0) / max(uCardSize.x * 2.6, 1.0);

    vec3 displaced = position + vec3(pinDir * foreshorten, 0.0, z0);
    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * combinedLocalNormal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const TITLE_BANNER_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform vec3 uAtmosphereColor;
  uniform float uWeaveSheen;
  uniform float uDim;
  uniform float uEntryAlpha;
  uniform float uAnchorSide;
  uniform float uAspect;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying float vWaveZ;

  const vec3 KEY_LIGHT = normalize(vec3(0.48, 0.56, 0.67));
  const vec3 FILL_LIGHT = normalize(vec3(-0.46, -0.32, 0.83));
  const vec3 VIEW_DIR = vec3(0.0, 0.0, 1.0);

  float sdBox2D(vec2 p, vec2 b) {
    vec2 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  }

  void main() {
    vec2 b = vec2(uAspect * 0.5, 0.5);
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);

    // Atelier tag outer silhouette: 45-deg architectural chamfers on anchored hoist end, razor-sharp free tail
    float dBox = sdBox2D(p, b);
    float pinCoord = uAnchorSide < 0.5 ? -p.x : p.x;
    float chamferCut = (pinCoord + abs(p.y) - (b.x + b.y - 0.21)) * 0.70710678;
    float dOuter = max(dBox, chamferCut);

    // True alpha-cutout circular eyelet punched cleanly on the anchored hoist end
    vec2 holeCenter = vec2(uAnchorSide < 0.5 ? (-b.x + 0.30) : (b.x - 0.30), 0.0);
    float holeRadius = 0.115;
    vec2 fromHole = p - holeCenter;
    float holeDist = length(fromHole);
    float dHole = holeDist - holeRadius;

    float aa = 0.0045;
    float outerMask = 1.0 - smoothstep(-aa, aa, dOuter);
    if (outerMask <= 0.004) {
      discard;
    }

    // Inside the punched opening: cast a soft directional recessed shadow onto the limestone wall behind
    // (key light from top-right -> shadow falls across the top-right interior crescent of the hole)
    float holeInterior = 1.0 - smoothstep(-aa, aa, dHole);
    if (holeInterior > 0.004) {
      vec2 shadowOrigin = holeCenter - normalize(KEY_LIGHT.xy) * 0.042;
      float dShadow = length(p - shadowOrigin) - (holeRadius * 0.96);
      float wallShadow = smoothstep(-0.028, 0.042, dShadow) * holeInterior;
      // Soft recessed ambient occlusion along the very inner rim of the cutout
      float innerRimAO = (1.0 - smoothstep(0.0, 0.032, -dHole)) * holeInterior;
      float cavityAlpha = clamp(wallShadow * 0.34 + innerRimAO * 0.22, 0.0, 0.44);
      // Fade shadow cleanly in focus dim & entry fade states
      cavityAlpha *= (1.0 - uDim * 0.78) * uEntryAlpha;
      if (dHole < -aa) {
        if (cavityAlpha <= 0.004) {
          discard;
        }
        gl_FragColor = vec4(vec3(0.08, 0.075, 0.068), cavityAlpha);
        return;
      }
    }

    float dCard = max(dOuter, -dHole);
    float mask = 1.0 - smoothstep(-aa, aa, dCard);
    if (mask <= 0.004) {
      discard;
    }

    vec3 N = normalize(vWorldNormal);
    if (!gl_FrontFacing) {
      N = -N;
    }

    vec4 texSample = texture2D(uTexture, clamp(vUv, 0.001, 0.999));
    vec3 baseColor = texSample.rgb;

    // Cinematic silk banner lighting: studio key + gliding anisotropic crest sheen + rich trough shading
    float ndl = clamp(dot(N, KEY_LIGHT) * 0.72 + 0.38, 0.42, 1.15);
    vec3 halfVec = normalize(KEY_LIGHT + VIEW_DIR);
    float spec = pow(max(dot(N, halfVec), 0.0), 14.0) * (0.20 + 0.34 * uWeaveSheen);
    float grazing = pow(1.0 - clamp(abs(N.z), 0.0, 1.0), 1.55);
    float rimFill = max(dot(N, FILL_LIGHT) - FILL_LIGHT.z, 0.0);
    float crest = clamp(vWaveZ / 16.0, -0.5, 1.0);

    vec3 shaded = baseColor * (ndl + crest * 0.10);
    shaded += vec3(0.98, 0.96, 0.92) * (spec + grazing * 0.24 * uWeaveSheen + max(crest, 0.0) * 0.055);
    shaded += vec3(0.90, 0.92, 0.96) * rimFill * 0.14;

    // Directional inner-wall cut bevel around the punched hole (zero flat 360-deg ring):
    // bottom-left inner lip catches top-right studio light; top-right inner lip falls into deep shadow
    vec2 holeDir = fromHole / max(holeDist, 1e-4);
    float rimBand = (1.0 - smoothstep(0.0, 0.018, abs(dHole))) * step(0.0, dHole) * mask;
    float lightCatch = clamp(dot(holeDir, -normalize(KEY_LIGHT.xy)), 0.0, 1.0);
    float shadowSide = clamp(dot(holeDir, normalize(KEY_LIGHT.xy)), 0.0, 1.0);
    shaded += vec3(0.92, 0.88, 0.80) * rimBand * pow(lightCatch, 1.4) * 0.34;
    shaded *= (1.0 - rimBand * shadowSide * 0.55);

    // Opaque gallery dimming in exact lockstep with background plates on focus
    if (uDim > 0.001) {
      float luma = dot(shaded, vec3(0.299, 0.587, 0.114));
      vec3 muted = mix(shaded, vec3(luma), uDim * 0.68);
      shaded = mix(muted, uAtmosphereColor * 0.94, uDim * 0.72);
    }

    gl_FragColor = vec4(shaded, mask * uEntryAlpha);
  }
`;
