"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import * as THREE from "three";

import {
  ATLAS_COLS,
  FLUID_CURL_STRENGTH,
  FLUID_DYE_DISSIPATION,
  FLUID_DYE_RES,
  FLUID_PRESSURE_ITERATIONS,
  FLUID_SETTLE_SECONDS,
  FLUID_SIM_RES,
  FLUID_VELOCITY_DISSIPATION,
  RESIZE_DEBOUNCE_MS,
  REVEAL_DURATION_SECONDS,
} from "./config";
import {
  ASCII_CELL_FRAGMENT_SHADER_GLSL3,
  ASCII_COMPOSITE_FRAGMENT_SHADER_GLSL3,
  computeCoverScale,
  createAsciiRampAtlas,
  FLUID_ADVECT_FRAGMENT_SHADER,
  FLUID_CURL_FRAGMENT_SHADER,
  FLUID_DIVERGENCE_FRAGMENT_SHADER,
  FLUID_GRADIENT_SUBTRACT_FRAGMENT_SHADER,
  FLUID_PRESSURE_FRAGMENT_SHADER,
  FLUID_SPLAT_FRAGMENT_SHADER,
  FLUID_VORTICITY_FRAGMENT_SHADER,
  FULLSCREEN_VERTEX_SHADER,
  FULLSCREEN_VERTEX_SHADER_GLSL3,
} from "./helpers";

const MAX_DELTA_SECONDS = 0.033;
const DEFAULT_DELTA_SECONDS = 1 / 60;
const SPLAT_RING_CAPACITY = 6;

interface DoubleFBO {
  read: THREE.WebGLRenderTarget;
  write: THREE.WebGLRenderTarget;
  swap: () => void;
  dispose: () => void;
}

interface SplatSlot {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

function createRenderTarget(
  width: number,
  height: number,
  type: THREE.TextureDataType,
  format: THREE.PixelFormat,
): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(width, height, {
    type,
    format,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    depthBuffer: false,
    stencilBuffer: false,
  });
}

function createDoubleFBO(
  width: number,
  height: number,
  type: THREE.TextureDataType,
  format: THREE.PixelFormat,
): DoubleFBO {
  let read = createRenderTarget(width, height, type, format);
  let write = createRenderTarget(width, height, type, format);
  return {
    get read() {
      return read;
    },
    get write() {
      return write;
    },
    swap() {
      const tmp = read;
      read = write;
      write = tmp;
    },
    dispose() {
      read.dispose();
      write.dispose();
    },
  };
}

export interface UseAsciiCanvasParams {
  containerRef: RefObject<HTMLDivElement | null>;
  mediaType: "video" | "image";
  videoSrc: string;
  imageSrc: string;
  cellSize: number;
  hoverRadius: number;
  wakeIntensity: number;
  zoom: number;
  dpr?: number;
}

