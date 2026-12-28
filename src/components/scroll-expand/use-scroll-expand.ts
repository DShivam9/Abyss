"use client";

import { RefObject, useEffect } from "react";
import gsap from "gsap";

import { SCROLL_EXPAND_MOTION, type ScrollExpandVariant } from "./config";
import { renderFormationMask, smootherstep, type MatteRectRefs } from "./formations";

type LifecycleState = "idle" | "discovery" | "buildUp" | "peak" | "recovery";

export interface UseScrollExpandParams {
  rootRef: RefObject<HTMLDivElement | null>;
  introSectionRef: RefObject<HTMLElement | null>;
  introBlockRef: RefObject<HTMLDivElement | null>;
  introWordRefs: RefObject<(HTMLSpanElement | null)[]>;
  variantSelectorRef: RefObject<HTMLDivElement | null>;
  scrollPromptRef: RefObject<HTMLParagraphElement | null>;
  stageMosaicRef: RefObject<HTMLElement | null>;
  heroImgRef: RefObject<HTMLImageElement | null>;
  matteSvgRef: RefObject<SVGSVGElement | null>;
  matteRects: MatteRectRefs;
  archPathRef: RefObject<SVGPathElement | null>;
  closingVeilRef: RefObject<HTMLDivElement | null>;
  closingWordRefs: RefObject<(HTMLSpanElement | null)[]>;
  variantRef: RefObject<ScrollExpandVariant>;
  panelGapRef: RefObject<number>;
  heroSpanRef: RefObject<number>;
  parallaxDepthRef: RefObject<number>;
  redrawRef: RefObject<(() => void) | null>;
  onLifecycleChange?: (state: LifecycleState) => void;
}

const MAX_DELTA_SECONDS = 0.05;
const DEFAULT_DELTA_SECONDS = 1 / 60;
const WORD_REVEAL_WINDOW = 0.34;

