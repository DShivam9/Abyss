import type { MutableRefObject } from "react";
import * as THREE from "three";

import {
  ARRIVE_DURATION_SECONDS,
  CAMERA_FOV_DEG,
  CAMERA_Z,
  DEFAULT_CARD_ASPECT_RATIO,
  DEFAULT_DELTA_SECONDS,
  DEPTH_PLUNGE_MULTIPLIER,
  DOWNWARD_DRIFT_RATIO,
  FADE_IN_DURATION_SECONDS,
  FADE_OUT_TAIL_RATIO,
  FALL_RAMP_DURATION_SECONDS,
  GLIDE_DAMPING_TAU_SECONDS,
  LEAN_SETTLE_TAU_SECONDS,
  MAX_BACKWARD_TILT_RAD,
  MAX_DELTA_SECONDS,
  MAX_GLIDE_SPEED,
  MAX_LEAN_RAD,
  MAX_SPAWNS_PER_MOVE_EVENT,
  MIN_TAIL_CASCADE_STEP_SECONDS,
  POISE_DURATION_SECONDS,
  POOL_CAPACITY,
  RESIZE_DEBOUNCE_MS,
  SPAWN_START_SCALE,
  TAIL_CASCADE_STEP_SECONDS,
  VOID_DIM_START_RATIO,
  type SpawnedCard,
} from "./config";

export interface VoidCursorSceneProps {
  theme: "dark" | "light";
  spawnDistance: number;
  cardSize: number;
  fallSpeed: number;
  lifespan: number;
  dpr?: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const normalized = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return normalized * normalized * (3 - 2 * normalized);
}

function easeOutCubic(progress: number): number {
  const remaining = 1 - clamp(progress, 0, 1);
  return 1 - remaining * remaining * remaining;
}

function createCardPool(scene: THREE.Scene, planeGeometry: THREE.PlaneGeometry): SpawnedCard[] {
  const pool: SpawnedCard[] = [];

  for (let index = 0; index < POOL_CAPACITY; index++) {
    const material = new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity: 0,
    });

    const mesh = new THREE.Mesh(planeGeometry, material);
    mesh.visible = false;
    scene.add(mesh);

    pool.push({
      mesh,
      isActive: false,
      state: "poised",
      spawnOrder: 0,
      spawnTimeSeconds: 0,
      fallElapsedSeconds: 0,
      x: 0,
      y: 0,
      z: 0,
      velocityX: 0,
      velocityY: 0,
      leanZRad: 0,
      aspectRatio: DEFAULT_CARD_ASPECT_RATIO,
    });
  }

  return pool;
}

