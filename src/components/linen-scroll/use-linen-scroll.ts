"use client";

import { RefObject, useEffect, useRef } from "react";
import Lenis from "lenis";
import * as THREE from "three";

import {
  BASE_PARALLAX_TRAVEL_PX,
  CAMERA_DISTANCE,
  CLOTH_BRUSH_RADIUS,
  CLOTH_BUCKLE_TAU,
  CLOTH_DRAG_DAMPING,
  CLOTH_DRAG_DIFFUSION,
  CLOTH_DRAG_SETTLE,
  CLOTH_GRID_SIZE,
  CLOTH_HIT_MARGIN_PX,
  CLOTH_SETTLE_EPSILON,
  DIAGONAL_DRIFT_MAX_PX,
  DIAGONAL_DRIFT_RATIO,
  IDLE_FADE_IN_TAU,
  IDLE_FADE_OUT_TAU,
  LOAD_UNFURL_DURATION,
  MAX_DPR,
  PLANE_SEGMENTS,
  RESIZE_COMMIT_DELAY_MS,
  SCROLL_GLIDE_TAU,
  SCROLL_SETTLE_EPSILON_PX,
  VELOCITY_EXHALE_TAU,
  VELOCITY_SETTLE_EPSILON,
  VELOCITY_SMOOTHING_TAU,
} from "./config";
import { LINEN_FRAGMENT_SHADER, LINEN_VERTEX_SHADER } from "./shaders";

import styles from "./styles.module.css";

interface TabletopClothState {
  z: Float32Array;
  x: Float32Array;
  vx: Float32Array;
  y: Float32Array;
  vy: Float32Array;
  floatPixels: Float32Array | null;
  bytePixels: Uint8Array | null;
  texture: THREE.DataTexture;
  active: boolean;
}

interface PlateMeshRecord {
  mediaSlot: HTMLElement;
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  texture: THREE.Texture;
  driftDirection: number;
  top: number;
  left: number;
  width: number;
  height: number;
  videoElement?: HTMLVideoElement;
  videoPlaying: boolean;
  loadOpacity: number;
  loaded: boolean;
  cloth: TabletopClothState | null;
  wasHovered: boolean;
  prevPointerUvX: number;
  prevPointerUvY: number;
}

