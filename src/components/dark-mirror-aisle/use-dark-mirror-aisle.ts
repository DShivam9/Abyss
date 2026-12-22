"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";

import {
  AUTO_DRIFT_BASE_STEP,
  CAMERA_CONFIG,
  CORRIDOR_CONFIG,
  DEFAULT_VIDEOS,
  FRUSTUM_MAX_Z,
  FRUSTUM_MIN_Z,
  HOVER_DRIFT_MULTIPLIER,
  HOVER_FOCUS_ACTIVE,
  HOVER_FOCUS_DIMMED,
  MAX_CLICK_WAVES,
  REFLECTION_RESOLUTION_SCALE,
  SCROLL_DAMPING_RATE,
  SELECT_RAIL_CONFIG,
  STAGE_BG_HEX,
  VELOCITY_DECAY_RATE,
  WATER_SIM_HALF_WIDTH,
  WATER_SIM_MAX_Z,
  WATER_SIM_MIN_Z,
  WATER_SIM_STEP_SECONDS,
} from "./config";
import {
  buildCorridor,
  computeWaterlineCenterY,
  createWaterSimulation,
  disposeCorridor,
  pickDistinctVideo,
  setupVideoStreams,
  wrapCoordinate,
} from "./scene";

// ---------------------------------------------------------------------------
// Frame-Rate-Independent Easing & Math Helpers
// ---------------------------------------------------------------------------

function clamp01(value: number): number {
  return value <= 0 ? 0 : value >= 1 ? 1 : value;
}

function smoothstep01(value: number): number {
  const t = clamp01(value);
  return t * t * (3.0 - 2.0 * t);
}

function easeInOutCubic(value: number): number {
  const t = clamp01(value);
  return t < 0.5 ? 4.0 * t * t * t : 1.0 - Math.pow(-2.0 * t + 2.0, 3) / 2.0;
}

/** Frame-rate independent exponential smoothing. */
function expDamp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1.0 - Math.exp(-rate * dt));
}

/** Analytical cubic-bezier solver for studio asymmetric inOut curves (zero dependencies). */
function evalCubicBezier(x1: number, y1: number, x2: number, y2: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let u = x;
  for (let i = 0; i < 5; i++) {
    const inv = 1 - u;
    const cx = 3 * inv * inv * u * x1 + 3 * inv * u * u * x2 + u * u * u;
    const dx = 3 * inv * inv * x1 + 6 * inv * u * (x2 - x1) + 3 * u * u * (1 - x2);
    if (Math.abs(dx) < 1e-5) break;
    u = clamp01(u - (cx - x) / dx);
  }
  const inv = 1 - u;
  return 3 * inv * inv * u * y1 + 3 * inv * u * u * y2 + u * u * u;
}

/** Evaluates the panoramic front-funnel flare X and Z wrap offsets matching CURVED_WALL_VERTEX_SHADER. */
function computeFrontFlareOffsets(worldZ: number, flarePower: number): { x: number; z: number } {
  const t = clamp01((worldZ + 10.5) / 17.5);
  const smoothT = t * t * (3.0 - 2.0 * t);
  return {
    x: Math.pow(smoothT, 1.45) * flarePower,
    z: -Math.pow(smoothT, 2.2) * flarePower * 0.14,
  };
}

// ---------------------------------------------------------------------------
// Hook Interface & Implementation
// ---------------------------------------------------------------------------

export interface UseDarkMirrorAisleParams {
  containerRef: RefObject<HTMLDivElement | null>;
  videos: string[];
  curveFlare: number;
  scrollSpeed: number;
  reflectionSheen: number;
  corridorWidth: number;
  driftSpeed: number;
  dpr?: number;
}

interface WaterImpulseSlot {
  u1: number;
  v1: number;
  u2: number;
  v2: number;
  strength: number;
  radius: number;
}