export function useAsciiCanvas({
  containerRef,
  mediaType,
  videoSrc,
  imageSrc,
  cellSize,
  hoverRadius,
  wakeIntensity,
  zoom,
  dpr,
}: UseAsciiCanvasParams) {
  const [isMediaReady, setIsMediaReady] = useState(false);

  const mediaTypeRef = useRef(mediaType);
  mediaTypeRef.current = mediaType;
  const cellSizeRef = useRef(cellSize);
  cellSizeRef.current = cellSize;
  const hoverRadiusRef = useRef(hoverRadius);
  hoverRadiusRef.current = hoverRadius;
  const wakeIntensityRef = useRef(wakeIntensity);
  wakeIntensityRef.current = wakeIntensity;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  // Preallocated zero-GC pointer state & 6-slot ring buffer
  const prevPointerRef = useRef({ x: 0, y: 0, active: false });
  const splatRingRef = useRef<SplatSlot[]>(
    Array.from({ length: SPLAT_RING_CAPACITY }, () => ({ x: 0, y: 0, dx: 0, dy: 0 })),
  );
  const splatCountRef = useRef(0);
  const settleTimerRef = useRef(0);

  const wakeRef = useRef<(() => void) | null>(null);
  const cachedRectRef = useRef({ left: 0, top: 0, width: 1, height: 1 });

  const resolvedDpr =
    typeof window !== "undefined" ? Math.min(dpr ?? window.devicePixelRatio ?? 1, 2) : 1;
  const dprRef = useRef(resolvedDpr);
  dprRef.current = resolvedDpr;

  const reducedMotionRef = useRef(
    typeof window !== "undefined"
      ? (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
      : false,
  );

  // Subscribe cleanly to live prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;
    const onChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
      wakeRef.current?.();
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Wake dormant WebGL loop whenever live feel props or mediaType change (no canvas teardown)
  useEffect(() => {
    wakeRef.current?.();
  }, [mediaType, cellSize, hoverRadius, wakeIntensity, zoom]);

  // GPU Navier-Stokes fluid FBO + 2-pass WebGL2 MRT Cell-Grid ASCII renderer (StrictMode & HMR safe)
  useEffect(() => {
    const container = containerRef.current;
    if (typeof window === "undefined" || !container) return;

    let isDisposed = false;
    let isVisible = true;
    let animFrameId: number | null = null;
    let lastFrameTime = 0;
    let resizeDebounceTimer: ReturnType<typeof setTimeout> | null = null;
    let mediaReady = false;
    let revealProgress = reducedMotionRef.current ? 1 : 0;
    let mediaMix = mediaTypeRef.current === "image" ? 1 : 0;
    setIsMediaReady(reducedMotionRef.current);

    const initialRect = container.getBoundingClientRect();
    cachedRectRef.current = {
      left: initialRect.left,
      top: initialRect.top,
      width: Math.max(initialRect.width, 1),
      height: Math.max(initialRect.height, 1),
    };

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        depth: false,
        stencil: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    container.appendChild(canvas);

    renderer.setPixelRatio(dprRef.current);
    renderer.setSize(cachedRectRef.current.width, cachedRectRef.current.height, false);

    const isWebGL2 = renderer.capabilities.isWebGL2;
    const hasHalfFloatRender =
      isWebGL2 &&
      Boolean(
        renderer.extensions.get("EXT_color_buffer_float") ||
        renderer.extensions.get("EXT_color_buffer_half_float"),
      );
    const floatType = hasHalfFloatRender ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const scalarFormat = hasHalfFloatRender ? THREE.RedFormat : THREE.RGBAFormat;
    const vec2Format = hasHalfFloatRender ? THREE.RGFormat : THREE.RGBAFormat;

    const simTexel = new THREE.Vector2(1 / FLUID_SIM_RES, 1 / FLUID_SIM_RES);

    const velocityFbo = createDoubleFBO(FLUID_SIM_RES, FLUID_SIM_RES, floatType, vec2Format);
    const dyeFbo = createDoubleFBO(FLUID_DYE_RES, FLUID_DYE_RES, floatType, scalarFormat);
    const pressureFbo = createDoubleFBO(FLUID_SIM_RES, FLUID_SIM_RES, floatType, scalarFormat);
    const curlFbo = createRenderTarget(FLUID_SIM_RES, FLUID_SIM_RES, floatType, scalarFormat);
    const divergenceFbo = createRenderTarget(FLUID_SIM_RES, FLUID_SIM_RES, floatType, scalarFormat);

    const computeGridDims = (w: number, h: number) => {
      const effectiveCell = Math.max(4, Math.min(36, cellSizeRef.current * zoomRef.current));
      return {
        cols: Math.max(1, Math.floor(w / effectiveCell)),
        rows: Math.max(1, Math.floor(h / effectiveCell)),
      };
    };

    let gridDims = computeGridDims(cachedRectRef.current.width, cachedRectRef.current.height);
    const cellMrt = new THREE.WebGLRenderTarget(gridDims.cols, gridDims.rows, {
      count: 3,
      type: floatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    });

    const quadGeometry = new THREE.PlaneGeometry(2, 2);
    const orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    orthoCamera.matrixAutoUpdate = false;
    orthoCamera.updateMatrix();
    orthoCamera.updateMatrixWorld(true);

    const simScene = new THREE.Scene();
    simScene.matrixWorldAutoUpdate = false;
    const simQuad = new THREE.Mesh(quadGeometry);
    simQuad.frustumCulled = false;
    simScene.add(simQuad);

    const splatMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERTEX_SHADER,
      fragmentShader: FLUID_SPLAT_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTarget: { value: null },
        uAspect: { value: cachedRectRef.current.width / cachedRectRef.current.height },
        uPoint: { value: new THREE.Vector2(0.5, 0.5) },
        uDir: { value: new THREE.Vector2(1, 0) },
        uColor: { value: new THREE.Vector3(0, 0, 0) },
        uRadius: { value: 0.0025 },
      },
    });

    const curlMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERTEX_SHADER,
      fragmentShader: FLUID_CURL_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uVelocity: { value: null },
        uTexelSize: { value: simTexel },
      },
    });

    const vorticityMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERTEX_SHADER,
      fragmentShader: FLUID_VORTICITY_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uVelocity: { value: null },
        uCurl: { value: curlFbo.texture },
        uTexelSize: { value: simTexel },
        uCurlStrength: { value: FLUID_CURL_STRENGTH },
        uDt: { value: DEFAULT_DELTA_SECONDS },
      },
    });

    const divergenceMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERTEX_SHADER,
      fragmentShader: FLUID_DIVERGENCE_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uVelocity: { value: null },
        uTexelSize: { value: simTexel },
      },
    });

    const pressureMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERTEX_SHADER,
      fragmentShader: FLUID_PRESSURE_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uPressure: { value: null },
        uDivergence: { value: divergenceFbo.texture },
        uTexelSize: { value: simTexel },
      },
    });

    const gradSubMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERTEX_SHADER,
      fragmentShader: FLUID_GRADIENT_SUBTRACT_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uPressure: { value: null },
        uVelocity: { value: null },
        uTexelSize: { value: simTexel },
      },
    });

    const advectMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERTEX_SHADER,
      fragmentShader: FLUID_ADVECT_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uVelocity: { value: null },
        uSource: { value: null },
        uDt: { value: DEFAULT_DELTA_SECONDS },
        uDissipation: { value: FLUID_VELOCITY_DISSIPATION },
      },
    });

    const runPass = (material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget) => {
      simQuad.material = material;
      renderer.setRenderTarget(target);
      renderer.render(simScene, orthoCamera);
    };

    const atlasCanvas = createAsciiRampAtlas();
    const atlasTexture = new THREE.CanvasTexture(atlasCanvas);
    atlasTexture.minFilter = THREE.LinearFilter;
    atlasTexture.magFilter = THREE.LinearFilter;
    atlasTexture.generateMipmaps = false;
    atlasTexture.needsUpdate = true;

    const placeholderData = new Uint8Array([10, 12, 14, 255]);
    const placeholderTexture = new THREE.DataTexture(placeholderData, 1, 1);
    placeholderTexture.needsUpdate = true;

    let videoWidth = 1280;
    let videoHeight = 720;
    let imageWidth = 1600;
    let imageHeight = 900;

    const videoCoverScale = new THREE.Vector2(1, 1);
    const imageCoverScale = new THREE.Vector2(1, 1);
    computeCoverScale(
      cachedRectRef.current.width,
      cachedRectRef.current.height,
      videoWidth,
      videoHeight,
      videoCoverScale,
    );
    computeCoverScale(
      cachedRectRef.current.width,
      cachedRectRef.current.height,
      imageWidth,
      imageHeight,
      imageCoverScale,
    );

    const cellPassMat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: FULLSCREEN_VERTEX_SHADER_GLSL3,
      fragmentShader: ASCII_CELL_FRAGMENT_SHADER_GLSL3,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uVideoMedia: { value: placeholderTexture },
        uImageMedia: { value: placeholderTexture },
        uFluidVel: { value: velocityFbo.read.texture },
        uFluidDye: { value: dyeFbo.read.texture },
        uResolution: {
          value: new THREE.Vector2(cachedRectRef.current.width, cachedRectRef.current.height),
        },
        uCellCount: { value: new THREE.Vector2(gridDims.cols, gridDims.rows) },
        uVideoCoverScale: { value: videoCoverScale },
        uImageCoverScale: { value: imageCoverScale },
        uMediaMix: { value: mediaMix },
        uGlyphCount: { value: ATLAS_COLS },
        uTime: { value: 0 },
        uWakeIntensity: { value: wakeIntensityRef.current },
        uFluidActive: { value: 0 },
        uReveal: { value: revealProgress },
        uPointerUv: { value: new THREE.Vector2(0.5, 0.5) },
        uPointerHover: { value: 0 },
        uEyeOpen: { value: 0 },
      },
    });

    const compositeMat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: FULLSCREEN_VERTEX_SHADER_GLSL3,
      fragmentShader: ASCII_COMPOSITE_FRAGMENT_SHADER_GLSL3,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uCellFgGlyph: { value: cellMrt.textures[0] },
        uCellBgPresence: { value: cellMrt.textures[1] },
        uCellMotion: { value: cellMrt.textures[2] },
        uAtlas: { value: atlasTexture },
        uCellCount: { value: new THREE.Vector2(gridDims.cols, gridDims.rows) },
        uGlyphCount: { value: ATLAS_COLS },
      },
    });

    const scene = new THREE.Scene();
    scene.matrixWorldAutoUpdate = false;
    const quadMesh = new THREE.Mesh(quadGeometry, compositeMat);
    quadMesh.frustumCulled = false;
    scene.add(quadMesh);

    const syncGridResolution = (w: number, h: number) => {
      const next = computeGridDims(w, h);
      if (next.cols !== gridDims.cols || next.rows !== gridDims.rows) {
        gridDims = next;
        cellMrt.setSize(next.cols, next.rows);
        cellPassMat.uniforms.uCellCount.value.set(next.cols, next.rows);
        compositeMat.uniforms.uCellCount.value.set(next.cols, next.rows);
      }
    };

    const renderAsciiToScreen = () => {
      cellPassMat.uniforms.uFluidVel.value = velocityFbo.read.texture;
      cellPassMat.uniforms.uFluidDye.value = dyeFbo.read.texture;
      runPass(cellPassMat, cellMrt);
      renderer.setRenderTarget(null);
      renderer.render(scene, orthoCamera);
    };

    let videoTexture: THREE.VideoTexture | null = null;
    let imageTexture: THREE.Texture | null = null;
    let videoEl: HTMLVideoElement | null = null;
    let imageEl: HTMLImageElement | null = null;

    const handleVideoReady = () => {
      if (isDisposed || !videoEl || videoEl.videoWidth <= 0) return;
      videoWidth = videoEl.videoWidth;
      videoHeight = videoEl.videoHeight;
      computeCoverScale(
        cachedRectRef.current.width,
        cachedRectRef.current.height,
        videoWidth,
        videoHeight,
        videoCoverScale,
      );
      if (!mediaReady && mediaTypeRef.current === "video") {
        mediaReady = true;
        videoEl.currentTime = 0;
        setIsMediaReady(true);
      }
      if (!reducedMotionRef.current && mediaTypeRef.current === "video") {
        videoEl.play().catch(() => {});
      }
      renderAsciiToScreen();
      wake();
    };

    const handleImageReady = () => {
      if (isDisposed || !imageEl || imageEl.naturalWidth <= 0) return;
      imageWidth = imageEl.naturalWidth;
      imageHeight = imageEl.naturalHeight;
      computeCoverScale(
        cachedRectRef.current.width,
        cachedRectRef.current.height,
        imageWidth,
        imageHeight,
        imageCoverScale,
      );
      const tex = new THREE.Texture(imageEl);
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      imageTexture?.dispose();
      imageTexture = tex;
      cellPassMat.uniforms.uImageMedia.value = tex;
      if (!mediaReady && mediaTypeRef.current === "image") {
        mediaReady = true;
        setIsMediaReady(true);
      }
      renderAsciiToScreen();
      wake();
    };

    // Load both video & image into one persistent WebGL context for zero-blip switching
    if (videoSrc) {
      videoEl = document.createElement("video");
      videoEl.src = videoSrc;
      videoEl.loop = true;
      videoEl.muted = true;
      videoEl.playsInline = true;
      videoEl.preload = mediaTypeRef.current === "video" ? "auto" : "metadata";
      if (/^https?:\/\//i.test(videoSrc)) {
        videoEl.crossOrigin = "anonymous";
      }
      videoTexture = new THREE.VideoTexture(videoEl);
      videoTexture.minFilter = THREE.LinearFilter;
      videoTexture.magFilter = THREE.LinearFilter;
      videoTexture.generateMipmaps = false;
      cellPassMat.uniforms.uVideoMedia.value = videoTexture;
      videoEl.addEventListener("loadeddata", handleVideoReady);
      videoEl.addEventListener("canplay", handleVideoReady);
      if (videoEl.readyState >= 2) handleVideoReady();
      if (!reducedMotionRef.current && mediaTypeRef.current === "video") {
        videoEl.play().catch(() => {});
      }
    }

    if (imageSrc) {
      imageEl = new Image();
      if (/^https?:\/\//i.test(imageSrc)) {
        imageEl.crossOrigin = "anonymous";
      }
      imageEl.src = imageSrc;
      imageEl.addEventListener("load", handleImageReady);
      if (imageEl.complete && imageEl.naturalWidth > 0) handleImageReady();
    }

    const stepFluid = (dt: number) => {
      const rect = cachedRectRef.current;
      const aspect = rect.width / Math.max(rect.height, 1);
      const normRadius = (hoverRadiusRef.current * zoomRef.current) / Math.max(rect.height, 1);
      const splatRadius = Math.max(0.0008, normRadius * normRadius * 0.16);

      const count = splatCountRef.current;
      if (count > 0) {
        const ring = splatRingRef.current;
        splatMat.uniforms.uAspect.value = aspect;
        splatMat.uniforms.uRadius.value = splatRadius;

        for (let i = 0; i < count; i++) {
          const s = ring[i];
          splatMat.uniforms.uPoint.value.set(s.x, s.y);
          splatMat.uniforms.uDir.value.set(s.dx * aspect, s.dy);

          splatMat.uniforms.uTarget.value = velocityFbo.read.texture;
          splatMat.uniforms.uColor.value.set(
            Math.max(-2.8, Math.min(2.8, s.dx * 30.0)),
            Math.max(-2.8, Math.min(2.8, s.dy * 30.0)),
            0.0,
          );
          runPass(splatMat, velocityFbo.write);
          velocityFbo.swap();

          const speedMag = Math.min(1.0, Math.hypot(s.dx, s.dy) * 26.0);
          splatMat.uniforms.uTarget.value = dyeFbo.read.texture;
          splatMat.uniforms.uColor.value.set(0.14 + speedMag * 0.26, 0.0, 0.0);
          runPass(splatMat, dyeFbo.write);
          dyeFbo.swap();
        }
        splatCountRef.current = 0;
      }

      curlMat.uniforms.uVelocity.value = velocityFbo.read.texture;
      runPass(curlMat, curlFbo);

      vorticityMat.uniforms.uVelocity.value = velocityFbo.read.texture;
      vorticityMat.uniforms.uDt.value = dt;
      runPass(vorticityMat, velocityFbo.write);
      velocityFbo.swap();

      divergenceMat.uniforms.uVelocity.value = velocityFbo.read.texture;
      runPass(divergenceMat, divergenceFbo);

      for (let i = 0; i < FLUID_PRESSURE_ITERATIONS; i++) {
        pressureMat.uniforms.uPressure.value = pressureFbo.read.texture;
        runPass(pressureMat, pressureFbo.write);
        pressureFbo.swap();
      }

      gradSubMat.uniforms.uPressure.value = pressureFbo.read.texture;
      gradSubMat.uniforms.uVelocity.value = velocityFbo.read.texture;
      runPass(gradSubMat, velocityFbo.write);
      velocityFbo.swap();

      // Frame-rate independent dissipation (identical decay on 60Hz, 120Hz, 144Hz displays)
      const frameScale = dt * 60;
      advectMat.uniforms.uVelocity.value = velocityFbo.read.texture;
      advectMat.uniforms.uSource.value = velocityFbo.read.texture;
      advectMat.uniforms.uDt.value = dt;
      advectMat.uniforms.uDissipation.value = Math.pow(FLUID_VELOCITY_DISSIPATION, frameScale);
      runPass(advectMat, velocityFbo.write);
      velocityFbo.swap();

      advectMat.uniforms.uVelocity.value = velocityFbo.read.texture;
      advectMat.uniforms.uSource.value = dyeFbo.read.texture;
      advectMat.uniforms.uDissipation.value = Math.pow(FLUID_DYE_DISSIPATION, frameScale);
      runPass(advectMat, dyeFbo.write);
      dyeFbo.swap();
    };

    const stopLoop = () => {
      if (animFrameId !== null) {
        cancelAnimationFrame(animFrameId);
        animFrameId = null;
      }
      lastFrameTime = 0;
    };

    const tick = (now: number) => {
      animFrameId = null;
      if (isDisposed || !isVisible || document.hidden) return;

      const rawDt = lastFrameTime ? (now - lastFrameTime) / 1000 : DEFAULT_DELTA_SECONDS;
      const dt = Math.min(Math.max(rawDt, 0.001), MAX_DELTA_SECONDS);
      lastFrameTime = now;

      syncGridResolution(cachedRectRef.current.width, cachedRectRef.current.height);

      if (mediaReady && revealProgress < 1) {
        revealProgress = Math.min(1, revealProgress + dt / REVEAL_DURATION_SECONDS);
      }
      const t = revealProgress;
      const easedReveal = t * t * (3 - 2 * t);

      const targetMix = mediaTypeRef.current === "image" ? 1 : 0;
      if (reducedMotionRef.current) {
        mediaMix = targetMix;
      } else {
        const mixStep = dt / 0.65;
        if (mediaMix < targetMix) {
          mediaMix = Math.min(targetMix, mediaMix + mixStep);
        } else if (mediaMix > targetMix) {
          mediaMix = Math.max(targetMix, mediaMix - mixStep);
        }
      }

      if (videoEl && !reducedMotionRef.current) {
        if (mediaMix >= 0.99 && !videoEl.paused) {
          videoEl.pause();
        } else if (mediaMix < 0.99 && videoEl.paused && isVisible && !document.hidden) {
          videoEl.play().catch(() => {});
        }
      }

      const hasFluidWork =
        !reducedMotionRef.current && (settleTimerRef.current > 0 || splatCountRef.current > 0);
      if (hasFluidWork) {
        stepFluid(dt);
        settleTimerRef.current = Math.max(0, settleTimerRef.current - dt);
      }
      const fluidActive = hasFluidWork ? Math.min(1, settleTimerRef.current / 0.25) : 0;

      // Smoothly damp pointer UV & hover weight for cursor-reactive iris color & glint
      const ptrAlpha = 1 - Math.exp(-dt / 0.12);
      const ptr = prevPointerRef.current;
      const ptrTargetX = ptr.active ? ptr.x : 0.5;
      const ptrTargetY = ptr.active ? ptr.y : 0.5;
      const ptrHoverTarget = ptr.active ? 1 : 0;
      const uPtr = cellPassMat.uniforms.uPointerUv.value as THREE.Vector2;
      uPtr.x += (ptrTargetX - uPtr.x) * ptrAlpha;
      uPtr.y += (ptrTargetY - uPtr.y) * ptrAlpha;
      cellPassMat.uniforms.uPointerHover.value +=
        (ptrHoverTarget - cellPassMat.uniforms.uPointerHover.value) * (1 - Math.exp(-dt / 0.35));

      // Measured exact open-eye window of eye-loop.mp4: closed 0.00-1.08s, opens 1.08-1.52s, wide open 1.52-3.64s
      let eyeOpen = 0;
      if (videoEl && videoEl.duration > 0) {
        const distFromClosed = Math.min(
          videoEl.currentTime,
          Math.max(0, videoEl.duration - videoEl.currentTime),
        );
        const openRaw = Math.max(0, Math.min(1, (distFromClosed - 1.08) / 0.44));
        eyeOpen = openRaw * openRaw * (3 - 2 * openRaw);
      }

      const easedMediaMix = mediaMix * mediaMix * (3 - 2 * mediaMix);
      cellPassMat.uniforms.uTime.value = now * 0.001;
      cellPassMat.uniforms.uWakeIntensity.value = wakeIntensityRef.current;
      cellPassMat.uniforms.uFluidActive.value = fluidActive;
      cellPassMat.uniforms.uReveal.value = easedReveal;
      cellPassMat.uniforms.uMediaMix.value = easedMediaMix;
      cellPassMat.uniforms.uEyeOpen.value = eyeOpen;

      renderAsciiToScreen();

      if (!reducedMotionRef.current) {
        animFrameId = requestAnimationFrame(tick);
      } else {
        lastFrameTime = 0;
      }
    };

    const wake = () => {
      if (isDisposed || !isVisible || document.hidden) return;
      if (animFrameId === null) {
        lastFrameTime = 0;
        animFrameId = requestAnimationFrame(tick);
      }
    };
    wakeRef.current = wake;
    wake();

    // M-16 Smooth WebGL Container Resize
    const resizeObserver = new ResizeObserver(() => {
      const rect = container.getBoundingClientRect();
      const nextW = Math.max(rect.width, 1);
      const nextH = Math.max(rect.height, 1);
      cachedRectRef.current = { left: rect.left, top: rect.top, width: nextW, height: nextH };
      cellPassMat.uniforms.uResolution.value.set(nextW, nextH);
      computeCoverScale(nextW, nextH, videoWidth, videoHeight, videoCoverScale);
      computeCoverScale(nextW, nextH, imageWidth, imageHeight, imageCoverScale);
      syncGridResolution(nextW, nextH);
      renderAsciiToScreen();

      if (resizeDebounceTimer) clearTimeout(resizeDebounceTimer);
      resizeDebounceTimer = setTimeout(() => {
        if (isDisposed) return;
        renderer.setSize(nextW, nextH, false);
        renderer.render(scene, orthoCamera);
      }, RESIZE_DEBOUNCE_MS);
    });
    resizeObserver.observe(container);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
        videoEl?.pause();
      } else {
        if (
          videoEl &&
          !reducedMotionRef.current &&
          (mediaTypeRef.current === "video" || mediaMix < 0.99)
        ) {
          videoEl.play().catch(() => {});
        }
        wake();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const nextVis = entries[0]?.isIntersecting ?? true;
          if (nextVis !== isVisible) {
            isVisible = nextVis;
            if (isVisible) {
              if (
                videoEl &&
                !reducedMotionRef.current &&
                (mediaTypeRef.current === "video" || mediaMix < 0.99)
              ) {
                videoEl.play().catch(() => {});
              }
              wake();
            } else {
              stopLoop();
              videoEl?.pause();
            }
          }
        },
        { threshold: 0.01 },
      );
      observer.observe(container);
    }

    return () => {
      isDisposed = true;
      wakeRef.current = null;
      stopLoop();
      if (resizeDebounceTimer) clearTimeout(resizeDebounceTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      observer?.disconnect();
      resizeObserver.disconnect();
      if (videoEl) {
        videoEl.removeEventListener("loadeddata", handleVideoReady);
        videoEl.removeEventListener("canplay", handleVideoReady);
        videoEl.pause();
        videoEl.removeAttribute("src");
        videoEl.load();
      }
      if (imageEl) {
        imageEl.removeEventListener("load", handleImageReady);
      }
      cellMrt.dispose();
      velocityFbo.dispose();
      dyeFbo.dispose();
      pressureFbo.dispose();
      curlFbo.dispose();
      divergenceFbo.dispose();
      quadGeometry.dispose();
      splatMat.dispose();
      curlMat.dispose();
      vorticityMat.dispose();
      divergenceMat.dispose();
      pressureMat.dispose();
      gradSubMat.dispose();
      advectMat.dispose();
      cellPassMat.dispose();
      compositeMat.dispose();
      atlasTexture.dispose();
      placeholderTexture.dispose();
      videoTexture?.dispose();
      imageTexture?.dispose();
      const gl = renderer.getContext();
      renderer.dispose();
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [containerRef, videoSrc, imageSrc]);

  const handlePointerEnter = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    cachedRectRef.current = {
      left: rect.left,
      top: rect.top,
      width: Math.max(rect.width, 1),
      height: Math.max(rect.height, 1),
    };
  }, [containerRef]);

  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotionRef.current) return;
    const rect = cachedRectRef.current;
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, 1 - (event.clientY - rect.top) / rect.height));

    const prev = prevPointerRef.current;
    if (prev.active) {
      const dx = x - prev.x;
      const dy = y - prev.y;
      if (Math.hypot(dx, dy) > 0.0005) {
        const ring = splatRingRef.current;
        let idx = splatCountRef.current;
        if (idx >= SPLAT_RING_CAPACITY) {
          // Overwrite oldest slot without allocating arrays or shifting
          idx = SPLAT_RING_CAPACITY - 1;
        } else {
          splatCountRef.current = idx + 1;
        }
        const slot = ring[idx];
        slot.x = x;
        slot.y = y;
        slot.dx = dx;
        slot.dy = dy;
        settleTimerRef.current = FLUID_SETTLE_SECONDS;
        wakeRef.current?.();
      }
    }
    prev.x = x;
    prev.y = y;
    prev.active = true;
  }, []);

  const handlePointerLeave = useCallback(() => {
    prevPointerRef.current.active = false;
  }, []);

  return { handlePointerEnter, handlePointerMove, handlePointerLeave, isMediaReady };
}