export interface UseLinenScrollParams {
  rootRef: RefObject<HTMLDivElement | null>;
  scrollViewportRef: RefObject<HTMLDivElement | null>;
  contentRef: RefObject<HTMLElement | null>;
  clothIntensity: number;
  momentumFlex: number;
  depthParallax: number;
  curvature: number;
  spreadKey: string;
  dpr?: number;
  onActiveSpreadChange?: (index: number) => void;
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

// ---------------------------------------------------------------------------
// 1. Tabletop Velvet Cloth Solver (z >= 0 hard floor, upward speedbreakers)
// ---------------------------------------------------------------------------

function createTabletopCloth(useFloatTexture: boolean): TabletopClothState {
  const size = CLOTH_GRID_SIZE;
  const count = size * size;

  let floatPixels: Float32Array | null = null;
  let bytePixels: Uint8Array | null = null;
  let texture: THREE.DataTexture;

  if (useFloatTexture) {
    floatPixels = new Float32Array(count * 4);
    texture = new THREE.DataTexture(floatPixels, size, size, THREE.RGBAFormat, THREE.FloatType);
  } else {
    bytePixels = new Uint8Array(count * 4);
    for (let i = 0; i < count; i++) {
      const offset = i * 4;
      bytePixels[offset] = 128;
      bytePixels[offset + 1] = 128;
      bytePixels[offset + 2] = 0;
      bytePixels[offset + 3] = 0;
    }
    texture = new THREE.DataTexture(
      bytePixels,
      size,
      size,
      THREE.RGBAFormat,
      THREE.UnsignedByteType,
    );
  }

  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  return {
    z: new Float32Array(count),
    x: new Float32Array(count),
    vx: new Float32Array(count),
    y: new Float32Array(count),
    vy: new Float32Array(count),
    floatPixels,
    bytePixels,
    texture,
    active: true,
  };
}

function applyHorizontalClothPull(
  cloth: TabletopClothState,
  uvX: number,
  uvY: number,
  deltaU: number,
  deltaV: number,
) {
  const moveLen = Math.hypot(deltaU, deltaV);
  if (moveLen < 0.0004) return;

  const size = CLOTH_GRID_SIZE;
  const invSize = 1 / (size - 1);
  const radiusSq = CLOTH_BRUSH_RADIUS * CLOTH_BRUSH_RADIUS;
  const clampedDu = Math.max(-0.14, Math.min(0.14, deltaU));
  const clampedDv = Math.max(-0.14, Math.min(0.14, deltaV));

  // Pure radial circular push/pull along the table — zero rectangular box cutoffs, zero fake Z-stamp
  for (let iy = 0; iy < size; iy++) {
    const dy = iy * invSize - uvY;
    const dySq = dy * dy;
    if (dySq > radiusSq * 2.8) continue;

    for (let ix = 0; ix < size; ix++) {
      const dx = ix * invSize - uvX;
      const distSq = dx * dx + dySq;
      if (distSq > radiusSq * 2.8) continue;

      const falloff = Math.exp(-distSq / (radiusSq * 0.45));
      const idx = iy * size + ix;
      cloth.vx[idx] += clampedDu * 72 * falloff;
      cloth.vy[idx] += clampedDv * 72 * falloff;
    }
  }
  cloth.active = true;
}

function stepTabletopCloth(cloth: TabletopClothState, dt: number): boolean {
  const size = CLOTH_GRID_SIZE;
  const subSteps = 2;
  const subDt = Math.min(dt, 0.024) / subSteps;
  const buckleAlpha = 1 - Math.exp(-subDt / CLOTH_BUCKLE_TAU);
  const { z, x, vx, y, vy, floatPixels, bytePixels } = cloth;

  for (let step = 0; step < subSteps; step++) {
    for (let iy = 0; iy < size; iy++) {
      const row = iy * size;
      const upRow = (iy > 0 ? iy - 1 : 0) * size;
      const downRow = (iy < size - 1 ? iy + 1 : size - 1) * size;

      for (let ix = 0; ix < size; ix++) {
        const i = row + ix;
        const left = ix > 0 ? ix - 1 : 0;
        const right = ix < size - 1 ? ix + 1 : size - 1;

        const lapX =
          (x[row + left] + x[row + right] + x[upRow + ix] + x[downRow + ix]) * 0.25 - x[i];
        vx[i] +=
          (lapX * CLOTH_DRAG_DIFFUSION - x[i] * CLOTH_DRAG_SETTLE - vx[i] * CLOTH_DRAG_DAMPING) *
          subDt;

        const lapY =
          (y[row + left] + y[row + right] + y[upRow + ix] + y[downRow + ix]) * 0.25 - y[i];
        vy[i] +=
          (lapY * CLOTH_DRAG_DIFFUSION - y[i] * CLOTH_DRAG_SETTLE - vy[i] * CLOTH_DRAG_DAMPING) *
          subDt;
      }
    }

    for (let i = 0; i < size * size; i++) {
      x[i] = Math.max(-1, Math.min(1, x[i] + vx[i] * subDt));
      y[i] = Math.max(-1, Math.min(1, y[i] + vy[i] * subDt));
    }

    // Derive fold height z directly from in-plane compression -(dx/du + dy/dv) > 0
    for (let iy = 0; iy < size; iy++) {
      const row = iy * size;
      const upRow = (iy > 0 ? iy - 1 : 0) * size;
      const downRow = (iy < size - 1 ? iy + 1 : size - 1) * size;

      for (let ix = 0; ix < size; ix++) {
        const i = row + ix;
        const left = ix > 0 ? ix - 1 : 0;
        const right = ix < size - 1 ? ix + 1 : size - 1;

        const divX = (x[row + right] - x[row + left]) * 0.5;
        const divY = (y[downRow + ix] - y[upRow + ix]) * 0.5;
        const compression = Math.max(0, -(divX + divY) * 14.5);
        const targetZ = Math.min(1, compression);
        z[i] += (targetZ - z[i]) * buckleAlpha;
      }
    }
  }

  let maxEnergy = 0;
  for (let i = 0; i < size * size; i++) {
    const energy =
      z[i] + Math.abs(x[i]) + Math.abs(y[i]) + (Math.abs(vx[i]) + Math.abs(vy[i])) * 0.1;
    if (energy > maxEnergy) maxEnergy = energy;

    const offset = i * 4;
    if (floatPixels) {
      floatPixels[offset] = x[i];
      floatPixels[offset + 1] = y[i];
      floatPixels[offset + 2] = z[i];
      floatPixels[offset + 3] = z[i];
    } else if (bytePixels) {
      bytePixels[offset] = Math.round((x[i] * 0.5 + 0.5) * 255);
      bytePixels[offset + 1] = Math.round((y[i] * 0.5 + 0.5) * 255);
      bytePixels[offset + 2] = Math.round(z[i] * 255);
      bytePixels[offset + 3] = Math.round(z[i] * 255);
    }
  }

  cloth.texture.needsUpdate = true;
  cloth.active = maxEnergy > CLOTH_SETTLE_EPSILON;
  return cloth.active;
}

// ---------------------------------------------------------------------------
// 2. Main WebGL + Lenis Scroll & Dormant Frame Lifecycle Hook
// ---------------------------------------------------------------------------

export function useLinenScroll({
  rootRef,
  scrollViewportRef,
  contentRef,
  clothIntensity,
  momentumFlex,
  depthParallax,
  curvature,
  spreadKey,
  dpr,
  onActiveSpreadChange,
}: UseLinenScrollParams) {
  const livePropsRef = useRef({
    clothIntensity,
    momentumFlex,
    depthParallax,
    curvature,
    dpr,
    onActiveSpreadChange,
  });
  livePropsRef.current = {
    clothIntensity,
    momentumFlex,
    depthParallax,
    curvature,
    dpr,
    onActiveSpreadChange,
  };

  const wakeLoopRef = useRef<() => void>(() => {});

  // Wake dormant rAF immediately whenever a live control prop changes
  useEffect(() => {
    wakeLoopRef.current();
  }, [clothIntensity, momentumFlex, depthParallax, curvature, dpr]);

  // Mount scoped Three.js canvas, Lenis smooth scroll, and render loop
  useEffect(() => {
    const root = rootRef.current;
    const scroller = scrollViewportRef.current;
    const content = contentRef.current;
    if (typeof window === "undefined" || !root || !scroller || !content) return;

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    root.appendChild(canvas);

    const lenis = new Lenis({
      wrapper: scroller,
      content,
      duration: prefersReducedMotion ? 0.01 : 1.55,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !prefersReducedMotion,
      autoRaf: false,
    });

    const getContainerSize = () => ({
      width: Math.max(root.clientWidth, 1),
      height: Math.max(root.clientHeight, 1),
    });

    const getResolvedDpr = () =>
      Math.min(livePropsRef.current.dpr ?? window.devicePixelRatio ?? 1, MAX_DPR);

    let { width: viewportWidth, height: viewportHeight } = getContainerSize();

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(viewportWidth, viewportHeight, false);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    renderer.setPixelRatio(getResolvedDpr());
    renderer.setClearColor(0x000000, 0);

    const useFloatTexture = Boolean(renderer.getContext().getExtension("OES_texture_float_linear"));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, viewportWidth / viewportHeight, 1, 3000);
    camera.position.z = CAMERA_DISTANCE;

    const updateCameraFov = () => {
      camera.fov = 2 * Math.atan(viewportHeight / 2 / CAMERA_DISTANCE) * (180 / Math.PI);
      camera.aspect = viewportWidth / viewportHeight;
      camera.updateProjectionMatrix();
    };
    updateCameraFov();

    const sharedGeometry = new THREE.PlaneGeometry(1, 1, PLANE_SEGMENTS, PLANE_SEGMENTS);
    const neutralClothTexture = useFloatTexture
      ? new THREE.DataTexture(
          new Float32Array([0, 0, 0, 0]),
          1,
          1,
          THREE.RGBAFormat,
          THREE.FloatType,
        )
      : new THREE.DataTexture(
          new Uint8Array([128, 128, 0, 0]),
          1,
          1,
          THREE.RGBAFormat,
          THREE.UnsignedByteType,
        );
    neutralClothTexture.minFilter = THREE.LinearFilter;
    neutralClothTexture.magFilter = THREE.LinearFilter;
    neutralClothTexture.generateMipmaps = false;
    neutralClothTexture.needsUpdate = true;

    const textureLoader = new THREE.TextureLoader();
    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const createdVideos: HTMLVideoElement[] = [];

    let animationFrameId = 0;
    let isVisible = true;
    let isDisposed = false;
    let lastFrameTime = 0;

    const startLoop = () => {
      if (isDisposed || !isVisible || document.hidden) return;
      if (!animationFrameId) {
        lastFrameTime = 0;
        animationFrameId = requestAnimationFrame(renderLoop);
      }
    };
    wakeLoopRef.current = startLoop;

    const cardElements = Array.from(content.querySelectorAll<HTMLElement>(`.${styles.card}`));
    const spreadElements = Array.from(
      content.querySelectorAll<HTMLElement>(`.${styles.spreadSection}`),
    );
    const spreadTops: number[] = new Array(spreadElements.length).fill(0);

    const plateRecords: PlateMeshRecord[] = cardElements.map((element, index) => {
      const src = element.getAttribute("data-src") || "";
      const isVideo = element.getAttribute("data-type") === "video";
      const driftDirection = parseFloat(element.getAttribute("data-drift") || "0") || 0;
      const mediaSlot = element.querySelector<HTMLElement>(`.${styles.mediaSlot}`) || element;

      let texture: THREE.Texture;
      let videoElement: HTMLVideoElement | undefined;

      if (isVideo) {
        const video = document.createElement("video");
        video.src = src;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = "metadata";
        video.crossOrigin = "anonymous";
        video.addEventListener("loadeddata", startLoop);
        videoElement = video;
        createdVideos.push(video);
        texture = new THREE.VideoTexture(video);
      } else {
        texture = textureLoader.load(src, startLoop);
      }

      texture.anisotropy = maxAnisotropy;
      texture.generateMipmaps = false;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;

      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTexture: { value: texture },
          uClothMap: { value: neutralClothTexture },
          uClothEncoded: { value: useFloatTexture ? 0.0 : 1.0 },
          uOpacity: { value: 0 },
          uViewport: { value: new THREE.Vector2(viewportWidth, viewportHeight) },
          uPlaneSize: { value: new THREE.Vector2(1, 1) },
          uCurvature: { value: prefersReducedMotion ? 0 : livePropsRef.current.curvature },
          uClothIntensity: {
            value: prefersReducedMotion ? 0 : livePropsRef.current.clothIntensity,
          },
          uMomentumFlex: { value: prefersReducedMotion ? 0 : livePropsRef.current.momentumFlex },
          uVelocity: { value: 0 },
          uExhaleLag: { value: 0 },
          uDriftDir: { value: driftDirection },
          uIdleTime: { value: 0 },
          uIdleBlend: { value: 0 },
          uReveal: { value: prefersReducedMotion || index > 0 ? 1 : 0 },
          uCenterProgress: { value: 0 },
        },
        vertexShader: LINEN_VERTEX_SHADER,
        fragmentShader: LINEN_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
      });

      const mesh = new THREE.Mesh(sharedGeometry, material);
      mesh.frustumCulled = false;
      scene.add(mesh);

      return {
        mediaSlot,
        mesh,
        material,
        texture,
        driftDirection,
        top: 0,
        left: 0,
        width: 0,
        height: 0,
        videoElement,
        videoPlaying: false,
        loadOpacity: 0,
        loaded: false,
        cloth: null,
        wasHovered: false,
        prevPointerUvX: 0.5,
        prevPointerUvY: 0.5,
      };
    });

    let rootLeft = 0;
    let rootTop = 0;

    // Cache DOM layout bounds on mount and resize so rAF never triggers forced reflows
    const updateLayoutBounds = () => {
      const rootRect = root.getBoundingClientRect();
      rootLeft = rootRect.left;
      rootTop = rootRect.top;
      const scrollY = scroller.scrollTop;

      for (let i = 0; i < plateRecords.length; i++) {
        const record = plateRecords[i];
        const rect = record.mediaSlot.getBoundingClientRect();
        record.top = rect.top - rootTop + scrollY;
        record.left = rect.left - rootLeft;
        record.width = rect.width;
        record.height = rect.height;
      }

      for (let i = 0; i < spreadElements.length; i++) {
        const rect = spreadElements[i].getBoundingClientRect();
        spreadTops[i] = rect.top - rootTop + scrollY;
      }
    };

    updateLayoutBounds();

    let fluidVelocity = 0;
    let trailingVelocity = 0;
    let glidedScrollY = scroller.scrollTop;
    let idleClock = 0;
    let idleBlend = 0;
    let unfurlElapsed = prefersReducedMotion ? LOAD_UNFURL_DURATION : 0;
    let lastReportedSpread = 0;
    let pointerInside = false;
    let pointerLocalX = 0;
    let pointerLocalY = 0;

    const pauseAllVideos = () => {
      for (let i = 0; i < plateRecords.length; i++) {
        const record = plateRecords[i];
        if (record.videoElement && record.videoPlaying) {
          record.videoElement.pause();
          record.videoPlaying = false;
        }
      }
    };

    const stopLoop = () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
    };

    const renderLoop = (now: number) => {
      if (isDisposed || !isVisible || document.hidden) {
        animationFrameId = 0;
        return;
      }

      lenis.raf(now);

      const rawDt = lastFrameTime === 0 ? 1 / 60 : (now - lastFrameTime) / 1000;
      const dt = Math.min(rawDt, 0.05);
      lastFrameTime = now;

      const props = livePropsRef.current;
      const idleActive = !prefersReducedMotion && props.clothIntensity > 0.001;
      if (idleActive) {
        idleClock += dt;
      }

      const targetScrollY = prefersReducedMotion
        ? scroller.scrollTop
        : lenis.scroll || scroller.scrollTop;

      // Secondary silky glide damping so plates float into place instead of snapping instantly
      const glideAlpha = prefersReducedMotion ? 1 : 1 - Math.exp(-dt / SCROLL_GLIDE_TAU);
      const prevGlidedScrollY = glidedScrollY;
      glidedScrollY += (targetScrollY - glidedScrollY) * glideAlpha;
      const scrollY = glidedScrollY;

      const glidedVelocity = prefersReducedMotion
        ? 0
        : (glidedScrollY - prevGlidedScrollY) / Math.max(dt * 60, 0.25);

      const velAlpha = 1 - Math.exp(-dt / VELOCITY_SMOOTHING_TAU);
      fluidVelocity += (glidedVelocity - fluidVelocity) * velAlpha;

      // Slower secondary decay produces a weighted paper exhale when scrolling stops
      const exhaleAlpha = 1 - Math.exp(-dt / VELOCITY_EXHALE_TAU);
      trailingVelocity += (fluidVelocity - trailingVelocity) * exhaleAlpha;

      // Advance ceremonial diagonal unfurl once opening plate texture is ready
      const firstPlate = plateRecords[0];
      const firstPlateReady =
        !firstPlate ||
        firstPlate.loaded ||
        Boolean(
          firstPlate.texture.image && (firstPlate.texture.image as HTMLImageElement).complete,
        );
      if (firstPlateReady && unfurlElapsed < LOAD_UNFURL_DURATION) {
        unfurlElapsed = Math.min(unfurlElapsed + dt, LOAD_UNFURL_DURATION);
      }
      const rawUnfurl = Math.min(unfurlElapsed / LOAD_UNFURL_DURATION, 1);
      const revealProgress = prefersReducedMotion ? 1 : easeOutQuart(rawUnfurl);

      // Seamlessly bloom velvet idle in as curved glide-in settles, and fade off while scrolling
      const isScrollingNow =
        Math.abs(fluidVelocity) > 0.75 || Math.abs(targetScrollY - glidedScrollY) > 10;
      const unfurlSettling = rawUnfurl >= 0.45;
      const targetIdleBlend = idleActive && unfurlSettling && !isScrollingNow ? 1 : 0;
      const idleTau = targetIdleBlend < idleBlend ? IDLE_FADE_OUT_TAU : IDLE_FADE_IN_TAU;
      idleBlend += (targetIdleBlend - idleBlend) * (1 - Math.exp(-dt / idleTau));

      // Report discrete active spread closest to viewport midpoint
      const viewportMidY = scrollY + viewportHeight * 0.5;
      let activeSpread = 0;
      let closestDist = Infinity;
      for (let i = 0; i < spreadTops.length; i++) {
        const dist = Math.abs(spreadTops[i] + viewportHeight * 0.5 - viewportMidY);
        if (dist < closestDist) {
          closestDist = dist;
          activeSpread = i;
        }
      }
      if (activeSpread !== lastReportedSpread) {
        lastReportedSpread = activeSpread;
        props.onActiveSpreadChange?.(activeSpread);
      }

      const normalizedVelocity = fluidVelocity / 24;
      const normalizedExhaleLag = (trailingVelocity - fluidVelocity) / 24;
      let anyNeedsAnimation =
        idleActive ||
        unfurlElapsed < LOAD_UNFURL_DURATION ||
        Math.abs(fluidVelocity) > VELOCITY_SETTLE_EPSILON ||
        Math.abs(trailingVelocity) > VELOCITY_SETTLE_EPSILON ||
        Math.abs(targetScrollY - glidedScrollY) > SCROLL_SETTLE_EPSILON_PX;

      const diagonalSpan = Math.min(viewportWidth * DIAGONAL_DRIFT_RATIO, DIAGONAL_DRIFT_MAX_PX);

      for (let i = 0; i < plateRecords.length; i++) {
        const record = plateRecords[i];
        const currentTop = record.top - scrollY;
        const currentBottom = currentTop + record.height;

        if (currentBottom < -260 || currentTop > viewportHeight + 260) {
          record.mesh.visible = false;
          record.wasHovered = false;
          if (record.videoElement && record.videoPlaying) {
            record.videoElement.pause();
            record.videoPlaying = false;
          }
          continue;
        }

        record.mesh.visible = true;
        if (record.videoElement) {
          if (!record.videoPlaying) {
            record.videoElement.play().catch(() => {});
            record.videoPlaying = true;
          }
          anyNeedsAnimation = true;
        }

        if (!record.loaded) {
          const isReady = record.videoElement
            ? record.videoElement.readyState >= 2
            : Boolean(record.texture.image && (record.texture.image as HTMLImageElement).complete);
          if (isReady) {
            // Opening plate reveals physically via diagonal unfurl (zero opacity fade)
            record.loadOpacity =
              prefersReducedMotion || i === 0 ? 1 : Math.min(record.loadOpacity + dt * 2.8, 1);
            if (record.loadOpacity >= 1) {
              record.loaded = true;
            } else {
              anyNeedsAnimation = true;
            }
          } else {
            anyNeedsAnimation = true;
          }
        }

        const viewportCenterProgress =
          (currentTop + record.height * 0.5 - viewportHeight * 0.5) / (viewportHeight * 0.5);
        const parallaxOffsetY = prefersReducedMotion
          ? 0
          : viewportCenterProgress * BASE_PARALLAX_TRAVEL_PX * props.depthParallax;
        const diagonalOffsetX = prefersReducedMotion
          ? 0
          : viewportCenterProgress * diagonalSpan * record.driftDirection;

        const loadRemaining = i === 0 && !prefersReducedMotion ? 1 - revealProgress : 0;
        const loadOffsetY = loadRemaining * viewportHeight * 0.92;
        const loadOffsetX = loadRemaining * diagonalSpan * 1.15 * record.driftDirection;

        const visualTop = currentTop + parallaxOffsetY + loadOffsetY;
        const visualLeft = record.left + diagonalOffsetX + loadOffsetX;

        const isHovered =
          !prefersReducedMotion &&
          props.clothIntensity > 0.001 &&
          pointerInside &&
          pointerLocalX >= visualLeft - CLOTH_HIT_MARGIN_PX &&
          pointerLocalX <= visualLeft + record.width + CLOTH_HIT_MARGIN_PX &&
          pointerLocalY >= visualTop - CLOTH_HIT_MARGIN_PX &&
          pointerLocalY <= visualTop + record.height + CLOTH_HIT_MARGIN_PX;

        if (isHovered) {
          if (!record.cloth) {
            record.cloth = createTabletopCloth(useFloatTexture);
            record.material.uniforms.uClothMap.value = record.cloth.texture;
          }
          const uvX = Math.max(
            0,
            Math.min(1, (pointerLocalX - visualLeft) / Math.max(record.width, 1)),
          );
          const uvY = Math.max(
            0,
            Math.min(1, 1 - (pointerLocalY - visualTop) / Math.max(record.height, 1)),
          );
          const deltaU = record.wasHovered ? uvX - record.prevPointerUvX : 0;
          const deltaV = record.wasHovered ? uvY - record.prevPointerUvY : 0;

          applyHorizontalClothPull(record.cloth, uvX, uvY, deltaU, deltaV);
          record.prevPointerUvX = uvX;
          record.prevPointerUvY = uvY;
          record.wasHovered = true;
        } else {
          record.wasHovered = false;
        }

        if (record.cloth && (record.cloth.active || isHovered)) {
          if (stepTabletopCloth(record.cloth, dt) || isHovered) {
            anyNeedsAnimation = true;
          }
        }

        const centerX = visualLeft + record.width * 0.5 - viewportWidth * 0.5;
        const centerY = -(visualTop + record.height * 0.5 - viewportHeight * 0.5);
        record.mesh.position.set(centerX, centerY, 0);

        const uniforms = record.material.uniforms;
        uniforms.uOpacity.value = record.loadOpacity;
        uniforms.uViewport.value.set(viewportWidth, viewportHeight);
        uniforms.uPlaneSize.value.set(Math.max(record.width, 1), Math.max(record.height, 1));
        uniforms.uCurvature.value = prefersReducedMotion ? 0 : props.curvature;
        uniforms.uClothIntensity.value = prefersReducedMotion ? 0 : props.clothIntensity;
        uniforms.uMomentumFlex.value = prefersReducedMotion ? 0 : props.momentumFlex;
        uniforms.uVelocity.value = prefersReducedMotion ? 0 : normalizedVelocity;
        uniforms.uExhaleLag.value = prefersReducedMotion ? 0 : normalizedExhaleLag;
        uniforms.uIdleTime.value = idleActive ? idleClock + i * 1.35 : 0;
        uniforms.uIdleBlend.value = idleBlend;
        uniforms.uReveal.value = i === 0 ? revealProgress : 1;
        uniforms.uCenterProgress.value = prefersReducedMotion ? 0 : viewportCenterProgress;
      }

      renderer.render(scene, camera);

      if (anyNeedsAnimation) {
        animationFrameId = requestAnimationFrame(renderLoop);
      } else {
        animationFrameId = 0;
      }
    };

    const handleScrollWake = () => startLoop();
    const handlePointerEnter = () => {
      const rect = root.getBoundingClientRect();
      rootLeft = rect.left;
      rootTop = rect.top;
      pointerInside = true;
    };
    const handlePointerMove = (event: PointerEvent) => {
      pointerInside = true;
      pointerLocalX = event.clientX - rootLeft;
      pointerLocalY = event.clientY - rootTop;
      startLoop();
    };
    const handlePointerLeave = () => {
      pointerInside = false;
      startLoop();
    };

    scroller.addEventListener("scroll", handleScrollWake, { passive: true });
    root.addEventListener("wheel", handleScrollWake, { passive: true });
    root.addEventListener("pointerenter", handlePointerEnter, { passive: true });
    root.addEventListener("pointermove", handlePointerMove, { passive: true });
    root.addEventListener("pointerleave", handlePointerLeave);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
        pauseAllVideos();
      } else {
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const nextVisible = entries[0]?.isIntersecting ?? true;
          if (nextVisible !== isVisible) {
            isVisible = nextVisible;
            if (isVisible) {
              startLoop();
            } else {
              stopLoop();
              pauseAllVideos();
            }
          }
        },
        { threshold: 0.01 },
      );
      observer.observe(root);
    }

    let resizeCommitTimer: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      const next = getContainerSize();
      viewportWidth = next.width;
      viewportHeight = next.height;
      updateCameraFov();
      updateLayoutBounds();
      startLoop();

      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      resizeCommitTimer = window.setTimeout(() => {
        resizeCommitTimer = null;
        if (isDisposed) return;
        renderer.setSize(viewportWidth, viewportHeight, false);
        renderer.setPixelRatio(getResolvedDpr());
        updateLayoutBounds();
        renderer.render(scene, camera);
      }, RESIZE_COMMIT_DELAY_MS);
    });
    resizeObserver.observe(root);

    startLoop();

    return () => {
      isDisposed = true;
      wakeLoopRef.current = () => {};
      stopLoop();
      pauseAllVideos();
      scroller.removeEventListener("scroll", handleScrollWake);
      root.removeEventListener("wheel", handleScrollWake);
      root.removeEventListener("pointerenter", handlePointerEnter);
      root.removeEventListener("pointermove", handlePointerMove);
      root.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      observer?.disconnect();
      resizeObserver.disconnect();

      createdVideos.forEach((video) => {
        video.removeEventListener("loadeddata", startLoop);
        video.pause();
        video.removeAttribute("src");
        video.load();
      });

      lenis.destroy();

      plateRecords.forEach((record) => {
        scene.remove(record.mesh);
        record.material.dispose();
        record.texture.dispose();
        record.cloth?.texture.dispose();
      });

      neutralClothTexture.dispose();
      sharedGeometry.dispose();
      const gl = renderer.getContext();
      renderer.dispose();
      if (root.contains(canvas)) {
        root.removeChild(canvas);
      }
      if (!canvas.isConnected) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }, [rootRef, scrollViewportRef, contentRef, spreadKey]);
}
