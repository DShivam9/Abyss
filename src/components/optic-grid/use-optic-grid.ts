"use client";

import { useEffect, useRef, useState, useCallback, RefObject, MutableRefObject } from "react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { CustomEase } from "gsap/CustomEase";
import { OpticGridFx } from "./types";
import { FX_PROFILES, NEUTRAL_FILTER } from "./constants";
import styles from "./styles.module.css";

if (typeof window !== "undefined") {
  gsap.registerPlugin(Flip, CustomEase);
}

type LifecycleState = "idle" | "discovery" | "buildUp" | "peak" | "recovery";

const DEFAULT_INFLIGHT_FILTER =
  "contrast(1) grayscale(0) brightness(1.02) invert(0) sepia(0) hue-rotate(0deg) blur(0.5px)";
const INTRO_START_FILTER = "contrast(1) grayscale(0) brightness(1.04) blur(6px)";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export interface UseOpticGridParams {
  fx: OpticGridFx;
  rootRef: RefObject<HTMLDivElement | null>;
  topBarRef: RefObject<HTMLElement | null>;
  gridRef: RefObject<HTMLDivElement | null>;
  imgRefs: MutableRefObject<(HTMLImageElement | null)[]>;
  onLifecycleChange?: (state: LifecycleState) => void;
}