function updateCardMesh(
  card: SpawnedCard,
  ageSeconds: number,
  dt: number,
  glideDecay: number,
  leanSettle: number,
  props: VoidCursorSceneProps,
  prefersReducedMotion: boolean,
): boolean {
  let backwardTiltRad = 0;
  let scaleMultiplier = 1;
  let voidBrightness = 1;
  let fadeOutAlpha = 1;

  if (!prefersReducedMotion) {
    // Beat 1: immediate arrival bloom + velocity-damped stroke glide
    card.velocityX *= glideDecay;
    card.velocityY *= glideDecay;
    card.leanZRad *= leanSettle;

    const arriveRatio = clamp(ageSeconds / ARRIVE_DURATION_SECONDS, 0, 1);
    scaleMultiplier = SPAWN_START_SCALE + (1 - SPAWN_START_SCALE) * easeOutCubic(arriveRatio);

    card.x += card.velocityX * dt;
    card.y += card.velocityY * dt;
  }

  if (card.state === "falling") {
    card.fallElapsedSeconds += dt;
    const fallProgress = clamp(card.fallElapsedSeconds / props.lifespan, 0, 1);

    if (fallProgress >= 1) {
      card.isActive = false;
      card.mesh.visible = false;
      return false;
    }

    if (!prefersReducedMotion) {
      // C1-continuous zero-jerk ramp into quadratic -Z void plunge
      const fallRamp = smoothstep(0, FALL_RAMP_DURATION_SECONDS, card.fallElapsedSeconds);
      const accelerationFactor = 0.45 + fallProgress * fallProgress * 2.8;

      const depthPlungeSpeed =
        props.fallSpeed * DEPTH_PLUNGE_MULTIPLIER * accelerationFactor * fallRamp;
      const downwardDriftSpeed =
        props.fallSpeed * DOWNWARD_DRIFT_RATIO * accelerationFactor * fallRamp;

      card.y -= downwardDriftSpeed * dt;
      card.z -= depthPlungeSpeed * dt;

      backwardTiltRad = MAX_BACKWARD_TILT_RAD * smoothstep(0, 1, fallProgress);

      if (props.theme === "dark") {
        const dimProgress = smoothstep(VOID_DIM_START_RATIO, 1, fallProgress);
        voidBrightness = 1 - dimProgress * 0.82;
      }
    }

    const fadeOutStart = 1 - FADE_OUT_TAIL_RATIO;
    fadeOutAlpha = fallProgress > fadeOutStart ? 1 - smoothstep(fadeOutStart, 1, fallProgress) : 1;
  }

  const fadeInAlpha = clamp(ageSeconds / FADE_IN_DURATION_SECONDS, 0, 1);

  // Constant-area scaling keeps wide landscapes and tall portraits visually balanced
  const sqrtAspect = Math.sqrt(card.aspectRatio);
  const worldWidth = props.cardSize * sqrtAspect * scaleMultiplier;
  const worldHeight = (props.cardSize / sqrtAspect) * scaleMultiplier;

  card.mesh.position.set(card.x, card.y, card.z);
  card.mesh.rotation.set(backwardTiltRad, 0, card.leanZRad);
  card.mesh.scale.set(worldWidth, worldHeight, 1);
  card.mesh.material.color.setRGB(voidBrightness, voidBrightness, voidBrightness);
  card.mesh.material.opacity = fadeInAlpha * fadeOutAlpha;

  return true;
}

/**
 * Manages the locked-camera Three.js print pool, interpolated cursor-path spawning,
 * seamless tail-first void cascade, and dormant requestAnimationFrame loop.
 */
