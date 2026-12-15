import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type RefObject,
} from "react";

import { DEFAULT_SPEED, PLAQUE_LAYOUT, SHELF_MOTION } from "./config";

export interface ShelfMetrics {
  isMobile: boolean;
  isOverflowing: boolean;
  shelfWidth: number;
  spineWidth: number;
  plateWidth: number;
  slotWidth: number;
  baseOffsetX: number;
}

export interface UseHoverShelfParams {
  itemCount: number;
  defaultActiveIndex: number;
  imageWidth: number;
  parallax: number;
  speed: number;
  containerRef: RefObject<HTMLDivElement | null>;
  shelfRef: RefObject<HTMLDivElement | null>;
  slotRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  revealRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  imageRefs: MutableRefObject<(HTMLImageElement | null)[]>;
  titleRefs: MutableRefObject<(HTMLSpanElement | null)[]>;
  tickRefs: MutableRefObject<(HTMLSpanElement | null)[]>;
  onSelect?: (index: number) => void;
}

const MAX_DELTA_SECONDS = 0.05;
const DEFAULT_DELTA_SECONDS = 1 / 60;
const VISIBILITY_THRESHOLD = 0.002;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeInOutQuart(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

// Analytical critically-damped spring step (zeta = 1): unconditionally stable at 60Hz-240Hz
function stepCriticalSpring(
  pos: number,
  vel: number,
  target: number,
  omega: number,
  dt: number,
): [number, number] {
  const displacement = pos - target;
  const decay = Math.exp(-omega * dt);
  const coeff = vel + omega * displacement;
  const nextPos = target + (displacement + coeff * dt) * decay;
  const nextVel = (vel - omega * coeff * dt) * decay;
  return [nextPos, nextVel];
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function computeShelfMetrics(
  shelfWidth: number,
  itemCount: number,
  targetImageWidth: number,
): ShelfMetrics {
  const isMobile = shelfWidth < PLAQUE_LAYOUT.MOBILE_BREAKPOINT_PX;

  if (isMobile) {
    return {
      isMobile: true,
      isOverflowing: false,
      shelfWidth,
      spineWidth: shelfWidth,
      plateWidth: shelfWidth - 40,
      slotWidth: shelfWidth,
      baseOffsetX: 0,
    };
  }

  // Keep portrait uncrushed while preserving ~7+ visible spines on narrower stages
  const desiredPlateWidth = clamp(
    Math.round(targetImageWidth),
    PLAQUE_LAYOUT.PLATE_MIN_PX,
    PLAQUE_LAYOUT.PLATE_MAX_PX,
  );
  const maxPlateForViewport = Math.max(
    PLAQUE_LAYOUT.PLATE_NARROW_FLOOR_PX,
    Math.round(shelfWidth * PLAQUE_LAYOUT.PLATE_MAX_VIEWPORT_RATIO),
  );
  const plateWidth = Math.min(desiredPlateWidth, maxPlateForViewport);
  const fitSpineWidth = Math.floor((shelfWidth - plateWidth) / itemCount);
  const spineWidth = Math.max(PLAQUE_LAYOUT.SPINE_MIN_PX, fitSpineWidth);
  const totalTrackWidth = itemCount * spineWidth + plateWidth;
  const isOverflowing = totalTrackWidth > shelfWidth;

  const resolvedPlateWidth = isOverflowing ? plateWidth : shelfWidth - itemCount * spineWidth;
  const slotWidth = spineWidth + resolvedPlateWidth;

  // Anchor right edge and push overflow off-screen left so strips never crush
  const baseOffsetX = isOverflowing ? shelfWidth - totalTrackWidth : 0;

  return {
    isMobile: false,
    isOverflowing,
    shelfWidth,
    spineWidth,
    plateWidth: resolvedPlateWidth,
    slotWidth,
    baseOffsetX,
  };
}

export function useHoverShelf({
  itemCount,
  defaultActiveIndex,
  imageWidth,
  parallax,
  speed = DEFAULT_SPEED,
  containerRef,
  shelfRef,
  slotRefs,
  revealRefs,
  imageRefs,
  titleRefs,
  tickRefs,
  onSelect,
}: UseHoverShelfParams) {
  const safeInitialIndex = clamp(defaultActiveIndex, 0, Math.max(0, itemCount - 1));

  const [activeIndex, setActiveIndex] = useState<number>(safeInitialIndex);
  const [metrics, setMetrics] = useState<ShelfMetrics>({
    isMobile: false,
    isOverflowing: false,
    shelfWidth: 0,
    spineWidth: 68,
    plateWidth: 380,
    slotWidth: 0,
    baseOffsetX: 0,
  });

  const activeIndexRef = useRef(safeInitialIndex);
  const metricsRef = useRef(metrics);
  const speedRef = useRef(speed);
  const parallaxAmountRef = useRef(parallax);
  const stageBoundsRef = useRef({ left: 0, top: 0, width: 1, height: 1 });

  // Critically-damped spring tracks + subtle ambient pointer parallax
  const slotWeightsRef = useRef<number[]>([]);
  const slotVelRef = useRef<number[]>([]);
  const fadeWeightsRef = useRef<number[]>([]);
  const fadeVelRef = useRef<number[]>([]);
  const parallaxCurrentRef = useRef({ x: 0, y: 0 });
  const parallaxTargetRef = useRef({ x: 0, y: 0 });
  const entranceModeRef = useRef<boolean>(false);
  const entranceElapsedRef = useRef<number>(0);
  const hasRunEntranceRef = useRef<boolean>(false);
  const unfoldTimerRef = useRef<number>(0);
  const rafIdRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const isVisibleRef = useRef<boolean>(true);

  activeIndexRef.current = activeIndex;
  metricsRef.current = metrics;
  speedRef.current = speed;
  parallaxAmountRef.current = parallax;

  // Apply GPU-only translate3d positions and compositor-only opacity (zero layout reflow)
  const renderFrame = useCallback(() => {
    const currentMetrics = metricsRef.current;
    const slotWeights = slotWeightsRef.current;
    const fadeWeights = fadeWeightsRef.current;
    if (currentMetrics.slotWidth === 0 || slotWeights.length !== itemCount) return;

    let cumulativeExtraX = 0;

    for (let i = 0; i < itemCount; i++) {
      const slotEl = slotRefs.current[i];
      const revealEl = revealRefs.current[i];
      if (!slotEl) continue;

      const ratio = clamp(slotWeights[i], 0, 1);
      const fade = clamp(fadeWeights[i] ?? ratio, 0, 1);

      if (currentMetrics.isMobile) {
        const extraHeight =
          ratio * (PLAQUE_LAYOUT.MOBILE_OPEN_HEIGHT_PX - PLAQUE_LAYOUT.MOBILE_ROW_HEIGHT_PX);
        slotEl.style.transform = "";
        slotEl.style.height = `${PLAQUE_LAYOUT.MOBILE_ROW_HEIGHT_PX + extraHeight}px`;
      } else {
        const offsetX =
          currentMetrics.baseOffsetX + i * currentMetrics.spineWidth + cumulativeExtraX;
        slotEl.style.transform = `translate3d(${offsetX.toFixed(2)}px, 0, 0)`;
        cumulativeExtraX += ratio * currentMetrics.plateWidth;
      }

      if (revealEl) {
        // S-curve (3f^2 - 2f^3) eases gently out of 1.0 so closing plaques never blip on frame 1
        const easedOpacity = fade * fade * (3 - 2 * fade);
        const isSettledHidden = fade <= VISIBILITY_THRESHOLD;
        revealEl.style.opacity = isSettledHidden ? "0" : easedOpacity.toFixed(4);
        revealEl.style.visibility = isSettledHidden ? "hidden" : "visible";
      }

      const titleEl = titleRefs.current[i];
      if (titleEl) {
        const liftY = currentMetrics.isMobile ? 0 : -ratio * SHELF_MOTION.TITLE_LIFT_PX;
        const titleOpacity =
          SHELF_MOTION.TITLE_REST_OPACITY + (1 - SHELF_MOTION.TITLE_REST_OPACITY) * ratio;
        titleEl.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0)`;
        titleEl.style.opacity = titleOpacity.toFixed(4);
      }

      const tickEl = tickRefs.current[i];
      if (tickEl && !currentMetrics.isMobile) {
        tickEl.style.transform = `scaleY(${ratio.toFixed(4)})`;
        tickEl.style.opacity = (ratio * 0.85).toFixed(4);
      }

      const imageEl = imageRefs.current[i];
      if (imageEl) {
        if (
          !currentMetrics.isMobile &&
          i === activeIndexRef.current &&
          fade > VISIBILITY_THRESHOLD
        ) {
          const { x, y } = parallaxCurrentRef.current;
          imageEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
        } else if (imageEl.style.transform) {
          imageEl.style.transform = "";
        }
      }
    }
  }, [itemCount, slotRefs, revealRefs, imageRefs, titleRefs, tickRefs]);

  const stopLoop = useCallback(() => {
    if (rafIdRef.current !== 0) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = 0;
    }
    lastTimeRef.current = 0;
  }, []);

  const tick = useCallback(
    (now: number) => {
      if (!isVisibleRef.current || document.hidden) {
        stopLoop();
        return;
      }

      const rawDt = lastTimeRef.current
        ? (now - lastTimeRef.current) / 1000
        : DEFAULT_DELTA_SECONDS;
      const dt = Math.min(rawDt, MAX_DELTA_SECONDS);
      lastTimeRef.current = now;

      const speedScale = Math.max(0.45, speedRef.current) / DEFAULT_SPEED;
      const slotOmega = SHELF_MOTION.SPRING_OMEGA / speedScale;
      const fadeOmega = SHELF_MOTION.FADE_OMEGA / speedScale;

      const slotWeights = slotWeightsRef.current;
      const slotVels = slotVelRef.current;
      const fadeWeights = fadeWeightsRef.current;
      const fadeVels = fadeVelRef.current;
      const targetIndex = activeIndexRef.current;

      let stillMoving = false;

      if (entranceModeRef.current) {
        // Ceremonial easeInOutQuart unfold starts at velocity 0 so the door never blips
        const duration = SHELF_MOTION.ENTRANCE_UNFOLD_DURATION_SECONDS * speedScale;
        entranceElapsedRef.current += dt;
        const progress = clamp(entranceElapsedRef.current / duration, 0, 1);
        const easedDoor = easeInOutQuart(progress);
        const easedFade = smoothstep(0.14, 0.88, progress);

        for (let i = 0; i < itemCount; i++) {
          const isTarget = i === targetIndex;
          slotWeights[i] = isTarget ? easedDoor : 0;
          slotVels[i] = 0;
          fadeWeights[i] = isTarget ? easedFade : 0;
          fadeVels[i] = 0;
        }

        if (progress < 1) {
          stillMoving = true;
        } else {
          entranceModeRef.current = false;
        }
      } else {
        for (let i = 0; i < itemCount; i++) {
          const target = i === targetIndex ? 1 : 0;

          const [nextWeight, nextSlotVel] = stepCriticalSpring(
            slotWeights[i],
            slotVels[i] ?? 0,
            target,
            slotOmega,
            dt,
          );
          const [nextFade, nextFadeVel] = stepCriticalSpring(
            fadeWeights[i],
            fadeVels[i] ?? 0,
            target,
            fadeOmega,
            dt,
          );

          const slotSettled =
            Math.abs(target - nextWeight) <= SHELF_MOTION.SETTLE_POS_EPSILON &&
            Math.abs(nextSlotVel) <= SHELF_MOTION.SETTLE_VEL_EPSILON;
          const fadeSettled =
            Math.abs(target - nextFade) <= SHELF_MOTION.SETTLE_POS_EPSILON &&
            Math.abs(nextFadeVel) <= SHELF_MOTION.SETTLE_VEL_EPSILON;

          if (!slotSettled || !fadeSettled) {
            slotWeights[i] = nextWeight;
            slotVels[i] = nextSlotVel;
            fadeWeights[i] = nextFade;
            fadeVels[i] = nextFadeVel;
            stillMoving = true;
          } else {
            slotWeights[i] = target;
            slotVels[i] = 0;
            fadeWeights[i] = target;
            fadeVels[i] = 0;
          }
        }
      }

      // Integrate whisper-quiet ambient pointer parallax on the active image
      const parallaxAlpha = 1 - Math.exp(-dt / SHELF_MOTION.PARALLAX_TAU_SECONDS);
      const currP = parallaxCurrentRef.current;
      const targP = parallaxTargetRef.current;
      const nextPx = currP.x + (targP.x - currP.x) * parallaxAlpha;
      const nextPy = currP.y + (targP.y - currP.y) * parallaxAlpha;

      if (
        Math.abs(targP.x - nextPx) > SHELF_MOTION.PARALLAX_EPSILON_PX ||
        Math.abs(targP.y - nextPy) > SHELF_MOTION.PARALLAX_EPSILON_PX
      ) {
        currP.x = nextPx;
        currP.y = nextPy;
        stillMoving = true;
      } else {
        currP.x = targP.x;
        currP.y = targP.y;
      }

      renderFrame();

      if (stillMoving) {
        rafIdRef.current = requestAnimationFrame(tick);
      } else {
        rafIdRef.current = 0;
        lastTimeRef.current = 0;
      }
    },
    [itemCount, renderFrame, stopLoop],
  );

  const wakeLoop = useCallback(() => {
    if (metricsRef.current.slotWidth === 0) return;

    if (prefersReducedMotion()) {
      for (let i = 0; i < itemCount; i++) {
        const target = i === activeIndexRef.current ? 1 : 0;
        slotWeightsRef.current[i] = target;
        slotVelRef.current[i] = 0;
        fadeWeightsRef.current[i] = target;
        fadeVelRef.current[i] = 0;
      }
      renderFrame();
      return;
    }

    if (rafIdRef.current === 0 && isVisibleRef.current && !document.hidden) {
      lastTimeRef.current = 0;
      rafIdRef.current = requestAnimationFrame(tick);
    }
  }, [itemCount, renderFrame, tick]);

  // Measure shelf width once and on resize so motion never reads layout mid-frame
  useEffect(() => {
    const shelfEl = shelfRef.current;
    if (!shelfEl) return;

    const updateMetrics = () => {
      const shelfWidth = shelfEl.clientWidth;
      if (shelfWidth === 0) return;

      const stageEl = containerRef.current;
      if (stageEl) {
        const rect = stageEl.getBoundingClientRect();
        stageBoundsRef.current = {
          left: rect.left,
          top: rect.top,
          width: Math.max(1, rect.width),
          height: Math.max(1, rect.height),
        };
      }

      const nextMetrics = computeShelfMetrics(shelfWidth, itemCount, imageWidth);
      setMetrics((prev) => {
        if (
          prev.isMobile === nextMetrics.isMobile &&
          prev.isOverflowing === nextMetrics.isOverflowing &&
          prev.shelfWidth === nextMetrics.shelfWidth &&
          prev.spineWidth === nextMetrics.spineWidth &&
          prev.plateWidth === nextMetrics.plateWidth &&
          prev.slotWidth === nextMetrics.slotWidth &&
          prev.baseOffsetX === nextMetrics.baseOffsetX
        ) {
          return prev;
        }
        return nextMetrics;
      });
    };

    updateMetrics();

    const resizeObserver = new ResizeObserver(updateMetrics);
    resizeObserver.observe(shelfEl);

    return () => resizeObserver.disconnect();
  }, [containerRef, shelfRef, itemCount, imageWidth]);

  // Pause animation loop when stage scrolls off-screen or browser tab hides
  useEffect(() => {
    const containerEl = containerRef.current;
    if (!containerEl) return;

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        isVisibleRef.current = visible;
        if (visible) {
          wakeLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.01 },
    );

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        wakeLoop();
      }
    };

    intersectionObserver.observe(containerEl);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      stopLoop();
    };
  }, [containerRef, stopLoop, wakeLoop]);

  // Reset ambient drift smoothly when parallax slider is turned down to zero
  useEffect(() => {
    if (parallax <= 0) {
      parallaxTargetRef.current = { x: 0, y: 0 };
      wakeLoop();
    }
  }, [parallax, wakeLoop]);

  // Clamp active spine if panelCount shrinks dynamically
  useEffect(() => {
    if (activeIndexRef.current >= itemCount && itemCount > 0) {
      const clampedIndex = itemCount - 1;
      activeIndexRef.current = clampedIndex;
      setActiveIndex(clampedIndex);
    }
  }, [itemCount]);

  // Play 3-beat entrance on first mount (hairlines -> titles -> horizontal shelf unfold)
  useEffect(() => {
    if (metrics.slotWidth === 0) return;

    stopLoop();
    if (unfoldTimerRef.current !== 0) {
      window.clearTimeout(unfoldTimerRef.current);
      unfoldTimerRef.current = 0;
    }

    if (!hasRunEntranceRef.current && !prefersReducedMotion()) {
      hasRunEntranceRef.current = true;
      entranceModeRef.current = true;
      entranceElapsedRef.current = 0;
      slotWeightsRef.current = Array.from({ length: itemCount }, () => 0);
      slotVelRef.current = Array.from({ length: itemCount }, () => 0);
      fadeWeightsRef.current = Array.from({ length: itemCount }, () => 0);
      fadeVelRef.current = Array.from({ length: itemCount }, () => 0);
      renderFrame();

      unfoldTimerRef.current = window.setTimeout(() => {
        unfoldTimerRef.current = 0;
        wakeLoop();
      }, SHELF_MOTION.ENTRANCE_UNFOLD_DELAY_MS);
    } else {
      hasRunEntranceRef.current = true;
      entranceModeRef.current = false;
      slotWeightsRef.current = Array.from({ length: itemCount }, (_, idx) =>
        idx === activeIndexRef.current ? 1 : 0,
      );
      slotVelRef.current = Array.from({ length: itemCount }, () => 0);
      fadeWeightsRef.current = [...slotWeightsRef.current];
      fadeVelRef.current = Array.from({ length: itemCount }, () => 0);
      renderFrame();
    }

    return () => {
      if (unfoldTimerRef.current !== 0) {
        window.clearTimeout(unfoldTimerRef.current);
        unfoldTimerRef.current = 0;
      }
    };
  }, [metrics, itemCount, renderFrame, stopLoop, wakeLoop]);

  const activateSlot = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= itemCount) return;

      // Hovering during initial entrance immediately cancels delay and hands control to user
      const wasInEntrance = unfoldTimerRef.current !== 0 || entranceModeRef.current;
      if (unfoldTimerRef.current !== 0) {
        window.clearTimeout(unfoldTimerRef.current);
        unfoldTimerRef.current = 0;
      }

      if (wasInEntrance) {
        entranceModeRef.current = false;
      } else if (nextIndex === activeIndexRef.current) {
        return;
      }

      activeIndexRef.current = nextIndex;
      setActiveIndex(nextIndex);
      onSelect?.(nextIndex);
      wakeLoop();
    },
    [itemCount, onSelect, wakeLoop],
  );

  const handleSpineHover = useCallback(
    (index: number) => {
      if (metricsRef.current.isMobile) return;
      activateSlot(index);
    },
    [activateSlot],
  );

  const handleStagePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (metricsRef.current.isMobile || prefersReducedMotion()) return;

      const maxShift = clamp(parallaxAmountRef.current, 0, 18);
      if (maxShift <= 0) return;

      const bounds = stageBoundsRef.current;
      const nx = clamp(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -1, 1);
      const ny = clamp(((event.clientY - bounds.top) / bounds.height) * 2 - 1, -1, 1);

      parallaxTargetRef.current = {
        x: -nx * maxShift,
        y: -ny * maxShift * SHELF_MOTION.PARALLAX_Y_RATIO,
      };
      wakeLoop();
    },
    [wakeLoop],
  );

  const handleStagePointerLeave = useCallback(() => {
    parallaxTargetRef.current = { x: 0, y: 0 };
    wakeLoop();
  }, [wakeLoop]);

  const handleShelfKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (itemCount <= 1) return;

      const isMobile = metricsRef.current.isMobile;
      const nextKey = isMobile ? "ArrowDown" : "ArrowRight";
      const prevKey = isMobile ? "ArrowUp" : "ArrowLeft";

      if (event.key === nextKey) {
        event.preventDefault();
        activateSlot((activeIndexRef.current + 1) % itemCount);
      } else if (event.key === prevKey) {
        event.preventDefault();
        activateSlot((activeIndexRef.current - 1 + itemCount) % itemCount);
      }
    },
    [itemCount, activateSlot],
  );

  return {
    activeIndex,
    metrics,
    activateSlot,
    handleSpineHover,
    handleStagePointerMove,
    handleStagePointerLeave,
    handleShelfKeyDown,
  };
}
