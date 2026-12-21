"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";

import { MOTION_CONFIG, SPHERE_BANDS, type SphereGalleryItem } from "./config";
import { buildObsidianDomeScene, CARD_HALF } from "./scene";

import styles from "./styles.module.css";

export interface SphereControlHandle {
  step: (direction: -1 | 1) => void;
  close: () => void;
}

export interface UseSphereGalleryParams {
  rootRef: RefObject<HTMLDivElement | null>;
  items: SphereGalleryItem[];
  lensBlur: number;
  dragSensitivity: number;
  parallaxStrength: number;
  autoRotateSpeed: number;
  dpr?: number;
  controlRef?: RefObject<SphereControlHandle | null>;
  onSelectIndex?: (index: number | null) => void;
  onArrowsReadyChange?: (ready: boolean) => void;
  onTitleBlockedChange?: (blocked: boolean) => void;
  onReady?: () => void;
  onInsideSphere?: () => void;
  onInteract?: () => void;
}

const DEFAULT_DT = 1 / 60;
const MAX_DT = 0.05;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Evaluates a cubic-bezier(x1, y1, x2, y2) curve accurately for smooth unhurried choreography.
 */
function cubicBezier(x1: number, y1: number, x2: number, y2: number, x: number): number {
  const target = clamp(x, 0, 1);
  if (target <= 0 || target >= 1) return target;

  let t = target;
  for (let i = 0; i < 6; i++) {
    const mt = 1 - t;
    const bx = 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t;
    const dbx = 3 * mt * mt * x1 + 6 * mt * t * (x2 - x1) + 3 * t * t * (1 - x2);
    if (Math.abs(dbx) < 1e-6) break;
    t = clamp(t - (bx - target) / dbx, 0, 1);
  }
  const mt = 1 - t;
  return 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t;
}

