"use client";

import { RefObject, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

import { POLYPTYCH_MOTION } from "./config";

import styles from "./styles.module.css";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

type LifecycleState = "idle" | "discovery" | "buildUp" | "peak" | "recovery";

export interface UsePolyptychScrollParams {
  rootRef: RefObject<HTMLDivElement | null>;
  scrollViewportRef: RefObject<HTMLDivElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  introSectionRef: RefObject<HTMLElement | null>;
  dialogueTextRef: RefObject<HTMLDivElement | null>;
  stageMosaicRef: RefObject<HTMLElement | null>;
  rowMidRef: RefObject<HTMLDivElement | null>;
  itemHeroRef: RefObject<HTMLDivElement | null>;
  heroImgRef: RefObject<HTMLImageElement | null>;
  itemMidLeftRef: RefObject<HTMLDivElement | null>;
  itemMidRightRef: RefObject<HTMLDivElement | null>;
  midLeftImgRef: RefObject<HTMLImageElement | null>;
  midRightImgRef: RefObject<HTMLImageElement | null>;
  rowTopRef: RefObject<HTMLDivElement | null>;
  rowBotRef: RefObject<HTMLDivElement | null>;
  section2OutroRef: RefObject<HTMLDivElement | null>;
  onLifecycleChange?: (state: LifecycleState) => void;
}

export function usePolyptychScroll({
  rootRef,
  scrollViewportRef,
  contentRef,
  introSectionRef,
  dialogueTextRef,
  stageMosaicRef,
  rowMidRef,
  itemHeroRef,
  heroImgRef,
  itemMidLeftRef,
  itemMidRightRef,
  midLeftImgRef,
  midRightImgRef,
  rowTopRef,
  rowBotRef,
  section2OutroRef,
  onLifecycleChange,
}: UsePolyptychScrollParams) {
  useEffect(() => {
    const root = rootRef.current;
    const scroller = scrollViewportRef.current;
    const content = contentRef.current;
    if (typeof window === "undefined" || !root || !scroller || !content) return;

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    onLifecycleChange?.("discovery");

    // Reduced motion: skip smooth-scroll ticker and reveal settled layout immediately
    if (prefersReducedMotion) {
      const ctx = gsap.context(() => {
        gsap.set(root.querySelectorAll(`.${styles.segmentTop}, .${styles.segmentBot}`), {
          scaleY: 1,
        });
        gsap.set(root.querySelectorAll(`.${styles.stripBg}`), { scaleX: 1 });
        gsap.set(root.querySelectorAll(`.${styles.lineText}`), {
          opacity: 1,
          y: 0,
          color: POLYPTYCH_MOTION.TEXT_INK_COLOR,
        });
        if (itemHeroRef.current) {
          gsap.set(itemHeroRef.current, {
            width: POLYPTYCH_MOTION.HERO_COMPRESSED_WIDTH,
            borderRadius: "5px",
          });
        }
        if (rowMidRef.current) {
          gsap.set(rowMidRef.current, { height: POLYPTYCH_MOTION.ROW_MID_COMPRESSED_HEIGHT });
        }
        if (itemMidLeftRef.current && itemMidRightRef.current) {
          gsap.set([itemMidLeftRef.current, itemMidRightRef.current], {
            width: POLYPTYCH_MOTION.SIDE_EXPANDED_WIDTH,
          });
        }
        if (section2OutroRef.current) {
          gsap.set(section2OutroRef.current, { opacity: 1 });
        }
      }, root);

      onLifecycleChange?.("idle");
      return () => ctx.revert();
    }

    const lenis = new Lenis({
      wrapper: scroller,
      content,
      lerp: POLYPTYCH_MOTION.LENIS_LERP,
      wheelMultiplier: POLYPTYCH_MOTION.LENIS_WHEEL_MULTIPLIER,
      smoothWheel: true,
      touchMultiplier: POLYPTYCH_MOTION.LENIS_TOUCH_MULTIPLIER,
      autoRaf: false,
    });

    lenis.scrollTo(0, { immediate: true, force: true });
    lenis.on("scroll", ScrollTrigger.update);

    let isVisible = true;
    let isTickerActive = false;

    const updateTicker = (time: number) => {
      if (!isVisible || document.hidden) return;
      lenis.raf(time * 1000);
    };

    const startTicker = () => {
      if (isTickerActive || !isVisible || document.hidden) return;
      gsap.ticker.add(updateTicker);
      isTickerActive = true;
    };

    const stopTicker = () => {
      if (!isTickerActive) return;
      gsap.ticker.remove(updateTicker);
      isTickerActive = false;
    };

    startTicker();

    const handleVisibilityChange = () => {
      if (document.hidden) stopTicker();
      else startTicker();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const nextVisible = entries[0]?.isIntersecting ?? true;
          if (nextVisible !== isVisible) {
            isVisible = nextVisible;
            if (isVisible) startTicker();
            else stopTicker();
          }
        },
        { threshold: 0 },
      );
      intersectionObserver.observe(root);
    }

    const resizeObserver = new ResizeObserver(() => {
      lenis.resize();
      ScrollTrigger.refresh();
    });
    resizeObserver.observe(root);

    let cancelIntroGate: (() => void) | null = null;

    const ctx = gsap.context(() => {
      const tops = root.querySelectorAll<HTMLElement>(`.${styles.segmentTop}`);
      const bots = root.querySelectorAll<HTMLElement>(`.${styles.segmentBot}`);
      const lineTexts = root.querySelectorAll<HTMLElement>(`.${styles.lineText}`);
      const stripBgs = root.querySelectorAll<HTMLElement>(`.${styles.stripBg}`);

      // Section 1: Vertical reticle convergence + placard reveal (gated on fonts + 2 settle frames)
      if (tops.length >= 5 && bots.length >= 5) {
        const introTimeline = gsap.timeline({
          delay: POLYPTYCH_MOTION.INTRO_DELAY,
          paused: true,
        });

        introTimeline.to(
          [tops[0], bots[0], tops[4], bots[4]],
          { scaleY: 1, duration: POLYPTYCH_MOTION.RETICLE_DURATION, ease: "power3.out" },
          0,
        );
        introTimeline.to(
          [tops[1], bots[1], tops[3], bots[3]],
          { scaleY: 1, duration: POLYPTYCH_MOTION.RETICLE_DURATION, ease: "power3.out" },
          0.12,
        );
        introTimeline.to(
          [tops[2], bots[2]],
          { scaleY: 1, duration: POLYPTYCH_MOTION.RETICLE_DURATION, ease: "power3.out" },
          0.24,
        );

        introTimeline.fromTo(
          lineTexts,
          { opacity: 0, y: 7, color: POLYPTYCH_MOTION.TEXT_LIGHT_COLOR },
          {
            opacity: 1,
            y: 0,
            color: POLYPTYCH_MOTION.TEXT_LIGHT_COLOR,
            stagger: POLYPTYCH_MOTION.TEXT_STAGGER,
            duration: POLYPTYCH_MOTION.TEXT_DURATION,
            ease: "power2.out",
          },
          0.18,
        );

        introTimeline.to(
          stripBgs,
          {
            scaleX: 1,
            stagger: POLYPTYCH_MOTION.TEXT_STAGGER,
            duration: POLYPTYCH_MOTION.STRIP_DURATION,
            ease: "power3.out",
          },
          0.55,
        );

        introTimeline.to(
          lineTexts,
          {
            color: POLYPTYCH_MOTION.TEXT_INK_COLOR,
            stagger: POLYPTYCH_MOTION.TEXT_STAGGER,
            duration: POLYPTYCH_MOTION.INK_SOAK_DURATION,
            ease: "power2.inOut",
          },
          "<+=0.1",
        );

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
            timeoutId = setTimeout(resolve, 700);
          }),
        ]).then(() => {
          if (isCancelled) return;
          rafOuter = requestAnimationFrame(() => {
            if (isCancelled) return;
            rafInner = requestAnimationFrame(() => {
              if (!isCancelled) {
                introTimeline.play();
              }
            });
          });
        });

        cancelIntroGate = () => {
          isCancelled = true;
          if (timeoutId !== null) clearTimeout(timeoutId);
          if (rafOuter) cancelAnimationFrame(rafOuter);
          if (rafInner) cancelAnimationFrame(rafInner);
        };
      }

      // Section 1: Intro dialogue drifts upward on scroll
      if (dialogueTextRef.current && introSectionRef.current) {
        gsap.to(dialogueTextRef.current, {
          opacity: 0.05,
          y: -80,
          ease: "none",
          scrollTrigger: {
            scroller,
            trigger: introSectionRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }

      // Section 2: Pinned matrix compression scrub
      if (stageMosaicRef.current) {
        const topImgs =
          rowTopRef.current?.querySelectorAll<HTMLImageElement>(`.${styles.parallaxImg}`) || [];
        const botImgs =
          rowBotRef.current?.querySelectorAll<HTMLImageElement>(`.${styles.parallaxImg}`) || [];

        const masterTimeline = gsap.timeline({
          scrollTrigger: {
            scroller,
            trigger: stageMosaicRef.current,
            start: "top top",
            end: POLYPTYCH_MOTION.SCRUB_SCROLL_END,
            pin: true,
            pinSpacing: true,
            scrub: true,
            onUpdate: (self) => {
              if (self.progress > 0.05 && self.progress < 0.95) {
                onLifecycleChange?.("buildUp");
              } else if (self.progress >= 0.95) {
                onLifecycleChange?.("peak");
              } else {
                onLifecycleChange?.("idle");
              }
            },
          },
        });

        const { COMPRESS_DURATION, COMPRESS_START } = POLYPTYCH_MOTION;

        if (itemHeroRef.current) {
          masterTimeline.to(
            itemHeroRef.current,
            {
              width: POLYPTYCH_MOTION.HERO_COMPRESSED_WIDTH,
              borderRadius: "5px",
              ease: "sine.inOut",
              duration: COMPRESS_DURATION,
            },
            COMPRESS_START,
          );
        }

        if (rowMidRef.current) {
          masterTimeline.to(
            rowMidRef.current,
            {
              height: POLYPTYCH_MOTION.ROW_MID_COMPRESSED_HEIGHT,
              ease: "sine.inOut",
              duration: COMPRESS_DURATION,
            },
            COMPRESS_START,
          );
        }

        if (itemMidLeftRef.current && itemMidRightRef.current) {
          masterTimeline.to(
            [itemMidLeftRef.current, itemMidRightRef.current],
            {
              width: POLYPTYCH_MOTION.SIDE_EXPANDED_WIDTH,
              ease: "sine.inOut",
              duration: COMPRESS_DURATION,
            },
            COMPRESS_START,
          );
        }

        // Opposing internal counter-parallax on photos during compression
        if (heroImgRef.current) {
          masterTimeline.fromTo(
            heroImgRef.current,
            { scale: 1.25, yPercent: -6 },
            { scale: 1.05, yPercent: 4, ease: "sine.inOut", duration: COMPRESS_DURATION },
            COMPRESS_START,
          );
        }
        if (topImgs.length > 0) {
          masterTimeline.fromTo(
            topImgs,
            { yPercent: 12, scale: 1.2 },
            { yPercent: -8, scale: 1.1, ease: "sine.inOut", duration: COMPRESS_DURATION },
            COMPRESS_START,
          );
        }
        if (botImgs.length > 0) {
          masterTimeline.fromTo(
            botImgs,
            { yPercent: -12, scale: 1.2 },
            { yPercent: 8, scale: 1.1, ease: "sine.inOut", duration: COMPRESS_DURATION },
            COMPRESS_START,
          );
        }
        if (midLeftImgRef.current) {
          masterTimeline.fromTo(
            midLeftImgRef.current,
            { xPercent: 8, scale: 1.25 },
            { xPercent: -6, scale: 1.15, ease: "sine.inOut", duration: COMPRESS_DURATION },
            COMPRESS_START,
          );
        }
        if (midRightImgRef.current) {
          masterTimeline.fromTo(
            midRightImgRef.current,
            { xPercent: -8, scale: 1.25 },
            { xPercent: 6, scale: 1.15, ease: "sine.inOut", duration: COMPRESS_DURATION },
            COMPRESS_START,
          );
        }

        if (section2OutroRef.current) {
          masterTimeline.to(
            section2OutroRef.current,
            {
              opacity: 1,
              ease: "sine.out",
              duration: POLYPTYCH_MOTION.OUTRO_FADE_DURATION,
            },
            POLYPTYCH_MOTION.OUTRO_FADE_START,
          );
        }
      }

      ScrollTrigger.refresh();
    }, root);

    return () => {
      cancelIntroGate?.();
      stopTicker();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      intersectionObserver?.disconnect();
      resizeObserver.disconnect();
      lenis.destroy();
      ctx.revert();
    };
  }, [
    rootRef,
    scrollViewportRef,
    contentRef,
    introSectionRef,
    dialogueTextRef,
    stageMosaicRef,
    rowMidRef,
    itemHeroRef,
    heroImgRef,
    itemMidLeftRef,
    itemMidRightRef,
    midLeftImgRef,
    midRightImgRef,
    rowTopRef,
    rowBotRef,
    section2OutroRef,
    onLifecycleChange,
  ]);
}
