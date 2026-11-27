import { useCallback, useEffect, useRef, type MutableRefObject, type RefObject } from "react";
import {
  CARD_PARALLAX_PX,
  DEFAULT_FRAME_DELTA,
  FINAL_LOCK_PERCENT,
  HIDE_PRELOADER_DELAY_MS,
  HUD_PARALLAX_PX,
  IMPLOSION_DELAY_MS,
  MAX_DELTA_TIME,
  MOUSE_SMOOTHING_TIME_CONSTANT,
} from "./constants";
import {
  buildShuffledIndices,
  createSlotStates,
  getContinuousPercentage,
  getShuffleInterval,
  preloadImages,
} from "./mosaic-helpers";

export interface UseMosaicSequenceParams {
  images: string[];
  duration: number;
  startDelay: number;
  onComplete?: () => void;
  rootRef: RefObject<HTMLDivElement | null>;
  preloaderStageRef: RefObject<HTMLDivElement | null>;
  contentStageRef: RefObject<HTMLDivElement | null>;
  centerHudRef: RefObject<HTMLDivElement | null>;
  odometerWrapRef: RefObject<HTMLDivElement | null>;
  trackHundredsRef: RefObject<HTMLDivElement | null>;
  trackTensRef: RefObject<HTMLDivElement | null>;
  trackOnesRef: RefObject<HTMLDivElement | null>;
  colHundredsRef: RefObject<HTMLDivElement | null>;
  colTensRef: RefObject<HTMLDivElement | null>;
  cardRefs: MutableRefObject<(HTMLImageElement | null)[]>;
}

