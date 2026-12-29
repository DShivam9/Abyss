"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";

import { playSprocketTick } from "./audio";
import { FILMSTRIP_MOTION, type EdgeFilterMode, type ReelCarouselItem } from "./config";

const EDGE_FILTER_INDEX: Record<EdgeFilterMode, number> = {
  anamorphic: 0,
  spectral: 1,
  silk: 2,
  mist: 3,
};

const VERTEX_SHADER = `
  uniform vec2 uHoverPos;
  uniform vec2 uHoverVel;
  uniform float uHoverWeight;
  uniform float uHoverYield;
  uniform float uScrollVel;
  uniform float uScrollFlex;
  uniform float uFocusProgress;
  uniform float uHalfFrustumWidth;
  uniform float uConcaveDepth;
  uniform float uEdgeFlareStrength;
  uniform vec2 uMouseParallax;

  varying vec2 vUv;
  varying float vSlope;

  const float PI = 3.14159265359;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float activeDamp = 1.0 - uFocusProgress;
    vec2 centered = uv - 0.5;
    float bellX = sin(uv.x * PI);
    float bellY = sin(uv.y * PI);

    // Subtle, restrained horizontal X-only directional curve on scroll (visible, never overpowering)
    float scrollArchX = -uScrollVel * bellY * 0.015 * uScrollFlex * activeDamp;

    // Calm, over-damped silk surface yield strictly on the hovered clip (zero Z lift)
    float hoverWaveZ = (
      uHoverVel.x * centered.x * bellY * 0.11 +
      uHoverVel.y * centered.y * bellX * 0.11
    ) * uHoverWeight * uHoverYield * activeDamp;

    pos.x += scrollArchX;
    pos.z += hoverWaveZ;

    // 100% symmetric concave center + clearly open curved V-mouth at both outer ends
    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    float relX = worldPos.x / max(uHalfFrustumWidth, 0.001);
    float absNormX = abs(relX);
    float x2 = relX * relX;

    float centerPressure = exp(-1.85 * x2);
    float concaveZ = -uConcaveDepth * centerPressure;

    // Continuous concave arch across the center + identical outer V-mouth flare past |relX| = 0.48
    float edgeRamp = max(0.0, (absNormX - 0.48) / 0.52);
    float verticalFlare = 0.26 * x2 + pow(edgeRamp, 2.15) * uEdgeFlareStrength;

    worldPos.y *= 1.0 + verticalFlare * activeDamp;
    worldPos.z += concaveZ * activeDamp;

    vSlope = (uScrollVel * 0.14 * cos(uv.x * PI) + uHoverVel.y * bellX * 0.45) * activeDamp;

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  uniform float uPlaneAspect;
  uniform float uMediaAspect;
  uniform float uOpacity;
  uniform float uDimFactor;
  uniform float uHoverWeight;
  uniform float uFocusProgress;
  uniform float uWaveEnergy;
  uniform float uScrollVel;
  uniform float uScrollFlex;
  uniform vec2 uMouseParallax;
  uniform vec2 uClipInset;
  uniform vec2 uFocusClipInset;
  uniform float uMeltProgress;

  varying vec2 vUv;
  varying float vSlope;

  vec2 computeCoverUv(vec2 uv, float planeAspect, float mediaAspect, vec2 innerShift, float overscan) {
    vec2 scaled = (uv - 0.5) / overscan + 0.5 + innerShift;
    float ratio = planeAspect / max(mediaAspect, 0.001);
    if (ratio > 1.0) {
      scaled.y = (scaled.y - 0.5) / ratio + 0.5;
    } else {
      scaled.x = (scaled.x - 0.5) * ratio + 0.5;
    }
    return clamp(scaled, 0.001, 0.999);
  }

  void main() {
    float activeDamp = 1.0 - uFocusProgress;

    // Minimal clip-path border expansion on hover + cinema aperture unfurl/fold on click (zero zoom)
    float openAmount = max(uHoverWeight, uFocusProgress);
    vec2 inset = uClipInset * (1.0 - openAmount) + uFocusClipInset;
    float edgeSoftX = 0.0022;
    float edgeSoftY = edgeSoftX * uPlaneAspect;
    float maskX = smoothstep(inset.x, inset.x + edgeSoftX, vUv.x)
                * smoothstep(inset.x, inset.x + edgeSoftX, 1.0 - vUv.x);
    float maskY = smoothstep(inset.y, inset.y + edgeSoftY, vUv.y)
                * smoothstep(inset.y, inset.y + edgeSoftY, 1.0 - vUv.y);
    float clipAlpha = maskX * maskY;
    if (clipAlpha < 0.005) discard;

    // Subtle inner-frame window inertia + mouse counter-parallax
    float overscan = mix(1.065, 1.0, uFocusProgress);
    float scrollLagX = clamp(uScrollVel * 0.012 * uScrollFlex, -0.025, 0.025);
    vec2 innerShift = (-uMouseParallax * vec2(0.018, 0.012) + vec2(scrollLagX, 0.0)) * activeDamp;
    vec2 coverUv = computeCoverUv(vUv, uPlaneAspect, uMediaAspect, innerShift, overscan);

    // 100% pure raw sharp video rendered into FBO; full-canvas curved optical filter runs in post-pass
    vec3 color = texture2D(uTexture, coverUv).rgb;
    color *= mix(uDimFactor, 1.0, uFocusProgress);

    // Whisper-soft sheen strictly during scroll flex or silk hover
    float sheen = clamp(vSlope * 0.035, -0.008, 0.018) * smoothstep(0.01, 0.18, uWaveEnergy) * activeDamp;
    color = clamp(color + sheen, 0.0, 1.0);

    // Atmospheric alabaster melt: dissolves neighbors smoothly into the active filter & warm white air (zero mask slice)
    if (uMeltProgress > 0.001) {
      vec3 paper = vec3(0.9451, 0.9412, 0.9333);
      color = mix(color, paper, uMeltProgress);
    }

    gl_FragColor = vec4(color, uOpacity * clipAlpha);
  }
`;

// Curved 3D wordmark floating directly above the centered video, hugging the exact upper concave arc
const WORDMARK_VERTEX_SHADER = `
  uniform float uHalfFrustumWidth;
  uniform float uConcaveDepth;
  uniform float uEdgeFlareStrength;
  uniform float uCardHalfHeight;
  uniform float uWordmarkHeight;
  uniform float uFocusProgress;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);

    float relX = worldPos.x / max(uHalfFrustumWidth, 0.001);
    float absNormX = abs(relX);
    float x2 = relX * relX;

    float centerPressure = exp(-1.85 * x2);
    float concaveZ = -uConcaveDepth * centerPressure;

    float edgeRamp = max(0.0, (absNormX - 0.48) / 0.52);
    float verticalFlare = 0.26 * x2 + pow(edgeRamp, 2.15) * uEdgeFlareStrength;

    // Follow the exact upper concave curve of the carousel + visible local concave smile synced to centered video
    float activeDamp = 1.0 - uFocusProgress;
    float localSmile = 0.48 * x2 * uCardHalfHeight;
    worldPos.y += (verticalFlare * uCardHalfHeight + localSmile + position.y * uWordmarkHeight * verticalFlare * 0.35) * activeDamp;
    worldPos.z += concaveZ * activeDamp;

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const WORDMARK_FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  uniform float uOpacity;

  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uTexture, vUv);
    float alpha = tex.a * uOpacity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(tex.rgb, alpha);
  }
`;

const POST_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// True 9-tap separable Gaussian blur with curved vertical flare + scroll-reactive kinetic spread
const GAUSSIAN_BLUR_FRAGMENT_SHADER = `
  uniform sampler2D uSource;
  uniform vec2 uTexelStep;
  uniform float uScrollEnergy;

  varying vec2 vUv;

  void main() {
    float absX = abs(vUv.x * 2.0 - 1.0);
    float flareExpand = 1.0 + pow(max(0.0, (absX - 0.36) / 0.64), 1.65) * 1.45;
    float kineticX = 1.0 + uScrollEnergy * 0.85;
    vec2 stepVec = vec2(uTexelStep.x * kineticX, uTexelStep.y * flareExpand);

    vec3 sum = texture2D(uSource, vUv).rgb * 0.2270270270;
    sum += texture2D(uSource, clamp(vUv + stepVec * 1.0, 0.001, 0.999)).rgb * 0.1945945946;
    sum += texture2D(uSource, clamp(vUv - stepVec * 1.0, 0.001, 0.999)).rgb * 0.1945945946;
    sum += texture2D(uSource, clamp(vUv + stepVec * 2.0, 0.001, 0.999)).rgb * 0.1216216216;
    sum += texture2D(uSource, clamp(vUv - stepVec * 2.0, 0.001, 0.999)).rgb * 0.1216216216;
    sum += texture2D(uSource, clamp(vUv + stepVec * 3.0, 0.001, 0.999)).rgb * 0.0540540541;
    sum += texture2D(uSource, clamp(vUv - stepVec * 3.0, 0.001, 0.999)).rgb * 0.0540540541;
    sum += texture2D(uSource, clamp(vUv + stepVec * 4.0, 0.001, 0.999)).rgb * 0.0162162162;
    sum += texture2D(uSource, clamp(vUv - stepVec * 4.0, 0.001, 0.999)).rgb * 0.0162162162;

    gl_FragColor = vec4(sum, 1.0);
  }
`;

