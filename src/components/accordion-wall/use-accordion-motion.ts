import React, {
  MutableRefObject,
  RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import gsap from "gsap";

import { ACCORDION_MOTION, AccordionWallItem, DEFAULT_SPEED } from "./config";

type LifecycleState = "idle" | "discovery" | "buildUp" | "peak" | "recovery";

export interface UseAccordionMotionParams {
  activeItems: AccordionWallItem[];
  speed: number;
  containerRef: RefObject<HTMLDivElement | null>;
  ambientEchoRef: RefObject<HTMLDivElement | null>;
  centerCueRef: RefObject<HTMLDivElement | null>;
  pillarWrapsRef: MutableRefObject<(HTMLDivElement | null)[]>;
  imgWrapsRef: MutableRefObject<(HTMLDivElement | null)[]>;
  imgsRef: MutableRefObject<(HTMLImageElement | null)[]>;
  titlesRef: MutableRefObject<(HTMLHeadingElement | null)[]>;
  onExpand?: (index: number | null) => void;
  onLifecycleChange?: (state: LifecycleState) => void;
}

interface PillarVisualTarget {
  flexGrow: number;
  opacity: number;
  height: string;
  boxShadow: string;
  imageScale: number;
  titleOpacity: number;
  titleY: number;
  titleDelay?: number;
  duration: number;
  titleDuration: number;
  ease: string;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export function useAccordionMotion({
  activeItems,
  speed,
  containerRef,
  ambientEchoRef,
  centerCueRef,
  pillarWrapsRef,
  imgWrapsRef,
  imgsRef,
  titlesRef,
  onExpand,
  onLifecycleChange,
}: UseAccordionMotionParams) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedIndexRef = useRef<number | null>(null);
  selectedIndexRef.current = selectedIndex;

  const speedScaleRef = useRef(speed / DEFAULT_SPEED);
  speedScaleRef.current = Math.max(speed, 0.1) / DEFAULT_SPEED;

  const gsapContextRef = useRef<gsap.Context | null>(null);

  const triggerLifecycle = useCallback(
    (state: LifecycleState) => {
      onLifecycleChange?.(state);
    },
    [onLifecycleChange],
  );

  const scaleDuration = useCallback((baseSeconds: number) => {
    if (prefersReducedMotion()) return 0.01;
    return baseSeconds * speedScaleRef.current;
  }, []);

  const runInContext = useCallback((callback: () => void) => {
    if (gsapContextRef.current) {
      gsapContextRef.current.add(callback);
    } else {
      callback();
    }
  }, []);

  const tweenPillar = useCallback(
    (index: number, target: PillarVisualTarget) => {
      const pillarEl = pillarWrapsRef.current[index];
      if (!pillarEl) return;

      const cardWrapEl = imgWrapsRef.current[index];
      const imageEl = imgsRef.current[index];
      const titleEl = titlesRef.current[index];
      const duration = scaleDuration(target.duration);

      gsap.to(pillarEl, {
        flexGrow: target.flexGrow,
        opacity: target.opacity,
        duration,
        ease: target.ease,
        overwrite: "auto",
      });

      if (cardWrapEl) {
        gsap.to(cardWrapEl, {
          height: target.height,
          boxShadow: target.boxShadow,
          duration,
          ease: target.ease,
          overwrite: "auto",
        });
      }

      if (imageEl) {
        gsap.to(imageEl, {
          scale: target.imageScale,
          duration,
          ease: target.ease,
          overwrite: "auto",
        });
      }

      if (titleEl) {
        gsap.to(titleEl, {
          opacity: target.titleOpacity,
          y: target.titleY,
          duration: scaleDuration(target.titleDuration),
          delay: prefersReducedMotion() ? 0 : (target.titleDelay ?? 0),
          ease: ACCORDION_MOTION.EASE_SECONDARY,
          overwrite: "auto",
        });
      }
    },
    [pillarWrapsRef, imgWrapsRef, imgsRef, titlesRef, scaleDuration],
  );

  // Scoped GSAP context + entrance reveal
  useEffect(() => {
    const context = gsap.context(() => {
      triggerLifecycle("discovery");
      const validWraps = imgWrapsRef.current.filter(Boolean);
      if (validWraps.length === 0) return;

      if (prefersReducedMotion()) {
        gsap.set(validWraps, { clipPath: "inset(0% 0 0 0)" });
        triggerLifecycle("idle");
        return;
      }

      gsap.to(validWraps, {
        clipPath: "inset(0% 0 0 0)",
        delay: ACCORDION_MOTION.ENTRANCE_DELAY,
        duration: scaleDuration(ACCORDION_MOTION.ENTRANCE_DURATION),
        stagger: ACCORDION_MOTION.ENTRANCE_STAGGER,
        ease: ACCORDION_MOTION.EASE_ENTRANCE,
        onComplete: () => triggerLifecycle("idle"),
      });
    }, containerRef);

    gsapContextRef.current = context;
    return () => {
      context.revert();
      gsapContextRef.current = null;
    };
  }, [containerRef, imgWrapsRef, triggerLifecycle, scaleDuration]);

  // Apply visual state transitions (selected vs hover vs baseline)
  const applyVisualState = useCallback(
    (targetIndex: number | null) => {
      runInContext(() => {
        const selected = selectedIndexRef.current;

        if (targetIndex === null && selected === null) {
          if (ambientEchoRef.current) {
            gsap.to(ambientEchoRef.current, {
              opacity: 0,
              duration: scaleDuration(0.8),
              ease: ACCORDION_MOTION.EASE_SECONDARY,
              overwrite: "auto",
            });
          }
          if (centerCueRef.current) {
            gsap.to(centerCueRef.current, {
              opacity: 1,
              duration: scaleDuration(0.5),
              ease: ACCORDION_MOTION.EASE_SECONDARY,
              overwrite: "auto",
            });
          }

          pillarWrapsRef.current.forEach((pillarEl, idx) => {
            if (!pillarEl) return;
            pillarEl.classList.remove("is-active", "is-hovered");
            tweenPillar(idx, {
              flexGrow: ACCORDION_MOTION.IDLE_FLEX,
              opacity: 1,
              height: ACCORDION_MOTION.IDLE_HEIGHT,
              boxShadow: ACCORDION_MOTION.SHADOW_IDLE,
              imageScale: ACCORDION_MOTION.IDLE_SCALE,
              titleOpacity: 0,
              titleY: 4,
              duration: 0.6,
              titleDuration: 0.35,
              ease: ACCORDION_MOTION.EASE_PRIMARY,
            });
          });
          return;
        }

        const heroIndex = selected !== null ? selected : targetIndex;
        const isHeroPermanent = selected !== null;
        if (heroIndex === null || !activeItems[heroIndex]) return;

        const heroItem = activeItems[heroIndex];

        if (ambientEchoRef.current && heroItem.moodColor) {
          gsap.to(ambientEchoRef.current, {
            backgroundColor: heroItem.moodColor,
            opacity: isHeroPermanent ? 0.92 : 0.45,
            duration: scaleDuration(0.8),
            ease: ACCORDION_MOTION.EASE_SECONDARY,
            overwrite: "auto",
          });
        }

        if (centerCueRef.current) {
          gsap.to(centerCueRef.current, {
            opacity: isHeroPermanent ? 0 : 0.4,
            duration: scaleDuration(0.4),
            ease: ACCORDION_MOTION.EASE_SECONDARY,
            overwrite: "auto",
          });
        }

        pillarWrapsRef.current.forEach((pillarEl, idx) => {
          if (!pillarEl) return;

          if (idx === heroIndex) {
            pillarEl.classList.add("is-active");
            pillarEl.classList.remove("is-hovered");

            tweenPillar(
              idx,
              isHeroPermanent
                ? {
                    flexGrow: ACCORDION_MOTION.EXPANDED_FLEX,
                    opacity: 1,
                    height: ACCORDION_MOTION.EXPANDED_HEIGHT,
                    boxShadow: ACCORDION_MOTION.SHADOW_EXPANDED,
                    imageScale: ACCORDION_MOTION.EXPANDED_SCALE,
                    titleOpacity: 1,
                    titleY: 0,
                    titleDelay: 0.1,
                    duration: 0.85,
                    titleDuration: 0.5,
                    ease: ACCORDION_MOTION.EASE_PRIMARY,
                  }
                : {
                    flexGrow: ACCORDION_MOTION.HOVER_FLEX,
                    opacity: 1,
                    height: ACCORDION_MOTION.HOVER_HEIGHT,
                    boxShadow: ACCORDION_MOTION.SHADOW_HOVER,
                    imageScale: ACCORDION_MOTION.HOVER_SCALE,
                    titleOpacity: 0.85,
                    titleY: 0,
                    duration: 0.45,
                    titleDuration: 0.35,
                    ease: ACCORDION_MOTION.EASE_SECONDARY,
                  },
            );
          } else {
            pillarEl.classList.remove("is-active", "is-hovered");
            tweenPillar(idx, {
              flexGrow: isHeroPermanent
                ? ACCORDION_MOTION.SIBLING_EXPANDED_FLEX
                : ACCORDION_MOTION.SIBLING_HOVER_FLEX,
              opacity: isHeroPermanent ? 0.45 : 0.9,
              height: ACCORDION_MOTION.IDLE_HEIGHT,
              boxShadow: ACCORDION_MOTION.SHADOW_IDLE,
              imageScale: ACCORDION_MOTION.IDLE_SCALE,
              titleOpacity: 0,
              titleY: 4,
              duration: 0.65,
              titleDuration: 0.3,
              ease: ACCORDION_MOTION.EASE_SECONDARY,
            });
          }
        });
      });
    },
    [
      activeItems,
      ambientEchoRef,
      centerCueRef,
      pillarWrapsRef,
      runInContext,
      scaleDuration,
      tweenPillar,
    ],
  );

  const dismissSelection = useCallback(() => {
    if (selectedIndexRef.current === null) return;
    setSelectedIndex(null);
    selectedIndexRef.current = null;
    onExpand?.(null);
    triggerLifecycle("idle");
    applyVisualState(null);
  }, [onExpand, triggerLifecycle, applyVisualState]);

  const handlePillarMouseEnter = useCallback(
    (idx: number) => {
      if (selectedIndexRef.current !== null) {
        if (selectedIndexRef.current === idx) return;
        runInContext(() => {
          const pillarEl = pillarWrapsRef.current[idx];
          const cardWrapEl = imgWrapsRef.current[idx];
          const titleEl = titlesRef.current[idx];
          if (pillarEl) {
            gsap.to(pillarEl, { opacity: 0.75, duration: scaleDuration(0.3), overwrite: "auto" });
          }
          if (cardWrapEl) {
            gsap.to(cardWrapEl, {
              height: ACCORDION_MOTION.SIBLING_PEEK_HEIGHT,
              duration: scaleDuration(0.35),
              ease: ACCORDION_MOTION.EASE_SECONDARY,
              overwrite: "auto",
            });
          }
          if (titleEl) {
            gsap.to(titleEl, {
              opacity: 0.5,
              y: 0,
              duration: scaleDuration(0.25),
              overwrite: "auto",
            });
          }
        });
        return;
      }
      applyVisualState(idx);
    },
    [applyVisualState, pillarWrapsRef, imgWrapsRef, titlesRef, runInContext, scaleDuration],
  );

  const handlePillarMouseLeave = useCallback(
    (idx: number) => {
      if (selectedIndexRef.current !== null) {
        if (selectedIndexRef.current === idx) return;
        runInContext(() => {
          const pillarEl = pillarWrapsRef.current[idx];
          const cardWrapEl = imgWrapsRef.current[idx];
          const titleEl = titlesRef.current[idx];
          if (pillarEl) {
            gsap.to(pillarEl, { opacity: 0.45, duration: scaleDuration(0.3), overwrite: "auto" });
          }
          if (cardWrapEl) {
            gsap.to(cardWrapEl, {
              height: ACCORDION_MOTION.IDLE_HEIGHT,
              duration: scaleDuration(0.35),
              ease: ACCORDION_MOTION.EASE_SECONDARY,
              overwrite: "auto",
            });
          }
          if (titleEl) {
            gsap.to(titleEl, {
              opacity: 0,
              y: 4,
              duration: scaleDuration(0.25),
              overwrite: "auto",
            });
          }
        });
        return;
      }
      applyVisualState(null);
    },
    [applyVisualState, pillarWrapsRef, imgWrapsRef, titlesRef, runInContext, scaleDuration],
  );

  const handlePillarClick = useCallback(
    (idx: number, e: React.MouseEvent) => {
      e.stopPropagation();
      if (selectedIndexRef.current === idx) {
        dismissSelection();
      } else {
        setSelectedIndex(idx);
        selectedIndexRef.current = idx;
        onExpand?.(idx);
        triggerLifecycle("peak");
        applyVisualState(idx);
      }
    },
    [dismissSelection, onExpand, triggerLifecycle, applyVisualState],
  );

  // Only listen for Escape while a pillar is expanded (zero idle global listener)
  useEffect(() => {
    if (selectedIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        dismissSelection();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIndex, dismissSelection]);

  return {
    selectedIndex,
    handlePillarMouseEnter,
    handlePillarMouseLeave,
    handlePillarClick,
    handleContainerClick: dismissSelection,
  };
}
