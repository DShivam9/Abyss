import { useEffect, useRef, type RefObject } from "react";

import {
  DEFAULT_ASPECT_RATIO,
  DEFAULT_DELTA_SECONDS,
  MAX_DELTA_SECONDS,
  MAX_SPAWNS_PER_MOVE_EVENT,
  POOL_CAPACITY,
  type DeckCard,
} from "./config";
import { createInitialPool, spawnDeckCard, stepDeckTrail } from "./physics";

export interface UseDeckCursorOptions {
  containerRef: RefObject<HTMLDivElement | null>;
  frameRefs: RefObject<(HTMLDivElement | null)[]>;
  imageRefs: RefObject<(HTMLImageElement | null)[]>;
  resolvedImages: string[];
  spawnDistance: number;
  cardSize: number;
  dwellDuration: number;
  recallSpeed: number;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
}

/**
 * Manages image preloading, container-scoped pointer tracking, and the dormant rAF loop
 * for Deck Cursor so index.tsx stays declarative and readable.
 */
export function useDeckCursor({
  containerRef,
  frameRefs,
  imageRefs,
  resolvedImages,
  spawnDistance,
  cardSize,
  dwellDuration,
  recallSpeed,
  onLifecycleChange,
}: UseDeckCursorOptions): RefObject<DeckCard[]> {
  const poolRef = useRef(createInitialPool(POOL_CAPACITY, resolvedImages));
  const aspectMapRef = useRef<Map<string, number>>(new Map());

  const propsRef = useRef({ spawnDistance, cardSize, dwellDuration, recallSpeed });
  propsRef.current = { spawnDistance, cardSize, dwellDuration, recallSpeed };

  const onLifecycleChangeRef = useRef(onLifecycleChange);
  onLifecycleChangeRef.current = onLifecycleChange;

  // Preload and decode all prints so first pointer sweep deals with zero decode hitch
  useEffect(() => {
    if (typeof window === "undefined") return;

    let isCancelled = false;
    resolvedImages.forEach((src) => {
      const preloadImage = new Image();
      preloadImage.onload = () => {
        if (isCancelled) return;
        if (preloadImage.naturalWidth > 0 && preloadImage.naturalHeight > 0) {
          aspectMapRef.current.set(src, preloadImage.naturalWidth / preloadImage.naturalHeight);
        }
      };
      preloadImage.src = src;
      if ("decode" in preloadImage) {
        preloadImage.decode().catch(() => {});
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [resolvedImages]);

  // Wire container-scoped pointer tracking and dormant requestAnimationFrame loop
  useEffect(() => {
    const container = containerRef.current;
    if (typeof window === "undefined" || !container) return;

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let cachedRect = container.getBoundingClientRect();
    let isRectDirty = false;
    let isVisible = true;
    let isDisposed = false;
    let hasStarted = false;
    let animationFrameId = 0;
    let lastFrameTimeMs = 0;
    let elapsedSeconds = 0;

    const nextRecallTimeRef = { current: 0 };
    const pointerPositionRef = {
      current: { x: cachedRect.width * 0.5, y: cachedRect.height * 0.5 },
    };

    let slotCursor = 0;
    let imageCursor = 0;
    let spawnSequence = 0;
    let lastSpawnX = Number.NaN;
    let lastSpawnY = Number.NaN;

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

    const syncBoundsIfDirty = () => {
      if (!isRectDirty) return;
      cachedRect = container.getBoundingClientRect();
      isRectDirty = false;
    };

    const dealAt = (localX: number, localY: number, deltaX: number, deltaY: number) => {
      const pool = poolRef.current;
      let slotIndex = -1;

      for (let offset = 0; offset < pool.length; offset++) {
        const candidateIndex = (slotCursor + offset) % pool.length;
        if (!pool[candidateIndex].isActive) {
          slotIndex = candidateIndex;
          break;
        }
      }

      if (slotIndex === -1) slotIndex = slotCursor % pool.length;
      slotCursor = (slotIndex + 1) % pool.length;

      const src = resolvedImages[imageCursor % resolvedImages.length];
      imageCursor += 1;
      spawnSequence += 1;

      const aspectRatio = aspectMapRef.current.get(src) ?? DEFAULT_ASPECT_RATIO;

      spawnDeckCard(
        pool[slotIndex],
        frameRefs.current[slotIndex],
        imageRefs.current[slotIndex],
        localX,
        localY,
        deltaX,
        deltaY,
        propsRef.current.cardSize,
        aspectRatio,
        src,
        spawnSequence,
        prefersReducedMotion,
      );

      if (!hasStarted) {
        hasStarted = true;
        onLifecycleChangeRef.current?.("discovery");
        onLifecycleChangeRef.current?.("buildUp");
      }

      wakeLoop();
    };

    const handlePointerMove = (event: PointerEvent) => {
      syncBoundsIfDirty();

      const localX = event.clientX - cachedRect.left;
      const localY = event.clientY - cachedRect.top;
      pointerPositionRef.current.x = localX;
      pointerPositionRef.current.y = localY;

      if (Number.isNaN(lastSpawnX)) {
        lastSpawnX = localX;
        lastSpawnY = localY;
        return;
      }

      const totalDeltaX = localX - lastSpawnX;
      const totalDeltaY = localY - lastSpawnY;
      const totalDistancePx = Math.hypot(totalDeltaX, totalDeltaY);
      const minDistancePx = Math.max(24, propsRef.current.spawnDistance);

      if (totalDistancePx < minDistancePx) return;

      // Interpolate along rapid pointer sweeps so fast strokes stay continuous
      const rawSteps = Math.floor(totalDistancePx / minDistancePx);
      const stepCount = Math.min(rawSteps, MAX_SPAWNS_PER_MOVE_EVENT);
      const directionX = totalDeltaX / totalDistancePx;
      const directionY = totalDeltaY / totalDistancePx;
      const stepStride =
        rawSteps > MAX_SPAWNS_PER_MOVE_EVENT ? totalDistancePx / stepCount : minDistancePx;

      let currentX = lastSpawnX;
      let currentY = lastSpawnY;

      for (let step = 0; step < stepCount; step++) {
        currentX += directionX * stepStride;
        currentY += directionY * stepStride;
        dealAt(currentX, currentY, directionX * minDistancePx, directionY * minDistancePx);
      }

      lastSpawnX = currentX;
      lastSpawnY = currentY;
    };

    const handlePointerDown = (event: PointerEvent) => {
      syncBoundsIfDirty();

      const localX = event.clientX - cachedRect.left;
      const localY = event.clientY - cachedRect.top;
      pointerPositionRef.current.x = localX;
      pointerPositionRef.current.y = localY;
      lastSpawnX = localX;
      lastSpawnY = localY;

      dealAt(localX, localY, 0, 0);
    };

    const handlePointerLeave = () => {
      lastSpawnX = Number.NaN;
      lastSpawnY = Number.NaN;
    };

    const markRectDirty = () => {
      isRectDirty = true;
    };

    const updateLoop = (nowMs: number) => {
      animationFrameId = 0;
      if (isDisposed || !isVisible || document.hidden) return;

      const rawDelta =
        lastFrameTimeMs === 0 ? DEFAULT_DELTA_SECONDS : (nowMs - lastFrameTimeMs) / 1000;
      const dtSeconds = Math.min(rawDelta, MAX_DELTA_SECONDS);
      lastFrameTimeMs = nowMs;
      elapsedSeconds += dtSeconds;

      const hasActive = stepDeckTrail({
        pool: poolRef.current,
        frameRefs: frameRefs.current,
        pointerPositionRef,
        dwellDuration: propsRef.current.dwellDuration,
        recallSpeed: propsRef.current.recallSpeed,
        prefersReducedMotion,
        elapsedSeconds,
        nextRecallTimeRef,
        dtSeconds,
      });

      if (hasActive) {
        animationFrameId = requestAnimationFrame(updateLoop);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else if (poolRef.current.some((card) => card.isActive)) {
        wakeLoop();
      }
    };

    container.addEventListener("pointermove", handlePointerMove, { passive: true });
    container.addEventListener("pointerdown", handlePointerDown, { passive: true });
    container.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("scroll", markRectDirty, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const resizeObserver = new ResizeObserver(() => {
      cachedRect = container.getBoundingClientRect();
      isRectDirty = false;
    });
    resizeObserver.observe(container);

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const nextVisible = entries[0]?.isIntersecting ?? true;
          if (nextVisible !== isVisible) {
            isVisible = nextVisible;
            if (isVisible && poolRef.current.some((card) => card.isActive)) {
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
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerdown", handlePointerDown);
      container.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("scroll", markRectDirty);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      resizeObserver.disconnect();
      intersectionObserver?.disconnect();
    };
  }, [containerRef, frameRefs, imageRefs, resolvedImages]);

  return poolRef;
}
