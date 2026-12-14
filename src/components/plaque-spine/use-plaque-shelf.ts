import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type RefObject,
} from "react";

import { DEFAULT_SPEED, PLAQUE_LAYOUT, PLAQUE_MOTION } from "./config";

export interface PlaqueMetrics {
  isMobile: boolean;
  spineWidth: number;
  plateWidth: number;
  scoopRadius: number;
  slotWidth: number;
}

export interface UsePlaqueShelfParams {
  itemCount: number;
  defaultActiveIndex: number;
  speed: number;
  containerRef: RefObject<HTMLDivElement | null>;
  shelfRef: RefObject<HTMLDivElement | null>;
  slotRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  revealRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  onSelect?: (index: number) => void;
}

const MAX_DELTA_SECONDS = 0.05;
const DEFAULT_DELTA_SECONDS = 1 / 60;
const VISIBILITY_THRESHOLD = 0.002;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function computePlaqueMetrics(shelfWidth: number, itemCount: number): PlaqueMetrics {
  const isMobile = shelfWidth < PLAQUE_LAYOUT.MOBILE_BREAKPOINT_PX;

  if (isMobile) {
    return {
      isMobile: true,
      spineWidth: shelfWidth,
      plateWidth: shelfWidth - 40,
      scoopRadius: 18,
      slotWidth: shelfWidth,
    };
  }

  // Keep the sculpted plaque a tall portrait and distribute remaining width evenly across spines
  const desiredPlateWidth = clamp(
    Math.round(shelfWidth * PLAQUE_LAYOUT.PLATE_WIDTH_RATIO),
    PLAQUE_LAYOUT.PLATE_MIN_PX,
    PLAQUE_LAYOUT.PLATE_MAX_PX,
  );
  const maxPlateForSpines = Math.max(180, shelfWidth - itemCount * PLAQUE_LAYOUT.SPINE_MIN_PX);
  const plateWidth = Math.min(desiredPlateWidth, maxPlateForSpines);
  const spineWidth = Math.floor((shelfWidth - plateWidth) / itemCount);
  const resolvedPlateWidth = shelfWidth - itemCount * spineWidth;
  const slotWidth = spineWidth + resolvedPlateWidth;
  const scoopRadius = clamp(
    Math.round(resolvedPlateWidth * PLAQUE_LAYOUT.SCOOP_RATIO),
    PLAQUE_LAYOUT.SCOOP_MIN_PX,
    PLAQUE_LAYOUT.SCOOP_MAX_PX,
  );

  return {
    isMobile: false,
    spineWidth,
    plateWidth: resolvedPlateWidth,
    scoopRadius,
    slotWidth,
  };
}

export function usePlaqueShelf({
  itemCount,
  defaultActiveIndex,
  speed = DEFAULT_SPEED,
  containerRef,
  shelfRef,
  slotRefs,
  revealRefs,
  onSelect,
}: UsePlaqueShelfParams) {
  const safeInitialIndex = clamp(defaultActiveIndex, 0, Math.max(0, itemCount - 1));

  const [activeIndex, setActiveIndex] = useState<number>(safeInitialIndex);
  const [metrics, setMetrics] = useState<PlaqueMetrics>({
    isMobile: false,
    spineWidth: 64,
    plateWidth: 360,
    scoopRadius: 28,
    slotWidth: 0,
  });

  const activeIndexRef = useRef(safeInitialIndex);
  const metricsRef = useRef(metrics);
  const speedRef = useRef(speed);

  // Separate tracks: slot door glide (GPU translate3d) and smooth closing/opening opacity
  const slotWeightsRef = useRef<number[]>([]);
  const fadeWeightsRef = useRef<number[]>([]);
  const rafIdRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const isVisibleRef = useRef<boolean>(true);

  activeIndexRef.current = activeIndex;
  metricsRef.current = metrics;
  speedRef.current = speed;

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
        const offsetX = i * currentMetrics.spineWidth + cumulativeExtraX;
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
    }
  }, [itemCount, slotRefs, revealRefs]);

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
      const slotTau = PLAQUE_MOTION.SLOT_TAU_SECONDS * speedScale;
      const openFadeTau = PLAQUE_MOTION.OPEN_FADE_TAU_SECONDS * speedScale;
      const closeFadeTau = PLAQUE_MOTION.CLOSE_FADE_TAU_SECONDS * speedScale;

      const slotAlpha = 1 - Math.exp(-dt / slotTau);
      const openFadeAlpha = 1 - Math.exp(-dt / openFadeTau);
      const closeFadeAlpha = 1 - Math.exp(-dt / closeFadeTau);

      const slotWeights = slotWeightsRef.current;
      const fadeWeights = fadeWeightsRef.current;
      const targetIndex = activeIndexRef.current;

      let stillMoving = false;

      for (let i = 0; i < itemCount; i++) {
        const target = i === targetIndex ? 1 : 0;
        const fadeAlpha = target === 1 ? openFadeAlpha : closeFadeAlpha;

        const nextWeight = slotWeights[i] + (target - slotWeights[i]) * slotAlpha;
        const nextFade = fadeWeights[i] + (target - fadeWeights[i]) * fadeAlpha;

        if (
          Math.abs(target - nextWeight) > PLAQUE_MOTION.SETTLE_EPSILON ||
          Math.abs(target - nextFade) > PLAQUE_MOTION.SETTLE_EPSILON
        ) {
          slotWeights[i] = nextWeight;
          fadeWeights[i] = nextFade;
          stillMoving = true;
        } else {
          slotWeights[i] = target;
          fadeWeights[i] = target;
        }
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
        fadeWeightsRef.current[i] = target;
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

      const nextMetrics = computePlaqueMetrics(shelfWidth, itemCount);
      setMetrics((prev) => {
        if (
          prev.isMobile === nextMetrics.isMobile &&
          prev.spineWidth === nextMetrics.spineWidth &&
          prev.plateWidth === nextMetrics.plateWidth &&
          prev.slotWidth === nextMetrics.slotWidth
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
  }, [shelfRef, itemCount]);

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

  // Clamp active spine if panelCount shrinks dynamically
  useEffect(() => {
    if (activeIndexRef.current >= itemCount && itemCount > 0) {
      const clampedIndex = itemCount - 1;
      activeIndexRef.current = clampedIndex;
      setActiveIndex(clampedIndex);
    }
  }, [itemCount]);

  // Snap resting positions cleanly whenever metrics or itemCount initialize
  useEffect(() => {
    if (metrics.slotWidth === 0) return;

    stopLoop();
    slotWeightsRef.current = Array.from({ length: itemCount }, (_, idx) =>
      idx === activeIndexRef.current ? 1 : 0,
    );
    fadeWeightsRef.current = [...slotWeightsRef.current];
    renderFrame();
  }, [metrics, itemCount, renderFrame, stopLoop]);

  const activateSlot = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= itemCount) return;
      if (nextIndex === activeIndexRef.current) return;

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
    handleShelfKeyDown,
  };
}
