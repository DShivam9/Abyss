/**
 * Fluted Optical Glass — Full-Canvas Post-Process Shader (Standalone Archive)
 *
 * Expects an FBO texture (`tDiffuse`) rendered from any WebGL scene.
 *
 * Uniforms:
 * - tDiffuse: sampler2D (offscreen WebGLRenderTarget texture)
 * - uResolution: vec2 (canvas CSS width, height)
 * - uMouse: vec2 (normalized pointer [0..1], origin bottom-left, damped)
 * - uMouseVel: vec2 (damped pointer velocity)
 * - uMouseActive: float (0..1 presence when pointer is over canvas)
 * - uScrollVel: float (damped signed scroll velocity)
 * - uIntensity: float (default 1.0, range 0..2)
 * - uFluteDensity: float (default 26, range 10..48)
 * - uTime: float (elapsed seconds)
 */

export const FLUTED_OPTICAL_GLASS_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const FLUTED_OPTICAL_GLASS_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform vec2 uMouseVel;
  uniform float uMouseActive;
  uniform float uScrollVel;
  uniform float uIntensity;
  uniform float uFluteDensity;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);

    // Aspect-corrected vector from pointer to current pixel
    vec2 toMouse = uv - uMouse;
    vec2 aspectDelta = vec2(toMouse.x * aspect, toMouse.y);
    float dist = length(aspectDelta);

    float mouseSpeed = min(length(uMouseVel), 2.5);
    float scrollSpeed = min(abs(uScrollVel), 2.5);

    // Smooth optical lens envelope around cursor, expanding slightly with pointer velocity
    float lensRadius = 0.34 + mouseSpeed * 0.14;
    float lensMask = exp(-(dist * dist) / max(lensRadius * lensRadius, 0.001)) * uMouseActive;

    // Vertical fluted/reeded glass rib profile across entire canvas
    float ribCoord = (uv.x - 0.5) * uFluteDensity * aspect;
    float ribPhase = ribCoord * 6.2831853;
    float ribNormal = sin(ribPhase);
    float ribRidge = cos(ribPhase);

    // Flutes wake up under the cursor lens AND subtly across the entire canvas during fast scroll
    float fluteActivity = clamp(lensMask * (0.85 + mouseSpeed * 0.8) + scrollSpeed * 0.42, 0.0, 1.8) * uIntensity;

    // 1. Fluted glass horizontal refraction (light bends through each cylindrical glass rib)
    float fluteRefractX = ribNormal * 0.0115 * fluteActivity;

    // 2. Convex lens magnification + directional mouse-velocity wake
    vec2 lensPull = -toMouse * (0.048 * lensMask * uIntensity);
    vec2 mouseWake = -uMouseVel * (0.042 * lensMask * uIntensity);

    // 3. Scroll-driven opposing shear across center seam (left pulls down, right pulls up)
    float seamSign = smoothstep(-0.09, 0.09, uv.x - 0.5) * 2.0 - 1.0;
    float centerWeight = 1.0 - smoothstep(0.0, 0.52, abs(uv.x - 0.5));
    float seamShearY = seamSign * uScrollVel * 0.038 * (0.45 + 0.55 * centerWeight) * uIntensity;

    // 4. Subtle anamorphic barrel bow on fast scroll
    float verticalCurve = 1.0 - pow(uv.y * 2.0 - 1.0, 2.0);
    float anamorphicX = (uv.x - 0.5) * scrollSpeed * 0.028 * verticalCurve * uIntensity;

    vec2 refractedUv = uv + vec2(fluteRefractX + anamorphicX, seamShearY) + lensPull + mouseWake;

    // Physical chromatic dispersion proportional to optical bending (zero when completely still)
    float dispAmount = (scrollSpeed * 0.0055 + lensMask * (0.0028 + mouseSpeed * 0.0085)) * uIntensity;
    vec2 dispDir = normalize(vec2(ribNormal * 0.8 + uMouseVel.x * 1.4 + 0.0001, seamSign * uScrollVel + uMouseVel.y * 1.4));

    vec2 uvR = clamp(refractedUv + dispDir * dispAmount, vec2(0.001), vec2(0.999));
    vec2 uvG = clamp(refractedUv, vec2(0.001), vec2(0.999));
    vec2 uvB = clamp(refractedUv - dispDir * dispAmount, vec2(0.001), vec2(0.999));

    float r = texture2D(tDiffuse, uvR).r;
    float g = texture2D(tDiffuse, uvG).g;
    float b = texture2D(tDiffuse, uvB).b;
    vec3 color = vec3(r, g, b);

    // Crisp architectural specular gleam along each fluted glass ridge
    float ridgeSheen = pow(max(0.0, ribRidge * 0.5 + 0.5), 7.0);
    float specular = ridgeSheen * (0.032 * lensMask * (0.6 + mouseSpeed) + 0.016 * scrollSpeed) * uIntensity;
    color += vec3(0.94, 0.96, 1.0) * specular;

    // Subtle dark optical edge framing so cards dissolve softly at top/bottom glass lip
    float edgeFade = smoothstep(0.0, 0.075, uv.y) * smoothstep(1.0, 0.925, uv.y);
    vec3 stageBg = vec3(0.0353, 0.0353, 0.0431);
    color = mix(stageBg, color, 0.35 + 0.65 * edgeFade);

    gl_FragColor = vec4(color, 1.0);
  }
`;