// Living camera-optics edge composite with 4 selectable fluid filters (anamorphic, spectral, halation, mist)
const FOG_COMPOSITE_FRAGMENT_SHADER = `
  uniform sampler2D uSharpTex;
  uniform sampler2D uMedBlurTex;
  uniform sampler2D uWideFogTex;
  uniform float uFocusProgress;
  uniform float uFilterCrawlStart;
  uniform float uCrawlEnergy;
  uniform vec2 uMouseParallax;
  uniform float uScrollVel;
  uniform float uFilterMode;
  uniform float uFilterStrength;
  uniform float uTime;

  varying vec2 vUv;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec3 sharp = texture2D(uSharpTex, vUv).rgb;
    float focusFade = 1.0 - smoothstep(0.84, 1.0, uFocusProgress);

    if (focusFade < 0.004) {
      gl_FragColor = vec4(sharp, 1.0);
      return;
    }

    float partingPulse = uCrawlEnergy;

    // Focal sweet-spot shifts smoothly with 3D camera orbit (real camera DoF, never glued to glass)
    float ndcX = (vUv.x * 2.0 - 1.0) - uMouseParallax.x * 0.16;
    float absX = abs(ndcX);
    float ndcY = (vUv.y - 0.5) * 2.0 - uMouseParallax.y * 0.08;

    // Curved 2D optical lens contour: both fogStart AND fogEnd crawl inward together across immediate neighbors
    float curvedField = absX * (1.0 + ndcY * ndcY * 0.24);
    float effectiveVel = uScrollVel + sign(ndcX) * partingPulse * 1.45;
    float scrollPull = clamp(abs(uScrollVel) * 0.075, 0.0, 0.14);
    float directionalBias = clamp(uScrollVel * 0.035, -0.06, 0.06) * sign(ndcX);
    float fogStart = uFilterCrawlStart - scrollPull + directionalBias;
    float crawlDepth = smoothstep(0.60, 0.24, uFilterCrawlStart);
    float rampWidth = mix(0.46, 0.24, crawlDepth);
    float fogEnd = fogStart + rampWidth;
    float zone = clamp(
      pow(smoothstep(fogStart, fogEnd, curvedField), mix(1.38, 1.05, crawlDepth)) * focusFade * uFilterStrength,
      0.0,
      1.0
    );

    if (zone < 0.004) {
      gl_FragColor = vec4(sharp, 1.0);
      return;
    }

    float scrollTrail = clamp(effectiveVel * 0.0045, -0.018, 0.018) * zone;
    vec2 curvePull = vec2(
      sign(ndcX) * zone * zone * (0.018 + partingPulse * 0.014) + scrollTrail,
      ndcY * zone * zone * (0.036 + partingPulse * 0.018)
    );

    vec3 color = sharp;

    if (uFilterMode < 0.5) {
      // 0 · Defocus: silky directional oval bokeh + subtle highlight edge aberration
      vec2 medUv = clamp(vUv - curvePull * 0.55, 0.001, 0.999);
      vec2 wideUv = clamp(vUv - curvePull, 0.001, 0.999);
      float ca = zone * (0.0052 + partingPulse * 0.004) * sign(ndcX);
      vec3 med = vec3(
        texture2D(uMedBlurTex, clamp(medUv + vec2(ca, 0.0), 0.001, 0.999)).r,
        texture2D(uMedBlurTex, medUv).g,
        texture2D(uMedBlurTex, clamp(medUv - vec2(ca, 0.0), 0.001, 0.999)).b
      );
      vec3 wide = texture2D(uWideFogTex, wideUv).rgb;
      color = mix(sharp, med, smoothstep(0.0, 0.68, zone) * 0.82);
      color = mix(color, wide, smoothstep(0.32, 1.0, zone) * 0.48);
    } else if (uFilterMode < 1.5) {
      // 1 · Prism: 5-band cinema step-printed prism shutter curving along V-flare + parting/scroll trajectory
      vec2 trail = vec2(
        sign(ndcX) * (0.022 + partingPulse * 0.024) + clamp(uScrollVel * 0.011, -0.028, 0.028),
        ndcY * (0.018 + partingPulse * 0.014)
      ) * zone;
      vec2 perpArc = vec2(-trail.y, trail.x) * 0.22 * sign(ndcX);
      vec3 baseSoft = mix(
        sharp,
        texture2D(uMedBlurTex, clamp(vUv - curvePull * 0.35, 0.001, 0.999)).rgb,
        zone * 0.42
      );

      // 5-band neutral-balanced cinema spectrum (Ruby -> Amber -> Emerald -> Cyan -> Violet)
      vec3 specAccum = vec3(0.0);
      vec3 specNorm = vec3(0.0);
      for (int i = 0; i < 5; i++) {
        float t = (float(i) + 0.5) / 5.0;
        vec2 gUv = clamp(vUv - trail * (0.26 + t * 1.48) + perpArc * (t * t), 0.001, 0.999);
        vec3 sTap = mix(
          texture2D(uSharpTex, gUv).rgb,
          texture2D(uMedBlurTex, gUv).rgb,
          smoothstep(0.0, 0.72, t) * 0.72
        );

        vec3 band = vec3(0.32, 0.14, 0.95);
        if (i == 0) band = vec3(1.00, 0.18, 0.04);
        else if (i == 1) band = vec3(0.85, 0.62, 0.08);
        else if (i == 2) band = vec3(0.18, 0.85, 0.42);
        else if (i == 3) band = vec3(0.06, 0.62, 0.92);

        float decay = exp(-t * 0.52);
        specAccum += sTap * band * decay;
        specNorm += band * decay;
      }
      vec3 prismEcho = specAccum / max(specNorm, vec3(0.001));

      // Ground darks while letting highlights & motion edges bloom into silky step-printed afterimages
      float echoLuma = dot(prismEcho, vec3(0.299, 0.587, 0.114));
      float cineBoost = 0.68 + smoothstep(0.22, 0.85, echoLuma) * 0.32;
      color = mix(baseSoft, prismEcho, smoothstep(0.03, 0.86, zone) * 0.88 * cineBoost);
    } else if (uFilterMode < 2.5) {
      // 2 · Silk: curved slit-scan satin ribbons with glacial ice-blue crystal refraction + pure-white glints
      float z2 = zone * zone;
      vec2 streakDir = vec2(
        sign(ndcX) * (0.058 * z2 + 0.014 * zone) + clamp(uScrollVel * 0.012, -0.028, 0.028) * zone,
        ndcY * (0.042 * z2 + 0.010 * zone)
      );

      vec3 ribbon = vec3(0.0);
      float wSum = 0.0;
      for (int i = 0; i < 7; i++) {
        float t = float(i) / 6.0;
        vec2 sUv = clamp(vUv - streakDir * t, 0.001, 0.999);
        vec3 sCore = texture2D(uSharpTex, sUv).rgb;
        vec3 sMed = texture2D(uMedBlurTex, sUv).rgb;
        vec3 sWide = texture2D(uWideFogTex, sUv).rgb;
        vec3 tap = mix(sCore, sMed, smoothstep(0.0, 0.55, t * zone + 0.25 * zone));
        tap = mix(tap, sWide, smoothstep(0.45, 1.0, t) * zone * 0.55);

        float luma = dot(tap, vec3(0.299, 0.587, 0.114));
        float w = exp(-t * 1.65) * (1.0 + luma * luma * 0.45 * t);
        ribbon += tap * w;
        wSum += w;
      }
      ribbon /= max(wSum, 0.001);

      // Strictly isolate real video silk from warm alabaster canvas so background stays pure #f1f0ee
      vec3 paper = vec3(0.9451, 0.9412, 0.9333);
      float mediaPresence = smoothstep(0.03, 0.26, length(ribbon - paper));

      // Cool glacial ice-blue crystal refraction (refined, zero garish neon) + crisp pure-white specular crests
      vec2 refractUv = clamp(vUv - streakDir * 0.72 + vec2(sign(ndcX) * 0.0045 * z2, 0.0), 0.001, 0.999);
      vec3 refractTap = texture2D(uMedBlurTex, refractUv).rgb;
      vec3 iceBlue = vec3(0.74, 0.89, 1.0);
      float iceWeight = mediaPresence * zone * (0.28 + 0.24 * z2);
      vec3 glacialSilk = mix(ribbon, mix(ribbon, refractTap, 0.35) * iceBlue + iceBlue * 0.15, iceWeight);

      float edgeSheen = length(ribbon - sharp) * mediaPresence;
      float whiteRefract = pow(clamp(edgeSheen * 2.1, 0.0, 1.0), 1.65) * (0.36 + 0.34 * z2) * zone;
      vec3 finishedSilk = clamp(glacialSilk + vec3(0.98, 0.99, 1.0) * whiteRefract * 0.48, 0.0, 1.0);

      color = mix(sharp, finishedSilk, smoothstep(0.0, 0.78, zone));
    } else {
      // 3 · Organic Micro-Mist Diffusion: fine animated luminous grain scatter + light airy dissolve
      float tick = floor(uTime * 24.0);
      vec2 rnd = vec2(
        hash12(gl_FragCoord.xy + tick * 17.3) - 0.5,
        hash12(gl_FragCoord.xy + tick * 31.7 + 91.1) - 0.5
      );
      vec2 scatter = rnd * vec2(0.016, 0.026) * zone;
      vec2 mistUv = clamp(vUv - curvePull * 0.6 + scatter, 0.001, 0.999);
      vec3 mistSharp = texture2D(uSharpTex, mistUv).rgb;
      vec3 mistMed = texture2D(uMedBlurTex, mistUv).rgb;
      vec3 mistWide = texture2D(uWideFogTex, clamp(vUv - curvePull + scatter * 0.5, 0.001, 0.999)).rgb;
      color = mix(mistSharp, mistMed, smoothstep(0.0, 0.65, zone) * 0.76);
      color = mix(color, mistWide, smoothstep(0.30, 1.0, zone) * 0.52);
    }

    gl_FragColor = vec4(color, 1.0);
  }
`;

interface MediaAsset {
  texture: THREE.Texture;
  video: HTMLVideoElement | null;
  aspect: number;
}

interface StripSlot {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  itemIndex: number;
  hoverWeight: number;
  hoverPartX: number;
  dimFactor: number;
  currentX: number;
}

export interface HeroOverlayState {
  ready: boolean;
  video: HTMLVideoElement | null;
  widthPx: number;
  heightPx: number;
}

export interface UseReelCarouselParams {
  containerRef: RefObject<HTMLDivElement | null>;
  stageRef: RefObject<HTMLDivElement | null>;
  cursorRef: RefObject<HTMLDivElement | null>;
  streamItems: ReelCarouselItem[];
  title: string;
  focusedIndex: number | null;
  edgeFilter: EdgeFilterMode;
  driftSpeed: number;
  curveDepth: number;
  edgeFlare: number;
  filterStrength: number;
  enableAudio: boolean;
  dpr?: number;
  onHoverIndexChange: (index: number | null) => void;
  onFocusIndexChange: (index: number | null) => void;
  onHeroStateChange: (state: HeroOverlayState) => void;
}

