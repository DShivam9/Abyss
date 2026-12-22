import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type RefObject,
} from "react";

import {
  BAKED_COLUMN_LAG,
  DEFAULT_CONTAINER_HEIGHT,
  DEFAULT_CONTAINER_WIDTH,
  DEFAULT_FRAME_DELTA,
  JUMP_EASE_POWER,
  JUMP_MAX_DURATION_MS,
  JUMP_MIN_DURATION_MS,
  MAX_DELTA_TIME,
  MOUSE_SMOOTHING_TIME_CONSTANT,
  OFFSET_SETTLE_EPSILON,
  TOUCH_DELTA_SCALE,
  TOUCH_VELOCITY_CAP,
  VELOCITY_DECAY_RATE,
  VELOCITY_STOP_THRESHOLD,
  WHEEL_DELTA_SCALE,
  WHEEL_IDLE_TIMEOUT_MS,
  WHEEL_VELOCITY_CAP,
  type DualWaveItem,
} from "./config";
import { applyWaveFrame } from "./wave-math";

interface UseDualWaveParams {
  containerRef: RefObject<HTMLDivElement | null>;
  centerImageFrameRef: RefObject<HTMLDivElement | null>;
  itemRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  displayItems: DualWaveItem[];
  leftColumnCount: number;
  rightColumnCount: number;
  isFullscreen: boolean;
  waveRange: number;
  spacing: number;
  scrollDamping: number;
  wavePattern: "barrel" | "horizon";
  maxBlur: number;
  maxRotation: number;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
}