export function createVoidCursorScene(
  container: HTMLDivElement,
  canvas: HTMLCanvasElement,
  imageUrls: string[],
  propsRef: MutableRefObject<VoidCursorSceneProps>,
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void,
): () => void {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

  const getDpr = () => Math.min(propsRef.current.dpr ?? window.devicePixelRatio ?? 1, 2);

  let cachedRect = container.getBoundingClientRect();
  let isRectDirty = false;
  let width = Math.max(container.clientWidth, 1);
  let height = Math.max(container.clientHeight, 1);

  const scene = new THREE.Scene();

  // Straight-on perspective: zero roll, zero skew, deep Z frustum for the void plunge
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV_DEG, width / height, 0.1, 140);
  camera.position.set(0, 0, CAMERA_Z);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(getDpr());
  renderer.setSize(width, height, false);
  canvas.style.width = "100%";
  canvas.style.height = "100%";

  let isDisposed = false;
  let isVisible = true;
  let hasStarted = false;
  let animationFrameId = 0;
  let lastFrameTimeMs = 0;
  let elapsedSeconds = 0;

  // Preload raw sRGB textures, upload to VRAM ahead of interaction, and record native aspect ratios
  const textureMap = new Map<string, THREE.Texture>();
  const aspectMap = new Map<string, number>();
  const textureLoader = new THREE.TextureLoader();
  const maxAnisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  imageUrls.forEach((src) => {
    const texture = textureLoader.load(src, (loadedTexture) => {
      if (isDisposed) {
        loadedTexture.dispose();
        return;
      }

      const loadedImage = loadedTexture.image as HTMLImageElement | undefined;
      if (loadedImage && loadedImage.naturalWidth > 0 && loadedImage.naturalHeight > 0) {
        aspectMap.set(src, loadedImage.naturalWidth / loadedImage.naturalHeight);
      }

      renderer.initTexture(loadedTexture);
    });

    // NoColorSpace preserves 1:1 sRGB contrast without tone-mapping washout
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = maxAnisotropy;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    textureMap.set(src, texture);
  });

  const planeGeometry = new THREE.PlaneGeometry(1, 1);
  const cardPool = createCardPool(scene, planeGeometry);

  // Reusable scratch objects outside the frame loop to avoid per-frame allocations
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(0, 0);
  const spawnPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const worldHitPoint = new THREE.Vector3(0, 0, 0);

  let poolCursor = 0;
  let imageCursor = 0;
  let spawnSequence = 0;
  let nextTailReleaseSeconds = 0;
  let lastSpawnScreenX = Number.NaN;
  let lastSpawnScreenY = Number.NaN;

  const stopLoop = () => {
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
    }
  };

  const wakeLoop = () => {
    if (isDisposed || !isVisible || document.hidden) return;
    if (!animationFrameId) {
      lastFrameTimeMs = 0;
      animationFrameId = requestAnimationFrame(updateLoop);
    }
  };

  const spawnPrintAt = (worldX: number, worldY: number, stepDeltaX = 0, stepDeltaY = 0) => {
    if (isDisposed || imageUrls.length === 0) return;

    let slotIndex = -1;
    for (let offset = 0; offset < POOL_CAPACITY; offset++) {
      const candidateIndex = (poolCursor + offset) % POOL_CAPACITY;
      if (!cardPool[candidateIndex].isActive) {
        slotIndex = candidateIndex;
        break;
      }
    }

    if (slotIndex === -1) slotIndex = poolCursor;
    poolCursor = (slotIndex + 1) % POOL_CAPACITY;

    const card = cardPool[slotIndex];
    const srcUrl = imageUrls[imageCursor % imageUrls.length];
    imageCursor += 1;
    spawnSequence += 1;

    const texture = textureMap.get(srcUrl);
    if (texture) {
      const needsFirstBind = card.mesh.material.map === null;
      card.mesh.material.map = texture;
      if (needsFirstBind) {
        card.mesh.material.needsUpdate = true;
      }
    }

    card.isActive = true;
    card.state = "poised";
    card.spawnOrder = spawnSequence;
    card.spawnTimeSeconds = elapsedSeconds;
    card.fallElapsedSeconds = 0;
    card.x = worldX;
    card.y = worldY;
    card.z = 0;
    card.aspectRatio = aspectMap.get(srcUrl) ?? DEFAULT_CARD_ASPECT_RATIO;

    if (prefersReducedMotion) {
      card.velocityX = 0;
      card.velocityY = 0;
      card.leanZRad = 0;
    } else {
      card.velocityX = clamp(stepDeltaX * 0.02, -MAX_GLIDE_SPEED, MAX_GLIDE_SPEED);
      card.velocityY = clamp(-stepDeltaY * 0.02 + 0.25, -MAX_GLIDE_SPEED * 0.7, MAX_GLIDE_SPEED);
      card.leanZRad = clamp(-stepDeltaX * 0.0016, -MAX_LEAN_RAD, MAX_LEAN_RAD);
    }

    card.mesh.material.color.setRGB(1, 1, 1);
    card.mesh.renderOrder = spawnSequence;
    card.mesh.visible = true;

    wakeLoop();
  };

  const projectToSpawnPlane = (localX: number, localY: number) => {
    pointerNdc.x = (localX / width) * 2 - 1;
    pointerNdc.y = -(localY / height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    raycaster.ray.intersectPlane(spawnPlane, worldHitPoint);
  };

  const syncBoundsIfDirty = () => {
    if (!isRectDirty) return;
    cachedRect = container.getBoundingClientRect();
    isRectDirty = false;
  };

  const handlePointerMove = (event: PointerEvent) => {
    syncBoundsIfDirty();
    const localX = event.clientX - cachedRect.left;
    const localY = event.clientY - cachedRect.top;

    if (Number.isNaN(lastSpawnScreenX)) {
      lastSpawnScreenX = localX;
      lastSpawnScreenY = localY;
      return;
    }

    const totalDeltaX = localX - lastSpawnScreenX;
    const totalDeltaY = localY - lastSpawnScreenY;
    const totalDistancePx = Math.hypot(totalDeltaX, totalDeltaY);
    const minDistancePx = Math.max(16, propsRef.current.spawnDistance);

    if (totalDistancePx < minDistancePx) return;

    // Interpolate along rapid sweeps so fast pointer strokes never leave empty gaps
    const rawStepCount = Math.floor(totalDistancePx / minDistancePx);
    const stepCount = Math.min(rawStepCount, MAX_SPAWNS_PER_MOVE_EVENT);
    const directionX = totalDeltaX / totalDistancePx;
    const directionY = totalDeltaY / totalDistancePx;
    const stepStridePx =
      rawStepCount > MAX_SPAWNS_PER_MOVE_EVENT ? totalDistancePx / stepCount : minDistancePx;

    let currentX = lastSpawnScreenX;
    let currentY = lastSpawnScreenY;

    for (let step = 0; step < stepCount; step++) {
      currentX += directionX * stepStridePx;
      currentY += directionY * stepStridePx;
      projectToSpawnPlane(currentX, currentY);
      spawnPrintAt(
        worldHitPoint.x,
        worldHitPoint.y,
        directionX * minDistancePx,
        directionY * minDistancePx,
      );
    }

    lastSpawnScreenX = currentX;
    lastSpawnScreenY = currentY;

    if (!hasStarted) {
      hasStarted = true;
      onLifecycleChange?.("discovery");
      onLifecycleChange?.("buildUp");
    }
  };

  const handlePointerDown = (event: PointerEvent) => {
    syncBoundsIfDirty();
    const localX = event.clientX - cachedRect.left;
    const localY = event.clientY - cachedRect.top;

    projectToSpawnPlane(localX, localY);
    lastSpawnScreenX = localX;
    lastSpawnScreenY = localY;

    spawnPrintAt(worldHitPoint.x, worldHitPoint.y, 0, 0);

    if (!hasStarted) {
      hasStarted = true;
      onLifecycleChange?.("discovery");
    }
  };

  const handlePointerLeave = () => {
    lastSpawnScreenX = Number.NaN;
    lastSpawnScreenY = Number.NaN;
  };

  const markRectDirty = () => {
    isRectDirty = true;
  };

  // Peel the oldest poised print one by one so the newest print under the cursor always falls last
  const advanceTailCascade = () => {
    if (elapsedSeconds < nextTailReleaseSeconds) return;

    let poisedCount = 0;
    let tailCard: SpawnedCard | null = null;

    for (let index = 0; index < POOL_CAPACITY; index++) {
      const card = cardPool[index];
      if (!card.isActive || card.state !== "poised") continue;
      poisedCount += 1;
      if (!tailCard || card.spawnOrder < tailCard.spawnOrder) {
        tailCard = card;
      }
    }

    if (!tailCard) return;

    const tailAgeSeconds = elapsedSeconds - tailCard.spawnTimeSeconds;
    if (tailAgeSeconds < POISE_DURATION_SECONDS) return;

    tailCard.state = "falling";
    tailCard.fallElapsedSeconds = 0;

    const dynamicStep = Math.max(
      MIN_TAIL_CASCADE_STEP_SECONDS,
      TAIL_CASCADE_STEP_SECONDS * (10 / Math.max(10, poisedCount)),
    );
    nextTailReleaseSeconds = elapsedSeconds + dynamicStep;
  };

  const updateLoop = (nowMs: number) => {
    animationFrameId = 0;
    if (isDisposed || !isVisible || document.hidden) return;

    const rawDeltaSeconds =
      lastFrameTimeMs === 0 ? DEFAULT_DELTA_SECONDS : (nowMs - lastFrameTimeMs) / 1000;
    const dt = Math.min(rawDeltaSeconds, MAX_DELTA_SECONDS);
    lastFrameTimeMs = nowMs;
    elapsedSeconds += dt;

    advanceTailCascade();

    // Exponential damping factors, frame-rate independent across 60Hz–240Hz
    const glideDecay = Math.exp(-dt / GLIDE_DAMPING_TAU_SECONDS);
    const leanSettle = Math.exp(-dt / LEAN_SETTLE_TAU_SECONDS);
    const currentProps = propsRef.current;

    let hasActiveCard = false;
    for (let index = 0; index < POOL_CAPACITY; index++) {
      const card = cardPool[index];
      if (!card.isActive) continue;

      const ageSeconds = elapsedSeconds - card.spawnTimeSeconds;
      const remainsActive = updateCardMesh(
        card,
        ageSeconds,
        dt,
        glideDecay,
        leanSettle,
        currentProps,
        prefersReducedMotion,
      );
      if (remainsActive) hasActiveCard = true;
    }

    renderer.render(scene, camera);

    if (hasActiveCard) {
      animationFrameId = requestAnimationFrame(updateLoop);
    }
  };

  const handleVisibilityChange = () => {
    if (document.hidden) {
      stopLoop();
    } else if (cardPool.some((card) => card.isActive)) {
      wakeLoop();
    }
  };

  container.addEventListener("pointermove", handlePointerMove, { passive: true });
  container.addEventListener("pointerdown", handlePointerDown, { passive: true });
  container.addEventListener("pointerleave", handlePointerLeave, { passive: true });
  window.addEventListener("scroll", markRectDirty, { passive: true });
  document.addEventListener("visibilitychange", handleVisibilityChange);

  // Debounced WebGL buffer resize prevents black frames and GPU stalls during layout transitions
  let resizeCommitTimer: number | null = null;
  const resizeObserver = new ResizeObserver(() => {
    cachedRect = container.getBoundingClientRect();
    isRectDirty = false;
    width = Math.max(container.clientWidth, 1);
    height = Math.max(container.clientHeight, 1);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
    resizeCommitTimer = window.setTimeout(() => {
      resizeCommitTimer = null;
      if (isDisposed) return;
      renderer.setPixelRatio(getDpr());
      renderer.setSize(width, height, false);
      renderer.render(scene, camera);
    }, RESIZE_DEBOUNCE_MS);
  });
  resizeObserver.observe(container);

  let intersectionObserver: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== "undefined") {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        const nextVisible = entries[0]?.isIntersecting ?? true;
        if (nextVisible !== isVisible) {
          isVisible = nextVisible;
          if (isVisible && cardPool.some((card) => card.isActive)) {
            wakeLoop();
          } else {
            stopLoop();
          }
        }
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(container);
  }

  return () => {
    isDisposed = true;
    stopLoop();
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
    intersectionObserver?.disconnect();
    resizeObserver.disconnect();
    container.removeEventListener("pointermove", handlePointerMove);
    container.removeEventListener("pointerdown", handlePointerDown);
    container.removeEventListener("pointerleave", handlePointerLeave);
    window.removeEventListener("scroll", markRectDirty);

    planeGeometry.dispose();
    cardPool.forEach((card) => {
      card.mesh.material.dispose();
    });
    textureMap.forEach((texture) => texture.dispose());

    const gl = renderer.getContext();
    renderer.dispose();
    if (container.contains(canvas)) {
      container.removeChild(canvas);
    }
    if (!canvas.isConnected) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  };
}