function createPlaceholderTexture(): THREE.DataTexture {
  const data = new Uint8Array([232, 231, 228, 255]);
  const texture = new THREE.DataTexture(data, 1, 1);
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createSplitWordmarkTextures(label: string): {
  leftTexture: THREE.CanvasTexture;
  rightTexture: THREE.CanvasTexture;
  redraw: (nextLabel?: string) => void;
} {
  const leftCanvas = document.createElement("canvas");
  leftCanvas.width = 900;
  leftCanvas.height = 220;

  const rightCanvas = document.createElement("canvas");
  rightCanvas.width = 900;
  rightCanvas.height = 220;

  const makeTex = (canvas: HTMLCanvasElement) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.NoColorSpace;
    return tex;
  };

  const leftTexture = makeTex(leftCanvas);
  const rightTexture = makeTex(rightCanvas);

  let currentLabel = label;

  const redraw = (nextLabel?: string) => {
    if (nextLabel !== undefined) currentLabel = nextLabel;
    const leftCtx = leftCanvas.getContext("2d");
    const rightCtx = rightCanvas.getContext("2d");
    if (!leftCtx || !rightCtx) return;

    leftCtx.clearRect(0, 0, leftCanvas.width, leftCanvas.height);
    rightCtx.clearRect(0, 0, rightCanvas.width, rightCanvas.height);

    const trimmed = currentLabel.trim();
    if (!trimmed) {
      leftTexture.needsUpdate = true;
      rightTexture.needsUpdate = true;
      return;
    }

    const parts = trimmed.split(/\s+/);
    const leftText = parts.length > 1 ? parts[0] : trimmed.slice(0, Math.ceil(trimmed.length / 2));
    const rightText =
      parts.length > 1 ? parts.slice(1).join(" ") : trimmed.slice(Math.ceil(trimmed.length / 2));

    // Resolve New Black display font (--font-newblack) in pure editorial black, Title Case
    const rootStyle = getComputedStyle(document.documentElement);
    const bodyStyle = getComputedStyle(document.body);
    const newBlackFamily =
      rootStyle.getPropertyValue("--font-newblack").trim() ||
      bodyStyle.getPropertyValue("--font-newblack").trim() ||
      "sans-serif";

    const fontStr = `500 88px ${newBlackFamily}, sans-serif`;
    const gapPad = 18;

    leftCtx.font = fontStr;
    leftCtx.textAlign = "right";
    leftCtx.textBaseline = "alphabetic";
    leftCtx.fillStyle = "#080808";
    leftCtx.fillText(leftText, leftCanvas.width - gapPad, leftCanvas.height * 0.78);

    rightCtx.font = fontStr;
    rightCtx.textAlign = "left";
    rightCtx.textBaseline = "alphabetic";
    rightCtx.fillStyle = "#080808";
    rightCtx.fillText(rightText, gapPad, rightCanvas.height * 0.78);

    leftTexture.needsUpdate = true;
    rightTexture.needsUpdate = true;
  };

  redraw();
  return { leftTexture, rightTexture, redraw };
}

function checkReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function wrapSymmetric(value: number, span: number): number {
  if (span <= 0) return value;
  const half = span * 0.5;
  return ((((value + half) % span) + span) % span) - half;
}

function smoothRange(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(edge1 - edge0, 0.0001)));
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5 ? 4 * clamped * clamped * clamped : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 4);
}

function linearRange(edge0: number, edge1: number, x: number): number {
  return Math.max(0, Math.min(1, (x - edge0) / Math.max(edge1 - edge0, 0.0001)));
}

function easeOutExpo(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped >= 1 ? 1 : 1 - Math.pow(2, -10 * clamped);
}

