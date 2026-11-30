import { useEffect, useMemo, useRef, type MutableRefObject, type RefObject } from "react";
import {
  BAKED_INERTIAL_DAMPING,
  BAKED_SCROLL_SPEED,
  DEFAULT_FRAME_DELTA,
  MAX_DELTA_TIME,
  SETTLE_PROGRESS_EPSILON,
  SETTLE_VELOCITY_EPSILON,
  TEXT_PARALLAX_PERCENT,
  TOUCH_DELTA_SCALE,
  VELOCITY_DAMPING,
  WHEEL_DELTA_SCALE,
} from "./constants";
import type { BleedLifecycleState, BleedSection } from "./types";

export interface UseParallaxBleedParams {
  containerRef: RefObject<HTMLDivElement | null>;
  sectionRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  imageRefs: MutableRefObject<(HTMLImageElement | null)[]>;
  textRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  dashRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  sections: BleedSection[];
  parallaxIntensity: number;
  indicatorStyle: "dashes" | "dots" | "hidden";
  externalProgress?: number;
  onLifecycleChange?: (state: BleedLifecycleState) => void;
}

export function useParallaxBleed({
  containerRef,
  sectionRefs,
  imageRefs,
  textRefs,
  dashRefs,
  sections,
  parallaxIntensity,
  indicatorStyle,
  externalProgress = 0,
  onLifecycleChange,
}: UseParallaxBleedParams) {
  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const velocityRef = useRef(0);
  const wakeRef = useRef<(() => void) | null>(null);
  const lastLifecycleRef = useRef<BleedLifecycleState | null>(null);

  const parallaxOffsetRatio = useMemo(() => (parallaxIntensity / 100) * 0.2, [parallaxIntensity]);

  const propsRef = useRef({ parallaxOffsetRatio, indicatorStyle, onLifecycleChange });
  propsRef.current = { parallaxOffsetRatio, indicatorStyle, onLifecycleChange };

  useEffect(() => {
    wakeRef.current?.();
  }, [parallaxOffsetRatio, indicatorStyle]);

  useEffect(() => {
    if (externalProgress > 0) {
      targetProgressRef.current = externalProgress;
      wakeRef.current?.();
    }
  }, [externalProgress]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      targetProgressRef.current += event.deltaY * WHEEL_DELTA_SCALE * BAKED_SCROLL_SPEED;
      wakeRef.current?.();
    };

    let touchStartY = 0;
    const handleTouchStart = (event: TouchEvent) => {
      touchStartY = event.touches[0].clientY;
    };
    const handleTouchMove = (event: TouchEvent) => {
      const deltaY = touchStartY - event.touches[0].clientY;
      touchStartY = event.touches[0].clientY;
      targetProgressRef.current += deltaY * TOUCH_DELTA_SCALE * BAKED_SCROLL_SPEED;
      wakeRef.current?.();
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    container.addEventListener("touchstart", handleTouchStart, { passive: true });
    container.addEventListener("touchmove", handleTouchMove, { passive: true });

    return () => {
      container.removeEventListener("wheel", handleWheel);
      container.removeEventListener("touchstart", handleTouchStart);
      container.removeEventListener("touchmove", handleTouchMove);
    };
  }, [containerRef]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let rafId = 0;
    let lastTime = 0;
    let lastProgress = smoothProgressRef.current;
    let lastActiveIndex = -1;
    let lastRenderedIndicatorStyle = "";
    let isVisible = true;
    const lastZIndices: number[] = [];

    const renderFrame = (now: number) => {
      rafId = 0;
      if (!isVisible || document.hidden) return;

      const rawDt = lastTime ? (now - lastTime) / 1000 : DEFAULT_FRAME_DELTA;
      const dt = Math.min(rawDt, MAX_DELTA_TIME);
      lastTime = now;

      const {
        parallaxOffsetRatio: offsetRatio,
        indicatorStyle: currentIndicatorStyle,
        onLifecycleChange: lifecycleCallback,
      } = propsRef.current;

      if (reducedMotion) {
        smoothProgressRef.current = targetProgressRef.current;
      } else {
        const diff = targetProgressRef.current - smoothProgressRef.current;
        if (Math.abs(diff) < SETTLE_PROGRESS_EPSILON) {
          smoothProgressRef.current = targetProgressRef.current;
        } else {
          smoothProgressRef.current += diff * (1 - Math.exp(-BAKED_INERTIAL_DAMPING * dt));
        }
      }

      const progress = smoothProgressRef.current;
      const rawVelocity = (progress - lastProgress) / Math.max(dt, 0.001);
      lastProgress = progress;
      velocityRef.current +=
        (rawVelocity - velocityRef.current) * (1 - Math.exp(-VELOCITY_DAMPING * dt));
      if (Math.abs(velocityRef.current) < SETTLE_VELOCITY_EPSILON) velocityRef.current = 0;

      const totalCount = sections.length;

      // Only write indicator width/height when active section or style actually changes
      if (currentIndicatorStyle !== "hidden") {
        const activeIndex = ((Math.round(progress) % totalCount) + totalCount) % totalCount;
        if (
          activeIndex !== lastActiveIndex ||
          currentIndicatorStyle !== lastRenderedIndicatorStyle
        ) {
          lastActiveIndex = activeIndex;
          lastRenderedIndicatorStyle = currentIndicatorStyle;
          dashRefs.current.forEach((dash, idx) => {
            if (!dash) return;
            const isActive = idx === activeIndex;
            dash.style.height =
              currentIndicatorStyle === "dots" ? "6px" : isActive ? "28px" : "10px";
            dash.style.width =
              currentIndicatorStyle === "dots" ? (isActive ? "12px" : "6px") : "2px";
            dash.style.opacity = isActive ? "1" : "0.25";
          });
        }
      }

      if (lifecycleCallback) {
        const cycleProgress = ((progress % 1) + 1) % 1;
        const nextLifecycle: BleedLifecycleState =
          cycleProgress < 0.25
            ? "idle"
            : cycleProgress < 0.5
              ? "discovery"
              : cycleProgress < 0.75
                ? "buildUp"
                : "peak";
        if (nextLifecycle !== lastLifecycleRef.current) {
          lastLifecycleRef.current = nextLifecycle;
          lifecycleCallback(nextLifecycle);
        }
      }

      // Direct GPU transform writes avoid per-frame GSAP parsing and layout reads
      for (let idx = 0; idx < totalCount; idx += 1) {
        const sectionEl = sectionRefs.current[idx];
        const imgEl = imageRefs.current[idx];
        const textEl = textRefs.current[idx];
        if (!sectionEl || !imgEl) continue;

        const rawPos = idx - progress;
        const wrappedPos =
          ((((rawPos + totalCount / 2) % totalCount) + totalCount) % totalCount) - totalCount / 2;

        sectionEl.style.transform = `translate3d(0, ${(wrappedPos * 100).toFixed(3)}%, 0)`;
        const nextZ = Math.round(10 - Math.abs(wrappedPos) * 2);
        if (lastZIndices[idx] !== nextZ) {
          lastZIndices[idx] = nextZ;
          sectionEl.style.zIndex = String(nextZ);
        }

        const imgY = reducedMotion ? 0 : -wrappedPos * offsetRatio * 100;
        imgEl.style.transform = `translate3d(0, ${imgY.toFixed(3)}%, 0)`;

        if (textEl) {
          const textY = reducedMotion ? 0 : wrappedPos * TEXT_PARALLAX_PERCENT;
          textEl.style.transform = `translate3d(0, ${textY.toFixed(3)}%, 0)`;
        }
      }

      const isSettled =
        Math.abs(targetProgressRef.current - smoothProgressRef.current) < SETTLE_PROGRESS_EPSILON &&
        Math.abs(velocityRef.current) < SETTLE_VELOCITY_EPSILON;
      if (!isSettled) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const wake = () => {
      if (!rafId && isVisible && !document.hidden) {
        lastTime = 0;
        rafId = requestAnimationFrame(renderFrame);
      }
    };
    wakeRef.current = wake;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry ? entry.isIntersecting : true;
        if (isVisible) {
          wake();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0 },
    );
    observer.observe(container);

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
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [sections, sectionRefs, imageRefs, textRefs, dashRefs, containerRef]);
}