export function useMosaicSequence({
  images,
  duration,
  startDelay,
  onComplete,
  rootRef,
  preloaderStageRef,
  contentStageRef,
  centerHudRef,
  odometerWrapRef,
  trackHundredsRef,
  trackTensRef,
  trackOnesRef,
  colHundredsRef,
  colTensRef,
  cardRefs,
}: UseMosaicSequenceParams) {
  const imagesRef = useRef<string[]>(images);
  imagesRef.current = images;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const animIdRef = useRef<number | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const visibilityHandlerRef = useRef<(() => void) | null>(null);
  const isSequenceActiveRef = useRef(true);
  const isImplodingTriggeredRef = useRef(false);
  const timeoutIdsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const mouseTargetRef = useRef({ x: 0, y: 0 });
  const mouseCurrentRef = useRef({ x: 0, y: 0 });
  const lastOdometerValRef = useRef(-1);

  const setOdometer = useCallback(
    (value: number) => {
      const clamped = Math.min(Math.max(value, 0), 100);
      if (clamped === lastOdometerValRef.current) return;
      lastOdometerValRef.current = clamped;

      const hundreds = Math.floor(clamped / 100);
      const tens = Math.floor((clamped % 100) / 10);
      const ones = clamped % 10;

      if (trackHundredsRef.current)
        trackHundredsRef.current.style.transform = `translateY(-${hundreds * 50}%)`;
      if (trackTensRef.current) trackTensRef.current.style.transform = `translateY(-${tens * 10}%)`;
      if (trackOnesRef.current) trackOnesRef.current.style.transform = `translateY(-${ones * 10}%)`;
      if (colHundredsRef.current)
        colHundredsRef.current.style.display = clamped >= 100 ? "inline-block" : "none";
      if (colTensRef.current)
        colTensRef.current.style.display = clamped >= 10 ? "inline-block" : "none";
    },
    [trackHundredsRef, trackTensRef, trackOnesRef, colHundredsRef, colTensRef],
  );

  const runSequence = useCallback(() => {
    if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }
    if (visibilityHandlerRef.current) {
      document.removeEventListener("visibilitychange", visibilityHandlerRef.current);
      visibilityHandlerRef.current = null;
    }

    const hud = centerHudRef.current;
    const odometerWrap = odometerWrapRef.current;
    const preloaderStage = preloaderStageRef.current;
    const contentStage = contentStageRef.current;
    const pool = imagesRef.current;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    if (preloaderStage) {
      preloaderStage.classList.remove("is-sliding-up");
      preloaderStage.style.display = "";
      preloaderStage.style.transform = "";
    }
    if (contentStage) {
      contentStage.classList.remove("is-revealed");
      contentStage.style.transform = "";
    }
    if (hud) {
      hud.style.opacity = "";
      hud.style.filter = "";
      hud.style.display = "";
      hud.style.transform = "";
    }
    if (odometerWrap) {
      odometerWrap.classList.remove("is-faded-out");
      odometerWrap.style.opacity = "";
      odometerWrap.style.filter = "";
      odometerWrap.style.display = "";
    }
    if (trackHundredsRef.current) trackHundredsRef.current.style.transform = "translateY(0%)";
    if (trackTensRef.current) trackTensRef.current.style.transform = "translateY(0%)";
    if (trackOnesRef.current) trackOnesRef.current.style.transform = "translateY(0%)";
    if (colHundredsRef.current) colHundredsRef.current.style.display = "none";
    if (colTensRef.current) colTensRef.current.style.display = "none";

    timeoutIdsRef.current.forEach(clearTimeout);
    timeoutIdsRef.current = [];
    isSequenceActiveRef.current = true;
    isImplodingTriggeredRef.current = false;
    lastOdometerValRef.current = -1;
    let hasLockedFinalUnique = false;

    const scheduleTimeout = (callback: () => void, delay: number) => {
      const id = setTimeout(callback, delay);
      timeoutIdsRef.current.push(id);
    };

    setOdometer(0);
    const slotStates = createSlotStates(pool, cardRefs.current);
    const startTime = performance.now() + startDelay;

    let lastTickTime = 0;
    let isVisible = true;

    const tick = (now: number) => {
      animIdRef.current = null;
      if (!isVisible || document.hidden) return;

      const rawDt = lastTickTime ? (now - lastTickTime) / 1000 : DEFAULT_FRAME_DELTA;
      const dt = Math.min(rawDt, MAX_DELTA_TIME);
      lastTickTime = now;

      const mouseDamp = 1 - Math.exp(-dt / MOUSE_SMOOTHING_TIME_CONSTANT);
      mouseCurrentRef.current.x +=
        (mouseTargetRef.current.x - mouseCurrentRef.current.x) * mouseDamp;
      mouseCurrentRef.current.y +=
        (mouseTargetRef.current.y - mouseCurrentRef.current.y) * mouseDamp;

      if (now < startTime) {
        animIdRef.current = requestAnimationFrame(tick);
        return;
      }

      if (!isSequenceActiveRef.current) return;

      const elapsed = now - startTime;
      slotStates.forEach((slot, index) => {
        const element = cardRefs.current[index];
        if (elapsed >= slot.spawnDelay && !slot.isSpawned && element) {
          slot.isSpawned = true;
          element.classList.add("is-entered");
          slot.lastSwapTime = now;
        }
        if (slot.isSpawned && !isImplodingTriggeredRef.current && element) {
          const offsetX = reducedMotion
            ? 0
            : mouseCurrentRef.current.x * CARD_PARALLAX_PX * slot.depthFactor;
          const offsetY = reducedMotion
            ? 0
            : mouseCurrentRef.current.y * CARD_PARALLAX_PX * slot.depthFactor;
          const rotation = reducedMotion ? 0 : slot.pos.rot;
          element.style.transform = `translate3d(calc(-50% + ${offsetX.toFixed(1)}px), calc(-50% + ${offsetY.toFixed(1)}px), 0) rotate(${rotation}deg)`;
        }
      });

      if (!isImplodingTriggeredRef.current && hud) {
        const hudOffsetX = reducedMotion ? 0 : mouseCurrentRef.current.x * HUD_PARALLAX_PX;
        const hudOffsetY = reducedMotion ? 0 : mouseCurrentRef.current.y * HUD_PARALLAX_PX;
        hud.style.transform = `translate3d(calc(-50% + ${hudOffsetX.toFixed(1)}px), calc(-50% + ${hudOffsetY.toFixed(1)}px), 0)`;
      }

      const percent = Math.floor(Math.min(getContinuousPercentage(elapsed, duration), 100));
      setOdometer(percent);
      const swapInterval = getShuffleInterval(percent);

      if (percent < FINAL_LOCK_PERCENT) {
        slotStates.forEach((slot, index) => {
          const element = cardRefs.current[index];
          if (
            slot.isSpawned &&
            element &&
            now - slot.lastSwapTime >= swapInterval + (slot.baseSpeed % 25)
          ) {
            slot.lastSwapTime = now;
            let nextIdx = Math.floor(Math.random() * pool.length);
            if (nextIdx === slot.currentIndex) nextIdx = (nextIdx + 1) % pool.length;
            slot.currentIndex = nextIdx;
            element.src = pool[slot.currentIndex] || "";
          }
        });
      } else if (!hasLockedFinalUnique) {
        hasLockedFinalUnique = true;
        const uniqueIndices = buildShuffledIndices(pool.length);
        slotStates.forEach((slot, index) => {
          const element = cardRefs.current[index];
          slot.currentIndex = uniqueIndices[index % uniqueIndices.length];
          if (element) element.src = pool[slot.currentIndex] || "";
        });
      }

      if (percent >= 100 && !isImplodingTriggeredRef.current) {
        isSequenceActiveRef.current = false;
        setOdometer(100);
        scheduleTimeout(() => {
          isImplodingTriggeredRef.current = true;
          if (hud) hud.style.transform = "";
          if (preloaderStage) preloaderStage.classList.add("is-sliding-up");
          if (contentStage) contentStage.classList.add("is-revealed");
          onCompleteRef.current?.();
          scheduleTimeout(() => {
            if (preloaderStage) preloaderStage.style.display = "none";
          }, HIDE_PRELOADER_DELAY_MS);
        }, IMPLOSION_DELAY_MS);
        return;
      }

      animIdRef.current = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!animIdRef.current && isVisible && !document.hidden && isSequenceActiveRef.current) {
        lastTickTime = 0;
        animIdRef.current = requestAnimationFrame(tick);
      }
    };

    const targetElement = rootRef.current || preloaderStageRef.current;
    if (targetElement && typeof IntersectionObserver !== "undefined") {
      observerRef.current = new IntersectionObserver(
        ([entry]) => {
          isVisible = entry ? entry.isIntersecting : true;
          if (isVisible) {
            wake();
          } else if (animIdRef.current) {
            cancelAnimationFrame(animIdRef.current);
            animIdRef.current = null;
          }
        },
        { threshold: 0 },
      );
      observerRef.current.observe(targetElement);
    }

    const onVisibilityChange = () => {
      if (document.hidden && animIdRef.current) {
        cancelAnimationFrame(animIdRef.current);
        animIdRef.current = null;
      } else if (!document.hidden) {
        wake();
      }
    };
    visibilityHandlerRef.current = onVisibilityChange;
    document.addEventListener("visibilitychange", onVisibilityChange);

    wake();
  }, [
    setOdometer,
    startDelay,
    duration,
    rootRef,
    centerHudRef,
    odometerWrapRef,
    preloaderStageRef,
    contentStageRef,
    trackHundredsRef,
    trackTensRef,
    trackOnesRef,
    colHundredsRef,
    colTensRef,
    cardRefs,
  ]);

  useEffect(() => {
    const container = rootRef.current;
    let containerWidth = container?.clientWidth || 1;
    let containerHeight = container?.clientHeight || 1;

    const resizeObserver =
      container && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            containerWidth = container.clientWidth || 1;
            containerHeight = container.clientHeight || 1;
          })
        : null;
    if (container && resizeObserver) resizeObserver.observe(container);

    const onPointerMove = (event: PointerEvent) => {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const width = rect.width || containerWidth;
      const height = rect.height || containerHeight;
      mouseTargetRef.current.x = ((event.clientX - rect.left) / width - 0.5) * 2;
      mouseTargetRef.current.y = ((event.clientY - rect.top) / height - 0.5) * 2;
    };
    container?.addEventListener("pointermove", onPointerMove, { passive: true });

    let isCancelled = false;
    preloadImages(images).then(() => {
      if (!isCancelled) runSequence();
    });

    return () => {
      isCancelled = true;
      resizeObserver?.disconnect();
      container?.removeEventListener("pointermove", onPointerMove);
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
      if (visibilityHandlerRef.current) {
        document.removeEventListener("visibilitychange", visibilityHandlerRef.current);
        visibilityHandlerRef.current = null;
      }
      if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
      timeoutIdsRef.current.forEach(clearTimeout);
      timeoutIdsRef.current = [];
    };
  }, [images, rootRef, runSequence]);

  return { replay: runSequence };
}