export function useSphereGallery({
  rootRef,
  items,
  lensBlur,
  dragSensitivity,
  parallaxStrength,
  autoRotateSpeed,
  dpr,
  controlRef,
  onSelectIndex,
  onArrowsReadyChange,
  onTitleBlockedChange,
  onReady,
  onInsideSphere,
  onInteract,
}: UseSphereGalleryParams) {
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const wakeLoopRef = useRef<(() => void) | null>(null);

  const resolvedDpr =
    typeof window !== "undefined" ? Math.min(dpr ?? window.devicePixelRatio ?? 1, 2) : 1;
  const reducedMotion =
    typeof window !== "undefined"
      ? (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
      : false;

  const latestRef = useRef({
    lensBlur,
    dragSensitivity,
    parallaxStrength,
    autoRotateSpeed,
    dpr: resolvedDpr,
    reducedMotion,
    onSelectIndex,
    onArrowsReadyChange,
    onTitleBlockedChange,
    onReady,
    onInsideSphere,
    onInteract,
  });
  latestRef.current = {
    lensBlur,
    dragSensitivity,
    parallaxStrength,
    autoRotateSpeed,
    dpr: resolvedDpr,
    reducedMotion,
    onSelectIndex,
    onArrowsReadyChange,
    onTitleBlockedChange,
    onReady,
    onInsideSphere,
    onInteract,
  };

  // Wake WebGL loop whenever live feel knobs change
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setPixelRatio(resolvedDpr);
    }
    wakeLoopRef.current?.();
  }, [resolvedDpr, lensBlur, dragSensitivity, parallaxStrength, autoRotateSpeed]);

  // WebGL lifecycle: 5s spin-down plunge, Orbital Spiral Fresnel optics, and 100% in-sphere 3D unbend select
  useEffect(() => {
    const root = rootRef.current;
    if (typeof window === "undefined" || !root || items.length === 0) return;

    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    root.appendChild(canvas);

    let cachedRect = root.getBoundingClientRect();
    const readSize = () => ({
      width: Math.max(root.clientWidth, 1),
      height: Math.max(root.clientHeight, 1),
    });
    const initialSize = readSize();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(MOTION_CONFIG.STAGE_BG_HEX);

    const camera = new THREE.PerspectiveCamera(
      latestRef.current.reducedMotion ? MOTION_CONFIG.INTERIOR_FOV : MOTION_CONFIG.INTRO_START_FOV,
      initialSize.width / initialSize.height,
      1,
      8000,
    );
    camera.position.set(
      0,
      0,
      latestRef.current.reducedMotion
        ? MOTION_CONFIG.INTERIOR_CAMERA_Z
        : MOTION_CONFIG.INTRO_START_Z,
    );
    camera.lookAt(0, 0, -MOTION_CONFIG.SPHERE_RADIUS);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      precision: "highp",
    });
    renderer.setSize(initialSize.width, initialSize.height, false);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    renderer.setPixelRatio(latestRef.current.dpr);
    renderer.autoClear = false;
    rendererRef.current = renderer;

    const fboDpr = Math.min(latestRef.current.dpr, 1.5);
    const rtWidth = Math.max(1, Math.round(initialSize.width * fboDpr));
    const rtHeight = Math.max(1, Math.round(initialSize.height * fboDpr));
    const renderTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      samples: renderer.capabilities.isWebGL2 ? 2 : 0,
    });

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4);
    const built = buildObsidianDomeScene(
      scene,
      items,
      latestRef.current.lensBlur,
      rtWidth,
      rtHeight,
      maxAnisotropy,
      () => wakeLoopRef.current?.(),
    );
    built.postUniforms.uSceneTex.value = renderTarget.texture;

    // Precompute latitude band starting cell indices for O(1) analytical ray-sphere hit tests
    const bandStartOffsets: number[] = [];
    let runningOffset = 0;
    for (let b = 0; b < SPHERE_BANDS.length; b++) {
      bandStartOffsets.push(runningOffset);
      runningOffset += SPHERE_BANDS[b].count;
    }

    // Horizontal 360° + clamped vertical pitch weighted orbit
    let currentYaw = 0;
    let targetYaw = 0;
    let currentPitch = 0;
    let targetPitch = 0;
    let smoothedDragSpeed = 0;

    // Smooth live parameter values so slider drags & Reset glide seamlessly with zero snap
    let smoothedOptics = latestRef.current.lensBlur;
    let smoothedParallaxStrength = latestRef.current.parallaxStrength;
    let smoothedIdleSpeed = latestRef.current.autoRotateSpeed;

    let introElapsed = latestRef.current.reducedMotion ? MOTION_CONFIG.INTRO_DURATION_SECONDS : 0;
    let currentFov: number = camera.fov;
    let selectedCellIndex: number | null = null;
    let focusDelayElapsed = 0;
    let domeDismissRaw = 0;
    let stepState: {
      phase: "out" | "in";
      progress: number;
      direction: -1 | 1;
      pendingCellIdx: number;
    } | null = null;
    let queuedStepDirection: -1 | 1 | null = null;
    let slideOffsetPx = 0;
    let slideOpacity = 1;
    let slideScaleMult = 1;
    let hasOverlayLayer = false;
    let isFullyEclipsed = false;
    let lastArrowsReady = false;
    let lastTitleBlocked = false;

    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let pointerDownTime = 0;

    let hoveredCellIndex: number | null = null;
    let hoverRaycastPending = false;
    const hoverPointerNDC = new THREE.Vector2();
    const clickPointerNDC = new THREE.Vector2();
    const smoothedPointerNDC = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const invSphereMatrix = new THREE.Matrix4();
    const localRay = new THREE.Ray();
    const localHitPoint = new THREE.Vector3();

    let rafId = 0;
    let lastTime = 0;
    let isVisible = true;
    let isDisposed = false;
    let isSceneReady = false;
    let hasNotifiedInside = false;
    let hasNotifiedInteract = false;
    let isIntroCompleteNow = latestRef.current.reducedMotion;
    let isDomeSettledIdleNow = latestRef.current.reducedMotion;

    const notifyInteract = () => {
      if (hasNotifiedInteract) return;
      hasNotifiedInteract = true;
      latestRef.current.onInteract?.();
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const wakeLoop = () => {
      if (isDisposed || !isSceneReady || !isVisible || document.hidden) return;
      if (!rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    };
    wakeLoopRef.current = wakeLoop;

    const updateDismissStaggerOrigin = (originCellIdx: number) => {
      const originCell = built.cells[originCellIdx % built.cells.length];
      if (!originCell) return;
      for (let i = 0; i < built.cells.length; i++) {
        const cell = built.cells[i];
        const dot = clamp(cell.direction.dot(originCell.direction), -1, 1);
        const similarity = (dot + 1) * 0.5;
        cell.dismissDelay = similarity * 0.24;
      }
    };

    const selectCell = (nextCellIdx: number | null) => {
      if (selectedCellIndex === nextCellIdx) return;
      stepState = null;
      queuedStepDirection = null;
      selectedCellIndex = nextCellIdx;
      focusDelayElapsed = latestRef.current.reducedMotion
        ? MOTION_CONFIG.FOCUS_LOCK_DELAY_SECONDS
        : 0;
      latestRef.current.onSelectIndex?.(nextCellIdx !== null ? nextCellIdx % items.length : null);

      if (nextCellIdx !== null && built.cells[nextCellIdx]) {
        const cell = built.cells[nextCellIdx];
        updateDismissStaggerOrigin(nextCellIdx);

        // Shortest-arc horizontal centering + level pitch to bring plate dead-center (-Z)
        const desiredYaw = Math.PI - cell.baseYaw;
        const delta =
          ((((desiredYaw - currentYaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) -
          Math.PI;
        targetYaw = currentYaw + delta;
        targetPitch = 0;

        if (latestRef.current.reducedMotion) {
          currentYaw = targetYaw;
          currentPitch = 0;
        }
      }
      wakeLoop();
    };

    const stepOrbital = (direction: -1 | 1) => {
      if (selectedCellIndex === null || items.length <= 1) return;
      if (stepState !== null) {
        queuedStepDirection = direction;
        return;
      }
      const cell = built.cells[selectedCellIndex];
      if (!cell || cell.focusRaw < 0.85) return;

      const currentItemIdx = selectedCellIndex % items.length;
      const nextItemIdx = (currentItemIdx + direction + items.length) % items.length;

      // Pick the matching dome cell closest to the equator (tie-break by closest 3D direction)
      // so stepping visits every unique image at consistent mid-band scale and closes front-center.
      let nextCellIdx = -1;
      let bestScore = -Infinity;
      for (let i = 0; i < built.cells.length; i++) {
        if (i % items.length !== nextItemIdx) continue;
        const candidate = built.cells[i];
        const score =
          -Math.abs(candidate.midPitch) * 2 + candidate.direction.dot(cell.direction) * 0.25;
        if (score > bestScore) {
          bestScore = score;
          nextCellIdx = i;
        }
      }
      if (nextCellIdx < 0) return;

      if (latestRef.current.reducedMotion) {
        const nextCell = built.cells[nextCellIdx];
        if (!nextCell) return;
        cell.focusRaw = 0;
        cell.slideOpacityUniform.value = 1;
        nextCell.focusRaw = 1;
        nextCell.slideOpacityUniform.value = 1;
        selectedCellIndex = nextCellIdx;
        const desiredYaw = Math.PI - nextCell.baseYaw;
        currentYaw = desiredYaw;
        targetYaw = desiredYaw;
        currentPitch = 0;
        targetPitch = 0;
        latestRef.current.onSelectIndex?.(nextCellIdx % items.length);
        wakeLoop();
        return;
      }

      stepState = {
        phase: "out",
        progress: 0,
        direction,
        pendingCellIdx: nextCellIdx,
      };
      wakeLoop();
    };

    if (controlRef) {
      controlRef.current = {
        step: stepOrbital,
        close: () => {
          if (selectedCellIndex !== null) selectCell(null);
        },
      };
    }

    // O(1) analytical ray-sphere hit test in sphereGroup local space (zero 20k-triangle JS raycast)
    const findCardHit = (ndc: THREE.Vector2): number | null => {
      raycaster.setFromCamera(ndc, camera);
      built.sphereGroup.updateMatrixWorld();
      invSphereMatrix.copy(built.sphereGroup.matrixWorld).invert();
      localRay.copy(raycaster.ray).applyMatrix4(invSphereMatrix);
      localRay.direction.normalize();

      const R = MOTION_CONFIG.SPHERE_RADIUS;
      const b = localRay.origin.dot(localRay.direction);
      const c = localRay.origin.lengthSq() - R * R;
      const disc = b * b - c;
      if (disc < 0) return null;

      // Inside the sphere (c < 0), positive root hits the inner dome wall
      const t = -b + Math.sqrt(disc);
      if (t <= 0) return null;

      localHitPoint.copy(localRay.origin).addScaledVector(localRay.direction, t);
      const pitch = Math.asin(clamp(localHitPoint.y / R, -1, 1));

      let bandIdx = -1;
      for (let i = 0; i < SPHERE_BANDS.length; i++) {
        if (pitch >= SPHERE_BANDS[i].pitchMin && pitch <= SPHERE_BANDS[i].pitchMax) {
          bandIdx = i;
          break;
        }
      }
      if (bandIdx < 0) return null;

      const band = SPHERE_BANDS[bandIdx];
      const v = (pitch - band.pitchMin) / (band.pitchMax - band.pitchMin);
      if (Math.abs(v - 0.5) > CARD_HALF) return null;

      let yaw = Math.atan2(localHitPoint.x, localHitPoint.z);
      if (yaw < 0) yaw += Math.PI * 2;
      const yawSpan = (Math.PI * 2) / band.count;
      const rowStagger = bandIdx % 2 === 1 ? 0.5 : 0;
      const shifted = (((yaw / yawSpan - rowStagger) % band.count) + band.count) % band.count;
      const slot = Math.min(band.count - 1, Math.floor(shifted));
      const frac = shifted - slot;
      if (Math.abs(frac - 0.5) > CARD_HALF) return null;

      return bandStartOffsets[bandIdx] + slot;
    };

    const renderScene = () => {
      // Fast path: when dome is 100% eclipsed in focus/step view, skip Pass 1 (72 plates + FBO) & Pass 2 (post shader)
      if (isFullyEclipsed && hasOverlayLayer) {
        renderer.setRenderTarget(null);
        renderer.clear();
        const savedBg = scene.background;
        scene.background = null;
        camera.layers.set(1);
        renderer.render(scene, camera);
        camera.layers.set(0);
        scene.background = savedBg;
        return;
      }

      // Pass 1: Render background dome (Layer 0) into MSAA FBO
      camera.layers.set(0);
      renderer.setRenderTarget(renderTarget);
      renderer.clear();
      renderer.render(scene, camera);

      // Pass 2: Composite Orbital Spiral Fresnel shader to screen
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(built.postScene, built.postCamera);

      // Pass 3: Render focusing / stepping 3D plates (Layer 1) razor-sharp above obsidian dome
      // Clear scene.background temporarily so Pass 3 NEVER overwrites Pass 2!
      if (hasOverlayLayer) {
        const savedBg = scene.background;
        scene.background = null;
        camera.layers.set(1);
        renderer.clearDepth();
        renderer.render(scene, camera);
        camera.layers.set(0);
        scene.background = savedBg;
      }
    };

    const tick = (now: number) => {
      if (isDisposed || !isVisible || document.hidden) {
        rafId = 0;
        return;
      }

      const rawDt = lastTime === 0 ? DEFAULT_DT : (now - lastTime) / 1000;
      lastTime = now;
      const dt = clamp(rawDt, 0.001, MAX_DT);

      const {
        lensBlur: desiredOptics,
        parallaxStrength: desiredParallax,
        autoRotateSpeed: desiredIdleSpeed,
        reducedMotion: isReduced,
      } = latestRef.current;

      const paramAlpha = isReduced ? 1 : 1 - Math.exp(-dt / MOTION_CONFIG.PARAM_SMOOTH_TAU);
      smoothedOptics += (desiredOptics - smoothedOptics) * paramAlpha;
      smoothedParallaxStrength += (desiredParallax - smoothedParallaxStrength) * paramAlpha;
      smoothedIdleSpeed += (desiredIdleSpeed - smoothedIdleSpeed) * paramAlpha;
      const paramsSettling =
        Math.abs(desiredOptics - smoothedOptics) > 0.001 ||
        Math.abs(desiredParallax - smoothedParallaxStrength) > 0.001 ||
        Math.abs(desiredIdleSpeed - smoothedIdleSpeed) > 0.0002;

      // 1. Unhurried 5-second unbroken choreography
      const introActive = !isReduced && introElapsed < MOTION_CONFIG.INTRO_DURATION_SECONDS;
      if (introActive) {
        introElapsed = Math.min(introElapsed + dt, MOTION_CONFIG.INTRO_DURATION_SECONDS);
      }
      const introRaw = isReduced
        ? 1
        : clamp(introElapsed / MOTION_CONFIG.INTRO_DURATION_SECONDS, 0, 1);

      if (!hasNotifiedInside && (isReduced || introRaw >= 0.88)) {
        hasNotifiedInside = true;
        latestRef.current.onInsideSphere?.();
      }
      isIntroCompleteNow = isReduced || introRaw >= 0.94;

      const spinEase = isReduced ? 1 : 1 - Math.pow(1 - introRaw, 2.8);
      const arcEase = isReduced ? 1 : cubicBezier(0.28, 0.04, 0.3, 1, clamp(introRaw / 0.72, 0, 1));
      const plungeEase = isReduced ? 1 : cubicBezier(0.42, 0.0, 0.32, 1, introRaw);
      const fovEase = isReduced
        ? 1
        : cubicBezier(0.42, 0.0, 0.28, 1, clamp((introRaw - 0.32) / 0.68, 0, 1));

      built.revealUniform.value = isReduced ? 1 : smoothstep(0.0, 0.2, introRaw);

      // 2. Unhurried sphere recession while plate is focused
      const targetDismiss = selectedCellIndex !== null ? 1 : 0;
      const dismissStep = isReduced
        ? 1
        : dt /
          (targetDismiss === 1
            ? MOTION_CONFIG.DOME_DISMISS_DURATION_SECONDS
            : MOTION_CONFIG.DOME_RETURN_DURATION_SECONDS);
      let dismissAnimating = false;
      if (domeDismissRaw < targetDismiss) {
        domeDismissRaw = Math.min(1, domeDismissRaw + dismissStep);
        dismissAnimating = true;
      } else if (domeDismissRaw > targetDismiss) {
        domeDismissRaw = Math.max(0, domeDismissRaw - dismissStep);
        dismissAnimating = true;
      }

      // Use proper reversed ease-out (1 - ease(1 - raw)) on close so return settles like velvet instead of slamming at 0
      const dismissEase = isReduced
        ? targetDismiss
        : targetDismiss === 1
          ? cubicBezier(0.32, 0, 0.2, 1, domeDismissRaw)
          : 1 - cubicBezier(0.22, 0.04, 0.16, 1, 1 - domeDismissRaw);

      const introScale =
        MOTION_CONFIG.INTRO_START_SCALE + (1 - MOTION_CONFIG.INTRO_START_SCALE) * plungeEase;
      const domeScale = introScale * (1 - dismissEase * MOTION_CONFIG.DOME_DISMISS_SCALE_DROP);
      built.sphereGroup.scale.setScalar(domeScale);

      const camX = MOTION_CONFIG.INTRO_START_CAM_X * (1 - arcEase);
      const camY = MOTION_CONFIG.INTRO_START_CAM_Y * (1 - arcEase);
      const camZ =
        MOTION_CONFIG.INTRO_START_Z +
        (MOTION_CONFIG.INTERIOR_CAMERA_Z - MOTION_CONFIG.INTRO_START_Z) * plungeEase;
      camera.position.set(camX, camY, camZ);
      camera.lookAt(0, 0, -MOTION_CONFIG.SPHERE_RADIUS * plungeEase);

      const desiredFov =
        MOTION_CONFIG.INTRO_START_FOV +
        (MOTION_CONFIG.INTERIOR_FOV - MOTION_CONFIG.INTRO_START_FOV) * fovEase -
        dismissEase * MOTION_CONFIG.DOME_DISMISS_FOV_PULL;
      if (Math.abs(desiredFov - currentFov) > 0.01) {
        currentFov = desiredFov;
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
      }

      // 3. Smooth horizontal + vertical weighted drag + continuous drift taper (zero pause/resume hitch on close!)
      const prevYaw = currentYaw;
      const prevPitch = currentPitch;
      const domeSettledIdle =
        selectedCellIndex === null && domeDismissRaw <= 0.01 && isIntroCompleteNow;
      isDomeSettledIdleNow = domeSettledIdle;

      const idleDriftWeight =
        !isDragging && selectedCellIndex === null && !isReduced && smoothedIdleSpeed > 0.0002
          ? (1 - dismissEase) * smoothstep(0.92, 1, introRaw)
          : 0;
      const shouldIdle = idleDriftWeight > 0.001;
      if (shouldIdle) {
        targetYaw += smoothedIdleSpeed * idleDriftWeight * dt;
      }

      const orbitTau =
        selectedCellIndex !== null
          ? MOTION_CONFIG.FOCUS_ORBIT_TAU
          : isDragging
            ? MOTION_CONFIG.DRAG_RESPONSE_TAU
            : MOTION_CONFIG.COAST_DAMPING_TAU;
      const orbitAlpha = isReduced ? 1 : 1 - Math.exp(-dt / orbitTau);
      currentYaw += (targetYaw - currentYaw) * orbitAlpha;
      currentPitch += (targetPitch - currentPitch) * orbitAlpha;

      const instantSpeed =
        Math.hypot(currentYaw - prevYaw, currentPitch - prevPitch) / Math.max(dt, 0.004);
      smoothedDragSpeed += (instantSpeed - smoothedDragSpeed) * (1 - Math.exp(-dt / 0.16));

      smoothedPointerNDC.lerp(hoverPointerNDC, 1 - Math.exp(-dt / MOTION_CONFIG.PARALLAX_TAU));

      const parallaxWeight = isReduced
        ? 0
        : smoothstep(0.88, 1, introRaw) * (1 - dismissEase) * smoothedParallaxStrength;
      const parallaxPitch =
        -smoothedPointerNDC.y * MOTION_CONFIG.PARALLAX_PITCH_RAD * parallaxWeight;
      const parallaxYaw = -smoothedPointerNDC.x * MOTION_CONFIG.PARALLAX_YAW_RAD * parallaxWeight;

      built.sphereGroup.rotation.set(
        currentPitch + parallaxPitch + MOTION_CONFIG.INTRO_START_ROT_X * (1 - spinEase),
        currentYaw + parallaxYaw + MOTION_CONFIG.INTRO_START_ROT_Y * (1 - spinEase),
        MOTION_CONFIG.INTRO_START_ROT_Z * (1 - spinEase),
      );

      // 4. Deferred 1-per-frame hover raycast inside dome
      if (hoverRaycastPending && !isDragging && domeSettledIdle) {
        hoverRaycastPending = false;
        hoveredCellIndex = findCardHit(hoverPointerNDC);
      } else if (!domeSettledIdle) {
        hoveredCellIndex = null;
      }

      // 5. Calm, non-3D darkroom slide dissolve on arrow stepping (whisper 22-26px exhale + gentle exposure fade)
      let slideSettling = false;
      if (stepState && selectedCellIndex !== null) {
        const stepDuration = stepState.phase === "out" ? 0.26 : 0.48;
        stepState.progress = Math.min(1, stepState.progress + dt / stepDuration);

        if (stepState.phase === "out") {
          const outEase = cubicBezier(0.4, 0, 1, 1, stepState.progress);
          slideOffsetPx = -stepState.direction * 22 * outEase;
          slideOpacity = 1 - outEase;
          slideScaleMult = 1 - 0.015 * outEase;

          if (stepState.progress >= 1) {
            const oldCell = built.cells[selectedCellIndex];
            const nextCell = built.cells[stepState.pendingCellIdx];
            if (oldCell) {
              oldCell.focusRaw = 0;
              oldCell.slideOpacityUniform.value = 1;
            }
            if (nextCell) {
              nextCell.focusRaw = 1;
              selectedCellIndex = stepState.pendingCellIdx;
              updateDismissStaggerOrigin(stepState.pendingCellIdx);
              const desiredYaw = Math.PI - nextCell.baseYaw;
              currentYaw = desiredYaw;
              targetYaw = desiredYaw;
              currentPitch = 0;
              targetPitch = 0;
              latestRef.current.onSelectIndex?.(stepState.pendingCellIdx % items.length);
            }
            stepState = {
              phase: "in",
              progress: 0,
              direction: stepState.direction,
              pendingCellIdx: stepState.pendingCellIdx,
            };
            slideOffsetPx = stepState.direction * 26;
            slideOpacity = 0;
            slideScaleMult = 1.018;
          }
        } else {
          const inEase = cubicBezier(0.16, 1, 0.3, 1, stepState.progress);
          const inv = 1 - inEase;
          slideOffsetPx = stepState.direction * 26 * inv;
          slideOpacity = inEase;
          slideScaleMult = 1 + 0.018 * inv;

          if (stepState.progress >= 1) {
            stepState = null;
            slideOffsetPx = 0;
            slideOpacity = 1;
            slideScaleMult = 1;
            if (queuedStepDirection !== null && selectedCellIndex !== null) {
              const queued = queuedStepDirection;
              queuedStepDirection = null;
              stepOrbital(queued);
            }
          }
        }
      } else if (
        Math.abs(slideOffsetPx) > 0.05 ||
        Math.abs(1 - slideOpacity) > 0.002 ||
        Math.abs(1 - slideScaleMult) > 0.0005
      ) {
        // Smooth decay if user closes mid-step (zero opacity/offset snap)
        const decayAlpha = isReduced ? 1 : 1 - Math.exp(-dt / 0.08);
        slideOffsetPx += (0 - slideOffsetPx) * decayAlpha;
        slideOpacity += (1 - slideOpacity) * decayAlpha;
        slideScaleMult += (1 - slideScaleMult) * decayAlpha;
        slideSettling = true;
      } else {
        slideOffsetPx = 0;
        slideOpacity = 1;
        slideScaleMult = 1;
      }

      // 6. 2-beat ceremonial 3D unbend: Beat 1 centers sphere + starts spiral crawl; Beat 2 unbends straight forward along Z
      if (
        selectedCellIndex !== null &&
        focusDelayElapsed < MOTION_CONFIG.FOCUS_LOCK_DELAY_SECONDS
      ) {
        focusDelayElapsed = Math.min(
          MOTION_CONFIG.FOCUS_LOCK_DELAY_SECONDS,
          focusDelayElapsed + dt,
        );
      }
      const focusDelayDone =
        isReduced || focusDelayElapsed >= MOTION_CONFIG.FOCUS_LOCK_DELAY_SECONDS;

      const hoverAlpha = isReduced ? 1 : 1 - Math.exp(-dt / MOTION_CONFIG.HOVER_TAU);
      const focusOpenStep = isReduced ? 1 : dt / MOTION_CONFIG.FOCUS_OPEN_DURATION_SECONDS;
      const focusCloseStep = isReduced ? 1 : dt / MOTION_CONFIG.FOCUS_CLOSE_DURATION_SECONDS;

      let anyCellAnimating =
        smoothedDragSpeed > 0.004 ||
        dismissAnimating ||
        stepState !== null ||
        slideSettling ||
        paramsSettling ||
        (selectedCellIndex !== null && !focusDelayDone);
      hasOverlayLayer = false;

      for (let i = 0; i < built.cells.length; i++) {
        const cell = built.cells[i];
        const isSelected = selectedCellIndex === i;
        const targetFocus = isSelected && focusDelayDone ? 1 : 0;

        if (cell.focusRaw < targetFocus) {
          cell.focusRaw = Math.min(1, cell.focusRaw + focusOpenStep);
          anyCellAnimating = true;
        } else if (cell.focusRaw > targetFocus) {
          cell.focusRaw = Math.max(0, cell.focusRaw - focusCloseStep);
          anyCellAnimating = true;
        }

        const focusEased = isReduced
          ? targetFocus
          : targetFocus === 1
            ? cubicBezier(0.24, 0.02, 0.16, 1, cell.focusRaw)
            : 1 - cubicBezier(0.22, 0.04, 0.16, 1, 1 - cell.focusRaw);

        cell.focusUniform.value = focusEased;
        const onSharpLayer = isSelected || cell.focusRaw > 0.001;
        cell.slideOpacityUniform.value = onSharpLayer ? slideOpacity : 1;

        // Keep selected/returning plate on crisp Layer 1 so the crawling spiral shader NEVER eats it
        cell.photoMesh.layers.set(onSharpLayer ? 1 : 0);
        if (onSharpLayer) {
          hasOverlayLayer = true;
        }
        cell.photoMesh.renderOrder = isSelected ? 3 : onSharpLayer ? 2 : 0;

        // Surrounding 71 plates stay visible for the crawling spiral shader to swirl & eclipse organically
        cell.dismissUniform.value = onSharpLayer ? 0 : dismissEase * 0.25;

        // Straight-forward Z glide + calm whisper slide during arrow stepping, strictly plumb (zero 3D twist)
        const radialDist =
          MOTION_CONFIG.SPHERE_RADIUS - focusEased * MOTION_CONFIG.FOCUS_INWARD_LIFT_PX;
        const tangentX = -Math.cos(cell.baseYaw);
        const tangentZ = Math.sin(cell.baseYaw);
        const slidePush = onSharpLayer ? slideOffsetPx : 0;

        cell.photoMesh.position.set(
          cell.direction.x * radialDist + tangentX * slidePush,
          cell.direction.y * radialDist * (1 - focusEased),
          cell.direction.z * radialDist + tangentZ * slidePush,
        );
        cell.photoMesh.rotation.set(0, cell.baseYaw, 0);

        const scaleVal =
          (1 + (MOTION_CONFIG.FOCUS_SCALE_MULT - 1) * focusEased) *
          (onSharpLayer ? slideScaleMult : 1);
        cell.photoMesh.scale.setScalar(scaleVal);

        const targetHover = !isDragging && domeSettledIdle && hoveredCellIndex === i ? 1 : 0;
        cell.hoverValue += (targetHover - cell.hoverValue) * hoverAlpha;
        if (Math.abs(targetHover - cell.hoverValue) > 0.002) {
          anyCellAnimating = true;
        }
        cell.hoverUniform.value = cell.hoverValue;
      }

      // Sync UI gates with 3D state (zero dead arrows on open; title waits until plate tucks back in)
      const nextArrowsReady =
        selectedCellIndex !== null &&
        (isReduced || (built.cells[selectedCellIndex]?.focusRaw ?? 0) >= 0.82);
      if (nextArrowsReady !== lastArrowsReady) {
        lastArrowsReady = nextArrowsReady;
        latestRef.current.onArrowsReadyChange?.(nextArrowsReady);
      }

      const nextTitleBlocked = selectedCellIndex !== null || domeDismissRaw >= 0.25;
      if (nextTitleBlocked !== lastTitleBlocked) {
        lastTitleBlocked = nextTitleBlocked;
        latestRef.current.onTitleBlockedChange?.(nextTitleBlocked);
      }

      isFullyEclipsed = dismissEase >= 0.999;

      // Smooth optical shader choreography: 5s shell crossing + inward/outward Spiral Shader Iris Crawl
      const defocusPhase = clamp(introRaw / 0.42, 0, 1);
      const introDefocus = isReduced ? 0 : (1 - defocusPhase) * (1 - defocusPhase) * 0.65;
      const shellDist = Math.abs(camZ - MOTION_CONFIG.SPHERE_RADIUS);
      const shellProximity = isReduced || !introActive ? 0 : 1 - smoothstep(0, 560, shellDist);
      const introTransitWarp = Math.pow(shellProximity, 1.5);
      const insideMix = isReduced ? 1 : 0.25 + 0.75 * smoothstep(0.15, 0.85, plungeEase);

      built.postUniforms.uBlurStrength.value = smoothedOptics;
      built.postUniforms.uInsideMix.value = insideMix;
      built.postUniforms.uIntroDefocus.value = introDefocus;
      built.postUniforms.uTransitWarp.value = introTransitWarp;
      built.postUniforms.uFocusCrawl.value = dismissEase;
      built.postUniforms.uPointerNdc.value.copy(smoothedPointerNDC);

      renderScene();

      const yawSettled = Math.abs(targetYaw - currentYaw) < MOTION_CONFIG.SETTLE_EPSILON;
      const pitchSettled = Math.abs(targetPitch - currentPitch) < MOTION_CONFIG.SETTLE_EPSILON;
      if (
        !introActive &&
        !shouldIdle &&
        !isDragging &&
        !anyCellAnimating &&
        yawSettled &&
        pitchSettled
      ) {
        rafId = 0;
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    const resetDrag = () => {
      isDragging = false;
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !isIntroCompleteNow) return;
      // Allow clicking anywhere on canvas (image or empty space) to close when focused; lock mid-return
      if (selectedCellIndex === null && !isDomeSettledIdleNow) return;

      cachedRect = root.getBoundingClientRect();
      canvas.setPointerCapture?.(event.pointerId);
      isDragging = true;
      hoveredCellIndex = null;
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
      pointerDownX = event.clientX;
      pointerDownY = event.clientY;
      pointerDownTime = performance.now();
      wakeLoop();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isIntroCompleteNow) return;

      if (!isDragging) {
        if (cachedRect.width > 0 && cachedRect.height > 0) {
          const nx = ((event.clientX - cachedRect.left) / cachedRect.width) * 2 - 1;
          const ny = -(((event.clientY - cachedRect.top) / cachedRect.height) * 2 - 1);
          if (Math.abs(nx) <= 1 && Math.abs(ny) <= 1) {
            hoverPointerNDC.set(nx, ny);
            hoverRaycastPending = isDomeSettledIdleNow;
            wakeLoop();
          }
        }
        return;
      }

      // Dragging is only active in dome browse mode
      if (selectedCellIndex !== null || !isDomeSettledIdleNow) return;

      const dx = clamp(
        event.clientX - lastPointerX,
        -MOTION_CONFIG.MAX_DELTA_PIXELS,
        MOTION_CONFIG.MAX_DELTA_PIXELS,
      );
      const dy = clamp(
        event.clientY - lastPointerY,
        -MOTION_CONFIG.MAX_DELTA_PIXELS,
        MOTION_CONFIG.MAX_DELTA_PIXELS,
      );
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;

      const scale = MOTION_CONFIG.DRAG_PIXEL_TO_RADIAN * latestRef.current.dragSensitivity;
      if (Math.abs(dx) + Math.abs(dy) > 2) {
        notifyInteract();
      }
      targetYaw -= dx * scale;
      targetPitch = clamp(
        targetPitch - dy * scale * 0.55,
        -MOTION_CONFIG.MAX_PITCH_RAD,
        MOTION_CONFIG.MAX_PITCH_RAD,
      );
      wakeLoop();
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (event.button !== 0 || !isDragging) return;
      isDragging = false;
      if (canvas.hasPointerCapture?.(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }

      if (!isIntroCompleteNow) return;

      const dist = Math.hypot(event.clientX - pointerDownX, event.clientY - pointerDownY);
      const elapsed = performance.now() - pointerDownTime;

      // Focused view: relaxed click threshold (14px, no duration cap) so closing never silently fails
      if (selectedCellIndex !== null) {
        if (dist < 14) {
          selectCell(null);
        } else {
          wakeLoop();
        }
        return;
      }

      if (
        dist >= MOTION_CONFIG.CLICK_MAX_DISTANCE_PX ||
        elapsed >= MOTION_CONFIG.CLICK_MAX_DURATION_MS ||
        cachedRect.width <= 0 ||
        cachedRect.height <= 0
      ) {
        wakeLoop();
        return;
      }

      if (!isDomeSettledIdleNow) return;

      clickPointerNDC.set(
        ((event.clientX - cachedRect.left) / cachedRect.width) * 2 - 1,
        -(((event.clientY - cachedRect.top) / cachedRect.height) * 2 - 1),
      );
      const hitIdx = findCardHit(clickPointerNDC);
      if (hitIdx !== null) {
        notifyInteract();
        selectCell(hitIdx);
      }
    };

    const handlePointerLeave = () => {
      hoverRaycastPending = false;
      hoverPointerNDC.set(0, 0);
      if (hoveredCellIndex !== null) {
        hoveredCellIndex = null;
        wakeLoop();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (selectedCellIndex === null) return;
      if (event.key === "Escape") {
        selectCell(null);
      } else if (event.key === "ArrowRight") {
        stepOrbital(1);
      } else if (event.key === "ArrowLeft") {
        stepOrbital(-1);
      }
    };

    let resizeCommitTimer: number | null = null;
    const handleResize = () => {
      if (isDisposed) return;
      const next = readSize();
      cachedRect = root.getBoundingClientRect();
      camera.aspect = next.width / next.height;
      camera.updateProjectionMatrix();
      if (isSceneReady && !document.hidden) wakeLoop();

      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      resizeCommitTimer = window.setTimeout(() => {
        resizeCommitTimer = null;
        if (isDisposed) return;
        const settled = readSize();
        cachedRect = root.getBoundingClientRect();
        camera.aspect = settled.width / settled.height;
        camera.updateProjectionMatrix();
        renderer.setSize(settled.width, settled.height, false);
        const nextFboDpr = Math.min(latestRef.current.dpr, 1.5);
        const nextRtW = Math.max(1, Math.round(settled.width * nextFboDpr));
        const nextRtH = Math.max(1, Math.round(settled.height * nextFboDpr));
        renderTarget.setSize(nextRtW, nextRtH);
        built.postUniforms.uResolution.value.set(nextRtW, nextRtH);
        if (isSceneReady && !document.hidden) renderScene();
      }, MOTION_CONFIG.RESIZE_DEBOUNCE_MS);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(root);

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        const nextVisible = entry ? entry.isIntersecting : true;
        if (nextVisible !== isVisible) {
          isVisible = nextVisible;
          if (isVisible) wakeLoop();
          else stopLoop();
        }
      },
      { threshold: 0.01 },
    );
    visibilityObserver.observe(root);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        resetDrag();
        stopLoop();
      } else {
        wakeLoop();
      }
    };

    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointercancel", resetDrag);
    canvas.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("blur", resetDrag);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Pre-compile WebGL shaders & wait for textures before starting intro clock (zero frame-1 stutter)
    renderer.compile(scene, camera);
    renderer.compile(built.postScene, built.postCamera);
    renderer.setRenderTarget(null);
    renderer.setClearColor(MOTION_CONFIG.STAGE_BG_HEX, 1);
    renderer.clear();

    let prewarmTimer: number | null = null;
    const startReady = () => {
      if (isDisposed || isSceneReady) return;
      if (prewarmTimer !== null) {
        window.clearTimeout(prewarmTimer);
        prewarmTimer = null;
      }
      isSceneReady = true;
      latestRef.current.onReady?.();
      wakeLoop();
    };

    prewarmTimer = window.setTimeout(startReady, MOTION_CONFIG.PREWARM_TIMEOUT_MS);
    void built.texturesReady.then(startReady);

    return () => {
      isDisposed = true;
      wakeLoopRef.current = null;
      if (controlRef) controlRef.current = null;
      stopLoop();
      if (prewarmTimer !== null) window.clearTimeout(prewarmTimer);
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);

      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointercancel", resetDrag);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("blur", resetDrag);
      document.removeEventListener("visibilitychange", handleVisibilityChange);

      rendererRef.current = null;
      renderTarget.dispose();
      for (const geo of built.geometries) geo.dispose();
      for (const mat of built.materials) mat.dispose();
      for (const tex of built.textures) tex.dispose();

      const gl = renderer.getContext();
      renderer.dispose();
      if (root.contains(canvas)) {
        root.removeChild(canvas);
      }
      if (!canvas.isConnected) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }, [rootRef, items, controlRef]);
}