export function useDarkMirrorAisle({
  containerRef,
  videos,
  curveFlare,
  scrollSpeed,
  reflectionSheen,
  corridorWidth,
  driftSpeed,
  dpr,
}: UseDarkMirrorAisleParams) {
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  const resolvedDpr =
    typeof window !== "undefined" ? Math.min(dpr ?? window.devicePixelRatio ?? 1, 1.75) : 1;
  const reducedMotion =
    typeof window !== "undefined"
      ? (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
      : false;

  const latestPropsRef = useRef({
    dpr: resolvedDpr,
    reducedMotion,
    curveFlare,
    scrollSpeed,
    reflectionSheen,
    corridorWidth,
    driftSpeed,
  });
  latestPropsRef.current = {
    dpr: resolvedDpr,
    reducedMotion,
    curveFlare,
    scrollSpeed,
    reflectionSheen,
    corridorWidth,
    driftSpeed,
  };

  // Sync pixel ratio immediately whenever the dpr prop changes
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setPixelRatio(resolvedDpr);
    }
  }, [resolvedDpr]);

  // Mount WebGL corridor, planar reflection FBO, GPU water simulation, listeners, and rAF loop
  useEffect(() => {
    const rawContainer = containerRef.current;
    if (typeof window === "undefined" || !rawContainer) return;
    const container: HTMLDivElement = rawContainer;

    const getSize = () => ({
      width: Math.max(container.clientWidth, 1),
      height: Math.max(container.clientHeight, 1),
    });

    const { width, height } = getSize();

    // -----------------------------------------------------------------------
    // Scene, Cameras, Renderer & Offscreen FBOs
    // -----------------------------------------------------------------------

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(STAGE_BG_HEX);
    scene.fog = new THREE.FogExp2(STAGE_BG_HEX, CORRIDOR_CONFIG.FOG_DENSITY);

    const camera = new THREE.PerspectiveCamera(CAMERA_CONFIG.FOV_DEG, width / height, 0.1, 100);
    camera.position.set(0, CAMERA_CONFIG.BASE_Y, CAMERA_CONFIG.BASE_Z);
    camera.lookAt(0, CAMERA_CONFIG.LOOK_Y, CAMERA_CONFIG.LOOK_Z);

    const reflectionCamera = new THREE.PerspectiveCamera(
      CAMERA_CONFIG.FOV_DEG * 1.12,
      width / height,
      0.1,
      100,
    );
    const reflectionLookTarget = new THREE.Vector3();
    const reflectionTextureMatrix = new THREE.Matrix4();

    // Disable unused stencil buffer to save framebuffer bandwidth each frame
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      stencil: false,
      powerPreference: "high-performance",
      precision: "highp",
    });
    renderer.shadowMap.enabled = false;
    renderer.setPixelRatio(latestPropsRef.current.dpr);
    renderer.setSize(width, height, false);

    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    rendererRef.current = renderer;
    container.appendChild(canvas);

    const getReflectionTargetSize = (viewWidth: number, viewHeight: number) => ({
      width: Math.max(
        1,
        Math.floor(viewWidth * latestPropsRef.current.dpr * REFLECTION_RESOLUTION_SCALE),
      ),
      height: Math.max(
        1,
        Math.floor(viewHeight * latestPropsRef.current.dpr * REFLECTION_RESOLUTION_SCALE),
      ),
    });

    const initialReflSize = getReflectionTargetSize(width, height);
    const reflectionTarget = new THREE.WebGLRenderTarget(
      initialReflSize.width,
      initialReflSize.height,
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: true,
        stencilBuffer: false,
      },
    );

    const waterSim = createWaterSimulation(renderer);

    const activeVideoSources = videos && videos.length > 0 ? videos : DEFAULT_VIDEOS;
    const { videoElements, videoTextures, videoAspects, videoTexels } = setupVideoStreams(
      activeVideoSources,
      container,
    );

    // Pre-allocated decoder visibility trackers (pause off-screen H.264 streams with zero GC)
    const videoActiveFrame = new Uint8Array(videoElements.length);
    const videoIdleFrames = new Uint16Array(videoElements.length);

    const {
      columns,
      corridorHitMeshes,
      heroRailSlots,
      heroRailPickMeshes,
      waterMesh,
      waterMaterial,
      mistMeshes,
      mistMaterials,
    } = buildCorridor(
      scene,
      videoTextures,
      reflectionTarget.texture,
      waterSim.targetA.texture,
      latestPropsRef.current.curveFlare,
      latestPropsRef.current.reflectionSheen,
    );

    const { TOTAL_COLUMNS, Z_STEP, FRONT_WRAP } = CORRIDOR_CONFIG;
    const totalDepth = TOTAL_COLUMNS * Z_STEP;
    const backWrap = FRONT_WRAP - totalDepth;
    const wrapRange = FRONT_WRAP - backWrap;
    const heroBaseY =
      CORRIDOR_CONFIG.FLOOR_Y +
      SELECT_RAIL_CONFIG.WATERLINE_CLEARANCE +
      SELECT_RAIL_CONFIG.HERO_HEIGHT * 0.5;

    // -----------------------------------------------------------------------
    // Mutable Runtime State & Pre-Allocated Scratch Buffers (Zero GC in Loop)
    // -----------------------------------------------------------------------

    let isMounted = true;
    let isVisible = true;
    let animFrameId = 0;
    let lastRenderTimestamp = 0;

    const raycaster = new THREE.Raycaster();
    const mouseNdc = new THREE.Vector2(-999, -999);
    const waterFloorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -CORRIDOR_CONFIG.FLOOR_Y);
    const waterHitPoint = new THREE.Vector3();
    const clickWaveSlots = waterMaterial.uniforms.uClickWaves.value as THREE.Vector4[];
    let nextClickWaveSlot = 0;

    // Fixed ring buffer of 24 water impulse slots (zero per-impulse object allocations)
    const IMPULSE_RING_CAPACITY = 24;
    const impulseRing: WaterImpulseSlot[] = Array.from({ length: IMPULSE_RING_CAPACITY }, () => ({
      u1: 0.5,
      v1: 0.5,
      u2: 0.5,
      v2: 0.5,
      strength: 0,
      radius: 0.024,
    }));
    let impulseHead = 0;
    let impulseTail = 0;
    let impulseCount = 0;

    const enqueueWaterImpulse = (
      worldX: number,
      worldZ: number,
      strength: number,
      radius = 0.044,
      spanHalfX = 0,
    ) => {
      const u1 = (worldX - spanHalfX + WATER_SIM_HALF_WIDTH) / (WATER_SIM_HALF_WIDTH * 2);
      const u2 = (worldX + spanHalfX + WATER_SIM_HALF_WIDTH) / (WATER_SIM_HALF_WIDTH * 2);
      const v = (worldZ - WATER_SIM_MIN_Z) / (WATER_SIM_MAX_Z - WATER_SIM_MIN_Z);
      if (v < 0.04 || v > 0.96 || impulseCount >= IMPULSE_RING_CAPACITY) return;
      const slot = impulseRing[impulseTail];
      slot.u1 = Math.max(0.04, Math.min(0.96, u1));
      slot.v1 = v;
      slot.u2 = Math.max(0.04, Math.min(0.96, u2));
      slot.v2 = v;
      slot.strength = strength;
      slot.radius = radius;
      impulseTail = (impulseTail + 1) % IMPULSE_RING_CAPACITY;
      impulseCount += 1;
    };

    let waterTime = 0;
    let simAccumulator = 0;
    let ambientStirTimer = 0.8;
    let scrollWakeSide = 1;
    let hasWaterPointer = false;
    let prevSimUvX = 0.5;
    let prevSimUvY = 0.5;
    let pendingWakeActive = false;
    let pendingWakePrevX = 0.5;
    let pendingWakePrevY = 0.5;
    let pendingWakeCurrX = 0.5;
    let pendingWakeCurrY = 0.5;
    let pendingWakeStrength = 0;
    let pendingDropActive = false;
    let pendingDropX = 0.5;
    let pendingDropY = 0.5;
    let pendingDropStrength = 0;

    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let pointerDirty = true;

    let targetScroll = 0;
    let currentScroll = 0;
    let scrollVelocity = 0;
    let smoothedScrollShear = 0;
    let smoothedSignedScroll = 0;
    let smoothedFovBoost = 0;
    let currentCameraRoll = 0;

    let isPointerDown = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let pointerDragDistance = 0;

    let introActive = !latestPropsRef.current.reducedMotion;
    let introElapsedMs = 0;
    let introWarmupFrames = 0;

    let hoveredColumnIndex = -1;
    let hoveredIsLeft = false;

    // Select Mode (3-beat entry, click-to-center rail, 4-beat domino-leaf exit)
    let isSelected = false;
    let isExitingSelect = false;
    let selectTimelineSeconds = 0;
    let exitElapsedSeconds = 0;
    let selectedColumnIndex = -1;
    let selectedIsLeft = false;
    let selectedStartVideoIndex = 0;
    let firstPeelSide = 1;
    let entryStartX = 0;
    let entryStartY = heroBaseY;
    let entryStartZ = SELECT_RAIL_CONFIG.HERO_Z;
    let entryStartRotY = 0;
    let entryStartScaleX = 1;
    let entryStartScaleY = 1;
    let entryStartCurvePower = 0;
    let targetRailPosition = 0;
    let currentRailPosition = 0;
    let railStepStartPosition = 0;
    let railStepTargetPosition = 0;
    let railStepElapsed = SELECT_RAIL_CONFIG.CLICK_STEP_DURATION_SECONDS;

    // Pre-allocated scratch array for ranking hero rail cards on exit
    const exitRankingScratch = heroRailSlots.map((slot) => ({ slot, dist: 0 }));
    const scratchSimUv = { x: 0.5, y: 0.5 };

    const triggerRailStep = (nextFilmIndex: number) => {
      railStepStartPosition = currentRailPosition;
      railStepTargetPosition = nextFilmIndex;
      targetRailPosition = nextFilmIndex;
      railStepElapsed = latestPropsRef.current.reducedMotion
        ? SELECT_RAIL_CONFIG.CLICK_STEP_DURATION_SECONDS
        : 0;
    };

    const beginExitSelect = () => {
      if (!isSelected) return;
      isSelected = false;
      isExitingSelect = true;
      exitElapsedSeconds = 0;
      pointerDirty = true;

      // Rank visible rail cards center-outward so the centered hero tips backward first
      const centerIdx = Math.round(currentRailPosition);
      const halfSlots = Math.floor(SELECT_RAIL_CONFIG.SLOT_COUNT / 2);
      for (let i = 0; i < heroRailSlots.length; i++) {
        const offset = i - halfSlots + (centerIdx - currentRailPosition);
        exitRankingScratch[i].slot = heroRailSlots[i];
        exitRankingScratch[i].dist = Math.abs(offset);
      }
      exitRankingScratch.sort((a, b) => a.dist - b.dist);
      for (let order = 0; order < exitRankingScratch.length; order++) {
        exitRankingScratch[order].slot.exitOrder = order;
        exitRankingScratch[order].slot.exitRippleStage = 0;
      }
    };

    const projectPointerToWaterSimUv = (out: { x: number; y: number }): boolean => {
      if (mouseNdc.x < -900) return false;
      raycaster.setFromCamera(mouseNdc, camera);
      const hit = raycaster.ray.intersectPlane(waterFloorPlane, waterHitPoint);
      if (!hit) return false;
      const u = (waterHitPoint.x + WATER_SIM_HALF_WIDTH) / (WATER_SIM_HALF_WIDTH * 2);
      const v = (waterHitPoint.z - WATER_SIM_MIN_Z) / (WATER_SIM_MAX_Z - WATER_SIM_MIN_Z);
      if (u < 0.04 || u > 0.96 || v < 0.04 || v > 0.96) return false;
      out.x = u;
      out.y = v;
      return true;
    };

    // -----------------------------------------------------------------------
    // Scoped Event Listeners & Observers
    // -----------------------------------------------------------------------

    let containerRect = container.getBoundingClientRect();
    const updateContainerRect = () => {
      containerRect = container.getBoundingClientRect();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (containerRect.width <= 0 || containerRect.height <= 0) return;
      targetMouseX = ((event.clientX - containerRect.left) / containerRect.width) * 2 - 1;
      targetMouseY = -((event.clientY - containerRect.top) / containerRect.height) * 2 + 1;
      mouseNdc.x = targetMouseX;
      mouseNdc.y = targetMouseY;
      pointerDirty = true;

      // Feed continuous pointer trail into the GPU shallow-water simulation
      if (!latestPropsRef.current.reducedMotion && projectPointerToWaterSimUv(scratchSimUv)) {
        if (!hasWaterPointer) {
          prevSimUvX = scratchSimUv.x;
          prevSimUvY = scratchSimUv.y;
          hasWaterPointer = true;
        }
        const dx = scratchSimUv.x - prevSimUvX;
        const dy = scratchSimUv.y - prevSimUvY;
        const moveDist = Math.sqrt(dx * dx + dy * dy);
        if (moveDist > 0.0015) {
          pendingWakePrevX = prevSimUvX;
          pendingWakePrevY = prevSimUvY;
          pendingWakeCurrX = scratchSimUv.x;
          pendingWakeCurrY = scratchSimUv.y;
          pendingWakeStrength = Math.min(0.36, Math.max(0.08, moveDist * 7.2));
          pendingWakeActive = true;
          prevSimUvX = scratchSimUv.x;
          prevSimUvY = scratchSimUv.y;
        }
      } else {
        hasWaterPointer = false;
      }

      if (isPointerDown) {
        pointerDragDistance += Math.hypot(
          event.clientX - pointerDownX,
          event.clientY - pointerDownY,
        );
        pointerDownX = event.clientX;
        pointerDownY = event.clientY;
      }
    };

    const onPointerLeave = () => {
      mouseNdc.set(-999, -999);
      hasWaterPointer = false;
      pointerDirty = true;
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (introActive || isSelected) return;

      let deltaY = event.deltaY;
      if (event.deltaMode === 1) deltaY *= 18;
      else if (event.deltaMode === 2) deltaY *= 80;

      const normalizedDelta =
        (Math.sign(deltaY) * Math.min(Math.abs(deltaY), 100) * 0.0022 + deltaY * 0.0008) *
        latestPropsRef.current.scrollSpeed;

      targetScroll += normalizedDelta;
      scrollVelocity = scrollVelocity * 0.45 + normalizedDelta * 28.0;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (containerRect.width > 0 && containerRect.height > 0) {
        mouseNdc.x = ((event.clientX - containerRect.left) / containerRect.width) * 2 - 1;
        mouseNdc.y = -((event.clientY - containerRect.top) / containerRect.height) * 2 + 1;

        // Clicking the dark water fires both a local sim drop and a corridor-wide luminous wave
        if (!latestPropsRef.current.reducedMotion && projectPointerToWaterSimUv(scratchSimUv)) {
          pendingDropX = scratchSimUv.x;
          pendingDropY = scratchSimUv.y;
          pendingDropStrength = 0.5;
          pendingDropActive = true;

          clickWaveSlots[nextClickWaveSlot].set(waterHitPoint.x, waterHitPoint.z, waterTime, 1.0);
          nextClickWaveSlot = (nextClickWaveSlot + 1) % MAX_CLICK_WAVES;
        }
      }

      if (introActive) return;
      isPointerDown = true;
      pointerDownX = event.clientX;
      pointerDownY = event.clientY;
      pointerDragDistance = 0;
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!isPointerDown) return;
      isPointerDown = false;
      if (introActive || pointerDragDistance >= SELECT_RAIL_CONFIG.CLICK_DRAG_THRESHOLD_PX) return;
      if (containerRect.width <= 0 || containerRect.height <= 0) return;

      mouseNdc.x = ((event.clientX - containerRect.left) / containerRect.width) * 2 - 1;
      mouseNdc.y = -((event.clientY - containerRect.top) / containerRect.height) * 2 + 1;
      raycaster.setFromCamera(mouseNdc, camera);

      if (!isSelected) {
        const hits = raycaster.intersectObjects(corridorHitMeshes);
        if (hits.length === 0) return;

        const { columnIndex, isLeft } = hits[0].object.userData as {
          columnIndex: number;
          isLeft: boolean;
        };
        const pickedColumn = columns[columnIndex];
        if (!pickedColumn) return;

        const pickedMesh = isLeft ? pickedColumn.leftMesh : pickedColumn.rightMesh;
        const pickedMat = pickedMesh.material as THREE.ShaderMaterial;
        const pickedZ = pickedMesh.position.z;
        const activeCurve = pickedMat.uniforms.uCurvePower.value as number;
        const flareOffsets = computeFrontFlareOffsets(pickedZ, activeCurve);
        const pickedWidth = isLeft ? pickedColumn.leftWidth : pickedColumn.rightWidth;
        const pickedHeight = isLeft ? pickedColumn.leftHeight : pickedColumn.rightHeight;

        selectedColumnIndex = columnIndex;
        selectedIsLeft = isLeft;
        selectedStartVideoIndex = isLeft
          ? pickedColumn.leftVideoIndex
          : pickedColumn.rightVideoIndex;
        firstPeelSide = isLeft ? -1 : 1;

        // Capture exact flared world X/Z transform and live wall curvature so handoff has zero jerk
        entryStartX = pickedMesh.position.x + (isLeft ? -flareOffsets.x : flareOffsets.x);
        entryStartY = pickedMesh.position.y;
        entryStartZ = pickedZ + flareOffsets.z;
        entryStartRotY = pickedMesh.rotation.y;
        entryStartScaleX = (pickedWidth * pickedMesh.scale.x) / SELECT_RAIL_CONFIG.HERO_WIDTH;
        entryStartScaleY = (pickedHeight * pickedMesh.scale.y) / SELECT_RAIL_CONFIG.HERO_HEIGHT;
        entryStartCurvePower = activeCurve;

        selectTimelineSeconds = latestPropsRef.current.reducedMotion ? 1.8 : 0;
        isExitingSelect = false;
        exitElapsedSeconds = 0;
        targetRailPosition = 0;
        currentRailPosition = 0;
        railStepStartPosition = 0;
        railStepTargetPosition = 0;
        railStepElapsed = SELECT_RAIL_CONFIG.CLICK_STEP_DURATION_SECONDS;
        scrollVelocity = 0;
        isSelected = true;
        hoveredColumnIndex = -1;
        pointerDirty = true;
      } else {
        const railHits = raycaster.intersectObjects(heroRailPickMeshes);
        if (railHits.length === 0) {
          beginExitSelect();
          return;
        }
        const clickedSeq = railHits[0].object.userData.filmSeqIndex as number | undefined;
        if (clickedSeq !== undefined && clickedSeq !== Math.round(targetRailPosition)) {
          triggerRailStep(clickedSeq);
        }
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (!isSelected) return;
      if (event.key === "Escape") {
        beginExitSelect();
      } else if (event.key === "ArrowRight") {
        triggerRailStep(Math.round(targetRailPosition) + 1);
      } else if (event.key === "ArrowLeft") {
        triggerRailStep(Math.round(targetRailPosition) - 1);
      }
    };

    container.addEventListener("pointermove", onPointerMove, { passive: true });
    container.addEventListener("pointerleave", onPointerLeave, { passive: true });
    container.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", updateContainerRect, { passive: true });

    // Debounced WebGL buffer resize prevents black frames and GPU stalls during CSS transitions
    let resizeCommitTimer: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      containerRect = container.getBoundingClientRect();
      const next = getSize();
      camera.aspect = next.width / next.height;
      camera.updateProjectionMatrix();
      reflectionCamera.aspect = camera.aspect;
      reflectionCamera.updateProjectionMatrix();

      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      resizeCommitTimer = window.setTimeout(() => {
        resizeCommitTimer = null;
        if (!isMounted) return;
        const reflSize = getReflectionTargetSize(next.width, next.height);
        reflectionTarget.setSize(reflSize.width, reflSize.height);
        renderer.setSize(next.width, next.height, false);
        renderer.render(scene, camera);
      }, 120);
    });
    resizeObserver.observe(container);

    const pauseAllVideos = () => {
      videoElements.forEach((video) => video?.pause());
    };

    const resumeVisibleVideos = () => {
      for (let i = 0; i < videoElements.length; i++) {
        const video = videoElements[i];
        if (video && (videoActiveFrame[i] === 1 || introActive)) {
          video.play().catch(() => {});
        }
      }
    };

    const stopLoop = () => {
      if (animFrameId) {
        cancelAnimationFrame(animFrameId);
        animFrameId = 0;
      }
    };

    const startLoop = () => {
      if (!isMounted || !isVisible || document.hidden) return;
      lastRenderTimestamp = 0;
      if (!animFrameId) animFrameId = requestAnimationFrame(animate);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        isPointerDown = false;
        stopLoop();
        pauseAllVideos();
      } else {
        scrollVelocity = 0;
        isPointerDown = false;
        lastRenderTimestamp = 0;
        resumeVisibleVideos();
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      stopLoop();
    };
    const handleContextRestored = () => {
      lastRenderTimestamp = 0;
      resumeVisibleVideos();
      startLoop();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    canvas.addEventListener("webglcontextrestored", handleContextRestored, false);

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        const nextVisible = entry ? entry.isIntersecting : true;
        if (nextVisible !== isVisible) {
          isVisible = nextVisible;
          if (isVisible) {
            resumeVisibleVideos();
            startLoop();
          } else {
            stopLoop();
            pauseAllVideos();
          }
        }
      },
      { threshold: 0 },
    );
    visibilityObserver.observe(container);

    // -----------------------------------------------------------------------
    // Modular Per-Frame Stage Updaters (Zero Per-Frame Allocations)
    // -----------------------------------------------------------------------

    const setReflectionPassFlag = (flag: number) => {
      for (let i = 0; i < columns.length; i++) {
        if (columns[i].leftMesh.visible) {
          (columns[i].leftMesh.material as THREE.ShaderMaterial).uniforms.uIsReflectionPass.value =
            flag;
        }
        if (columns[i].rightMesh.visible) {
          (columns[i].rightMesh.material as THREE.ShaderMaterial).uniforms.uIsReflectionPass.value =
            flag;
        }
      }
      for (let i = 0; i < heroRailSlots.length; i++) {
        if (heroRailSlots[i].mesh.visible) {
          heroRailSlots[i].material.uniforms.uIsReflectionPass.value = flag;
        }
      }
    };

    const stepWaterSimulation = (
      dt: number,
      effectiveVelocity: number,
      ambientTravelEnergy: number,
    ) => {
      const latest = latestPropsRef.current;
      waterTime += dt;

      if (!latest.reducedMotion) {
        if (!introActive) {
          ambientStirTimer -= dt;
          const scrollEnergy = Math.min(1.0, Math.abs(effectiveVelocity) * 0.15);
          if (ambientStirTimer <= 0 && !pendingDropActive) {
            if (scrollEnergy > 0.16 && !isSelected) {
              // Alternating soft wall-edge wakes along the dark water as curved walls glide past
              scrollWakeSide = -scrollWakeSide;
              const wakeX = scrollWakeSide * (latest.corridorWidth * 0.78);
              const wakeZ = -2.5 - Math.random() * 8.5;
              enqueueWaterImpulse(wakeX, wakeZ, 0.18 + scrollEnergy * 0.16, 0.046);
              ambientStirTimer = 0.22 + Math.random() * 0.16;
            } else {
              pendingDropX = 0.26 + Math.random() * 0.48;
              pendingDropY = 0.28 + Math.random() * 0.54;
              pendingDropStrength = 0.032;
              ambientStirTimer = 1.9 + Math.random() * 1.4;
              pendingDropActive = true;
            }
          }
        }

        // Fixed 60Hz sub-stepping keeps wave propagation identical across 60/120/144Hz displays
        simAccumulator = Math.min(simAccumulator + dt, WATER_SIM_STEP_SECONDS * 2);
        while (simAccumulator >= WATER_SIM_STEP_SECONDS) {
          simAccumulator -= WATER_SIM_STEP_SECONDS;
          const readTarget = waterSim.readFromA ? waterSim.targetA : waterSim.targetB;
          const writeTarget = waterSim.readFromA ? waterSim.targetB : waterSim.targetA;

          waterSim.material.uniforms.tPrev.value = readTarget.texture;
          if (pendingWakeActive) {
            waterSim.material.uniforms.uPointerPrev.value.set(pendingWakePrevX, pendingWakePrevY);
            waterSim.material.uniforms.uPointerCurr.value.set(pendingWakeCurrX, pendingWakeCurrY);
            waterSim.material.uniforms.uPointerStrength.value = pendingWakeStrength;
            pendingWakeActive = false;
          } else {
            waterSim.material.uniforms.uPointerStrength.value = 0.0;
          }

          if (impulseCount > 0) {
            const impulse = impulseRing[impulseHead];
            impulseHead = (impulseHead + 1) % IMPULSE_RING_CAPACITY;
            impulseCount -= 1;
            waterSim.material.uniforms.uDropPos.value.set(impulse.u1, impulse.v1);
            waterSim.material.uniforms.uDropEnd.value.set(impulse.u2, impulse.v2);
            waterSim.material.uniforms.uDropStrength.value = impulse.strength;
            waterSim.material.uniforms.uDropRadius.value = impulse.radius;
          } else if (pendingDropActive) {
            waterSim.material.uniforms.uDropPos.value.set(pendingDropX, pendingDropY);
            waterSim.material.uniforms.uDropEnd.value.set(pendingDropX, pendingDropY);
            waterSim.material.uniforms.uDropStrength.value = pendingDropStrength;
            waterSim.material.uniforms.uDropRadius.value = 0.024;
            pendingDropActive = false;
          } else {
            waterSim.material.uniforms.uDropStrength.value = 0.0;
          }

          renderer.setRenderTarget(writeTarget);
          renderer.render(waterSim.scene, waterSim.camera);
          waterSim.readFromA = !waterSim.readFromA;
        }
        renderer.setRenderTarget(null);
      }

      waterMaterial.uniforms.tWaterSim.value = waterSim.readFromA
        ? waterSim.targetA.texture
        : waterSim.targetB.texture;
      waterMaterial.uniforms.uTime.value = waterTime;
      waterMaterial.uniforms.uWaveScale.value = latest.reducedMotion
        ? 0.18
        : 1.0 + ambientTravelEnergy * 0.28;
      waterMaterial.uniforms.uIntroEase.value = 1.0;
      waterMaterial.uniforms.uSheen.value = latest.reflectionSheen;

      const waterMistTarget = isSelected ? 0.036 : 0.068;
      for (let i = 0; i < mistMaterials.length; i++) {
        const layerScale = i === 0 ? 1.0 : 0.65;
        mistMaterials[i].uniforms.uTime.value = latest.reducedMotion ? 0 : waterTime;
        mistMaterials[i].uniforms.uScrollPhase.value = currentScroll;
        mistMaterials[i].uniforms.uIntensity.value = expDamp(
          mistMaterials[i].uniforms.uIntensity.value,
          waterMistTarget * layerScale,
          3.0,
          dt,
        );
      }
    };

    const updateCorridorColumns = (
      dt: number,
      introElapsedSeconds: number,
      handoffComplete: boolean,
    ) => {
      const latest = latestPropsRef.current;
      const hasHover = hoveredColumnIndex !== -1 && !isSelected && !isExitingSelect;
      const isSelectActive = isSelected || isExitingSelect;
      const totalVideos = videoTextures.length;
      const activeFlare = latest.curveFlare;
      const baseWallX = latest.corridorWidth;

      // Compute exponential hover damping once per frame instead of per column
      const focusDampAlpha = 1.0 - Math.exp(-5.6 * dt);
      const liftDampAlpha = 1.0 - Math.exp(-6.3 * dt);

      const directionalFlareShift = latest.reducedMotion
        ? 0
        : smoothedSignedScroll >= 0
          ? smoothedSignedScroll * 1.55
          : smoothedSignedScroll * 0.85;
      const ambientFlare = Math.max(0.0, activeFlare + directionalFlareShift);
      const corridorBreath = latest.reducedMotion ? 0 : Math.max(0, smoothedSignedScroll) * 0.22;

      for (let columnIndex = 0; columnIndex < columns.length; columnIndex++) {
        const column = columns[columnIndex];
        const isHoverLeft = hasHover && hoveredColumnIndex === columnIndex && hoveredIsLeft;
        const isHoverRight = hasHover && hoveredColumnIndex === columnIndex && !hoveredIsLeft;

        const targetFocusL = isHoverLeft ? HOVER_FOCUS_ACTIVE : hasHover ? HOVER_FOCUS_DIMMED : 1.0;
        const targetFocusR = isHoverRight
          ? HOVER_FOCUS_ACTIVE
          : hasHover
            ? HOVER_FOCUS_DIMMED
            : 1.0;

        column.leftFocus += (targetFocusL - column.leftFocus) * focusDampAlpha;
        column.rightFocus += (targetFocusR - column.rightFocus) * focusDampAlpha;
        column.leftHoverLift += ((isHoverLeft ? 1.0 : 0.0) - column.leftHoverLift) * liftDampAlpha;
        column.rightHoverLift +=
          ((isHoverRight ? 1.0 : 0.0) - column.rightHoverLift) * liftDampAlpha;

        const leftMaterial = column.leftMesh.material as THREE.ShaderMaterial;
        const rightMaterial = column.rightMesh.material as THREE.ShaderMaterial;

        // Beat 1 blackout wave during Select entry; smooth buoyant velvet return after domino exit
        let visL = 1.0;
        let visR = 1.0;
        let exitReturnLiftL = 0.0;
        let exitReturnLiftR = 0.0;
        if (isSelected) {
          const isPickedL = columnIndex === selectedColumnIndex && selectedIsLeft;
          const isPickedR = columnIndex === selectedColumnIndex && !selectedIsLeft;

          if (isPickedL) {
            visL = handoffComplete ? 0.0 : 1.0;
          } else {
            const rankL =
              Math.abs(columnIndex - selectedColumnIndex) + (selectedIsLeft ? 0.6 : 0.0);
            const delayL = Math.min(
              SELECT_RAIL_CONFIG.BLACKOUT_MAX_DELAY_SECONDS,
              rankL * SELECT_RAIL_CONFIG.BLACKOUT_STAGGER_SECONDS,
            );
            visL =
              1.0 -
              smoothstep01(
                (selectTimelineSeconds - delayL) / SELECT_RAIL_CONFIG.BLACKOUT_FADE_SECONDS,
              );
          }

          if (isPickedR) {
            visR = handoffComplete ? 0.0 : 1.0;
          } else {
            const rankR =
              Math.abs(columnIndex - selectedColumnIndex) + (selectedIsLeft ? 0.0 : 0.6);
            const delayR = Math.min(
              SELECT_RAIL_CONFIG.BLACKOUT_MAX_DELAY_SECONDS,
              rankR * SELECT_RAIL_CONFIG.BLACKOUT_STAGGER_SECONDS,
            );
            visR =
              1.0 -
              smoothstep01(
                (selectTimelineSeconds - delayR) / SELECT_RAIL_CONFIG.BLACKOUT_FADE_SECONDS,
              );
          }
        } else if (isExitingSelect) {
          const returnDelayL = 1.08 + Math.min(0.28, columnIndex * 0.016);
          const returnDelayR = returnDelayL + 0.02;
          visL = smoothstep01((exitElapsedSeconds - returnDelayL) / 0.72);
          visR = smoothstep01((exitElapsedSeconds - returnDelayR) / 0.72);
          // Whisper-subtle buoyant settle as default aisle returns from the dark water
          exitReturnLiftL = -(1.0 - visL) * 0.28;
          exitReturnLiftR = -(1.0 - visR) * 0.28;
        }

        // Buoyant zero-velocity-start page load emergence + delayed reflection settle
        let introRiseEaseL = 1.0;
        let introRiseEaseR = 1.0;
        let introAlphaL = 1.0;
        let introAlphaR = 1.0;
        let introReflL = 1.0;
        let introReflR = 1.0;
        if (introActive) {
          const backOrder = Math.max(0, CORRIDOR_CONFIG.INTRO_BREACH_MAX_COLUMN - columnIndex);
          const colBaseDelay = 0.16 + backOrder * CORRIDOR_CONFIG.INTRO_COLUMN_STAGGER_SECONDS;
          const leftFirst = columnIndex % 2 === 0;
          const delayL =
            colBaseDelay + (leftFirst ? 0 : CORRIDOR_CONFIG.INTRO_SIDE_STAGGER_SECONDS);
          const delayR =
            colBaseDelay + (leftFirst ? CORRIDOR_CONFIG.INTRO_SIDE_STAGGER_SECONDS : 0);

          const rawRiseL = clamp01(
            (introElapsedSeconds - delayL) / CORRIDOR_CONFIG.INTRO_RISE_DURATION_SECONDS,
          );
          const rawRiseR = clamp01(
            (introElapsedSeconds - delayR) / CORRIDOR_CONFIG.INTRO_RISE_DURATION_SECONDS,
          );
          introRiseEaseL = easeInOutCubic(rawRiseL);
          introRiseEaseR = easeInOutCubic(rawRiseR);
          introAlphaL = smoothstep01(rawRiseL / 0.32);
          introAlphaR = smoothstep01(rawRiseR / 0.32);

          const fullBloomL = smoothstep01(
            (introElapsedSeconds - (delayL + CORRIDOR_CONFIG.INTRO_REFL_DELAY_SECONDS)) /
              CORRIDOR_CONFIG.INTRO_REFL_FADE_SECONDS,
          );
          const fullBloomR = smoothstep01(
            (introElapsedSeconds - (delayR + CORRIDOR_CONFIG.INTRO_REFL_DELAY_SECONDS)) /
              CORRIDOR_CONFIG.INTRO_REFL_FADE_SECONDS,
          );
          introReflL = introRiseEaseL * 0.16 + fullBloomL * 0.84;
          introReflR = introRiseEaseR * 0.16 + fullBloomR * 0.84;
        }

        leftMaterial.uniforms.uFocus.value = column.leftFocus * visL;
        rightMaterial.uniforms.uFocus.value = column.rightFocus * visR;
        leftMaterial.uniforms.uOpacity.value = visL * introAlphaL;
        rightMaterial.uniforms.uOpacity.value = visR * introAlphaR;

        leftMaterial.uniforms.uReflectionOpacity.value = introReflL;
        rightMaterial.uniforms.uReflectionOpacity.value = introReflR;

        let z = column.restingZ;
        if (!introActive) {
          const rawZ = column.restingZ + currentScroll;
          z = wrapCoordinate(rawZ, backWrap, FRONT_WRAP);
          const currentWrap = Math.floor((rawZ - backWrap) / wrapRange);
          if (column.lastWrapCount !== currentWrap) {
            column.lastWrapCount = currentWrap;
            column.leftVideoIndex = pickDistinctVideo(
              columnIndex,
              true,
              columns,
              TOTAL_COLUMNS,
              totalVideos,
            );
            leftMaterial.uniforms.map.value = videoTextures[column.leftVideoIndex];

            column.rightVideoIndex = pickDistinctVideo(
              columnIndex,
              false,
              columns,
              TOTAL_COLUMNS,
              totalVideos,
            );
            rightMaterial.uniforms.map.value = videoTextures[column.rightVideoIndex];

            column.leftBaseScale = 0.94 + Math.random() * 0.14;
            column.rightBaseScale = 0.94 + Math.random() * 0.14;
            column.leftBaseY = computeWaterlineCenterY(column.leftHeight, column.leftBaseScale);
            column.rightBaseY = computeWaterlineCenterY(column.rightHeight, column.rightBaseScale);
            column.leftDepthOffset = (Math.random() - 0.5) * 0.14;
            column.rightDepthOffset = (Math.random() - 0.5) * 0.14;
          }
        }

        const inFrustum = z >= FRUSTUM_MIN_Z && z <= FRUSTUM_MAX_Z;
        column.leftMesh.visible =
          inFrustum && visL > 0.004 && (!introActive || introRiseEaseL > 0.002);
        column.rightMesh.visible =
          inFrustum && visR > 0.004 && (!introActive || introRiseEaseR > 0.002);
        column.leftHitbox.visible = inFrustum && !isSelectActive && !introActive;
        column.rightHitbox.visible = inFrustum && !isSelectActive && !introActive;
        if (!inFrustum || (!column.leftMesh.visible && !column.rightMesh.visible)) continue;

        const leftScale = column.leftBaseScale * (1.0 + column.leftHoverLift * 0.03);
        const rightScale = column.rightBaseScale * (1.0 + column.rightHoverLift * 0.03);
        column.leftMesh.scale.set(leftScale, leftScale, 1);
        column.leftHitbox.scale.set(leftScale, leftScale, 1);
        column.rightMesh.scale.set(rightScale, rightScale, 1);
        column.rightHitbox.scale.set(rightScale, rightScale, 1);

        const depthWeight = Math.max(0.12, 1.0 - Math.min(1.0, Math.abs(z - 1.5) / 18.0));
        const slideX = currentMouseX * 0.12 * depthWeight;
        const slideY = currentMouseY * 0.1 * depthWeight;

        const flareT = clamp01((z + 10.5) / 17.5);
        const smoothFlareT = flareT * flareT * (3.0 - 2.0 * flareT);
        const curveFlareOffset = Math.pow(smoothFlareT, 1.45) * ambientFlare;
        const frontWingFlex = latest.reducedMotion ? 0 : smoothedScrollShear * smoothFlareT * 0.62;

        leftMaterial.uniforms.uCurvePower.value = ambientFlare;
        rightMaterial.uniforms.uCurvePower.value = ambientFlare;
        leftMaterial.uniforms.uFlexBend.value = frontWingFlex;
        rightMaterial.uniforms.uFlexBend.value = frontWingFlex;
        leftMaterial.uniforms.uMediaAspect.value = videoAspects[column.leftVideoIndex];
        rightMaterial.uniforms.uMediaAspect.value = videoAspects[column.rightVideoIndex];
        leftMaterial.uniforms.uMediaTexel.value.copy(videoTexels[column.leftVideoIndex]);
        rightMaterial.uniforms.uMediaTexel.value.copy(videoTexels[column.rightVideoIndex]);

        if (column.leftMesh.visible) videoActiveFrame[column.leftVideoIndex] = 1;
        if (column.rightMesh.visible) videoActiveFrame[column.rightVideoIndex] = 1;

        const leftX =
          -(baseWallX + corridorBreath + column.leftDepthOffset) -
          slideX +
          column.leftHoverLift * 0.15;
        const submergedYL = CORRIDOR_CONFIG.FLOOR_Y - column.leftHeight * leftScale * 0.5 - 0.12;
        const targetLeftY =
          column.leftBaseY + slideY + column.leftHoverLift * 0.06 + exitReturnLiftL;
        const leftY = introActive
          ? submergedYL + (targetLeftY - submergedYL) * introRiseEaseL
          : targetLeftY;
        column.leftMesh.position.set(leftX, leftY, z);
        column.leftHitbox.position.set(leftX - curveFlareOffset, leftY, z);
        column.leftHitbox.rotation.y = Math.PI / 2;

        const rightX =
          +(baseWallX + corridorBreath - column.rightDepthOffset) +
          slideX -
          column.rightHoverLift * 0.15;
        const submergedYR = CORRIDOR_CONFIG.FLOOR_Y - column.rightHeight * rightScale * 0.5 - 0.12;
        const targetRightY =
          column.rightBaseY + slideY + column.rightHoverLift * 0.06 + exitReturnLiftR;
        const rightY = introActive
          ? submergedYR + (targetRightY - submergedYR) * introRiseEaseR
          : targetRightY;
        column.rightMesh.position.set(rightX, rightY, z);
        column.rightHitbox.position.set(rightX + curveFlareOffset, rightY, z);
        column.rightHitbox.rotation.y = -Math.PI / 2;

        if (introActive && !latest.reducedMotion) {
          if (column.leftBreachStage === 0 && introRiseEaseL > 0.14) {
            column.leftBreachStage = 1;
            enqueueWaterImpulse((leftX - curveFlareOffset) * 0.68, z, 0.24, 0.044);
          }
          if (column.rightBreachStage === 0 && introRiseEaseR > 0.14) {
            column.rightBreachStage = 1;
            enqueueWaterImpulse((rightX + curveFlareOffset) * 0.68, z, 0.24, 0.044);
          }
        }
      }
    };

    const getFittedHeroSize = (mediaAspect: number) => {
      const clamped = Math.max(0.54, Math.min(2.2, mediaAspect));
      let height = Math.sqrt(10.4 / clamped);
      let width = height * clamped;
      if (width > 4.45) {
        width = 4.45;
        height = width / clamped;
      }
      if (height > 3.2) {
        height = 3.2;
        width = height * clamped;
      }
      return { width, height, aspect: width / height };
    };

    const getFilmVideoIndex = (filmSeqIndex: number, totalVideos: number) =>
      (((selectedStartVideoIndex + filmSeqIndex) % totalVideos) + totalVideos) % totalVideos;

    const updateHeroRail = (handoffComplete: boolean) => {
      const latest = latestPropsRef.current;
      const totalVideos = videoTextures.length;
      const showRail = handoffComplete || isExitingSelect;

      const rawGlideT = clamp01(
        (selectTimelineSeconds - SELECT_RAIL_CONFIG.GLIDE_START_SECONDS) /
          SELECT_RAIL_CONFIG.GLIDE_DURATION_SECONDS,
      );
      // Asymmetric studio inOut: immediate smooth lift-off with continuous momentum into velvet settle
      const glideEase = evalCubicBezier(0.28, 0.0, 0.14, 1.0, rawGlideT);
      const glideBell = Math.sin(glideEase * Math.PI);

      const baseReflBloom = smoothstep01(
        (selectTimelineSeconds - SELECT_RAIL_CONFIG.REFL_BLOOM_START_SECONDS) /
          SELECT_RAIL_CONFIG.REFL_BLOOM_DURATION_SECONDS,
      );
      const baseNeighborOpacity = smoothstep01(
        (selectTimelineSeconds - (SELECT_RAIL_CONFIG.GLIDE_START_SECONDS + 0.72)) / 0.55,
      );

      const centerFilmIndex = Math.round(currentRailPosition);
      const halfSlots = Math.floor(SELECT_RAIL_CONFIG.SLOT_COUNT / 2);
      const railGap = 0.62;

      // Compute continuous aspect-aware X positions so portrait & widescreen plates share uniform gaps
      const baseFilmIndex = Math.floor(currentRailPosition);
      const railFrac = currentRailPosition - baseFilmIndex;
      const baseFit = getFittedHeroSize(
        videoAspects[getFilmVideoIndex(baseFilmIndex, totalVideos)],
      );
      const nextFit = getFittedHeroSize(
        videoAspects[getFilmVideoIndex(baseFilmIndex + 1, totalVideos)],
      );
      const fractionalShift = railFrac * (baseFit.width * 0.5 + nextFit.width * 0.5 + railGap);

      const computeRailX = (targetSeq: number) => {
        let x = -fractionalShift;
        if (targetSeq > baseFilmIndex) {
          let prevHalfW = baseFit.width * 0.5;
          for (let seq = baseFilmIndex + 1; seq <= targetSeq; seq++) {
            const currHalfW =
              getFittedHeroSize(videoAspects[getFilmVideoIndex(seq, totalVideos)]).width * 0.5;
            x += prevHalfW + currHalfW + railGap;
            prevHalfW = currHalfW;
          }
        } else if (targetSeq < baseFilmIndex) {
          let prevHalfW = baseFit.width * 0.5;
          for (let seq = baseFilmIndex - 1; seq >= targetSeq; seq--) {
            const currHalfW =
              getFittedHeroSize(videoAspects[getFilmVideoIndex(seq, totalVideos)]).width * 0.5;
            x -= prevHalfW + currHalfW + railGap;
            prevHalfW = currHalfW;
          }
        }
        return x;
      };

      for (let slotIndex = 0; slotIndex < heroRailSlots.length; slotIndex++) {
        const slot = heroRailSlots[slotIndex];
        if (!showRail) {
          slot.mesh.visible = false;
          continue;
        }

        const filmSeqIndex = centerFilmIndex + (slotIndex - halfSlots);
        const offset = filmSeqIndex - currentRailPosition;
        const absOffset = Math.abs(offset);
        const isInitialHero = filmSeqIndex === 0;

        // 4-beat exit choreography: reflection releases -> domino tips back -> waterline swallows card
        let slotExitT = 0.0;
        let slotFallAngle = 0.0;
        let slotLeafSinkY = 0.0;
        let slotLeafDriftX = 0.0;
        let slotLeafRoll = 0.0;
        let slotLeafFlex = 0.0;
        let slotExitFade = 1.0;
        let slotExitReflFade = 1.0;
        if (isExitingSelect) {
          const slotDelay =
            Math.min(3, slot.exitOrder) * SELECT_RAIL_CONFIG.EXIT_SLOT_STAGGER_SECONDS;
          slotExitT = clamp01(
            (exitElapsedSeconds - slotDelay) / SELECT_RAIL_CONFIG.EXIT_SUBMERGE_DURATION_SECONDS,
          );

          // Softly melt reflection away as the card begins to lean back
          slotExitReflFade = 1.0 - smoothstep01(slotExitT / 0.3);

          // Continuous unbroken arc: domino backward tip overlaps smoothly into the leaf submergence
          const fallT = clamp01((slotExitT - 0.06) / 0.52);
          const fallEase = evalCubicBezier(0.32, 0.0, 0.22, 1.0, fallT);
          slotFallAngle = fallEase * (Math.PI * 0.485);

          const sinkT = clamp01((slotExitT - 0.36) / 0.64);
          const sinkEase = easeInOutCubic(sinkT);
          slotLeafSinkY = sinkEase * 0.36;
          slotLeafDriftX = Math.sin(sinkT * Math.PI) * 0.1 * (slot.exitOrder % 2 === 0 ? 1 : -1);
          slotLeafRoll = Math.sin(sinkT * Math.PI) * 0.032 * (slot.exitOrder % 2 === 0 ? 1 : -1);
          slotLeafFlex = Math.sin(sinkT * Math.PI) * 0.32;
          slotExitFade = 1.0 - smoothstep01((sinkT - 0.78) / 0.22);
        }

        const videoIndex = getFilmVideoIndex(filmSeqIndex, totalVideos);
        if (slot.videoIndex !== videoIndex) {
          slot.videoIndex = videoIndex;
          slot.material.uniforms.map.value = videoTextures[videoIndex];
        }
        const fit = getFittedHeroSize(videoAspects[videoIndex]);
        slot.material.uniforms.uPlaneAspect.value = fit.aspect;
        slot.material.uniforms.uMediaAspect.value = videoAspects[videoIndex];
        slot.material.uniforms.uMediaTexel.value.copy(videoTexels[videoIndex]);

        const railEdgeFade = 1.0 - smoothstep01((absOffset - 2.35) / 0.95);
        const railPresence = 0.58 + 0.42 * Math.exp(-(absOffset * absOffset) * 0.65);
        const railScale = 0.95 + 0.05 * Math.exp(-(absOffset * absOffset) * 2.2);
        const slotBaseOpacity = (isInitialHero ? 1.0 : baseNeighborOpacity) * slotExitFade;
        const finalOpacity = slotBaseOpacity * railEdgeFade * railPresence;

        slot.mesh.visible = absOffset < 3.35 && finalOpacity > 0.004 && slotExitT < 0.995;
        if (!slot.mesh.visible) continue;
        videoActiveFrame[videoIndex] = 1;

        const halfHeroH = fit.height * 0.5;
        const slotBaseY =
          CORRIDOR_CONFIG.FLOOR_Y + SELECT_RAIL_CONFIG.WATERLINE_CLEARANCE + halfHeroH;
        const basePivotY = CORRIDOR_CONFIG.FLOOR_Y + 0.14;
        const dominoY = isExitingSelect
          ? basePivotY + (slotBaseY - basePivotY) * Math.cos(slotFallAngle) - slotLeafSinkY
          : slotBaseY;
        const dominoBackZ = isExitingSelect ? -halfHeroH * Math.sin(slotFallAngle) * 0.82 : 0.0;

        const railX = computeRailX(filmSeqIndex) + slotLeafDriftX;
        const railZ = SELECT_RAIL_CONFIG.HERO_Z;
        const targetScaleX = (fit.width / SELECT_RAIL_CONFIG.HERO_WIDTH) * railScale;
        const targetScaleY = (fit.height / SELECT_RAIL_CONFIG.HERO_HEIGHT) * railScale;

        let posX = railX;
        let posY = dominoY;
        let posZ = railZ + dominoBackZ;
        let rotX = isExitingSelect ? -slotFallAngle : 0.0;
        let rotY = 0.0;
        let rotZ = slotLeafRoll;
        let scaleX = targetScaleX;
        let scaleY = targetScaleY;
        let flexBend = slotLeafFlex;
        let unwindCurve = 0.0;

        if (isInitialHero && isSelected && glideEase < 1.0) {
          posX = entryStartX + (railX - entryStartX) * glideEase;
          posY = entryStartY + (dominoY - entryStartY) * glideEase + glideBell * 0.3;
          posZ = entryStartZ + (railZ - entryStartZ) * glideEase - glideBell * 0.72;
          rotX = 0.0;
          rotY = entryStartRotY * (1.0 - glideEase);
          rotZ = firstPeelSide * glideBell * 0.07;
          scaleX = entryStartScaleX + (targetScaleX - entryStartScaleX) * glideEase;
          scaleY = entryStartScaleY + (targetScaleY - entryStartScaleY) * glideEase;
          // Smoothly uncurl wall curvature into flat center hero with zero stiff frame snap
          unwindCurve = entryStartCurvePower * (1.0 - glideEase) * 0.28;
          flexBend += glideBell * 0.95;
        }

        if (isExitingSelect && !latest.reducedMotion) {
          const impactHalfWidth = fit.width * 0.44;
          if (slot.exitRippleStage === 0 && slotExitT > 0.44) {
            slot.exitRippleStage = 1;
            enqueueWaterImpulse(posX, posZ, 0.72, 0.05, impactHalfWidth);
          } else if (slot.exitRippleStage === 1 && slotExitT > 0.72) {
            slot.exitRippleStage = 2;
            enqueueWaterImpulse(posX, posZ, 0.34, 0.056, impactHalfWidth * 0.65);
          }
        }

        slot.mesh.userData.filmSeqIndex = filmSeqIndex;
        slot.mesh.position.set(posX, posY, posZ);
        slot.mesh.rotation.set(rotX, rotY, rotZ);
        slot.mesh.scale.set(scaleX, scaleY, 1);
        slot.material.uniforms.isLeft.value = selectedIsLeft ? 1.0 : 0.0;
        slot.material.uniforms.uCurvePower.value = unwindCurve;
        slot.material.uniforms.uFlexBend.value = flexBend;
        slot.material.uniforms.uFocus.value = 1.0;
        slot.material.uniforms.uOpacity.value = finalOpacity;
        slot.material.uniforms.uReflectionOpacity.value =
          baseReflBloom * slotExitReflFade * railEdgeFade * railPresence;
      }
    };

    // Staggered H.264 decoder wake (max 1 video.play() per frame) + early pre-warm during exit
    // so waking 9+ paused corridor clips never stalls the GPU decoder pipeline
    const syncVideoDecoders = () => {
      let resumedThisFrame = 0;
      const shouldPreWarmCorridor = isExitingSelect && exitElapsedSeconds > 0.18;

      for (let i = 0; i < videoElements.length; i++) {
        const video = videoElements[i];
        if (!video) continue;
        const isNeeded = videoActiveFrame[i] === 1 || shouldPreWarmCorridor;
        if (isNeeded) {
          videoIdleFrames[i] = 0;
          if (video.paused && resumedThisFrame < 1) {
            video.play().catch(() => {});
            resumedThisFrame += 1;
          }
        } else {
          videoIdleFrames[i] += 1;
          if (videoIdleFrames[i] === 18 && !video.paused) {
            video.pause();
          }
        }
      }
    };

    const renderReflectionAndScene = (camLookX: number, camLookY: number) => {
      // Mirror camera across y = FLOOR_Y with 1.12x FOV overscan so refracted UVs never clamp
      const mirrorPlaneY = 2.0 * CORRIDOR_CONFIG.FLOOR_Y;
      const nextReflFov = camera.fov * 1.12;
      if (
        Math.abs(reflectionCamera.fov - nextReflFov) > 0.001 ||
        reflectionCamera.aspect !== camera.aspect
      ) {
        reflectionCamera.fov = nextReflFov;
        reflectionCamera.aspect = camera.aspect;
        reflectionCamera.updateProjectionMatrix();
      }
      reflectionCamera.position.set(
        camera.position.x,
        mirrorPlaneY - camera.position.y,
        camera.position.z,
      );
      reflectionLookTarget.set(camLookX, mirrorPlaneY - camLookY, CAMERA_CONFIG.LOOK_Z);
      reflectionCamera.lookAt(reflectionLookTarget);
      reflectionCamera.rotation.z -= currentCameraRoll;
      reflectionCamera.updateMatrixWorld();

      reflectionTextureMatrix.set(
        0.5,
        0.0,
        0.0,
        0.5,
        0.0,
        0.5,
        0.0,
        0.5,
        0.0,
        0.0,
        0.5,
        0.5,
        0.0,
        0.0,
        0.0,
        1.0,
      );
      reflectionTextureMatrix.multiply(reflectionCamera.projectionMatrix);
      reflectionTextureMatrix.multiply(reflectionCamera.matrixWorldInverse);
      waterMaterial.uniforms.uTextureMatrix.value.copy(reflectionTextureMatrix);

      waterMesh.visible = false;
      for (let i = 0; i < mistMeshes.length; i++) mistMeshes[i].visible = false;
      setReflectionPassFlag(1.0);
      renderer.setRenderTarget(reflectionTarget);
      renderer.render(scene, reflectionCamera);
      renderer.setRenderTarget(null);
      setReflectionPassFlag(0.0);
      for (let i = 0; i < mistMeshes.length; i++) mistMeshes[i].visible = true;
      waterMesh.visible = true;

      renderer.render(scene, camera);
    };

    // -----------------------------------------------------------------------
    // Main Animation Loop
    // -----------------------------------------------------------------------

    function animate(timestamp: number) {
      if (!isVisible || !isMounted || document.hidden) {
        animFrameId = 0;
        return;
      }
      animFrameId = requestAnimationFrame(animate);

      const dt =
        lastRenderTimestamp === 0
          ? 0.016
          : Math.min(0.05, Math.max(0.001, (timestamp - lastRenderTimestamp) / 1000));
      lastRenderTimestamp = timestamp;
      const dtRatio = dt * 60;
      const latest = latestPropsRef.current;

      let introElapsedSeconds = CORRIDOR_CONFIG.INTRO_DURATION_MS / 1000;
      if (introActive) {
        if (introWarmupFrames < 2) {
          introWarmupFrames += 1;
        } else {
          introElapsedMs += dt * 1000;
        }
        introElapsedSeconds = introElapsedMs / 1000;
        if (introElapsedMs >= CORRIDOR_CONFIG.INTRO_DURATION_MS) {
          introActive = false;
          targetScroll = 0;
          currentScroll = 0;
          scrollVelocity = 0;
        }
      }

      const maxSelectTimeline =
        SELECT_RAIL_CONFIG.REFL_BLOOM_START_SECONDS +
        SELECT_RAIL_CONFIG.REFL_BLOOM_DURATION_SECONDS;
      if (isSelected) {
        selectTimelineSeconds = Math.min(maxSelectTimeline, selectTimelineSeconds + dt);
      } else if (isExitingSelect) {
        exitElapsedSeconds += dt;
        if (exitElapsedSeconds >= SELECT_RAIL_CONFIG.EXIT_DURATION_SECONDS) {
          isExitingSelect = false;
          selectTimelineSeconds = 0;
          exitElapsedSeconds = 0;
        }
      }

      if (!introActive && !latest.reducedMotion && !isSelected) {
        const driftMultiplier = hoveredColumnIndex !== -1 ? HOVER_DRIFT_MULTIPLIER : 1.0;
        const exitDriftRamp = isExitingSelect ? clamp01((exitElapsedSeconds - 0.3) / 0.65) : 1.0;
        targetScroll +=
          AUTO_DRIFT_BASE_STEP *
          latest.scrollSpeed *
          driftMultiplier *
          latest.driftSpeed *
          exitDriftRamp *
          dtRatio;
      }

      if (!introActive && !isSelected) {
        targetScroll += scrollVelocity * dt;
        scrollVelocity *= Math.exp(-VELOCITY_DECAY_RATE * dt);
        if (Math.abs(scrollVelocity) < 0.0001) scrollVelocity = 0;
      }

      // Studio asymmetric inOut click-to-center rail tween (0.34, 0, 0.12, 1)
      if (isSelected) {
        if (railStepElapsed < SELECT_RAIL_CONFIG.CLICK_STEP_DURATION_SECONDS) {
          railStepElapsed = Math.min(
            SELECT_RAIL_CONFIG.CLICK_STEP_DURATION_SECONDS,
            railStepElapsed + dt,
          );
          const stepT = railStepElapsed / SELECT_RAIL_CONFIG.CLICK_STEP_DURATION_SECONDS;
          const stepEase = evalCubicBezier(0.34, 0.0, 0.12, 1.0, stepT);
          currentRailPosition =
            railStepStartPosition + (railStepTargetPosition - railStepStartPosition) * stepEase;
        } else {
          currentRailPosition = railStepTargetPosition;
        }
      }

      currentScroll = expDamp(currentScroll, targetScroll, SCROLL_DAMPING_RATE, dt);
      const mouseDamp = 1 - Math.pow(1 - 0.055, dtRatio);
      currentMouseX += (targetMouseX - currentMouseX) * mouseDamp;
      currentMouseY += (targetMouseY - currentMouseY) * mouseDamp;

      // Directional scroll energy: forward opens wings & dips closer to water; reverse relaxes back
      const effectiveVelocity = isSelected
        ? 0
        : (targetScroll - currentScroll) * SCROLL_DAMPING_RATE + scrollVelocity * 0.35;
      smoothedScrollShear = expDamp(
        smoothedScrollShear,
        Math.max(-1.0, Math.min(1.0, effectiveVelocity * 0.12)),
        5.2,
        dt,
      );
      smoothedSignedScroll = expDamp(
        smoothedSignedScroll,
        Math.max(-1.0, Math.min(1.0, effectiveVelocity * 0.16)),
        3.4,
        dt,
      );

      const targetFovBoost = latest.reducedMotion
        ? 0
        : smoothedSignedScroll >= 0
          ? Math.min(CAMERA_CONFIG.FOV_SURGE_MAX_DEG, smoothedSignedScroll * 4.2)
          : Math.max(-1.6, smoothedSignedScroll * 1.8);
      smoothedFovBoost = expDamp(smoothedFovBoost, targetFovBoost, 3.2, dt);
      const ambientTravelEnergy = Math.min(1.0, Math.abs(smoothedSignedScroll));

      const targetRoll = latest.reducedMotion ? 0 : -currentMouseX * CAMERA_CONFIG.ROLL_MAX_RAD;
      currentCameraRoll = expDamp(currentCameraRoll, targetRoll, 5.5, dt);

      const camLookX = latest.reducedMotion ? 0 : currentMouseX * CAMERA_CONFIG.LOOK_SWAY_X;
      const camLookY =
        CAMERA_CONFIG.LOOK_Y +
        (latest.reducedMotion ? 0 : currentMouseY * CAMERA_CONFIG.LOOK_SWAY_Y);

      const nextCameraFov = CAMERA_CONFIG.FOV_DEG + smoothedFovBoost;
      if (Math.abs(camera.fov - nextCameraFov) > 0.001) {
        camera.fov = nextCameraFov;
        camera.updateProjectionMatrix();
      }
      camera.position.set(
        camLookX * 0.32,
        CAMERA_CONFIG.BASE_Y +
          (latest.reducedMotion
            ? 0
            : currentMouseY * 0.08 - Math.max(0, smoothedSignedScroll) * 0.11),
        CAMERA_CONFIG.BASE_Z - (latest.reducedMotion ? 0 : smoothedSignedScroll * 0.34),
      );
      camera.lookAt(camLookX, camLookY, CAMERA_CONFIG.LOOK_Z);
      camera.rotation.z += currentCameraRoll;

      stepWaterSimulation(dt, effectiveVelocity, ambientTravelEnergy);

      // Update hover cursor signifier
      const isMotionActive =
        Math.abs(scrollVelocity) > 0.0005 || Math.abs(targetScroll - currentScroll) > 0.0005;
      if (isSelected) {
        hoveredColumnIndex = -1;
        if (pointerDirty && mouseNdc.x > -900) {
          raycaster.setFromCamera(mouseNdc, camera);
          const railHits = raycaster.intersectObjects(heroRailPickMeshes);
          const hoveredSeq =
            railHits.length > 0
              ? (railHits[0].object.userData.filmSeqIndex as number | undefined)
              : undefined;
          container.style.cursor =
            hoveredSeq !== undefined && hoveredSeq !== Math.round(targetRailPosition)
              ? "pointer"
              : "default";
          pointerDirty = false;
        }
      } else if (pointerDirty || isMotionActive) {
        if (mouseNdc.x > -900) {
          raycaster.setFromCamera(mouseNdc, camera);
          const hits = raycaster.intersectObjects(corridorHitMeshes);
          if (hits.length > 0) {
            hoveredColumnIndex = hits[0].object.userData.columnIndex;
            hoveredIsLeft = hits[0].object.userData.isLeft;
            container.style.cursor = "pointer";
          } else {
            hoveredColumnIndex = -1;
            container.style.cursor = "default";
          }
        } else {
          hoveredColumnIndex = -1;
          container.style.cursor = "default";
        }
        pointerDirty = false;
      }

      const handoffComplete =
        isSelected && selectTimelineSeconds >= SELECT_RAIL_CONFIG.GLIDE_START_SECONDS;
      videoActiveFrame.fill(0);

      updateCorridorColumns(dt, introElapsedSeconds, handoffComplete);
      updateHeroRail(handoffComplete);
      syncVideoDecoders();
      renderReflectionAndScene(camLookX, camLookY);
    }

    startLoop();

    return () => {
      isMounted = false;
      stopLoop();
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);

      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", updateContainerRect);
      container.style.cursor = "";

      disposeCorridor(
        scene,
        renderer,
        reflectionTarget,
        waterSim,
        videoElements,
        videoTextures,
        container,
      );
      rendererRef.current = null;
    };
  }, [containerRef, videos]);
}
