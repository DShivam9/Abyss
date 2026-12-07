export const AMBIENT_VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

export const AMBIENT_FRAGMENT_SHADER = `
  precision mediump float;

  uniform vec2 u_resolution;
  uniform vec2 u_mouse;
  uniform float u_time;
  uniform float u_scroll;
  uniform float u_fade;
  uniform float u_theme;
  uniform float u_scene;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float straightBeam(float u, float center, float width) {
    float d = (u - center) / width;
    return exp(-d * d);
  }

  // 0: 2.5D Volumetric Diagonal Beams (10 Shafts across 3 Depth Planes + Downward Living Air)
  float sceneDiagonalBeams(vec2 st, float aspect, float t) {
    vec2 p  = vec2((st.x - 0.5) * aspect, st.y - 0.5);
    vec2 mp = vec2((u_mouse.x - 0.5) * aspect, u_mouse.y - 0.5);

    // Subtle atmospheric scatter wake where cursor passes through foreground shafts
    float cursorAir = exp(-dot(p - mp, p - mp) * 2.4) * 0.22;

    // FAR BACKGROUND PLANE (4 wide soft atmospheric shafts spanning full width; scroll-only 2.5D parallax)
    float caFar  = cos(0.54);
    float saFar  = sin(0.54);
    float uFar   = p.x * caFar - p.y * saFar + u_scroll * 0.06;
    float lenFar = p.x * saFar + p.y * caFar;
    float farHaze = 0.80 + 0.20 * snoise(vec2(uFar * 1.1 + t * 0.03, lenFar * 0.9 + t * 0.09));
    float farLayer = (
      straightBeam(uFar, -0.82 + sin(t * 0.08) * 0.035,       0.22) * (0.34 + 0.06 * sin(t * 0.25)) +
      straightBeam(uFar, -0.34 + cos(t * 0.07 + 1.3) * 0.04,  0.24) * (0.38 + 0.07 * sin(t * 0.21 + 1.7)) +
      straightBeam(uFar,  0.14 + sin(t * 0.09 + 2.5) * 0.04,  0.23) * (0.36 + 0.06 * cos(t * 0.23 + 0.9)) +
      straightBeam(uFar,  0.62 + cos(t * 0.08 + 3.8) * 0.035, 0.21) * (0.33 + 0.06 * sin(t * 0.28 + 3.2))
    ) * farHaze;

    // MIDGROUND PLANE (3 balanced architectural shafts with downward dual-octave volumetric haze)
    float caMid  = cos(0.60);
    float saMid  = sin(0.60);
    float uMid   = p.x * caMid - p.y * saMid + u_scroll * 0.16;
    float lenMid = p.x * saMid + p.y * caMid;
    float airM1  = snoise(vec2(uMid * 2.2 - t * 0.04, lenMid * 1.4 + t * 0.18));
    float airM2  = snoise(vec2(uMid * 4.4 + t * 0.05, lenMid * 2.6 + t * 0.26));
    float dustMid = 0.78 + 0.15 * airM1 + 0.08 * airM2;
    float midLayer = (
      straightBeam(uMid, -0.64 + sin(t * 0.11) * 0.04,       0.135) * 0.56 * (0.85 + 0.15 * sin(t * 0.34 + 0.5)) +
      straightBeam(uMid, -0.02 + cos(t * 0.10 + 1.4) * 0.04, 0.145) * 0.62 * (0.85 + 0.15 * cos(t * 0.29 + 2.1)) +
      straightBeam(uMid,  0.46 + sin(t * 0.12 + 2.8) * 0.04, 0.130) * 0.54 * (0.85 + 0.15 * sin(t * 0.31 + 3.9))
    ) * dustMid;

    // FOREGROUND PLANE (3 lush closer shafts spanning left, center-right, and right; brightest + liveliest air)
    float caFore  = cos(0.66);
    float saFore  = sin(0.66);
    float uFore   = p.x * caFore - p.y * saFore + u_scroll * 0.30;
    float lenFore = p.x * saFore + p.y * caFore;

    float cFore1 = -0.44 + sin(t * 0.13 + 0.4) * 0.04;
    float cFore2 =  0.08 + cos(t * 0.14 + 1.6) * 0.04;
    float cFore3 =  0.56 + sin(t * 0.12 + 3.0) * 0.04;

    float airF1 = snoise(vec2(uFore * 2.8 + t * 0.06, lenFore * 1.8 + t * 0.28));
    float airF2 = snoise(vec2(uFore * 5.6 - t * 0.07, lenFore * 3.4 + t * 0.38));
    float dustFore = 0.76 + 0.18 * airF1 + 0.10 * airF2;

    float fore1 = (straightBeam(uFore, cFore1, 0.085) * 0.72 + straightBeam(uFore, cFore1, 0.175) * 0.20) * (0.84 + 0.16 * sin(t * 0.40 + 0.9));
    float fore2 = (straightBeam(uFore, cFore2, 0.090) * 0.80 + straightBeam(uFore, cFore2, 0.185) * 0.22) * (0.84 + 0.16 * cos(t * 0.36 + 2.4));
    float fore3 = (straightBeam(uFore, cFore3, 0.082) * 0.70 + straightBeam(uFore, cFore3, 0.170) * 0.18) * (0.84 + 0.16 * sin(t * 0.43 + 4.1));
    float foreLayer = (fore1 + fore2 + fore3) * dustFore * (1.0 + cursorAir);

    // Calibrated depth mix: every plane clearly visible with distinct far -> mid -> foreground brightness
    float rawBeams = 1.0 - exp(-(farLayer * 0.68 + midLayer * 0.84 + foreLayer * 1.12));
    float verticalFalloff = smoothstep(-0.26, 0.92, st.y + u_scroll * 0.12);
    return clamp(rawBeams * verticalFalloff, 0.0, 1.0);
  }

  // 1: Smoothed Bell-Curve Pillar Beams (1st-draft silhouette + soft vertical pillars + scroll surge)
  float scenePillarBeams(vec2 st, float aspect, float t) {
    float mouseShift = (u_mouse.x - 0.5) * 0.12;
    float xFromPeak = st.x - 0.5 - mouseShift;

    // Unmistakable bell-curve silhouette (tall center peak, graceful low wings, widens on scroll)
    float archWidth  = mix(0.34, 0.58, u_scroll);
    float bellBase   = mix(0.14, 0.32, u_scroll);
    float bellNoise  = snoise(vec2(st.x * 2.8, t * 0.14)) * 0.04;
    float bellHeight = bellBase + (0.98 - bellBase) * exp(-pow(xFromPeak / archWidth, 2.0)) + bellNoise;
    float envelope   = smoothstep(bellHeight + 0.12, bellHeight - 0.22, st.y);

    // Distinct vertical pillars smoothed out with soft falloff & subtle atmospheric veil
    float flowY = st.y - u_scroll * 1.6;
    float colCoord = st.x * max(aspect, 1.2) * 14.0;
    float colId = floor(colCoord);
    float colPhase = fract(sin(colId * 127.1) * 43758.5453) * 6.2831;
    float colSpeed = 1.4 + fract(sin(colId * 311.7) * 43758.5453) * 1.6;

    // Softened pillar curves (1.45 power + smooth mist floor instead of hard solid bars)
    float softPillars = pow(0.5 + 0.5 * sin(colCoord * 3.14159), 1.45);
    float broadGlow   = pow(0.5 + 0.5 * sin(st.x * 12.0 + 0.5), 1.4) * 0.45;
    float upwardPulse = 0.58 + 0.42 * pow(0.5 + 0.5 * sin(flowY * 5.2 - t * colSpeed + colPhase), 1.8);

    // Soft airy base glow dissolving cleanly toward the bell-curve crest
    float baseLift = 0.42 + 0.58 * smoothstep(bellHeight, 0.0, st.y);
    float cursorWake = 1.0 + exp(-pow((st.x - u_mouse.x) / 0.20, 2.0)) * 0.26;

    float streams = (0.16 + softPillars * 0.62 + broadGlow) * upwardPulse * baseLift * cursorWake;
    return clamp(streams * envelope * 0.90, 0.0, 1.0);
  }

  float causticField(vec2 uv, float t) {
    vec2 p = uv;
    float acc = 0.0;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      p = rot * p * 1.24 + vec2(t * 0.14, -t * 0.11);
      vec2 q = sin(p + vec2(cos(p.y * 1.15 + t * 0.24), sin(p.x * 1.15 - t * 0.20)));
      acc += abs(q.x + q.y);
    }
    // Sharp optical convergence filaments + bright nodal intersections
    float ridge = 1.0 - clamp(acc * 0.25, 0.0, 1.0);
    return pow(ridge, 2.4) * 0.72 + pow(ridge, 6.0) * 0.65;
  }

  // 2: Wallace Water Room Caustics (Intricate Multi-Scale Optical Web + Internal Cursor Refraction + Dive Scroll)
  float sceneWaterCaustics(vec2 st, float aspect, float t) {
    vec2 p  = vec2((st.x - 0.5) * aspect, st.y - 0.5);
    vec2 mp = vec2((u_mouse.x - 0.5) * aspect, u_mouse.y - 0.5);
    float s = clamp(u_scroll, 0.0, 1.0);

    float midPhase    = sin(s * 3.14159);
    float footerPhase = smoothstep(0.62, 1.0, s);

    // Smooth internal refraction bend: cursor organically warps & re-converges the caustic filaments (zero ring or glow on top)
    vec2 toMouse = p - mp;
    float d2Mouse = dot(toMouse, toMouse);
    float lensInfluence = exp(-d2Mouse * 2.8);
    vec2 internalBend = toMouse * lensInfluence * 0.22;
    float localPhase  = lensInfluence * 0.65;

    // Dive depth: intricate sunlit web at Hero -> deeper slower liquid drift mid -> overhead Snell's window at Footer
    float fineScale = mix(4.6, 3.2, smoothstep(0.0, 0.75, s));
    float deepScale = mix(2.3, 1.7, smoothstep(0.0, 0.75, s));
    vec2 scrollShift = vec2(0.0, s * 0.95);

    float fineWeb = causticField((p + internalBend) * fineScale + scrollShift, t * 0.82 + localPhase);
    float midWeb  = causticField((p + internalBend * 0.6) * (fineScale * 0.72) + vec2(2.4, -1.7) + scrollShift * 0.7, -t * 0.60 - localPhase * 0.5);
    float deepWeb = causticField((p + internalBend * 0.3) * deepScale + vec2(-1.8, 3.1) + scrollShift * 0.45, t * 0.44);

    // Layer crisp foreground filaments over soft deeper underwater swells
    float web = clamp(fineWeb * 0.78 + midWeb * 0.52 + deepWeb * 0.34, 0.0, 1.25);

    // Full-canvas sunlit wall coverage (subtle architectural vignette, no half-screen blackout)
    float heroRoom = 0.58 + 0.42 * smoothstep(-0.78, 0.45, p.y - p.x * 0.14);
    float snellDist = length(vec2(p.x * 0.68, (p.y - 0.14) * 1.10));
    float footerPortal = exp(-snellDist * snellDist * 1.9);
    float envelope = mix(heroRoom, 0.28 + 0.92 * footerPortal, footerPhase);

    float energy = mix(1.0, 0.82, midPhase * 0.55);
    float surfaceGlow = exp(-snellDist * snellDist * 1.5) * footerPhase * 0.26;
    return clamp((web * envelope * 0.92 + surfaceGlow) * energy, 0.0, 1.0);
  }

  void main() {
    vec2 st = gl_FragCoord.xy / u_resolution.xy;
    float aspect = u_resolution.x / u_resolution.y;
    float t = u_time;

    float intensity = 0.0;
    if (u_scene < 0.5) {
      intensity = sceneDiagonalBeams(st, aspect, t);
    } else if (u_scene < 1.5) {
      intensity = scenePillarBeams(st, aspect, t);
    } else {
      intensity = sceneWaterCaustics(st, aspect, t);
    }

    float blend = clamp(intensity, 0.0, 1.0) * u_fade;

    // Obsidian Dark -> Graphite Studio Ramp
    vec3 dVoid     = vec3(0.031, 0.031, 0.031); // #080808
    vec3 dCharcoal = vec3(0.088, 0.088, 0.088); // #161616
    vec3 dGraphite = vec3(0.180, 0.180, 0.180); // #2e2e2e
    vec3 dSilver   = vec3(0.250, 0.250, 0.250); // #404040

    // Alabaster Light Studio Ramp
    vec3 lVoid     = vec3(0.988, 0.988, 0.986); // #fcfcfb
    vec3 lCharcoal = vec3(0.952, 0.952, 0.949); // #f3f3f2
    vec3 lGraphite = vec3(0.902, 0.902, 0.898); // #e6e6e5
    vec3 lSilver   = vec3(0.865, 0.865, 0.860); // #dcdcdb

    vec3 cVoid     = mix(dVoid, lVoid, u_theme);
    vec3 cCharcoal = mix(dCharcoal, lCharcoal, u_theme);
    vec3 cGraphite = mix(dGraphite, lGraphite, u_theme);
    vec3 cSilver   = mix(dSilver, lSilver, u_theme);

    vec3 col = mix(cVoid, cCharcoal, smoothstep(0.0, 0.36, blend));
    col = mix(col, cGraphite, smoothstep(0.28, 0.74, blend));
    col = mix(col, cSilver, smoothstep(0.70, 1.0, blend));

    // Subtle 8-bit dither eliminates dark-surface gradient banding
    float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    col += (dither - 0.5) * (1.6 / 255.0);

    gl_FragColor = vec4(col, 1.0);
  }
`;