export function useScrollExpand({
  rootRef,
  introSectionRef,
  introBlockRef,
  introWordRefs,
  variantSelectorRef,
  scrollPromptRef,
  stageMosaicRef,
  heroImgRef,
  matteSvgRef,
  matteRects,
  archPathRef,
  closingVeilRef,
  closingWordRefs,
  variantRef,
  panelGapRef,
  heroSpanRef,
  parallaxDepthRef,
  redrawRef,
  onLifecycleChange,
}: UseScrollExpandParams) {
  // Drive Lenis-weight 2-stage damped scroll, cached GPU transforms, and SVG mask updates
  useEffect(() => {
    const root = rootRef.current;
    if (typeof window === "undefined" || !root) return;

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let stageWidth = Math.max(1, root.clientWidth);
    let stageHeight = Math.max(1, root.clientHeight);
    let targetProgress = 0;
    let midProgress = 0;
    let currentProgress = 0;
    let rafId = 0;
    let lastTimeMs = 0;
    let isVisible = true;
    let lastLifecycle: LifecycleState = "discovery";
    let touchStartY = 0;

    // Dirty-state caches prevent redundant SVG/DOM writes when a phase is stationary or hidden
    let isMaskHidden = false;
    let isIntroOffscreen = false;
    let isClosingReset = true;

    onLifecycleChange?.("discovery");

    const syncSvgViewport = () => {
      const svg = matteSvgRef.current;
      if (!svg) return;
      // 2px overscan matches .matteSvg inset: -2px to eliminate any subpixel seam leak
      svg.setAttribute("viewBox", `-2 -2 ${stageWidth + 4} ${stageHeight + 4}`);
    };

    const applyFrame = (progress: number, forceMaskRedraw = false, snapToDevicePixel = false) => {
      const { INTRO_PHASE_END, EXPAND_PHASE_END, HOLD_PHASE_END } = SCROLL_EXPAND_MOTION;

      const introProgress = Math.max(0, Math.min(1, progress / INTRO_PHASE_END));
      const expandRawProgress = Math.max(
        0,
        Math.min(1, (progress - INTRO_PHASE_END) / (EXPAND_PHASE_END - INTRO_PHASE_END)),
      );
      const expandEasedProgress = smootherstep(expandRawProgress);

      const closeRawProgress = Math.max(
        0,
        Math.min(1, (progress - HOLD_PHASE_END) / (1 - HOLD_PHASE_END)),
      );
      const closeEasedProgress = smootherstep(closeRawProgress);

      // Phase 1: Intro and mosaic scroll up together 1:1 as one continuous page
      const shouldHideIntro = introProgress >= 0.999;
      if (!shouldHideIntro || !isIntroOffscreen || forceMaskRedraw) {
        isIntroOffscreen = shouldHideIntro;

        if (introSectionRef.current) {
          const introSlideY = -introProgress * stageHeight;
          introSectionRef.current.style.transform = `translate3d(0, ${introSlideY.toFixed(1)}px, 0)`;
          introSectionRef.current.style.pointerEvents = introProgress > 0.85 ? "none" : "auto";
        }

        if (introBlockRef.current) {
          const blockOpacity = Math.max(0, 1 - introProgress * 1.45);
          introBlockRef.current.style.opacity = blockOpacity.toFixed(3);
        }

        if (stageMosaicRef.current) {
          if (shouldHideIntro) {
            // Drop outer transform layer once seated at 0 so the photo composites without nested blur
            stageMosaicRef.current.style.transform = "none";
          } else {
            const mosaicOffsetY = (1 - introProgress) * stageHeight;
            stageMosaicRef.current.style.transform = `translate3d(0, ${mosaicOffsetY.toFixed(1)}px, 0)`;
          }
        }
      }

      // Phase 2: SVG aperture mask (skip all SVG attribute writes once fully unified at full-bleed)
      const shouldHideMask = expandEasedProgress >= 0.999;
      if (shouldHideMask) {
        if (!isMaskHidden && matteSvgRef.current) {
          matteSvgRef.current.style.opacity = "0";
          isMaskHidden = true;
        }
      } else {
        if (isMaskHidden && matteSvgRef.current) {
          matteSvgRef.current.style.opacity = "1";
          isMaskHidden = false;
        }
        renderFormationMask({
          variant: variantRef.current,
          stageWidth,
          stageHeight,
          baseGapPx: panelGapRef.current,
          heroSpanPercent: heroSpanRef.current,
          parallaxDepth: parallaxDepthRef.current,
          introProgress,
          expandRawProgress,
          expandEasedProgress,
          matteRects,
          archPathElement: archPathRef.current,
        });
      }

      // Continuous upward camera parallax in stage pixels, snapped to physical pixels on settle
      if (heroImgRef.current) {
        const depth = Math.max(0, parallaxDepthRef.current);
        const entryShiftPercent =
          (1 - introProgress) * SCROLL_EXPAND_MOTION.PHOTO_ENTRY_SHIFT_PERCENT * depth;
        const postIntroNorm = Math.max(
          0,
          Math.min(1, (progress - INTRO_PHASE_END) / (1 - INTRO_PHASE_END)),
        );
        const upwardDriftPercent =
          -SCROLL_EXPAND_MOTION.PHOTO_MAX_UPWARD_SHIFT_PERCENT * depth * postIntroNorm;
        const totalShiftPercent =
          entryShiftPercent +
          upwardDriftPercent -
          SCROLL_EXPAND_MOTION.PHOTO_ENTRY_SHIFT_PERCENT * depth;
        const rawShiftPx = (totalShiftPercent / 100) * stageHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const shiftPx = snapToDevicePixel ? Math.round(rawShiftPx * dpr) / dpr : rawShiftPx;
        heroImgRef.current.style.transform =
          Math.abs(shiftPx) < 0.01 ? "none" : `translate3d(0, ${shiftPx.toFixed(2)}px, 0)`;
      }

      // Phase 4: Soft dim veil + word-by-word masked reveal (skip loop while resting at 0)
      if (closeRawProgress > 0.0005 || !isClosingReset || forceMaskRedraw) {
        isClosingReset = closeRawProgress <= 0.0005;

        if (closingVeilRef.current) {
          const veilOpacity = SCROLL_EXPAND_MOTION.CLOSING_DIM_OPACITY * closeEasedProgress;
          closingVeilRef.current.style.opacity = veilOpacity.toFixed(3);
        }

        const wordNodes = closingWordRefs.current;
        const wordCount = wordNodes.length;
        if (wordCount > 0) {
          const maxStart = Math.max(0.01, 1 - WORD_REVEAL_WINDOW);
          for (let idx = 0; idx < wordCount; idx++) {
            const wordElement = wordNodes[idx];
            if (!wordElement) continue;

            const startAt = wordCount > 1 ? (idx / (wordCount - 1)) * maxStart : 0;
            const localNorm = Math.max(
              0,
              Math.min(1, (closeRawProgress - startAt) / WORD_REVEAL_WINDOW),
            );
            const wordEase = smootherstep(localNorm);
            const wordOffsetY = (1 - wordEase) * SCROLL_EXPAND_MOTION.WORD_TRAVEL_PX;
            const wordScale = 0.985 + 0.015 * wordEase;

            wordElement.style.opacity = wordEase.toFixed(3);
            wordElement.style.transform = `translate3d(0, ${wordOffsetY.toFixed(1)}px, 0) scale(${wordScale.toFixed(4)})`;
          }
        }
      }

      const nextLifecycle: LifecycleState =
        progress >= HOLD_PHASE_END
          ? "recovery"
          : progress >= EXPAND_PHASE_END
            ? "peak"
            : progress > 0.04
              ? "buildUp"
              : "idle";
      if (nextLifecycle !== lastLifecycle) {
        lastLifecycle = nextLifecycle;
        onLifecycleChange?.(nextLifecycle);
      }
    };

    redrawRef.current = () => {
      applyFrame(currentProgress, true, true);
    };

    syncSvgViewport();

    // Reduced motion: render active formation immediately with no scroll scrub
    if (prefersReducedMotion) {
      const words = introWordRefs.current.filter(Boolean);
      if (words.length > 0) gsap.set(words, { opacity: 1, y: 0 });
      if (variantSelectorRef.current) gsap.set(variantSelectorRef.current, { opacity: 1, y: 0 });
      if (scrollPromptRef.current) gsap.set(scrollPromptRef.current, { opacity: 1, y: 0 });
      currentProgress = SCROLL_EXPAND_MOTION.INTRO_PHASE_END;
      applyFrame(currentProgress, true, true);
      onLifecycleChange?.("idle");
      return () => {
        redrawRef.current = null;
      };
    }

    applyFrame(0, true, true);

    // Per-word masked page-load reveal followed by 1 2 3 4 selector and scroll down prompt
    let cancelIntroGate: (() => void) | null = null;
    const introCtx = gsap.context(() => {
      const introTimeline = gsap.timeline({
        delay: SCROLL_EXPAND_MOTION.INTRO_DELAY_SECONDS,
        paused: true,
      });

      const words = introWordRefs.current.filter(Boolean);
      if (words.length > 0) {
        introTimeline.fromTo(
          words,
          { opacity: 0, y: 26 },
          {
            opacity: 1,
            y: 0,
            duration: SCROLL_EXPAND_MOTION.INTRO_HEADLINE_DURATION_SECONDS,
            stagger: SCROLL_EXPAND_MOTION.INTRO_STAGGER_SECONDS,
            ease: "power3.out",
          },
          0,
        );
      }

      if (variantSelectorRef.current) {
        introTimeline.fromTo(
          variantSelectorRef.current,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.72, ease: "power3.out" },
          0.32,
        );
      }

      if (scrollPromptRef.current) {
        introTimeline.fromTo(
          scrollPromptRef.current,
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: SCROLL_EXPAND_MOTION.INTRO_CTA_DURATION_SECONDS,
            ease: "power3.out",
          },
          0.46,
        );
      }

      let isCancelled = false;
      let rafOuter = 0;
      let rafInner = 0;
      let timeoutId: ReturnType<typeof setTimeout> | null = null;

      const fontsReady =
        typeof document !== "undefined" && document.fonts?.ready
          ? document.fonts.ready.then(() => undefined).catch(() => undefined)
          : Promise.resolve();

      Promise.race([
        fontsReady,
        new Promise<void>((resolve) => {
          timeoutId = setTimeout(resolve, 650);
        }),
      ]).then(() => {
        if (isCancelled) return;
        rafOuter = requestAnimationFrame(() => {
          if (isCancelled) return;
          rafInner = requestAnimationFrame(() => {
            if (!isCancelled) introTimeline.play();
          });
        });
      });

      cancelIntroGate = () => {
        isCancelled = true;
        if (timeoutId !== null) clearTimeout(timeoutId);
        if (rafOuter) cancelAnimationFrame(rafOuter);
        if (rafInner) cancelAnimationFrame(rafInner);
      };
    }, root);

    // Dormant 2-stage critically-damped cascade: Lenis-grade velvety glide across 60–240Hz
    const tick = (nowMs: number) => {
      rafId = 0;
      if (!isVisible || document.hidden) {
        lastTimeMs = 0;
        return;
      }

      const rawDeltaSeconds = lastTimeMs ? (nowMs - lastTimeMs) / 1000 : DEFAULT_DELTA_SECONDS;
      const deltaSeconds = Math.min(rawDeltaSeconds, MAX_DELTA_SECONDS);
      lastTimeMs = nowMs;

      const alphaStage1 =
        1 - Math.exp(-deltaSeconds / SCROLL_EXPAND_MOTION.SCROLL_STAGE1_TAU_SECONDS);
      const alphaStage2 =
        1 - Math.exp(-deltaSeconds / SCROLL_EXPAND_MOTION.SCROLL_STAGE2_TAU_SECONDS);

      midProgress += (targetProgress - midProgress) * alphaStage1;
      currentProgress += (midProgress - currentProgress) * alphaStage2;

      const remaining =
        Math.abs(targetProgress - currentProgress) + Math.abs(targetProgress - midProgress);
      if (remaining < SCROLL_EXPAND_MOTION.SETTLE_EPSILON) {
        midProgress = targetProgress;
        currentProgress = targetProgress;
        applyFrame(currentProgress, false, true);
        lastTimeMs = 0;
        return;
      }

      applyFrame(currentProgress);
      rafId = requestAnimationFrame(tick);
    };

    const wakeLoop = () => {
      if (rafId || !isVisible || document.hidden) return;
      lastTimeMs = 0;
      rafId = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTimeMs = 0;
    };

    const hasPendingMotion = () =>
      Math.abs(targetProgress - currentProgress) + Math.abs(targetProgress - midProgress) >=
      SCROLL_EXPAND_MOTION.SETTLE_EPSILON;

    const advanceTarget = (deltaPx: number) => {
      targetProgress = Math.max(
        0,
        Math.min(1, targetProgress + deltaPx / SCROLL_EXPAND_MOTION.TOTAL_SCROLL_DISTANCE_PX),
      );
      wakeLoop();
    };

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      let deltaPx = event.deltaY;
      if (event.deltaMode === 1) deltaPx *= 36;
      else if (event.deltaMode === 2) deltaPx *= stageHeight;
      advanceTarget(deltaPx * SCROLL_EXPAND_MOTION.WHEEL_GAIN);
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length > 0) touchStartY = event.touches[0].clientY;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (event.touches.length === 0) return;
      event.preventDefault();
      const currentY = event.touches[0].clientY;
      const deltaPx = (touchStartY - currentY) * SCROLL_EXPAND_MOTION.TOUCH_SCROLL_MULTIPLIER;
      touchStartY = currentY;
      advanceTarget(deltaPx);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const stepPx =
        SCROLL_EXPAND_MOTION.TOTAL_SCROLL_DISTANCE_PX * SCROLL_EXPAND_MOTION.KEY_STEP_PROGRESS;
      if (event.key === "ArrowDown" || event.key === "PageDown" || event.key === " ") {
        event.preventDefault();
        advanceTarget(stepPx);
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        advanceTarget(-stepPx);
      } else if (event.key === "Home") {
        event.preventDefault();
        targetProgress = 0;
        wakeLoop();
      } else if (event.key === "End") {
        event.preventDefault();
        targetProgress = 1;
        wakeLoop();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) stopLoop();
      else if (hasPendingMotion()) wakeLoop();
    };

    root.addEventListener("wheel", handleWheel, { passive: false });
    root.addEventListener("touchstart", handleTouchStart, { passive: true });
    root.addEventListener("touchmove", handleTouchMove, { passive: false });
    root.addEventListener("keydown", handleKeyDown);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const nextVisible = entries[0]?.isIntersecting ?? true;
          if (nextVisible !== isVisible) {
            isVisible = nextVisible;
            if (!isVisible) stopLoop();
            else if (hasPendingMotion()) wakeLoop();
          }
        },
        { threshold: 0.01 },
      );
      intersectionObserver.observe(root);
    }

    const resizeObserver = new ResizeObserver(() => {
      stageWidth = Math.max(1, root.clientWidth);
      stageHeight = Math.max(1, root.clientHeight);
      syncSvgViewport();
      applyFrame(currentProgress, true, true);
    });
    resizeObserver.observe(root);

    return () => {
      redrawRef.current = null;
      cancelIntroGate?.();
      stopLoop();
      root.removeEventListener("wheel", handleWheel);
      root.removeEventListener("touchstart", handleTouchStart);
      root.removeEventListener("touchmove", handleTouchMove);
      root.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      intersectionObserver?.disconnect();
      resizeObserver.disconnect();
      introCtx.revert();
    };
  }, [
    rootRef,
    introSectionRef,
    introBlockRef,
    introWordRefs,
    variantSelectorRef,
    scrollPromptRef,
    stageMosaicRef,
    heroImgRef,
    matteSvgRef,
    matteRects,
    archPathRef,
    closingVeilRef,
    closingWordRefs,
    variantRef,
    panelGapRef,
    heroSpanRef,
    parallaxDepthRef,
    redrawRef,
    onLifecycleChange,
  ]);
}