export function useOpticGrid({
  fx,
  rootRef,
  topBarRef,
  gridRef,
  imgRefs,
  onLifecycleChange,
}: UseOpticGridParams) {
  const [isIntroRunning, setIsIntroRunning] = useState(true);
  const gsapContextRef = useRef<gsap.Context | null>(null);
  const introTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const fxRef = useRef<OpticGridFx>(fx);
  fxRef.current = fx;

  // Captures layout state, mutates DOM synchronously, and runs GSAP Flip + optical filters
  const applyTransition = useCallback(
    (changeFn: () => void, isStagger: boolean) => {
      if (introTimelineRef.current && introTimelineRef.current.isActive()) {
        introTimelineRef.current.progress(1);
      }

      const grid = gridRef.current;
      if (!grid) {
        changeFn();
        return;
      }

      if (prefersReducedMotion()) {
        changeFn();
        return;
      }

      const imgs = Array.from(grid.querySelectorAll<HTMLImageElement>(`.${styles.latticeImg}`));
      if (imgs.length === 0) {
        changeFn();
        return;
      }

      const state = Flip.getState(imgs);
      changeFn();

      const staggerConfig = isStagger
        ? { amount: 0.22, from: "center" as const, grid: "auto" as const, ease: "power1.inOut" }
        : { amount: 0.14, from: "center" as const, grid: "auto" as const, ease: "power1.inOut" };

      const runAnimations = () => {
        gsap.killTweensOf(imgs, "filter");
        const profile = FX_PROFILES[fxRef.current];

        if (profile) {
          gsap
            .timeline({ overwrite: "auto" })
            .fromTo(
              imgs,
              { filter: NEUTRAL_FILTER },
              {
                filter: profile.mid,
                duration: profile.durMid,
                ease: "sine.out",
                stagger: staggerConfig,
              },
            )
            .to(imgs, {
              filter: NEUTRAL_FILTER,
              duration: profile.durEnd,
              ease: "sine.inOut",
              stagger: staggerConfig,
            });
        } else {
          gsap
            .timeline({ overwrite: "auto" })
            .fromTo(
              imgs,
              { filter: NEUTRAL_FILTER },
              {
                filter: DEFAULT_INFLIGHT_FILTER,
                duration: 0.5,
                ease: "sine.out",
                stagger: staggerConfig,
              },
            )
            .to(imgs, {
              filter: NEUTRAL_FILTER,
              duration: 0.7,
              ease: "sine.inOut",
              stagger: staggerConfig,
            });
        }

        // Parabolic Z-depth separation (+6px foreground / -6px background) during morph
        gsap.killTweensOf(imgs, "z");
        const fgImgs = imgs.filter((_, idx) => idx % 2 === 0);
        const bgImgs = imgs.filter((_, idx) => idx % 2 !== 0);

        gsap
          .timeline({ overwrite: "auto" })
          .to(fgImgs, { z: 6, duration: 0.5, ease: "sine.out", stagger: staggerConfig }, 0)
          .to(fgImgs, { z: 0, duration: 0.7, ease: "sine.inOut", stagger: staggerConfig }, 0.5);

        gsap
          .timeline({ overwrite: "auto" })
          .to(bgImgs, { z: -6, duration: 0.5, ease: "sine.out", stagger: staggerConfig }, 0)
          .to(bgImgs, { z: 0, duration: 0.7, ease: "sine.inOut", stagger: staggerConfig }, 0.5);

        Flip.from(state, {
          duration: 1.2,
          ease: "liquidSilk",
          stagger: staggerConfig,
          absolute: true,
          overwrite: "auto",
          onComplete: () => {
            gsap.set(imgs, { clearProps: "transform,scale,scaleX,scaleY,width,height" });
          },
        });
      };

      if (gsapContextRef.current) {
        gsapContextRef.current.add(runAnimations);
      } else {
        runAnimations();
      }
    },
    [gridRef],
  );

  // Scoped GSAP context + radial entrance ripple
  useEffect(() => {
    if (typeof window === "undefined" || !rootRef.current) return;

    onLifecycleChange?.("discovery");

    CustomEase.create("liquidSilk", "0.68, 0, 0.25, 1");
    CustomEase.create("ultraSilky", "0.16, 1, 0.28, 1");

    const imgs = imgRefs.current.filter(Boolean) as HTMLImageElement[];
    if (imgs.length === 0) return;

    if (prefersReducedMotion()) {
      setIsIntroRunning(false);
      onLifecycleChange?.("idle");
      const emptyCtx = gsap.context(() => {}, rootRef);
      gsapContextRef.current = emptyCtx;
      return () => {
        emptyCtx.revert();
        gsapContextRef.current = null;
      };
    }

    const context = gsap.context(() => {
      if (topBarRef.current) {
        gsap.set(topBarRef.current, { opacity: 0, y: -18 });
      }

      const introTimeline = gsap.timeline({
        delay: 0.04,
        onComplete: () => {
          setIsIntroRunning(false);
          gsap.set(imgs, { clearProps: "y,z,rotateX,rotateY,scale,filter,opacity" });
          if (topBarRef.current) {
            gsap.set(topBarRef.current, { clearProps: "y,opacity" });
          }
          onLifecycleChange?.("idle");
        },
      });
      introTimelineRef.current = introTimeline;

      // Sort items radially outward from center (col 4.5, row 1.0)
      const sortedIndices = Array.from({ length: imgs.length }, (_, idx) => {
        const row = Math.floor(idx / 10);
        const col = idx % 10;
        const dx = (col - 4.5) / 4.5;
        const dy = (row - 1.0) / 1.0;
        const dist = Math.sqrt(dx * dx * 0.75 + dy * dy * 0.55);
        return { index: idx, dist };
      }).sort((a, b) => a.dist - b.dist);

      sortedIndices.forEach((item, seqIdx) => {
        const img = imgs[item.index];
        if (!img) return;

        gsap.set(img, {
          opacity: 0,
          y: 40,
          z: -60,
          scale: 0.94,
          filter: INTRO_START_FILTER,
        });

        introTimeline.to(
          img,
          {
            y: 0,
            z: 0,
            scale: 1,
            opacity: 1,
            filter: NEUTRAL_FILTER,
            duration: 0.9,
            ease: "ultraSilky",
          },
          0.04 + seqIdx * 0.036,
        );
      });

      if (topBarRef.current) {
        introTimeline.to(
          topBarRef.current,
          { y: 0, opacity: 1, duration: 1.1, ease: "ultraSilky" },
          0.2,
        );
      }
    }, rootRef);

    gsapContextRef.current = context;

    return () => {
      introTimelineRef.current = null;
      context.revert();
      gsapContextRef.current = null;
    };
  }, [rootRef, topBarRef, imgRefs, onLifecycleChange]);

  return { isIntroRunning, applyTransition };
}