export function useDualWave({
  containerRef,
  centerImageFrameRef,
  itemRefs,
  displayItems,
  leftColumnCount,
  rightColumnCount,
  isFullscreen,
  waveRange,
  spacing,
  scrollDamping,
  wavePattern,
  maxBlur,
  maxRotation,
  onLifecycleChange,
}: UseDualWaveParams) {
  const [dimensions, setDimensions] = useState({
    width: DEFAULT_CONTAINER_WIDTH,
    height: DEFAULT_CONTAINER_HEIGHT,
  });
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  const activeIdxRef = useRef(0);
  const activeImageIdxRef = useRef(0);
  const scrollOffsetRef = useRef(0);
  const smoothOffsetLeftRef = useRef(0);
  const smoothOffsetRightRef = useRef(0);
  const scrollVelocityRef = useRef(0);
  const isInteractingRef = useRef(false);
  const lastInteractionTimeRef = useRef(0);
  const mouseTargetRef = useRef({ x: 0, y: 0 });
  const smoothMouseRef = useRef({ x: 0, y: 0 });
  const entranceElapsedMsRef = useRef(0);
  const presetAnimRef = useRef<number | null>(null);
  const wakeRef = useRef<(() => void) | null>(null);

  const configRef = useRef({
    dimensions,
    isFullscreen,
    waveRange,
    spacing,
    scrollDamping,
    wavePattern,
    maxBlur,
    maxRotation,
    leftColumnCount,
    rightColumnCount,
    displayCount: displayItems.length,
    onLifecycleChange,
  });
  configRef.current = {
    dimensions,
    isFullscreen,
    waveRange,
    spacing,
    scrollDamping,
    wavePattern,
    maxBlur,
    maxRotation,
    leftColumnCount,
    rightColumnCount,
    displayCount: displayItems.length,
    onLifecycleChange,
  };

  // Wake sleeping loop when layout/tuning props change
  useEffect(() => {
    wakeRef.current?.();
  }, [
    dimensions,
    isFullscreen,
    waveRange,
    spacing,
    scrollDamping,
    wavePattern,
    maxBlur,
    maxRotation,
  ]);

  // Preload unique item images to avoid decode lag while scrolling
  useEffect(() => {
    displayItems.forEach((item) => {
      if (item.imageSrc) {
        const image = new Image();
        image.src = item.imageSrc;
      }
    });
  }, [displayItems]);

  // Container ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setDimensions({
          width: entry.contentRect.width || DEFAULT_CONTAINER_WIDTH,
          height: entry.contentRect.height || DEFAULT_CONTAINER_HEIGHT,
        });
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef]);

  // Scoped container wheel, touch, and pointer input
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let wheelTimeout: ReturnType<typeof setTimeout> | null = null;
    let lastTouchY = 0;
    let lastTouchTime = 0;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const now = performance.now();
      const dt = Math.max(1, now - lastInteractionTimeRef.current) / 1000;
      lastInteractionTimeRef.current = now;
      isInteractingRef.current = true;

      const deltaY = event.deltaY * WHEEL_DELTA_SCALE;
      scrollOffsetRef.current += deltaY;
      const cappedVelocity = Math.max(
        -WHEEL_VELOCITY_CAP,
        Math.min(WHEEL_VELOCITY_CAP, deltaY / dt),
      );
      scrollVelocityRef.current = scrollVelocityRef.current * 0.7 + cappedVelocity * 0.3;

      configRef.current.onLifecycleChange?.("buildUp");
      wakeRef.current?.();

      if (wheelTimeout) clearTimeout(wheelTimeout);
      wheelTimeout = setTimeout(() => {
        isInteractingRef.current = false;
        configRef.current.onLifecycleChange?.("idle");
      }, WHEEL_IDLE_TIMEOUT_MS);
    };

    const handleTouchStart = (event: TouchEvent) => {
      lastTouchY = event.touches[0].clientY;
      lastTouchTime = performance.now();
      isInteractingRef.current = true;
      scrollVelocityRef.current = 0;
      wakeRef.current?.();
    };

    const handleTouchMove = (event: TouchEvent) => {
      event.preventDefault();
      const now = performance.now();
      const currentY = event.touches[0].clientY;
      const dt = Math.max(1, now - lastTouchTime) / 1000;

      const deltaY = (lastTouchY - currentY) * TOUCH_DELTA_SCALE;
      scrollOffsetRef.current += deltaY;
      const cappedVelocity = Math.max(
        -TOUCH_VELOCITY_CAP,
        Math.min(TOUCH_VELOCITY_CAP, deltaY / dt),
      );
      scrollVelocityRef.current = scrollVelocityRef.current * 0.6 + cappedVelocity * 0.4;

      lastTouchY = currentY;
      lastTouchTime = now;
      configRef.current.onLifecycleChange?.("buildUp");
      wakeRef.current?.();
    };

    const handleTouchEnd = () => {
      isInteractingRef.current = false;
      configRef.current.onLifecycleChange?.("idle");
    };

    const handlePointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const normalizedX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const normalizedY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      mouseTargetRef.current = {
        x: Math.max(-1, Math.min(1, normalizedX)),
        y: Math.max(-1, Math.min(1, normalizedY)),
      };
      wakeRef.current?.();
    };

    const handlePointerLeave = () => {
      mouseTargetRef.current = { x: 0, y: 0 };
      wakeRef.current?.();
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    container.addEventListener("touchstart", handleTouchStart, { passive: true });
    container.addEventListener("touchmove", handleTouchMove, { passive: false });
    container.addEventListener("touchend", handleTouchEnd, { passive: true });
    container.addEventListener("touchcancel", handleTouchEnd, { passive: true });
    container.addEventListener("pointermove", handlePointerMove, { passive: true });
    container.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    return () => {
      container.removeEventListener("wheel", handleWheel);
      container.removeEventListener("touchstart", handleTouchStart);
      container.removeEventListener("touchmove", handleTouchMove);
      container.removeEventListener("touchend", handleTouchEnd);
      container.removeEventListener("touchcancel", handleTouchEnd);
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      if (wheelTimeout) clearTimeout(wheelTimeout);
    };
  }, [containerRef]);

  // Animation loop with IntersectionObserver, visibilitychange, and wake/sleep
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    entranceElapsedMsRef.current = 0;

    let rafId = 0;
    let lastTime = 0;
    let warmupFrames = 0;
    let isVisible = true;

    const tick = (now: number) => {
      rafId = 0;
      if (!isVisible || document.hidden) return;

      const rawDt = lastTime ? (now - lastTime) / 1000 : DEFAULT_FRAME_DELTA;
      const dt = Math.min(rawDt, MAX_DELTA_TIME);
      lastTime = now;

      // Hold entrance at frame 0 for 2 settle frames so hydration/image decode never skips frames.
      if (!reducedMotion) {
        if (warmupFrames < 2) {
          warmupFrames += 1;
        } else {
          entranceElapsedMsRef.current += dt * 1000;
        }
      }

      const config = configRef.current;

      if (!isInteractingRef.current) {
        scrollVelocityRef.current *= Math.exp(-VELOCITY_DECAY_RATE * dt);
        if (Math.abs(scrollVelocityRef.current) < VELOCITY_STOP_THRESHOLD) {
          scrollVelocityRef.current = 0;
        }
        scrollOffsetRef.current += scrollVelocityRef.current * dt;
      }

      const effectiveRate = Math.min(0.22, Math.max(0.02, config.scrollDamping * 0.75));
      const leftTimeConstant = -DEFAULT_FRAME_DELTA / Math.log(1 - effectiveRate);
      const leftDiff = scrollOffsetRef.current - smoothOffsetLeftRef.current;
      if (Math.abs(leftDiff) < OFFSET_SETTLE_EPSILON) {
        smoothOffsetLeftRef.current = scrollOffsetRef.current;
      } else {
        smoothOffsetLeftRef.current += leftDiff * (1 - Math.exp(-dt / leftTimeConstant));
      }

      const rightRate = Math.max(0.015, effectiveRate * (1.0 - BAKED_COLUMN_LAG * 0.3));
      const rightTimeConstant = -DEFAULT_FRAME_DELTA / Math.log(1 - rightRate);
      const rightDiff = scrollOffsetRef.current - smoothOffsetRightRef.current;
      if (Math.abs(rightDiff) < OFFSET_SETTLE_EPSILON) {
        smoothOffsetRightRef.current = scrollOffsetRef.current;
      } else {
        smoothOffsetRightRef.current += rightDiff * (1 - Math.exp(-dt / rightTimeConstant));
      }

      const mouseDamp = 1 - Math.exp(-dt / MOUSE_SMOOTHING_TIME_CONSTANT);
      smoothMouseRef.current.x += (mouseTargetRef.current.x - smoothMouseRef.current.x) * mouseDamp;
      smoothMouseRef.current.y += (mouseTargetRef.current.y - smoothMouseRef.current.y) * mouseDamp;

      const { closestIdx, minCenterDistance, entranceProgress } = applyWaveFrame({
        now,
        entranceElapsedMs: entranceElapsedMsRef.current,
        containerWidth: config.dimensions.width,
        containerHeight: config.dimensions.height,
        isFullscreen: config.isFullscreen,
        waveRange: config.waveRange,
        spacing: config.spacing,
        wavePattern: config.wavePattern,
        maxRotation: config.maxRotation,
        reducedMotion,
        smoothOffsetLeft: smoothOffsetLeftRef.current,
        smoothOffsetRight: smoothOffsetRightRef.current,
        scrollVelocity: scrollVelocityRef.current,
        smoothMouseX: smoothMouseRef.current.x,
        smoothMouseY: smoothMouseRef.current.y,
        displayCount: config.displayCount,
        leftColumnCount: config.leftColumnCount,
        rightColumnCount: config.rightColumnCount,
        activeIdx: activeIdxRef.current,
        itemElements: itemRefs.current,
        centerImageFrame: centerImageFrameRef.current,
      });

      if (closestIdx >= 0 && closestIdx < config.displayCount) {
        const canUpdate = entranceProgress > 0.65 || minCenterDistance < 35;
        if (
          canUpdate &&
          closestIdx !== activeImageIdxRef.current &&
          (minCenterDistance < 55 || Math.abs(scrollVelocityRef.current) > 80)
        ) {
          activeImageIdxRef.current = closestIdx;
          setActiveImageIdx(closestIdx);
        }
      }

      const isMoving =
        !reducedMotion ||
        isInteractingRef.current ||
        Math.abs(scrollVelocityRef.current) > 0 ||
        Math.abs(leftDiff) >= OFFSET_SETTLE_EPSILON ||
        Math.abs(rightDiff) >= OFFSET_SETTLE_EPSILON ||
        Math.abs(mouseTargetRef.current.x - smoothMouseRef.current.x) > 0.002 ||
        Math.abs(mouseTargetRef.current.y - smoothMouseRef.current.y) > 0.002 ||
        entranceProgress < 1.0;

      if (isMoving) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (!rafId && isVisible && !document.hidden) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    };
    wakeRef.current = wake;

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isVisible = entry ? entry.isIntersecting : true;
      if (isVisible) {
        wake();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
    intersectionObserver.observe(container);

    const onVisibilityChange = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!document.hidden) {
        wake();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    wake();

    return () => {
      wakeRef.current = null;
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (rafId) cancelAnimationFrame(rafId);
      if (presetAnimRef.current !== null) {
        cancelAnimationFrame(presetAnimRef.current);
        presetAnimRef.current = null;
      }
    };
  }, [containerRef, centerImageFrameRef, itemRefs]);

  const jumpToItem = useCallback((originalIdx: number, isLeft: boolean, columnIndex: number) => {
    const config = configRef.current;
    const columnCount = isLeft ? config.leftColumnCount : config.rightColumnCount;
    const totalSpan = columnCount * config.spacing;
    if (totalSpan <= 0) return;

    const rawTarget = isLeft ? columnIndex * config.spacing : -columnIndex * config.spacing;
    let diff = (rawTarget - scrollOffsetRef.current) % totalSpan;
    if (diff > totalSpan / 2) diff -= totalSpan;
    if (diff < -totalSpan / 2) diff += totalSpan;
    if (Math.abs(diff) < 0.5) return;

    if (presetAnimRef.current !== null) {
      cancelAnimationFrame(presetAnimRef.current);
      presetAnimRef.current = null;
    }

    const startOffset = scrollOffsetRef.current;
    const targetOffset = startOffset + diff;
    const startTime = performance.now();
    const duration = Math.min(
      JUMP_MAX_DURATION_MS,
      Math.max(JUMP_MIN_DURATION_MS, 480 + (Math.abs(diff) / totalSpan) * 650),
    );

    const animateArrival = (now: number) => {
      const progress = Math.min(1.0, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - progress, JUMP_EASE_POWER);
      scrollOffsetRef.current = startOffset + diff * ease;
      scrollVelocityRef.current = (diff / duration) * (1.0 - progress) * 750;
      wakeRef.current?.();

      if (progress < 1.0) {
        presetAnimRef.current = requestAnimationFrame(animateArrival);
      } else {
        scrollOffsetRef.current = targetOffset;
        scrollVelocityRef.current = 0;
        presetAnimRef.current = null;
      }
    };

    presetAnimRef.current = requestAnimationFrame(animateArrival);
    activeIdxRef.current = originalIdx;
    activeImageIdxRef.current = originalIdx;
    setActiveImageIdx(originalIdx);
    wakeRef.current?.();
  }, []);

  return { dimensions, activeImageIdx, jumpToItem };
}