export function useReelCarousel({
  containerRef,
  stageRef,
  cursorRef,
  streamItems,
  title,
  focusedIndex,
  edgeFilter,
  driftSpeed,
  curveDepth,
  edgeFlare,
  filterStrength,
  enableAudio,
  dpr,
  onHoverIndexChange,
  onFocusIndexChange,
  onHeroStateChange,
}: UseReelCarouselParams): void {
  const focusedIndexRef = useRef<number | null>(focusedIndex);
  const titleRef = useRef(title);
  const redrawWordmarkRef = useRef<((nextLabel?: string) => void) | null>(null);
  const edgeFilterRef = useRef<EdgeFilterMode>(edgeFilter);
  const driftSpeedRef = useRef(driftSpeed);
  const curveDepthRef = useRef(curveDepth);
  const edgeFlareRef = useRef(edgeFlare);
  const filterStrengthRef = useRef(filterStrength);
  const enableAudioRef = useRef(enableAudio);
  const onHoverChangeRef = useRef(onHoverIndexChange);
  const onFocusChangeRef = useRef(onFocusIndexChange);
  const onHeroStateChangeRef = useRef(onHeroStateChange);
  const wakeLoopRef = useRef<(() => void) | null>(null);
  const focusSlotRef = useRef<((index: number) => void) | null>(null);

  focusedIndexRef.current = focusedIndex;
  titleRef.current = title;
  edgeFilterRef.current = edgeFilter;
  driftSpeedRef.current = driftSpeed;
  curveDepthRef.current = curveDepth;
  edgeFlareRef.current = edgeFlare;
  filterStrengthRef.current = filterStrength;
  enableAudioRef.current = enableAudio;
  onHoverChangeRef.current = onHoverIndexChange;
  onFocusChangeRef.current = onFocusIndexChange;
  onHeroStateChangeRef.current = onHeroStateChange;

  // Redraw 2D wordmark textures strictly when title text changes (never during slider drags)
  useEffect(() => {
    redrawWordmarkRef.current?.(title);
    wakeLoopRef.current?.();
  }, [title]);

  // Restart focused clip strictly when focusedIndex changes
  useEffect(() => {
    if (focusedIndex !== null) {
      focusSlotRef.current?.(focusedIndex);
    }
    wakeLoopRef.current?.();
  }, [focusedIndex]);

  // Wake render loop when tuning controls change (zero allocations, zero texture uploads)
  useEffect(() => {
    wakeLoopRef.current?.();
  }, [edgeFilter, driftSpeed, curveDepth, edgeFlare, filterStrength]);

  // Mount Three.js horizontal video filmstrip, scroll/hover/click physics, and full disposal
  useEffect(() => {
    const container = containerRef.current;
    const stage = stageRef.current;
    if (!container || !stage || streamItems.length === 0) return;

    const isReducedMotion = checkReducedMotion();
    const initialWidth = Math.max(stage.clientWidth, 1);
    const initialHeight = Math.max(stage.clientHeight, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      FILMSTRIP_MOTION.CAMERA_FOV_DEG,
      initialWidth / initialHeight,
      0.1,
      50,
    );
    camera.position.set(0, 0, FILMSTRIP_MOTION.CAMERA_Z);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    stage.appendChild(canvas);

    const pixelRatio = Math.min(dpr ?? window.devicePixelRatio ?? 1, 2);
    const fboPixelRatio = Math.min(pixelRatio, 1.75);
    renderer.setPixelRatio(pixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setSize(initialWidth, initialHeight, false);
    // Exact sRGB warm alabaster gallery ground (#f1f0ee) so full-canvas Gaussian fog bleeds cleanly with zero dark halos
    renderer.setClearColor(new THREE.Color(241 / 255, 240 / 255, 238 / 255), 1);

    // Full-canvas multi-pass separable Gaussian fog FBO pipeline (capped DPR for locked 60-120fps on Retina/4K)
    const createTarget = (w: number, h: number) =>
      new THREE.WebGLRenderTarget(Math.max(w, 1), Math.max(h, 1), {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        depthBuffer: false,
        stencilBuffer: false,
      });

    let rtWidth = Math.max(Math.round(initialWidth * fboPixelRatio), 1);
    let rtHeight = Math.max(Math.round(initialHeight * fboPixelRatio), 1);
    const sceneTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: true,
      stencilBuffer: false,
    });
    const medTargetA = createTarget(Math.round(rtWidth * 0.45), Math.round(rtHeight * 0.45));
    const medTargetB = createTarget(Math.round(rtWidth * 0.45), Math.round(rtHeight * 0.45));
    const wideTargetA = createTarget(Math.round(rtWidth * 0.2), Math.round(rtHeight * 0.2));
    const wideTargetB = createTarget(Math.round(rtWidth * 0.2), Math.round(rtHeight * 0.2));

    const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const postScene = new THREE.Scene();
    const postGeometry = new THREE.PlaneGeometry(2, 2);
    const blurMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uSource: { value: sceneTarget.texture },
        uTexelStep: { value: new THREE.Vector2(0, 0) },
        uScrollEnergy: { value: 0 },
      },
      vertexShader: POST_VERTEX_SHADER,
      fragmentShader: GAUSSIAN_BLUR_FRAGMENT_SHADER,
      depthWrite: false,
      depthTest: false,
    });
    const compositeMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uSharpTex: { value: sceneTarget.texture },
        uMedBlurTex: { value: medTargetB.texture },
        uWideFogTex: { value: wideTargetB.texture },
        uFocusProgress: { value: 0 },
        uFilterCrawlStart: { value: 0.6 },
        uCrawlEnergy: { value: 0 },
        uMouseParallax: { value: new THREE.Vector2(0, 0) },
        uScrollVel: { value: 0 },
        uFilterMode: { value: EDGE_FILTER_INDEX[edgeFilterRef.current] ?? 0 },
        uFilterStrength: { value: filterStrengthRef.current },
        uTime: { value: 0 },
      },
      vertexShader: POST_VERTEX_SHADER,
      fragmentShader: FOG_COMPOSITE_FRAGMENT_SHADER,
      depthWrite: false,
      depthTest: false,
    });
    const postQuad = new THREE.Mesh(postGeometry, blurMaterial);
    postQuad.frustumCulled = false;
    postScene.add(postQuad);

    const resizeRenderTargets = (w: number, h: number) => {
      rtWidth = Math.max(Math.round(w * fboPixelRatio), 1);
      rtHeight = Math.max(Math.round(h * fboPixelRatio), 1);
      sceneTarget.setSize(rtWidth, rtHeight);
      const medW = Math.max(Math.round(rtWidth * 0.45), 1);
      const medH = Math.max(Math.round(rtHeight * 0.45), 1);
      medTargetA.setSize(medW, medH);
      medTargetB.setSize(medW, medH);
      const wideW = Math.max(Math.round(rtWidth * 0.2), 1);
      const wideH = Math.max(Math.round(rtHeight * 0.2), 1);
      wideTargetA.setSize(wideW, wideH);
      wideTargetB.setSize(wideW, wideH);
    };

    const renderPipeline = (
      currentFocusProgress: number,
      filterCrawlStart: number,
      crawlEnergy: number,
      parallaxX: number,
      parallaxY: number,
      scrollVel: number,
    ) => {
      // Pass 1: Render 100% sharp curved video strip onto warm alabaster ground
      renderer.setRenderTarget(sceneTarget);
      renderer.render(scene, camera);

      if (currentFocusProgress < 0.995) {
        const medStepX = 1.65 / Math.max(medTargetA.width, 1);
        const medStepY = 1.65 / Math.max(medTargetA.height, 1);
        const wideStepX = 2.4 / Math.max(wideTargetA.width, 1);
        const wideStepY = 2.4 / Math.max(wideTargetA.height, 1);

        postQuad.material = blurMaterial;
        blurMaterial.uniforms.uScrollEnergy.value = Math.min(
          Math.abs(scrollVel) * 0.22 + crawlEnergy * 0.45,
          0.68,
        );

        // Pass 2: Medium separable Gaussian (H -> V)
        blurMaterial.uniforms.uSource.value = sceneTarget.texture;
        blurMaterial.uniforms.uTexelStep.value.set(medStepX, 0);
        renderer.setRenderTarget(medTargetA);
        renderer.render(postScene, postCamera);

        blurMaterial.uniforms.uSource.value = medTargetA.texture;
        blurMaterial.uniforms.uTexelStep.value.set(0, medStepY);
        renderer.setRenderTarget(medTargetB);
        renderer.render(postScene, postCamera);

        // Pass 3: Wide creamy atmospheric Gaussian fog (2x separable H -> V at quarter res)
        blurMaterial.uniforms.uSource.value = medTargetB.texture;
        blurMaterial.uniforms.uTexelStep.value.set(wideStepX, 0);
        renderer.setRenderTarget(wideTargetA);
        renderer.render(postScene, postCamera);

        blurMaterial.uniforms.uSource.value = wideTargetA.texture;
        blurMaterial.uniforms.uTexelStep.value.set(0, wideStepY);
        renderer.setRenderTarget(wideTargetB);
        renderer.render(postScene, postCamera);

        blurMaterial.uniforms.uSource.value = wideTargetB.texture;
        blurMaterial.uniforms.uTexelStep.value.set(wideStepX * 1.45, 0);
        renderer.setRenderTarget(wideTargetA);
        renderer.render(postScene, postCamera);

        blurMaterial.uniforms.uSource.value = wideTargetA.texture;
        blurMaterial.uniforms.uTexelStep.value.set(0, wideStepY * 1.45);
        renderer.setRenderTarget(wideTargetB);
        renderer.render(postScene, postCamera);
      }

      // Final pass: Composite razor-sharp center + crawling living optical edge filter to screen
      postQuad.material = compositeMaterial;
      compositeMaterial.uniforms.uFocusProgress.value = currentFocusProgress;
      compositeMaterial.uniforms.uFilterCrawlStart.value = filterCrawlStart;
      compositeMaterial.uniforms.uCrawlEnergy.value = crawlEnergy;
      compositeMaterial.uniforms.uMouseParallax.value.set(parallaxX, parallaxY);
      compositeMaterial.uniforms.uScrollVel.value = scrollVel;
      compositeMaterial.uniforms.uFilterMode.value = EDGE_FILTER_INDEX[edgeFilterRef.current] ?? 0;
      compositeMaterial.uniforms.uFilterStrength.value = Math.max(0, smoothFilterStrength);
      compositeMaterial.uniforms.uTime.value = performance.now() * 0.001;
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);
    };

    const fallbackTexture = createPlaceholderTexture();
    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin("anonymous");

    const sharedGeometry = new THREE.PlaneGeometry(
      1,
      1,
      FILMSTRIP_MOTION.MESH_SEGMENTS_X,
      FILMSTRIP_MOTION.MESH_SEGMENTS_Y,
    );

    const mediaAbortController = new AbortController();
    let isDisposed = false;
    const mountTimeMs = performance.now();

    const assets: MediaAsset[] = streamItems.map((item, idx) => {
      const asset: MediaAsset = {
        texture: fallbackTexture,
        video: null,
        aspect: FILMSTRIP_MOTION.CARD_ASPECT,
      };

      if (item.mediaType === "video") {
        const video = document.createElement("video");
        // Set crossOrigin before src so CDN redirects satisfy WebGL texImage2D CORS
        video.crossOrigin = "anonymous";
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = idx <= 4 ? "auto" : "metadata";
        video.src = item.src;

        const videoTexture = new THREE.VideoTexture(video);
        videoTexture.minFilter = THREE.LinearFilter;
        videoTexture.magFilter = THREE.LinearFilter;
        videoTexture.generateMipmaps = false;
        videoTexture.colorSpace = THREE.NoColorSpace;

        asset.texture = videoTexture;
        asset.video = video;

        const handleVideoReady = () => {
          if (isDisposed) return;
          if (video.videoWidth > 0 && video.videoHeight > 0) {
            asset.aspect = video.videoWidth / video.videoHeight;
          }
          if (video.readyState >= 2) {
            videoTexture.needsUpdate = true;
          }
          wakeLoopRef.current?.();
        };

        const listenerOpts = { signal: mediaAbortController.signal };
        video.addEventListener("loadedmetadata", handleVideoReady, listenerOpts);
        video.addEventListener("loadeddata", handleVideoReady, listenerOpts);
        video.addEventListener("canplay", handleVideoReady, listenerOpts);
        video.addEventListener("playing", handleVideoReady, listenerOpts);

        // Pre-warm first 5 visible reels immediately so their first frames decode before the entrance wave fires
        if (idx <= 4) {
          video.play().catch(() => {});
        }
      } else {
        textureLoader.load(item.src, (loadedTexture) => {
          if (isDisposed) {
            loadedTexture.dispose();
            return;
          }
          loadedTexture.minFilter = THREE.LinearFilter;
          loadedTexture.magFilter = THREE.LinearFilter;
          loadedTexture.colorSpace = THREE.NoColorSpace;
          asset.texture = loadedTexture;

          const img = loadedTexture.image as {
            naturalWidth?: number;
            naturalHeight?: number;
          } | null;
          if (img?.naturalWidth && img?.naturalHeight) {
            asset.aspect = img.naturalWidth / img.naturalHeight;
          }
          wakeLoopRef.current?.();
        });
      }

      return asset;
    });

    const slotCount = Math.max(streamItems.length, FILMSTRIP_MOTION.MIN_RIBBON_SLOTS);
    const slots: StripSlot[] = Array.from({ length: slotCount }, (_, slotIdx) => {
      const itemIndex = slotIdx % assets.length;
      const uniforms = {
        uTexture: { value: fallbackTexture },
        uPlaneAspect: { value: FILMSTRIP_MOTION.CARD_ASPECT },
        uMediaAspect: { value: FILMSTRIP_MOTION.CARD_ASPECT },
        uOpacity: { value: 1 },
        uDimFactor: { value: 1 },
        uHoverPos: { value: new THREE.Vector2(0, 0) },
        uHoverVel: { value: new THREE.Vector2(0, 0) },
        uHoverWeight: { value: 0 },
        uHoverYield: { value: isReducedMotion ? 0 : 1 },
        uScrollVel: { value: 0 },
        uScrollFlex: { value: isReducedMotion ? 0 : 1 },
        uFocusProgress: { value: 0 },
        uHalfFrustumWidth: { value: 3.2 },
        uConcaveDepth: { value: FILMSTRIP_MOTION.CONCAVE_DEPTH },
        uEdgeFlareStrength: { value: FILMSTRIP_MOTION.EDGE_FLARE_STRENGTH },
        uMouseParallax: { value: new THREE.Vector2(0, 0) },
        uClipInset: {
          value: new THREE.Vector2(
            FILMSTRIP_MOTION.HOVER_CLIP_INSET_X,
            FILMSTRIP_MOTION.HOVER_CLIP_INSET_Y,
          ),
        },
        uFocusClipInset: { value: new THREE.Vector2(0, 0) },
        uMeltProgress: { value: 0 },
        uWaveEnergy: { value: 0 },
      };

      const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: true,
      });

      const mesh = new THREE.Mesh(sharedGeometry, material);
      scene.add(mesh);

      return {
        mesh,
        material,
        itemIndex,
        hoverWeight: 0,
        hoverPartX: 0,
        dimFactor: 1,
        currentX: 0,
      };
    });

    const wordmark = createSplitWordmarkTextures(titleRef.current);
    redrawWordmarkRef.current = wordmark.redraw;
    const wordmarkGeometry = new THREE.PlaneGeometry(1, 1, 32, 8);
    const createWordmarkMat = (tex: THREE.Texture) =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTexture: { value: tex },
          uHalfFrustumWidth: { value: 3.2 },
          uConcaveDepth: { value: FILMSTRIP_MOTION.CONCAVE_DEPTH },
          uEdgeFlareStrength: { value: FILMSTRIP_MOTION.EDGE_FLARE_STRENGTH },
          uCardHalfHeight: { value: 0.5 },
          uWordmarkHeight: { value: 0.2 },
          uFocusProgress: { value: 0 },
          uOpacity: { value: 1 },
        },
        vertexShader: WORDMARK_VERTEX_SHADER,
        fragmentShader: WORDMARK_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
      });

    const leftWordmarkMaterial = createWordmarkMat(wordmark.leftTexture);
    const rightWordmarkMaterial = createWordmarkMat(wordmark.rightTexture);
    const leftWordmarkMesh = new THREE.Mesh(wordmarkGeometry, leftWordmarkMaterial);
    const rightWordmarkMesh = new THREE.Mesh(wordmarkGeometry, rightWordmarkMaterial);
    leftWordmarkMesh.renderOrder = 2;
    rightWordmarkMesh.renderOrder = 2;
    scene.add(leftWordmarkMesh);
    scene.add(rightWordmarkMesh);

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (isDisposed) return;
        wordmark.redraw();
        wakeLoopRef.current?.();
      });
    }

    // Pre-compile WebGL programs up front so frame 1 of the page-load wave has zero shader-compile stutter
    renderer.compile(scene, camera);
    postQuad.material = blurMaterial;
    renderer.compile(postScene, postCamera);
    postQuad.material = compositeMaterial;
    renderer.compile(postScene, postCamera);

    const basePos = new THREE.Vector3();
    const focusPos = new THREE.Vector3(0, 0, FILMSTRIP_MOTION.FOCUS_Z);

    let viewHeight = initialHeight;
    let frustumWidth = 6;
    let frustumHeight = 3.5;
    let cardWidth = 1.8;
    let cardHeight = 1.0;
    let slotStep = 1.9;
    let totalLoopWidth = slotStep * slots.length;
    let focusWidth = 3.2;
    let focusHeight = 1.8;
    let heroWidthPx = Math.round(initialWidth * 0.72);
    let heroHeightPx = Math.round(heroWidthPx / FILMSTRIP_MOTION.CARD_ASPECT);
    let heroReadyEmitted = false;
    let lastHeroVideo: HTMLVideoElement | null = null;

    let wordmarkLeftRestX = -0.4;
    let wordmarkRightRestX = 0.4;
    let wordmarkRestY = 0.5;

    const syncMetrics = (width: number, height: number) => {
      const safeW = Math.max(width, 1);
      const safeH = Math.max(height, 1);
      viewHeight = safeH;
      const aspect = safeW / safeH;

      camera.aspect = aspect;
      camera.updateProjectionMatrix();

      const verticalFovRad = (FILMSTRIP_MOTION.CAMERA_FOV_DEG * Math.PI) / 180;
      frustumHeight = 2 * Math.tan(verticalFovRad / 2) * FILMSTRIP_MOTION.CAMERA_Z;
      frustumWidth = frustumHeight * aspect;

      const isNarrow = safeW < 760;
      const widthRatio = isNarrow
        ? FILMSTRIP_MOTION.MOBILE_CARD_WIDTH_RATIO
        : FILMSTRIP_MOTION.DESKTOP_CARD_WIDTH_RATIO;

      cardWidth = Math.min(
        frustumWidth * widthRatio,
        frustumHeight * 0.42 * FILMSTRIP_MOTION.CARD_ASPECT,
      );
      cardHeight = cardWidth / FILMSTRIP_MOTION.CARD_ASPECT;
      slotStep = cardWidth * (1 + FILMSTRIP_MOTION.GAP_RATIO);
      totalLoopWidth = Math.max(slotStep * slots.length, 0.001);

      const focusDepth = FILMSTRIP_MOTION.CAMERA_Z - FILMSTRIP_MOTION.FOCUS_Z;
      const focusFrustumHeight = 2 * Math.tan(verticalFovRad / 2) * focusDepth;
      const focusFrustumWidth = focusFrustumHeight * aspect;

      focusWidth = Math.min(
        focusFrustumWidth * FILMSTRIP_MOTION.FOCUS_WIDTH_RATIO,
        focusFrustumHeight * 0.62 * FILMSTRIP_MOTION.CARD_ASPECT,
      );
      focusHeight = focusWidth / FILMSTRIP_MOTION.CARD_ASPECT;

      // Exact settled hero pixel dimensions (matching camera 0.34 push-in) for pixel-aligned editorial HUD
      const settledDepth = Math.max(
        0.5,
        FILMSTRIP_MOTION.CAMERA_Z - 0.34 - FILMSTRIP_MOTION.FOCUS_Z,
      );
      const settledFrustumH = 2 * Math.tan(verticalFovRad / 2) * settledDepth;
      const settledFrustumW = settledFrustumH * aspect;
      heroWidthPx = Math.min(safeW - 32, Math.round((focusWidth / settledFrustumW) * safeW));
      heroHeightPx = Math.min(safeH - 96, Math.round((focusHeight / settledFrustumH) * safeH));
      if (heroReadyEmitted) {
        onHeroStateChangeRef.current({
          ready: true,
          video: lastHeroVideo,
          widthPx: heroWidthPx,
          heightPx: heroHeightPx,
        });
      }

      const halfW = frustumWidth * 0.5;
      const depthScale = isNarrow ? 0.55 : 1.0;
      const flareScale = isNarrow ? 0.5 : 1.0;
      slots.forEach((slot) => {
        slot.material.uniforms.uHalfFrustumWidth.value = halfW;
        slot.material.uniforms.uConcaveDepth.value = FILMSTRIP_MOTION.CONCAVE_DEPTH * depthScale;
        slot.material.uniforms.uEdgeFlareStrength.value =
          FILMSTRIP_MOTION.EDGE_FLARE_STRENGTH * flareScale;
      });

      // Split curved New Black wordmark ("Reel" left, "Carousel" right) tucked cleanly above centered video
      const halfWordmarkW = cardWidth * 0.52;
      const wordmarkHeight = halfWordmarkW * (220 / 900);
      const visibleCardTop = cardHeight * (0.5 - FILMSTRIP_MOTION.HOVER_CLIP_INSET_Y);
      wordmarkRestY = visibleCardTop + wordmarkHeight * 0.5 + cardHeight * 0.022;
      // Slight left joint bias so shorter "Reel" + longer "Carousel" balance optically over dead-center
      const jointX = -halfWordmarkW * 0.16;
      wordmarkLeftRestX = jointX - halfWordmarkW * 0.5;
      wordmarkRightRestX = jointX + halfWordmarkW * 0.5;

      leftWordmarkMesh.position.set(wordmarkLeftRestX, wordmarkRestY, 0);
      rightWordmarkMesh.position.set(wordmarkRightRestX, wordmarkRestY, 0);
      leftWordmarkMesh.scale.set(halfWordmarkW, wordmarkHeight, 1);
      rightWordmarkMesh.scale.set(halfWordmarkW, wordmarkHeight, 1);

      [leftWordmarkMaterial, rightWordmarkMaterial].forEach((mat) => {
        mat.uniforms.uHalfFrustumWidth.value = halfW;
        mat.uniforms.uConcaveDepth.value = FILMSTRIP_MOTION.CONCAVE_DEPTH * depthScale;
        mat.uniforms.uEdgeFlareStrength.value = FILMSTRIP_MOTION.EDGE_FLARE_STRENGTH * flareScale;
        mat.uniforms.uCardHalfHeight.value = cardHeight * 0.5;
        mat.uniforms.uWordmarkHeight.value = wordmarkHeight;
      });
    };

    syncMetrics(initialWidth, initialHeight);

    let targetScrollX = 0;
    let midScrollX = 0;
    let currentScrollX = 0;
    let smoothScrollVel = 0;
    let loadProgress = isReducedMotion ? 1 : 0;
    let isEntranceUnlocked = isReducedMotion;
    const totalVideoAssets = assets.filter((a) => a.video !== null).length;
    const minReadyVideosForEntrance = Math.min(3, totalVideoAssets);
    const visibleAssetIndices = new Set<number>();
    let driftWeight = isReducedMotion ? 1 : 0;
    let driftDirection = 1;
    let smoothDriftSpeed = Math.max(0, driftSpeedRef.current);
    let smoothCurveDepth = curveDepthRef.current;
    let smoothEdgeFlare = edgeFlareRef.current;
    let smoothFilterStrength = Math.max(0, filterStrengthRef.current);

    let pointerInside = false;
    let pointerNdcX = 0;
    let pointerNdcY = 0;
    let pointerPxX = initialWidth * 0.5;
    let pointerPxY = initialHeight * 0.5;
    let smoothCursorX = initialWidth * 0.5;
    let smoothCursorY = initialHeight * 0.5;
    let smoothParallaxX = 0;
    let smoothParallaxY = 0;

    let targetHoverPosX = 0;
    let targetHoverPosY = 0;
    let smoothHoverPosX = 0;
    let smoothHoverPosY = 0;

    let impulseVelX = 0;
    let impulseVelY = 0;
    let smoothHoverVelX = 0;
    let smoothHoverVelY = 0;

    let lastClientX: number | null = null;
    let lastClientY: number | null = null;
    let cachedRect = stage.getBoundingClientRect();

    let hoveredIndex: number | null = null;
    let lastFocusedIndex = 0;
    let focusProgress = 0;
    let focusScrollStart = 0;
    let focusScrollTarget = 0;
    let lastFilterCrawlStart = 0.6;
    let lastCrawlEnergy = 0;

    let isVisible = true;
    let isTabHidden = document.hidden;
    let rafId = 0;
    let lastFrameTime = 0;
    let resizeTimeout: ReturnType<typeof setTimeout> | null = null;

    const pauseAllVideos = () => {
      assets.forEach((asset) => {
        if (asset.video && !asset.video.paused) {
          asset.video.pause();
        }
      });
    };

    const hitTestRow = (
      ndcX: number,
      ndcY: number,
    ): { slotIndex: number; itemIndex: number; localX: number; localY: number } | null => {
      const halfFrustumW = Math.max(frustumWidth * 0.5, 0.001);
      const tanHalfFov = Math.tan(((FILMSTRIP_MOTION.CAMERA_FOV_DEG * Math.PI) / 180) * 0.5);
      const halfW = cardWidth * 0.5;
      const halfH = cardHeight * 0.5;

      for (let i = 0; i < slots.length; i += 1) {
        const slot = slots[i];
        const relX = slot.currentX / halfFrustumW;
        const absNormX = Math.abs(relX);
        const x2 = relX * relX;
        const centerPressure = Math.exp(-1.85 * x2);
        const edgeRamp = Math.max(0, (absNormX - 0.48) / 0.52);

        const concaveDepth = slot.material.uniforms.uConcaveDepth.value as number;
        const flareStrength = slot.material.uniforms.uEdgeFlareStrength.value as number;
        const slotZ = -concaveDepth * centerPressure;
        const effectiveHalfH = halfH * (1 + 0.26 * x2 + Math.pow(edgeRamp, 2.15) * flareStrength);

        const depthDist = Math.max(0.5, FILMSTRIP_MOTION.CAMERA_Z - slotZ);
        const planeHalfH = tanHalfFov * depthDist;
        const planeHalfW = planeHalfH * camera.aspect;
        const worldX = ndcX * planeHalfW;
        const worldY = ndcY * planeHalfH;

        const dx = worldX - slot.currentX;
        if (Math.abs(dx) <= halfW && Math.abs(worldY) <= effectiveHalfH) {
          return {
            slotIndex: i,
            itemIndex: slot.itemIndex,
            localX: Math.max(-1, Math.min(1, dx / halfW)),
            localY: Math.max(-1, Math.min(1, worldY / effectiveHalfH)),
          };
        }
      }
      return null;
    };

    const isInsideFocusedPlane = (ndcX: number, ndcY: number): boolean => {
      const focusDepth = FILMSTRIP_MOTION.CAMERA_Z - FILMSTRIP_MOTION.FOCUS_Z;
      const verticalFovRad = (FILMSTRIP_MOTION.CAMERA_FOV_DEG * Math.PI) / 180;
      const focusFrustumHeight = 2 * Math.tan(verticalFovRad / 2) * focusDepth;
      const focusFrustumWidth = focusFrustumHeight * camera.aspect;
      const worldX = ndcX * (focusFrustumWidth * 0.5);
      const worldY = ndcY * (focusFrustumHeight * 0.5);
      return Math.abs(worldX) <= focusWidth * 0.5 && Math.abs(worldY) <= focusHeight * 0.5;
    };

    let focusedSlotIndex = 0;

    focusSlotRef.current = (itemIndex: number) => {
      const safeItem = Math.max(0, Math.min(assets.length - 1, itemIndex));
      lastFocusedIndex = safeItem;
      const focusedAsset = assets[safeItem];
      if (focusedAsset?.video) {
        focusedAsset.video.preload = "auto";
        focusedAsset.video.currentTime = 0;
        focusedAsset.video.play().catch(() => {});
      }
    };

    const renderFrame = (now: number) => {
      rafId = 0;
      if (!isVisible || isTabHidden) {
        lastFrameTime = 0;
        return;
      }

      const rawDt =
        lastFrameTime > 0 ? (now - lastFrameTime) / 1000 : FILMSTRIP_MOTION.DEFAULT_DELTA_SECONDS;
      const dt = Math.min(rawDt, FILMSTRIP_MOTION.MAX_DELTA_SECONDS);
      lastFrameTime = now;

      const activeFocus = focusedIndexRef.current;
      if (activeFocus !== null) {
        lastFocusedIndex = activeFocus;
      }
      const focusTarget = activeFocus !== null ? 1 : 0;

      // Exponentially damp live tuning sliders (tau = 0.09s) for lag-free, step-free hardware-dial feel
      const knobAlpha = isReducedMotion ? 1 : 1 - Math.exp(-dt / 0.09);
      smoothDriftSpeed += (Math.max(0, driftSpeedRef.current) - smoothDriftSpeed) * knobAlpha;
      smoothCurveDepth += (curveDepthRef.current - smoothCurveDepth) * knobAlpha;
      smoothEdgeFlare += (edgeFlareRef.current - smoothEdgeFlare) * knobAlpha;
      smoothFilterStrength +=
        (Math.max(0, filterStrengthRef.current) - smoothFilterStrength) * knobAlpha;

      if (isReducedMotion) {
        midScrollX = targetScrollX;
        currentScrollX = targetScrollX;
        smoothScrollVel = 0;
        focusProgress = focusTarget;
        smoothHoverPosX = 0;
        smoothHoverPosY = 0;
        smoothHoverVelX = 0;
        smoothHoverVelY = 0;
      } else {
        // Hold page-load wave until first visible videos decode their first frame (max 450ms ceiling)
        if (!isEntranceUnlocked) {
          let readyCount = 0;
          for (let i = 0; i < assets.length; i += 1) {
            const vid = assets[i].video;
            if (vid && vid.readyState >= 2) readyCount += 1;
          }
          if (readyCount >= minReadyVideosForEntrance || now - mountTimeMs >= 450) {
            isEntranceUnlocked = true;
          }
        }

        // 2.6s continuous overlapping wave entrance (zero double-easing, zero dead stop before drift)
        if (isEntranceUnlocked && loadProgress < 1) {
          loadProgress = Math.min(1, loadProgress + dt / 2.6);
        }

        // Auto-drift inhales softly at 55% so upward rise hands momentum directly into horizontal glide
        const driftTarget =
          loadProgress >= 0.55 && hoveredIndex === null && activeFocus === null ? 1 : 0;
        const driftTau =
          driftTarget < driftWeight
            ? FILMSTRIP_MOTION.DRIFT_PAUSE_TAU_SECONDS
            : FILMSTRIP_MOTION.DRIFT_RESUME_TAU_SECONDS;
        const driftAlpha = 1 - Math.exp(-dt / driftTau);
        driftWeight += (driftTarget - driftWeight) * driftAlpha;

        const driftStep = smoothDriftSpeed * driftDirection * driftWeight * dt;
        targetScrollX += driftStep;
        midScrollX += driftStep;
        currentScrollX += driftStep;

        // Unhurried, non-colliding cinema timeline: 3.4s open / 2.9s close (100% smooth & reversible)
        if (focusTarget > focusProgress) {
          focusProgress = Math.min(1, focusProgress + dt / 3.4);
        } else if (focusTarget < focusProgress) {
          focusProgress = Math.max(0, focusProgress - dt / 2.9);
        }

        // Open Phase I (0 -> 48%): fluid ribbon glide to center with easeOutQuart handover (zero dead stop)
        const prevX = currentScrollX;
        if (focusTarget === 1 && focusProgress < 0.5) {
          const centerT = easeOutQuart(smoothRange(0.0, 0.48, focusProgress));
          currentScrollX = focusScrollStart + (focusScrollTarget - focusScrollStart) * centerT;
          targetScrollX = currentScrollX;
          midScrollX = currentScrollX;
        } else if (focusTarget === 1 || focusProgress > 0.01) {
          targetScrollX = currentScrollX;
          midScrollX = currentScrollX;
        } else {
          // Two-stage C1-continuous Lenis-weight horizontal scroll
          const alpha1 = 1 - Math.exp(-dt / FILMSTRIP_MOTION.SCROLL_STAGE_ONE_TAU_SECONDS);
          const alpha2 = 1 - Math.exp(-dt / FILMSTRIP_MOTION.SCROLL_STAGE_TWO_TAU_SECONDS);
          midScrollX += (targetScrollX - midScrollX) * alpha1;
          currentScrollX += (midScrollX - currentScrollX) * alpha2;
        }

        const rawVel = (currentScrollX - prevX) / Math.max(dt, 0.004);
        const clampedVel = Math.max(
          -FILMSTRIP_MOTION.MAX_SCROLL_VEL,
          Math.min(FILMSTRIP_MOTION.MAX_SCROLL_VEL, rawVel),
        );
        const velAlpha = 1 - Math.exp(-dt / FILMSTRIP_MOTION.SCROLL_VEL_TAU_SECONDS);
        smoothScrollVel += (clampedVel - smoothScrollVel) * velAlpha;

        // Calm over-damped 2-stage silk hover velocity (zero jiggle, zero overshoot)
        const posAlpha = 1 - Math.exp(-dt / 0.28);
        smoothHoverPosX += (targetHoverPosX - smoothHoverPosX) * posAlpha;
        smoothHoverPosY += (targetHoverPosY - smoothHoverPosY) * posAlpha;

        const hAlpha1 = 1 - Math.exp(-dt / FILMSTRIP_MOTION.HOVER_VEL_STAGE_ONE_TAU_SECONDS);
        const hAlpha2 = 1 - Math.exp(-dt / FILMSTRIP_MOTION.HOVER_VEL_STAGE_TWO_TAU_SECONDS);
        smoothHoverVelX += (impulseVelX - smoothHoverVelX) * hAlpha1;
        smoothHoverVelY += (impulseVelY - smoothHoverVelY) * hAlpha1;
        impulseVelX *= 1 - hAlpha2;
        impulseVelY *= 1 - hAlpha2;

        // Weighted 3D orbital camera parallax (relaxes cleanly to center during focus playback)
        const parallaxAlpha = 1 - Math.exp(-dt / 0.26);
        const targetPX = pointerInside && activeFocus === null ? pointerNdcX : 0;
        const targetPY = pointerInside && activeFocus === null ? pointerNdcY : 0;
        smoothParallaxX += (targetPX - smoothParallaxX) * parallaxAlpha;
        smoothParallaxY += (targetPY - smoothParallaxY) * parallaxAlpha;
      }

      // Compute wrapped horizontal positions first so live hit-test & Act I centering are exact
      for (let i = 0; i < slots.length; i += 1) {
        slots[i].currentX = wrapSymmetric(i * slotStep - currentScrollX, totalLoopWidth);
      }

      const isClosing = focusTarget === 0 && focusProgress > 0.0005;
      const closeP = 1 - focusProgress;

      // Asymmetric Open vs Close choreography: overlapping flow on Open, non-colliding 2-phase re-assembly on Close
      let expandT = 0;
      let clipOpenT = 0;

      let rawFilterCrawlStart = 0.6;

      if (isClosing) {
        // Close Phase 1 (0 -> 46%): hero folds completely back to card size FIRST while filter hugs outside its border
        expandT = 1 - easeInOutCubic(smoothRange(0.0, 0.46, closeP));
        clipOpenT = 1 - easeInOutCubic(smoothRange(0.0, 0.4, closeP));

        // Close Phase 2->3: filter glides inward behind shrinking hero border, then recedes cleanly to resting 0.60
        const filterReturn = easeOutQuart(smoothRange(0.18, 0.54, closeP));
        const filterRecede = easeInOutCubic(smoothRange(0.74, 1.0, closeP));
        rawFilterCrawlStart = 1.16 - filterReturn * 0.88 + filterRecede * 0.32;
        lastCrawlEnergy = Math.sin(smoothRange(0.32, 0.96, closeP) * Math.PI) * 0.78;
      } else {
        // Open: 1) center glide (0->36%), 2) filter crawls inward FIRST over solid neighbors (14->48%),
        //       3) neighbors push smoothly outward L/R (38->78%), 4) hero clip-path expands strictly outward (56->100%)
        const crawlIn = easeInOutCubic(smoothRange(0.14, 0.48, focusProgress));
        const crawlExhale = easeInOutCubic(smoothRange(0.62, 1.0, focusProgress));
        rawFilterCrawlStart = 0.6 - crawlIn * 0.34 + crawlExhale * 0.9;
        lastCrawlEnergy = Math.sin(smoothRange(0.14, 0.88, focusProgress) * Math.PI);

        expandT = easeOutQuart(smoothRange(0.56, 0.96, focusProgress));
        clipOpenT = easeInOutCubic(smoothRange(0.6, 1.0, focusProgress));
      }

      // Guard: filter edge always stays cleanly OUTSIDE the clicked/hero clip's live border on both Open & Close
      const heroSafeEdge = 0.27 + expandT * 0.42;
      lastFilterCrawlStart = Math.max(rawFilterCrawlStart, heroSafeEdge);

      // Subtle poised camera push-in during hero reveal
      const camPushIn = expandT * 0.34;
      const camOrbitX = smoothParallaxX * 0.58 * (1 - expandT);
      const camOrbitY = smoothParallaxY * 0.24 * (1 - expandT);
      const camOrbitZ =
        FILMSTRIP_MOTION.CAMERA_Z - Math.abs(smoothParallaxX) * 0.14 * (1 - expandT);

      camera.position.set(camOrbitX, camOrbitY, camOrbitZ - camPushIn);
      camera.lookAt(-camOrbitX * 0.18, -camOrbitY * 0.14, -0.45 * (1 - expandT));

      let nextHoveredSlot: number | null = null;
      if (pointerInside && activeFocus === null && focusProgress < 0.01) {
        const hit = hitTestRow(pointerNdcX, pointerNdcY);
        if (hit) {
          nextHoveredSlot = hit.slotIndex;
          targetHoverPosX = hit.localX;
          targetHoverPosY = hit.localY;
        } else {
          targetHoverPosX = 0;
          targetHoverPosY = 0;
        }
      } else {
        targetHoverPosX = 0;
        targetHoverPosY = 0;
      }

      if (nextHoveredSlot !== hoveredIndex) {
        hoveredIndex = nextHoveredSlot;
        onHoverChangeRef.current(hoveredIndex !== null ? slots[hoveredIndex].itemIndex : null);
      }

      const hoverAlpha = 1 - Math.exp(-dt / FILMSTRIP_MOTION.HOVER_WEIGHT_TAU_SECONDS);
      const visibleBoundX = frustumWidth * 0.5 + cardWidth * 1.4;
      visibleAssetIndices.clear();

      const hoveredSlotX =
        hoveredIndex !== null && activeFocus === null ? slots[hoveredIndex].currentX : 0;
      const focusCenterX = slots[focusedSlotIndex]?.currentX ?? 0;

      for (let i = 0; i < slots.length; i += 1) {
        const slot = slots[i];
        const isFocusedSlot = i === focusedSlotIndex && focusProgress > 0.0005;

        // Keep hovered border locked open on the clicked clip so it never shrinks/bounces on click
        const targetHover = isFocusedSlot
          ? 1
          : hoveredIndex === i && activeFocus === null && focusProgress < 0.01
            ? 1
            : 0;
        slot.hoverWeight = isReducedMotion
          ? 0
          : slot.hoverWeight + (targetHover - slot.hoverWeight) * hoverAlpha;

        // Magnetic neighbor parting on hover
        let targetPartX = 0;
        if (
          !isReducedMotion &&
          hoveredIndex !== null &&
          hoveredIndex !== i &&
          activeFocus === null &&
          focusProgress < 0.01
        ) {
          const dx = slot.currentX - hoveredSlotX;
          const side = dx >= 0 ? 1 : -1;
          const proximity = Math.abs(dx) < slotStep * 1.6 ? 0.038 : 0.018;
          targetPartX = side * cardWidth * proximity;
        }
        slot.hoverPartX += (targetPartX - slot.hoverPartX) * hoverAlpha;

        const targetDim =
          hoveredIndex !== null &&
          hoveredIndex !== i &&
          activeFocus === null &&
          focusProgress < 0.01
            ? 0.58
            : 1;
        slot.dimFactor += (targetDim - slot.dimFactor) * hoverAlpha;

        basePos.set(
          slot.currentX + slot.hoverPartX * (1 - smoothRange(0.0, 0.25, focusProgress)),
          0,
          0,
        );

        if (isFocusedSlot) {
          // Pure monotonic outward clip-path border expansion ONLY after reaching center (zero inward bounce)
          slot.mesh.position.set(
            basePos.x * (1 - expandT),
            0,
            basePos.z + (focusPos.z - basePos.z) * expandT,
          );
          slot.mesh.rotation.y = 0;
          const w = cardWidth + (focusWidth - cardWidth) * expandT;
          const h = cardHeight + (focusHeight - cardHeight) * expandT;
          slot.mesh.scale.set(w, h, 1);
          slot.mesh.renderOrder = 20;
          slot.material.uniforms.uOpacity.value = 1;
          slot.material.uniforms.uFocusProgress.value = expandT;

          // Counter-crop growing frame so borders unfold strictly outward with zero shrink/bounce
          const maxInsetX = Math.max(0, (1 - cardWidth / Math.max(w, 0.001)) * 0.5);
          const maxInsetY = Math.max(0, (1 - cardHeight / Math.max(h, 0.001)) * 0.5);
          slot.material.uniforms.uFocusClipInset.value.set(
            maxInsetX * (1 - clipOpenT),
            maxInsetY * (1 - clipOpenT),
          );
          slot.material.uniforms.uMeltProgress.value = 0;
        } else if (focusProgress > 0.0005) {
          // Neighbors stay 100% solid while filter crawls over them, THEN curve smoothly away L/R along V-mouth
          const dxFromCenter = slot.currentX - focusCenterX;
          const side = dxFromCenter >= 0 ? 1 : -1;
          const distSlots = Math.abs(dxFromCenter) / Math.max(slotStep, 0.001);

          let moveT = 0;
          if (isClosing) {
            // Close Phase 2 (44 -> 88%): inner neighbor leads inward FIRST, outer clip follows behind (zero overlap)
            const inStart = distSlots <= 1.5 ? 0.44 : 0.48;
            const inEnd = distSlots <= 1.5 ? 0.82 : 0.88;
            moveT = 1 - easeOutQuart(smoothRange(inStart, inEnd, closeP));
          } else {
            // Open Phase 3 (38 -> 78%): outer clip leads outward FIRST, inner neighbor pushes behind (zero overlap)
            const outStart = distSlots > 1.5 ? 0.38 : 0.41;
            const outEnd = distSlots > 1.5 ? 0.74 : 0.78;
            moveT = easeInOutCubic(smoothRange(outStart, outEnd, focusProgress));
          }

          // Curved outward sweep along the concave bowl & V-flare (melt only at far outer exit tail)
          basePos.x += side * moveT * (frustumWidth * 0.68);
          basePos.z -= moveT * 0.55;
          const tailMelt = smoothRange(0.74, 1.0, moveT);

          slot.mesh.position.copy(basePos);
          slot.mesh.rotation.y = -side * moveT * 0.28;
          slot.mesh.scale.set(cardWidth, cardHeight, 1);
          slot.mesh.renderOrder = hoveredIndex === i ? 10 : 1;
          slot.material.uniforms.uOpacity.value = 1;
          slot.material.uniforms.uFocusProgress.value = 0;
          slot.material.uniforms.uFocusClipInset.value.set(0, 0);
          slot.material.uniforms.uMeltProgress.value = tailMelt;
        } else {
          // Continuous outward bottom-up ripple starting right at the bottom viewport edge (zero invisible delay)
          if (loadProgress < 1) {
            const distFromCenter = Math.abs(slot.currentX) / Math.max(slotStep, 0.001);
            const sStart = Math.min(0.18, distFromCenter * 0.065);
            const sEnd = Math.min(0.92, sStart + 0.68);
            const riseT = easeOutExpo(linearRange(sStart, sEnd, loadProgress));
            const startOffsetY = frustumHeight * 0.5 + cardHeight * 0.62;
            basePos.y -= (1 - riseT) * startOffsetY;
          }

          slot.mesh.position.copy(basePos);
          slot.mesh.rotation.y = 0;
          slot.mesh.scale.set(cardWidth, cardHeight, 1);
          slot.mesh.renderOrder = hoveredIndex === i ? 10 : 1;
          slot.material.uniforms.uOpacity.value = 1;
          slot.material.uniforms.uFocusProgress.value = 0;
          slot.material.uniforms.uFocusClipInset.value.set(0, 0);
          slot.material.uniforms.uMeltProgress.value = 0;
        }

        const isNearViewport = Math.abs(basePos.x) <= visibleBoundX;
        const isNotMelted = (slot.material.uniforms.uMeltProgress.value as number) < 0.995;
        const isShown =
          slot.material.uniforms.uOpacity.value > 0.005 &&
          isNotMelted &&
          (isNearViewport || isFocusedSlot);
        slot.mesh.visible = isShown;
        if (isShown) {
          visibleAssetIndices.add(slot.itemIndex);
        }

        const asset = assets[slot.itemIndex];
        const readyTex =
          !asset.video || asset.video.readyState >= 2 ? asset.texture : fallbackTexture;
        const uniforms = slot.material.uniforms;
        uniforms.uTexture.value = readyTex;
        uniforms.uMediaAspect.value = asset.aspect;
        uniforms.uDimFactor.value = slot.dimFactor;
        uniforms.uHoverPos.value.set(smoothHoverPosX, smoothHoverPosY);
        uniforms.uHoverVel.value.set(smoothHoverVelX, smoothHoverVelY);
        uniforms.uHoverWeight.value = slot.hoverWeight;
        uniforms.uHoverYield.value = isReducedMotion ? 0 : 1;
        uniforms.uScrollVel.value = smoothScrollVel;
        uniforms.uScrollFlex.value = isReducedMotion ? 0 : 1;
        uniforms.uConcaveDepth.value =
          smoothCurveDepth * (viewHeight > 0 && cachedRect.width < 760 ? 0.55 : 1);
        uniforms.uEdgeFlareStrength.value =
          smoothEdgeFlare * (viewHeight > 0 && cachedRect.width < 760 ? 0.5 : 1);
        uniforms.uMouseParallax.value.set(smoothParallaxX, smoothParallaxY);
        uniforms.uWaveEnergy.value =
          Math.abs(smoothScrollVel) * 0.25 +
          Math.hypot(smoothHoverVelX, smoothHoverVelY) * slot.hoverWeight;
      }

      assets.forEach((asset, idx) => {
        if (!asset.video) return;
        const isHeroLocked =
          focusProgress > 0.92 && activeFocus !== null && idx === lastFocusedIndex;
        // Let user's manual Pause/Play toggle control the hero video once settled in focus
        if (isHeroLocked) return;

        const shouldPlay =
          isVisible &&
          !isTabHidden &&
          (focusProgress > 0.92 ? idx === lastFocusedIndex : visibleAssetIndices.has(idx));
        if (shouldPlay) {
          if (asset.video.preload !== "auto") {
            asset.video.preload = "auto";
          }
          if (asset.video.paused) {
            asset.video.play().catch(() => {});
          }
        } else if (!asset.video.paused) {
          asset.video.pause();
        }
      });

      // Notify editorial hero HUD strictly when crossing settled threshold (zero per-frame React updates)
      const nextHeroReady = activeFocus !== null && focusProgress > 0.86;
      const nextHeroVideo = nextHeroReady ? (assets[lastFocusedIndex]?.video ?? null) : null;
      if (
        nextHeroReady !== heroReadyEmitted ||
        (nextHeroReady && nextHeroVideo !== lastHeroVideo)
      ) {
        heroReadyEmitted = nextHeroReady;
        lastHeroVideo = nextHeroVideo;
        onHeroStateChangeRef.current({
          ready: nextHeroReady,
          video: nextHeroVideo,
          widthPx: heroWidthPx,
          heightPx: heroHeightPx,
        });
      }

      // Smoothly damped pointer-following Play / Close cursor pill directly on DOM ref (zero React re-renders)
      const cursorEl = cursorRef.current;
      if (cursorEl) {
        const cursorAlpha = isReducedMotion ? 1 : 1 - Math.exp(-dt / 0.075);
        smoothCursorX += (pointerPxX - smoothCursorX) * cursorAlpha;
        smoothCursorY += (pointerPxY - smoothCursorY) * cursorAlpha;
        cursorEl.style.transform = `translate3d(${smoothCursorX}px, ${smoothCursorY}px, 0) translate(-50%, -50%)`;

        let nextMode: "play" | "close" | "hidden" = "hidden";
        if (pointerInside) {
          if (hoveredIndex !== null && activeFocus === null && focusProgress < 0.01) {
            nextMode = "play";
          } else if (
            activeFocus !== null &&
            focusProgress > 0.84 &&
            !isInsideFocusedPlane(pointerNdcX, pointerNdcY)
          ) {
            nextMode = "close";
          }
        }
        if (cursorEl.dataset.mode !== nextMode) {
          cursorEl.dataset.mode = nextMode;
        }
      }

      // Wordmark handover (18 -> 90%): starts right at L/R viewport edges (zero dead off-screen travel)
      const hasTitle = titleRef.current.trim().length > 0;
      const wordArriveT = easeOutExpo(linearRange(0.18, 0.9, loadProgress));
      const wordTravelX = frustumWidth * 0.58 * (1 - wordArriveT);
      leftWordmarkMesh.position.set(wordmarkLeftRestX - wordTravelX, wordmarkRestY, 0);
      rightWordmarkMesh.position.set(wordmarkRightRestX + wordTravelX, wordmarkRestY, 0);

      const focusWordmark = isClosing
        ? easeOutQuart(smoothRange(0.46, 0.92, closeP))
        : 1 - easeInOutCubic(smoothRange(0.2, 0.54, focusProgress));
      const wordStageGate = linearRange(0.18, 0.24, loadProgress);
      const wordmarkOpacity = hasTitle ? focusWordmark * wordStageGate : 0;
      leftWordmarkMaterial.uniforms.uOpacity.value = wordmarkOpacity;
      rightWordmarkMaterial.uniforms.uOpacity.value = wordmarkOpacity;
      leftWordmarkMaterial.uniforms.uFocusProgress.value = expandT;
      rightWordmarkMaterial.uniforms.uFocusProgress.value = expandT;
      const wmDepthScale = cachedRect.width < 760 ? 0.55 : 1;
      const wmFlareScale = cachedRect.width < 760 ? 0.5 : 1;
      leftWordmarkMaterial.uniforms.uConcaveDepth.value = smoothCurveDepth * wmDepthScale;
      rightWordmarkMaterial.uniforms.uConcaveDepth.value = smoothCurveDepth * wmDepthScale;
      leftWordmarkMaterial.uniforms.uEdgeFlareStrength.value = smoothEdgeFlare * wmFlareScale;
      rightWordmarkMaterial.uniforms.uEdgeFlareStrength.value = smoothEdgeFlare * wmFlareScale;
      const showWordmark = wordmarkOpacity > 0.004;
      leftWordmarkMesh.visible = showWordmark;
      rightWordmarkMesh.visible = showWordmark;

      renderPipeline(
        focusProgress,
        lastFilterCrawlStart,
        lastCrawlEnergy,
        smoothParallaxX,
        smoothParallaxY,
        smoothScrollVel,
      );

      if (isVisible && !isTabHidden) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        lastFrameTime = 0;
      }
    };

    const wakeLoop = () => {
      if (!isVisible || isTabHidden || rafId !== 0) return;
      rafId = requestAnimationFrame(renderFrame);
    };

    wakeLoopRef.current = wakeLoop;

    const handleWheel = (event: WheelEvent) => {
      if (focusedIndexRef.current !== null) return;
      event.preventDefault();

      const lineMultiplier = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? viewHeight : 1;
      const deltaPx = (event.deltaY + event.deltaX) * lineMultiplier;
      if (Math.abs(deltaPx) > 1) {
        driftDirection = deltaPx > 0 ? 1 : -1;
      }
      targetScrollX += deltaPx * FILMSTRIP_MOTION.WHEEL_GAIN;
      wakeLoop();
    };

    const handlePointerEnter = () => {
      cachedRect = stage.getBoundingClientRect();
      pointerInside = true;
      wakeLoop();
    };

    const handlePointerMove = (event: PointerEvent) => {
      const width = Math.max(cachedRect.width, 1);
      const height = Math.max(cachedRect.height, 1);
      const relX = event.clientX - cachedRect.left;
      const relY = event.clientY - cachedRect.top;

      pointerInside = true;
      pointerPxX = relX;
      pointerPxY = relY;
      pointerNdcX = (relX / width) * 2 - 1;
      pointerNdcY = -((relY / height) * 2 - 1);

      if (!isReducedMotion && lastClientX !== null && lastClientY !== null) {
        const dx = Math.max(-0.055, Math.min(0.055, (event.clientX - lastClientX) / width));
        const dy = Math.max(-0.055, Math.min(0.055, -(event.clientY - lastClientY) / height));
        const cap = FILMSTRIP_MOTION.MAX_POINTER_IMPULSE;

        impulseVelX = Math.max(-cap, Math.min(cap, impulseVelX + dx * 1.8));
        impulseVelY = Math.max(-cap, Math.min(cap, impulseVelY + dy * 1.8));
      }

      lastClientX = event.clientX;
      lastClientY = event.clientY;
      wakeLoop();
    };

    const handleClick = (event: MouseEvent) => {
      cachedRect = stage.getBoundingClientRect();
      const width = Math.max(cachedRect.width, 1);
      const height = Math.max(cachedRect.height, 1);
      const ndcX = ((event.clientX - cachedRect.left) / width) * 2 - 1;
      const ndcY = -(((event.clientY - cachedRect.top) / height) * 2 - 1);

      if (focusedIndexRef.current !== null) {
        if (!isInsideFocusedPlane(ndcX, ndcY)) {
          if (enableAudioRef.current) playSprocketTick(0.15);
          onFocusChangeRef.current(null);
        }
        return;
      }

      const hit = hitTestRow(ndcX, ndcY);
      if (hit) {
        focusedSlotIndex = hit.slotIndex;
        focusScrollStart = currentScrollX;
        focusScrollTarget = currentScrollX + slots[hit.slotIndex].currentX;
        if (enableAudioRef.current) playSprocketTick(0.45);
        onFocusChangeRef.current(hit.itemIndex);
      }
    };

    const handlePointerLeave = () => {
      pointerInside = false;
      lastClientX = null;
      lastClientY = null;
      if (hoveredIndex !== null) {
        hoveredIndex = null;
        onHoverChangeRef.current(null);
      }
      wakeLoop();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && focusedIndexRef.current !== null) {
        if (enableAudioRef.current) playSprocketTick(0.15);
        onFocusChangeRef.current(null);
      }
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    stage.addEventListener("pointerenter", handlePointerEnter, { passive: true });
    stage.addEventListener("pointermove", handlePointerMove, { passive: true });
    stage.addEventListener("click", handleClick);
    stage.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("keydown", handleKeyDown);

    // Smooth debounced WebGL buffer resize with synchronous render to prevent black frames
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;

      const width = Math.max(Math.round(entry.contentRect.width), 1);
      const height = Math.max(Math.round(entry.contentRect.height), 1);

      cachedRect = stage.getBoundingClientRect();
      syncMetrics(width, height);
      renderPipeline(
        focusProgress,
        lastFilterCrawlStart,
        lastCrawlEnergy,
        smoothParallaxX,
        smoothParallaxY,
        smoothScrollVel,
      );

      if (resizeTimeout) clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        renderer.setSize(width, height, false);
        resizeRenderTargets(width, height);
        renderPipeline(
          focusProgress,
          lastFilterCrawlStart,
          lastCrawlEnergy,
          smoothParallaxX,
          smoothParallaxY,
          smoothScrollVel,
        );
        renderer.render(postScene, postCamera);
      }, FILMSTRIP_MOTION.RESIZE_DEBOUNCE_MS);
    });
    resizeObserver.observe(stage);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (!isVisible) {
          if (rafId !== 0) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
          lastFrameTime = 0;
          pauseAllVideos();
        } else {
          wakeLoop();
        }
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(container);

    const handleVisibilityChange = () => {
      isTabHidden = document.hidden;
      if (isTabHidden) {
        if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        lastFrameTime = 0;
        pauseAllVideos();
      } else {
        wakeLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    wakeLoop();

    return () => {
      isDisposed = true;
      mediaAbortController.abort();
      wakeLoopRef.current = null;
      focusSlotRef.current = null;
      redrawWordmarkRef.current = null;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      if (resizeTimeout) clearTimeout(resizeTimeout);

      container.removeEventListener("wheel", handleWheel);
      stage.removeEventListener("pointerenter", handlePointerEnter);
      stage.removeEventListener("pointermove", handlePointerMove);
      stage.removeEventListener("click", handleClick);
      stage.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("visibilitychange", handleVisibilityChange);

      resizeObserver.disconnect();
      intersectionObserver.disconnect();

      pauseAllVideos();
      assets.forEach((asset) => {
        if (asset.texture !== fallbackTexture) {
          asset.texture.dispose();
        }
        if (asset.video) {
          asset.video.removeAttribute("src");
          asset.video.load();
        }
      });
      slots.forEach((slot) => {
        slot.material.dispose();
      });

      sharedGeometry.dispose();
      wordmarkGeometry.dispose();
      leftWordmarkMaterial.dispose();
      rightWordmarkMaterial.dispose();
      wordmark.leftTexture.dispose();
      wordmark.rightTexture.dispose();
      postGeometry.dispose();
      blurMaterial.dispose();
      compositeMaterial.dispose();
      sceneTarget.dispose();
      medTargetA.dispose();
      medTargetB.dispose();
      wideTargetA.dispose();
      wideTargetB.dispose();
      fallbackTexture.dispose();

      const gl = renderer.getContext();
      renderer.dispose();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      if (canvas.parentNode === stage) {
        stage.removeChild(canvas);
      }
    };
  }, [containerRef, stageRef, cursorRef, streamItems, dpr]);
}
