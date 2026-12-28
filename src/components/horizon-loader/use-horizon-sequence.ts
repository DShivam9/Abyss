import { useCallback, useEffect, useRef, type MutableRefObject, type RefObject } from "react";
import gsap from "gsap";

import {
  HORIZON_MILESTONES,
  LOOM_PEEL_SECONDS,
  LOOM_STAGGER_SECONDS,
  REPLAY_UI_FADE_MS,
  type HorizonLoaderVariant,
} from "./config";
import {
  buildArcCloseUpPath,
  buildArcCurtainPath,
  buildArcHorizonRimPath,
  buildVelvetLeftPath,
  buildVelvetRightPath,
  preloadImage,
} from "./horizon-helpers";

export interface HorizonRevealClassNames {
  counterLaneHidden: string;
  heroSectionVisible: string;
}

export interface UseHorizonSequenceParams {
  imageSrc: string;
  variant: HorizonLoaderVariant;
  progress?: number;
  duration: number;
  rollDuration: number;
  revealDuration: number;
  startDelay: number;
  onComplete?: () => void;
  classNames: HorizonRevealClassNames;
  rootRef: RefObject<HTMLDivElement | null>;
  curtainSvgRef: RefObject<SVGSVGElement | null>;
  arcLiningPathRef: RefObject<SVGPathElement | null>;
  silkPathRef: RefObject<SVGPathElement | null>;
  velvetLiningLeftPathRef: RefObject<SVGPathElement | null>;
  velvetLiningRightPathRef: RefObject<SVGPathElement | null>;
  velvetLeftPathRef: RefObject<SVGPathElement | null>;
  velvetRightPathRef: RefObject<SVGPathElement | null>;
  loomStageRef: RefObject<HTMLDivElement | null>;
  loomTopRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  loomBottomRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  phraseRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  heroImageRef: RefObject<HTMLImageElement | null>;
  counterLaneRef: RefObject<HTMLDivElement | null>;
  carriageTrackRef: RefObject<HTMLDivElement | null>;
  progressFillRef: RefObject<HTMLDivElement | null>;
  counterCarriageRef: RefObject<HTMLDivElement | null>;
  colHundredsRef: RefObject<HTMLDivElement | null>;
  trackHundredsRef: RefObject<HTMLDivElement | null>;
  trackTensRef: RefObject<HTMLDivElement | null>;
  trackOnesRef: RefObject<HTMLDivElement | null>;
  heroSectionRef: RefObject<HTMLElement | null>;
  heroTitleRef: RefObject<HTMLHeadingElement | null>;
  controlDockRef: RefObject<HTMLDivElement | null>;
}

const STRIP_STEP_PERCENT = 100 / 11;

export function useHorizonSequence({
  imageSrc,
  variant,
  progress,
  duration,
  rollDuration,
  revealDuration,
  startDelay,
  onComplete,
  classNames,
  rootRef,
  curtainSvgRef,
  arcLiningPathRef,
  silkPathRef,
  velvetLiningLeftPathRef,
  velvetLiningRightPathRef,
  velvetLeftPathRef,
  velvetRightPathRef,
  loomStageRef,
  loomTopRefs,
  loomBottomRefs,
  phraseRefs,
  heroImageRef,
  counterLaneRef,
  carriageTrackRef,
  progressFillRef,
  counterCarriageRef,
  colHundredsRef,
  trackHundredsRef,
  trackTensRef,
  trackOnesRef,
  heroSectionRef,
  heroTitleRef,
  controlDockRef,
}: UseHorizonSequenceParams) {
  const variantRef = useRef<HorizonLoaderVariant>(variant);
  variantRef.current = variant;
  const progressRef = useRef<number | undefined>(progress);
  progressRef.current = progress;
  const durationRef = useRef(duration);
  durationRef.current = duration;
  const rollDurationRef = useRef(rollDuration);
  rollDurationRef.current = rollDuration;
  const revealDurationRef = useRef(revealDuration);
  revealDurationRef.current = revealDuration;
  const startDelayRef = useRef(startDelay);
  startDelayRef.current = startDelay;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const classNamesRef = useRef(classNames);
  classNamesRef.current = classNames;

  const isIntersectingRef = useRef(true);
  const visibilityHandlerRef = useRef<(() => void) | null>(null);
  const timeoutIdsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const sequenceTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const revealTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const phraseTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const heroOverlayTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const counterTweensRef = useRef<gsap.core.Tween[]>([]);

  const arcStateRef = useRef({ edgeY: 108, curveY: 108, spread: 0, rimOpacity: 0 });
  const velvetStateRef = useRef({
    leftEdge: 50.5,
    leftCurve: 50.5,
    rightEdge: 49.5,
    rightCurve: 49.5,
    spread: 0.14,
    waistY: 50,
  });
  const velvetLiningStateRef = useRef({
    leftEdge: 50.5,
    leftCurve: 50.5,
    rightEdge: 49.5,
    rightCurve: 49.5,
    spread: 0.55,
    waistY: 50,
  });

  // Continuous virtual drum positions (mod 10 maps cleanly onto the 11-slot [0..9, 0] strip)
  const drumStateRef = useRef({ hundreds: 0, tens: 0, ones: 0 });
  const activePhraseIndexRef = useRef(-1);
  const lastValueRef = useRef(-1);
  const isRevealingRef = useRef(false);
  const isReplayingRef = useRef(false);
  const pendingVariantSwitchRef = useRef(false);

  // Cached horizontal geometry so travel is pure GPU translate3d with zero layout reads
  const trackWidthRef = useRef(0);
  const carriageWidthRef = useRef(0);
  const hundredsOffsetPxRef = useRef(0);

  const clearScheduledTimeouts = useCallback(() => {
    timeoutIdsRef.current.forEach(clearTimeout);
    timeoutIdsRef.current = [];
  }, []);

  const scheduleTimeout = useCallback((callback: () => void, delayMs: number) => {
    const id = setTimeout(callback, delayMs);
    timeoutIdsRef.current.push(id);
  }, []);

  const syncArcPath = useCallback(() => {
    const { edgeY, curveY, spread, rimOpacity } = arcStateRef.current;
    const pathEl = silkPathRef.current;
    if (pathEl) {
      pathEl.setAttribute("d", buildArcCurtainPath(edgeY, curveY, spread));
    }
    const rimEl = arcLiningPathRef.current;
    if (rimEl) {
      rimEl.setAttribute("d", buildArcHorizonRimPath(edgeY + 1.5, curveY + 1.5, spread));
      rimEl.setAttribute("opacity", rimOpacity.toFixed(3));
    }
  }, [arcLiningPathRef, silkPathRef]);

  const resetHeroOverlay = useCallback(
    (instantVisible = false) => {
      heroOverlayTimelineRef.current?.kill();
      heroOverlayTimelineRef.current = null;
      const words = heroTitleRef.current?.querySelectorAll("[data-hero-word]");
      if (words && words.length > 0) {
        gsap.set(words, {
          y: instantVisible ? 0 : 20,
          opacity: instantVisible ? 1 : 0,
          filter: instantVisible ? "blur(0px)" : "blur(4px)",
        });
      }
      if (controlDockRef.current) {
        gsap.set(controlDockRef.current, {
          xPercent: -50,
          y: instantVisible ? 0 : 12,
          opacity: instantVisible ? 1 : 0,
        });
      }
    },
    [controlDockRef, heroTitleRef],
  );

  const revealHeroOverlay = useCallback(() => {
    const heroSection = heroSectionRef.current;
    if (heroSection) heroSection.classList.add(classNamesRef.current.heroSectionVisible);

    heroOverlayTimelineRef.current?.kill();
    const tl = gsap.timeline();
    heroOverlayTimelineRef.current = tl;

    const words = heroTitleRef.current?.querySelectorAll("[data-hero-word]");
    if (words && words.length > 0) {
      tl.to(
        words,
        {
          y: 0,
          opacity: 1,
          filter: "blur(0px)",
          duration: 0.62,
          stagger: 0.045,
          ease: "power3.out",
        },
        0,
      );
    }

    if (controlDockRef.current) {
      tl.to(
        controlDockRef.current,
        {
          xPercent: -50,
          y: 0,
          opacity: 1,
          duration: 0.54,
          ease: "power3.out",
        },
        0.14,
      );
    }
  }, [controlDockRef, heroSectionRef, heroTitleRef]);

  const syncVelvetPaths = useCallback(() => {
    const { leftEdge, leftCurve, rightEdge, rightCurve, spread, waistY } = velvetStateRef.current;
    if (velvetLeftPathRef.current) {
      velvetLeftPathRef.current.setAttribute(
        "d",
        buildVelvetLeftPath(leftEdge, leftCurve, spread, waistY),
      );
    }
    if (velvetRightPathRef.current) {
      velvetRightPathRef.current.setAttribute(
        "d",
        buildVelvetRightPath(rightEdge, rightCurve, spread, waistY),
      );
    }

    const lining = velvetLiningStateRef.current;
    if (velvetLiningLeftPathRef.current) {
      velvetLiningLeftPathRef.current.setAttribute(
        "d",
        buildVelvetLeftPath(lining.leftEdge, lining.leftCurve, lining.spread, lining.waistY),
      );
    }
    if (velvetLiningRightPathRef.current) {
      velvetLiningRightPathRef.current.setAttribute(
        "d",
        buildVelvetRightPath(lining.rightEdge, lining.rightCurve, lining.spread, lining.waistY),
      );
    }
  }, [velvetLeftPathRef, velvetLiningLeftPathRef, velvetLiningRightPathRef, velvetRightPathRef]);

  const killCounterTweens = useCallback(() => {
    counterTweensRef.current.forEach((tw) => tw.kill());
    counterTweensRef.current = [];
  }, []);

  const syncPlaybackPause = useCallback(() => {
    const shouldPause = document.hidden || !isIntersectingRef.current;
    if (shouldPause) {
      sequenceTimelineRef.current?.pause();
      phraseTimelineRef.current?.pause();
      revealTimelineRef.current?.pause();
      heroOverlayTimelineRef.current?.pause();
      counterTweensRef.current.forEach((tw) => tw.pause());
    } else {
      sequenceTimelineRef.current?.resume();
      phraseTimelineRef.current?.resume();
      revealTimelineRef.current?.resume();
      heroOverlayTimelineRef.current?.resume();
      counterTweensRef.current.forEach((tw) => tw.resume());
    }
  }, []);

  const renderDrumTracks = useCallback(() => {
    const { hundreds, tens, ones } = drumStateRef.current;
    if (trackHundredsRef.current) {
      trackHundredsRef.current.style.transform = `translate3d(0, -${(hundreds * 50).toFixed(4)}%, 0)`;
    }
    if (trackTensRef.current) {
      const wrappedTens = ((tens % 10) + 10) % 10;
      trackTensRef.current.style.transform = `translate3d(0, -${(wrappedTens * STRIP_STEP_PERCENT).toFixed(4)}%, 0)`;
    }
    if (trackOnesRef.current) {
      const wrappedOnes = ((ones % 10) + 10) % 10;
      trackOnesRef.current.style.transform = `translate3d(0, -${(wrappedOnes * STRIP_STEP_PERCENT).toFixed(4)}%, 0)`;
    }
  }, [trackHundredsRef, trackOnesRef, trackTensRef]);

  const resetPhrases = useCallback(() => {
    phraseTimelineRef.current?.kill();
    phraseTimelineRef.current = null;
    activePhraseIndexRef.current = -1;
    phraseRefs.current.forEach((container) => {
      if (!container) return;
      const words = container.querySelectorAll("[data-word]");
      if (words.length > 0) {
        gsap.set(words, { y: 24, opacity: 0, filter: "blur(5px)" });
      }
    });
  }, [phraseRefs]);

  const showPhraseIndex = useCallback(
    (nextIndex: number) => {
      const clampedIdx = Math.max(0, Math.min(nextIndex, phraseRefs.current.length - 1));
      const prevIdx = activePhraseIndexRef.current;
      if (clampedIdx === prevIdx) return;

      activePhraseIndexRef.current = clampedIdx;
      phraseTimelineRef.current?.kill();
      const tl = gsap.timeline();
      phraseTimelineRef.current = tl;

      const prevEl = prevIdx >= 0 ? phraseRefs.current[prevIdx] : null;
      const nextEl = phraseRefs.current[clampedIdx];

      // Clear any orphaned intermediate phrase words if progress jumped rapidly
      phraseRefs.current.forEach((container, idx) => {
        if (!container || idx === prevIdx || idx === clampedIdx) return;
        const staleWords = container.querySelectorAll("[data-word]");
        if (staleWords.length > 0) gsap.set(staleWords, { opacity: 0, y: -16 });
      });

      if (prevEl) {
        const prevWords = prevEl.querySelectorAll("[data-word]");
        if (prevWords.length > 0) {
          tl.to(
            prevWords,
            {
              y: -16,
              opacity: 0,
              filter: "blur(3px)",
              duration: 0.34,
              stagger: 0.032,
              ease: "power2.in",
            },
            0,
          );
        }
      }

      if (nextEl) {
        const nextWords = nextEl.querySelectorAll("[data-word]");
        if (nextWords.length > 0) {
          gsap.set(nextWords, { y: 18, opacity: 0, filter: "blur(4px)" });
          tl.to(
            nextWords,
            {
              y: 0,
              opacity: 1,
              filter: "blur(0px)",
              duration: 0.56,
              stagger: 0.04,
              ease: "power3.out",
            },
            prevEl ? 0.42 : 0,
          );
        }
      }
    },
    [phraseRefs],
  );

  const showPhraseForPercent = useCallback(
    (percent: number) => {
      const idx =
        percent >= 100 ? 4 : percent >= 75 ? 3 : percent >= 50 ? 2 : percent >= 25 ? 1 : 0;
      showPhraseIndex(idx);
    },
    [showPhraseIndex],
  );

  const exitActivePhrase = useCallback(() => {
    const prevIdx = activePhraseIndexRef.current;
    if (prevIdx < 0) return;
    activePhraseIndexRef.current = -1;
    phraseTimelineRef.current?.kill();
    const el = phraseRefs.current[prevIdx];
    if (!el) return;
    const words = el.querySelectorAll("[data-word]");
    if (words.length === 0) return;
    phraseTimelineRef.current = gsap.timeline().to(words, {
      y: -22,
      opacity: 0,
      filter: "blur(4px)",
      duration: 0.44,
      stagger: 0.04,
      ease: "power2.in",
    });
  }, [phraseRefs]);

  // Configure exact closed dark stage for whichever variant is active
  const setStageClosedForVariant = useCallback(
    (activeVariant: HorizonLoaderVariant) => {
      revealTimelineRef.current?.kill();
      revealTimelineRef.current = null;

      const svg = curtainSvgRef.current;
      const arcLining = arcLiningPathRef.current;
      const silk = silkPathRef.current;
      const velvetLiningL = velvetLiningLeftPathRef.current;
      const velvetLiningR = velvetLiningRightPathRef.current;
      const velvetL = velvetLeftPathRef.current;
      const velvetR = velvetRightPathRef.current;
      const loomStage = loomStageRef.current;
      const topBlades = loomTopRefs.current.filter(Boolean);
      const bottomBlades = loomBottomRefs.current.filter(Boolean);

      const usesSvg = activeVariant !== "loom";
      if (svg) svg.style.display = usesSvg ? "block" : "none";
      if (arcLining) arcLining.style.display = activeVariant === "silk" ? "" : "none";
      if (silk) silk.style.display = activeVariant === "silk" ? "" : "none";
      if (velvetLiningL) velvetLiningL.style.display = activeVariant === "velvet" ? "" : "none";
      if (velvetLiningR) velvetLiningR.style.display = activeVariant === "velvet" ? "" : "none";
      if (velvetL) velvetL.style.display = activeVariant === "velvet" ? "" : "none";
      if (velvetR) velvetR.style.display = activeVariant === "velvet" ? "" : "none";
      if (loomStage) loomStage.style.display = activeVariant === "loom" ? "grid" : "none";

      if (activeVariant === "silk") {
        arcStateRef.current = { edgeY: 108, curveY: 108, spread: 0, rimOpacity: 0 };
        syncArcPath();
      } else if (activeVariant === "velvet") {
        velvetStateRef.current = {
          leftEdge: 50.5,
          leftCurve: 50.5,
          rightEdge: 49.5,
          rightCurve: 49.5,
          spread: 0.14,
          waistY: 50,
        };
        velvetLiningStateRef.current = {
          leftEdge: 50.5,
          leftCurve: 50.5,
          rightEdge: 49.5,
          rightCurve: 49.5,
          spread: 0.55,
          waistY: 50,
        };
        syncVelvetPaths();
      } else if (topBlades.length > 0 || bottomBlades.length > 0) {
        gsap.set([...topBlades, ...bottomBlades], { yPercent: 0, scaleX: 1.025 });
      }
    },
    [
      arcLiningPathRef,
      curtainSvgRef,
      loomBottomRefs,
      loomStageRef,
      loomTopRefs,
      silkPathRef,
      syncArcPath,
      syncVelvetPaths,
      velvetLeftPathRef,
      velvetLiningLeftPathRef,
      velvetLiningRightPathRef,
      velvetRightPathRef,
    ],
  );

  const setStageOpenImmediately = useCallback(() => {
    revealTimelineRef.current?.kill();
    revealTimelineRef.current = null;
    if (curtainSvgRef.current) curtainSvgRef.current.style.display = "none";
    if (loomStageRef.current) loomStageRef.current.style.display = "none";
  }, [curtainSvgRef, loomStageRef]);

  const syncTrackMetrics = useCallback(() => {
    const track = carriageTrackRef.current;
    const carriage = counterCarriageRef.current;
    const hundredsCol = colHundredsRef.current;
    if (!track || !carriage) return;

    trackWidthRef.current = track.clientWidth;
    carriageWidthRef.current = carriage.offsetWidth;
    hundredsOffsetPxRef.current = hundredsCol ? hundredsCol.offsetWidth : 0;
  }, [carriageTrackRef, colHundredsRef, counterCarriageRef]);

  const positionCarriage = useCallback(
    (clampedPercent: number, instant: boolean) => {
      const carriage = counterCarriageRef.current;
      if (!carriage) return;

      const ratio = clampedPercent / 100;
      const startX = -hundredsOffsetPxRef.current;
      const endX = Math.max(0, trackWidthRef.current - carriageWidthRef.current);
      const offsetX = startX + (endX - startX) * ratio;

      // Leading (front) tip of the travelling counter along the bottom rail
      const frontTipPx = offsetX + carriageWidthRef.current;
      const tipRatio =
        trackWidthRef.current > 0
          ? Math.min(Math.max(frontTipPx / trackWidthRef.current, 0), 1)
          : 0;
      const fillEl = progressFillRef.current;

      if (instant) {
        gsap.set(carriage, { x: offsetX });
        if (fillEl) gsap.set(fillEl, { scaleX: tipRatio });
        return;
      }

      const rollSec = rollDurationRef.current / 1000;
      const tw = gsap.to(carriage, {
        x: offsetX,
        duration: rollSec,
        ease: "power2.inOut",
        overwrite: "auto",
      });
      counterTweensRef.current.push(tw);

      if (fillEl) {
        const lineTw = gsap.to(fillEl, {
          scaleX: tipRatio,
          duration: rollSec,
          ease: "power2.inOut",
          overwrite: "auto",
        });
        counterTweensRef.current.push(lineTw);
      }
    },
    [counterCarriageRef, progressFillRef],
  );

  // Calm, natural odometer roll: tens moves +2/+3 digits, ones moves +5 digits (zero frantic spin)
  const setCounterValue = useCallback(
    (value: number, instant = false) => {
      const clamped = Math.round(Math.min(Math.max(value, 0), 100));
      if (!instant && clamped === lastValueRef.current) return;
      lastValueRef.current = clamped;

      const targetHundreds = clamped >= 100 ? 1 : 0;
      const targetTensDigit = clamped >= 100 ? 0 : Math.floor((clamped % 100) / 10);
      const targetOnesDigit = clamped >= 100 ? 0 : clamped % 10;

      if (instant) {
        killCounterTweens();
        drumStateRef.current = {
          hundreds: targetHundreds,
          tens: targetTensDigit,
          ones: targetOnesDigit,
        };
        renderDrumTracks();
        positionCarriage(clamped, true);
        return;
      }

      killCounterTweens();

      const curTensMod = ((drumStateRef.current.tens % 10) + 10) % 10;
      const tensForwardDelta = (targetTensDigit - curTensMod + 10) % 10;
      const nextTensPos = drumStateRef.current.tens + tensForwardDelta;

      const curOnesMod = ((drumStateRef.current.ones % 10) + 10) % 10;
      const onesForwardDelta = (targetOnesDigit - curOnesMod + 10) % 10;
      const nextOnesPos =
        drumStateRef.current.ones + (onesForwardDelta === 0 ? 5 : onesForwardDelta);

      const rollSec = rollDurationRef.current / 1000;

      positionCarriage(clamped, false);

      counterTweensRef.current.push(
        gsap.to(drumStateRef.current, {
          hundreds: targetHundreds,
          duration: rollSec,
          ease: "power2.inOut",
          onUpdate: renderDrumTracks,
        }),
        gsap.to(drumStateRef.current, {
          tens: nextTensPos,
          duration: rollSec,
          ease: "power2.inOut",
          onUpdate: renderDrumTracks,
        }),
        gsap.to(drumStateRef.current, {
          ones: nextOnesPos,
          duration: rollSec + 0.08,
          delay: 0.06,
          ease: "power2.inOut",
          onUpdate: renderDrumTracks,
        }),
      );
    },
    [killCounterTweens, positionCarriage, renderDrumTracks],
  );

  // Trigger the full-bleed hero reveal for the active 2D variant at 100
  const triggerReveal = useCallback(() => {
    if (isRevealingRef.current) return;
    isRevealingRef.current = true;

    const activeVariant = variantRef.current;
    const styles = classNamesRef.current;
    const counterLane = counterLaneRef.current;
    const heroImage = heroImageRef.current;
    const startAtSeconds = rollDurationRef.current / 1000 + 0.36;
    const speedScale = revealDurationRef.current / 1200;

    revealTimelineRef.current?.kill();

    if (activeVariant === "silk") {
      // Feathered bell-shouldered Arc + sunlit horizon band; hides SVG on settle for zero idle GPU cost
      const tl = gsap.timeline({
        onUpdate: syncArcPath,
        onComplete: () => {
          if (curtainSvgRef.current) curtainSvgRef.current.style.display = "none";
        },
      });
      revealTimelineRef.current = tl;

      tl.add(() => {
        exitActivePhrase();
        if (counterLane) counterLane.classList.add(styles.counterLaneHidden);
      }, startAtSeconds);

      // Phase 1: narrow center pinch forms softly at bottom center (300ms); warm horizon wakes
      tl.to(
        arcStateRef.current,
        {
          curveY: 94,
          spread: 0.18,
          rimOpacity: 0.45,
          duration: 0.3 * speedScale,
          ease: "power2.out",
        },
        startAtSeconds,
      );

      const liftAt = startAtSeconds + 0.26 * speedScale;
      tl.add(() => {
        onCompleteRef.current?.();
      }, liftAt);

      if (heroImage) {
        tl.to(
          heroImage,
          { yPercent: 0, scale: 1, duration: 2.1 * speedScale, ease: "power3.out" },
          liftAt,
        );
      }

      // Phase 2: feathered bell arch + sunlit horizon band glide smoothly past -12 (zero edge haze)
      tl.to(
        arcStateRef.current,
        { rimOpacity: 0.92, duration: 0.48 * speedScale, ease: "power2.out" },
        liftAt,
      );
      tl.to(
        arcStateRef.current,
        { curveY: -50, spread: 1, duration: 2.05 * speedScale, ease: "power2.inOut" },
        liftAt,
      );
      tl.to(
        arcStateRef.current,
        { edgeY: -12, duration: 1.88 * speedScale, ease: "power2.inOut" },
        liftAt + 0.26 * speedScale,
      );
      tl.to(
        arcStateRef.current,
        { rimOpacity: 0, duration: 0.72 * speedScale, ease: "power2.inOut" },
        liftAt + 1.18 * speedScale,
      );

      tl.set(arcStateRef.current, { edgeY: -12, curveY: -12, spread: 1, rimOpacity: 0 });

      tl.add(
        () => {
          revealHeroOverlay();
        },
        liftAt + 1.54 * speedScale,
      );
      return;
    }

    if (activeVariant === "velvet") {
      // Independent dual-layer Split: obsidian (high waist 42%, power3) + sky-slate (low waist 58%, power2)
      const tl = gsap.timeline({
        onUpdate: syncVelvetPaths,
        onComplete: () => {
          if (curtainSvgRef.current) curtainSvgRef.current.style.display = "none";
        },
      });
      revealTimelineRef.current = tl;

      tl.add(() => {
        exitActivePhrase();
        if (counterLane) counterLane.classList.add(styles.counterLaneHidden);
      }, startAtSeconds);

      // Phase 1: living almond-eye anticipation crack (280ms) — curtains themselves crack open slightly
      tl.to(
        velvetStateRef.current,
        {
          leftCurve: 45,
          rightCurve: 55,
          spread: 0.22,
          duration: 0.28 * speedScale,
          ease: "power2.out",
        },
        startAtSeconds,
      );
      tl.to(
        velvetLiningStateRef.current,
        {
          leftCurve: 46.5,
          rightCurve: 53.5,
          spread: 0.72,
          duration: 0.3 * speedScale,
          ease: "power2.out",
        },
        startAtSeconds + 0.03 * speedScale,
      );

      const partAt = startAtSeconds + 0.26 * speedScale;
      tl.add(() => {
        onCompleteRef.current?.();
      }, partAt);

      if (heroImage) {
        tl.to(
          heroImage,
          { yPercent: 0, scale: 1, duration: 1.85 * speedScale, ease: "power3.out" },
          partAt,
        );
      }

      // Outer obsidian: tight, taut waisted bell (waistY 50) on power3.inOut
      tl.to(
        velvetStateRef.current,
        {
          leftCurve: -44,
          rightCurve: 144,
          spread: 1,
          duration: 1.72 * speedScale,
          ease: "power3.inOut",
        },
        partAt,
      );
      tl.to(
        velvetStateRef.current,
        { leftEdge: -2, rightEdge: 102, duration: 1.56 * speedScale, ease: "power2.inOut" },
        partAt + 0.2 * speedScale,
      );

      // Inner deep slate: broader, softer sweep (waistY 50) on power2.inOut, cleanly nested behind
      tl.to(
        velvetLiningStateRef.current,
        {
          leftCurve: -38,
          rightCurve: 138,
          spread: 0.9,
          duration: 1.88 * speedScale,
          ease: "power2.inOut",
        },
        partAt + 0.06 * speedScale,
      );
      tl.to(
        velvetLiningStateRef.current,
        { leftEdge: -2, rightEdge: 102, duration: 1.7 * speedScale, ease: "power2.inOut" },
        partAt + 0.28 * speedScale,
      );

      tl.set(velvetStateRef.current, {
        leftEdge: -2,
        leftCurve: -2,
        rightEdge: 102,
        rightCurve: 102,
        spread: 1,
        waistY: 50,
      });
      tl.set(velvetLiningStateRef.current, {
        leftEdge: -2,
        leftCurve: -2,
        rightEdge: 102,
        rightCurve: 102,
        spread: 0.9,
        waistY: 50,
      });

      tl.add(
        () => {
          revealHeroOverlay();
        },
        partAt + 1.3 * speedScale,
      );
      return;
    }

    // Variant 3 ("Strips"): 9 harmonic split-blade columns part top-up & bottom-down in one fluid wave
    const topBlades = loomTopRefs.current.filter(Boolean);
    const bottomBlades = loomBottomRefs.current.filter(Boolean);
    const tl = gsap.timeline({
      onComplete: () => {
        if (loomStageRef.current) loomStageRef.current.style.display = "none";
      },
    });
    revealTimelineRef.current = tl;

    tl.add(() => {
      exitActivePhrase();
      if (counterLane) counterLane.classList.add(styles.counterLaneHidden);
      onCompleteRef.current?.();
    }, startAtSeconds);

    if (heroImage) {
      tl.to(
        heroImage,
        { yPercent: 0, scale: 1, duration: 1.56 * speedScale, ease: "power3.out" },
        startAtSeconds,
      );
    }

    tl.to(
      topBlades,
      {
        yPercent: -104,
        duration: LOOM_PEEL_SECONDS * speedScale,
        stagger: { each: LOOM_STAGGER_SECONDS * speedScale, from: "center" },
        ease: "power3.inOut",
      },
      startAtSeconds,
    );

    tl.to(
      bottomBlades,
      {
        yPercent: 104,
        duration: LOOM_PEEL_SECONDS * speedScale,
        stagger: { each: LOOM_STAGGER_SECONDS * speedScale, from: "center" },
        ease: "power3.inOut",
      },
      startAtSeconds,
    );

    tl.add(
      () => {
        revealHeroOverlay();
      },
      startAtSeconds + LOOM_PEEL_SECONDS * 0.72 * speedScale,
    );
  }, [
    counterLaneRef,
    curtainSvgRef,
    exitActivePhrase,
    heroImageRef,
    loomBottomRefs,
    loomStageRef,
    loomTopRefs,
    revealHeroOverlay,
    syncArcPath,
    syncVelvetPaths,
  ]);

  const runSequence = useCallback(
    (fromLoopReplay = false) => {
      clearScheduledTimeouts();
      sequenceTimelineRef.current?.kill();
      sequenceTimelineRef.current = null;
      if (visibilityHandlerRef.current) {
        document.removeEventListener("visibilitychange", visibilityHandlerRef.current);
        visibilityHandlerRef.current = null;
      }

      const styles = classNamesRef.current;
      const counterLane = counterLaneRef.current;
      const heroImage = heroImageRef.current;
      const heroSection = heroSectionRef.current;
      const reducedMotion =
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

      lastValueRef.current = -1;
      isRevealingRef.current = false;
      isReplayingRef.current = false;

      if (heroSection) heroSection.classList.remove(styles.heroSectionVisible);
      if (heroImage) {
        gsap.set(heroImage, { yPercent: reducedMotion ? 0 : 5, scale: reducedMotion ? 1 : 1.06 });
      }
      if (counterLane) counterLane.classList.add(styles.counterLaneHidden);

      syncTrackMetrics();
      setCounterValue(0, true);
      setStageClosedForVariant(variantRef.current);
      resetPhrases();
      resetHeroOverlay(reducedMotion);

      if (reducedMotion) {
        setCounterValue(100, true);
        setStageOpenImmediately();
        if (counterLane) counterLane.classList.add(styles.counterLaneHidden);
        if (heroSection) heroSection.classList.add(styles.heroSectionVisible);
        onCompleteRef.current?.();
        return;
      }

      // Master GSAP timeline so switching tabs or scrolling offscreen pauses & resumes cleanly
      const seqTl = gsap.timeline({ paused: document.hidden || !isIntersectingRef.current });
      sequenceTimelineRef.current = seqTl;

      seqTl.call(
        () => {
          if (counterLaneRef.current) {
            counterLaneRef.current.classList.remove(styles.counterLaneHidden);
          }
        },
        undefined,
        fromLoopReplay ? 0.12 : 0.22,
      );

      seqTl.call(
        () => {
          showPhraseIndex(0);
        },
        undefined,
        fromLoopReplay ? 0.36 : 0.52,
      );

      if (typeof progressRef.current === "number") {
        const p = progressRef.current;
        setCounterValue(p, false);
        if (p < 100) showPhraseForPercent(p);
        if (p >= 100) triggerReveal();
        return;
      }

      const effectiveStartDelaySec =
        (fromLoopReplay ? 420 : Math.max(startDelayRef.current, 580)) / 1000;
      const durationSec = durationRef.current / 1000;

      for (const milestone of HORIZON_MILESTONES) {
        const fireAtSec = effectiveStartDelaySec + milestone.triggerRatio * durationSec;
        seqTl.call(
          () => {
            setCounterValue(milestone.percent, false);
            showPhraseForPercent(milestone.percent);
            if (milestone.percent >= 100) {
              triggerReveal();
            }
          },
          undefined,
          fireAtSec,
        );
      }

      visibilityHandlerRef.current = syncPlaybackPause;
      document.addEventListener("visibilitychange", syncPlaybackPause);
    },
    [
      clearScheduledTimeouts,
      counterLaneRef,
      heroImageRef,
      heroSectionRef,
      resetHeroOverlay,
      resetPhrases,
      setCounterValue,
      setStageClosedForVariant,
      setStageOpenImmediately,
      showPhraseForPercent,
      showPhraseIndex,
      syncPlaybackPause,
      syncTrackMetrics,
      triggerReveal,
    ],
  );

  // Reverse loop tailored to the active variant: seals stage cleanly before lifting 00 or switching variant
  const closeAndThen = useCallback(
    (onStageSealed: () => void) => {
      if (isReplayingRef.current) return;
      isReplayingRef.current = true;
      clearScheduledTimeouts();
      sequenceTimelineRef.current?.kill();
      sequenceTimelineRef.current = null;
      revealTimelineRef.current?.kill();

      const activeVariant = variantRef.current;
      const styles = classNamesRef.current;
      const heroSection = heroSectionRef.current;
      const counterLane = counterLaneRef.current;

      if (heroSection) heroSection.classList.remove(styles.heroSectionVisible);
      if (counterLane) counterLane.classList.add(styles.counterLaneHidden);

      scheduleTimeout(() => {
        // Re-enable the curtain layer hidden at idle before animating the close loop
        if (activeVariant === "loom") {
          if (loomStageRef.current) loomStageRef.current.style.display = "grid";
        } else if (curtainSvgRef.current) {
          curtainSvgRef.current.style.display = "block";
        }

        if (activeVariant === "silk") {
          const syncCloseUp = () => {
            const { edgeY, curveY, spread, rimOpacity } = arcStateRef.current;
            if (silkPathRef.current) {
              silkPathRef.current.setAttribute("d", buildArcCloseUpPath(edgeY, curveY, spread));
            }
            if (arcLiningPathRef.current) {
              arcLiningPathRef.current.setAttribute(
                "d",
                buildArcHorizonRimPath(edgeY - 1.5, curveY - 1.5, spread),
              );
              arcLiningPathRef.current.setAttribute("opacity", rimOpacity.toFixed(3));
            }
          };

          arcStateRef.current = { edgeY: 112, curveY: 112, spread: 0.14, rimOpacity: 0 };
          syncCloseUp();

          const tl = gsap.timeline({
            onUpdate: syncCloseUp,
            onComplete: () => {
              // Invisibly hand off from solid bottom-anchored obsidian to closed top-anchored obsidian
              arcStateRef.current = { edgeY: 108, curveY: 108, spread: 0, rimOpacity: 0 };
              syncArcPath();
              onStageSealed();
            },
          });
          revealTimelineRef.current = tl;

          // Continuous upward loop: bottom-anchored bell-arch rises UP over hero to seal solid obsidian
          tl.to(arcStateRef.current, { rimOpacity: 0.9, duration: 0.36, ease: "power2.out" }, 0);
          tl.to(
            arcStateRef.current,
            { curveY: -48, spread: 1, duration: 1.56, ease: "power2.inOut" },
            0,
          );
          tl.to(arcStateRef.current, { edgeY: -14, duration: 1.44, ease: "power2.inOut" }, 0.24);
          tl.to(arcStateRef.current, { rimOpacity: 0, duration: 0.52, ease: "power2.inOut" }, 0.98);
          tl.add(() => setCounterValue(0, true), 0.78);
          return;
        }

        if (activeVariant === "velvet") {
          velvetStateRef.current = {
            leftEdge: -2,
            leftCurve: -2,
            rightEdge: 102,
            rightCurve: 102,
            spread: 0.9,
            waistY: 50,
          };
          velvetLiningStateRef.current = {
            leftEdge: -2,
            leftCurve: -2,
            rightEdge: 102,
            rightCurve: 102,
            spread: 0.95,
            waistY: 50,
          };
          syncVelvetPaths();

          const tl = gsap.timeline({ onUpdate: syncVelvetPaths, onComplete: onStageSealed });
          revealTimelineRef.current = tl;

          // Nested two-layer close: broad deep-slate leads softly while tighter obsidian follows
          tl.to(
            velvetLiningStateRef.current,
            {
              leftCurve: 64,
              rightCurve: 36,
              spread: 0.55,
              duration: 1.24,
              ease: "power2.inOut",
            },
            0,
          );
          tl.to(
            velvetLiningStateRef.current,
            { leftEdge: 50.5, rightEdge: 49.5, duration: 1.12, ease: "power2.inOut" },
            0.16,
          );
          tl.to(
            velvetStateRef.current,
            {
              leftCurve: 66,
              rightCurve: 34,
              spread: 0.14,
              duration: 1.22,
              ease: "power3.inOut",
            },
            0.09,
          );
          tl.to(
            velvetStateRef.current,
            { leftEdge: 50.5, rightEdge: 49.5, duration: 1.12, ease: "power2.inOut" },
            0.24,
          );
          tl.set(velvetLiningStateRef.current, {
            leftEdge: 50.5,
            leftCurve: 50.5,
            rightEdge: 49.5,
            rightCurve: 49.5,
            spread: 0.55,
            waistY: 50,
          });
          tl.set(velvetStateRef.current, {
            leftEdge: 50.5,
            leftCurve: 50.5,
            rightEdge: 49.5,
            rightCurve: 49.5,
            spread: 0.14,
            waistY: 50,
          });
          tl.add(() => setCounterValue(0, true), 0.6);
          return;
        }

        // Variant 3 ("Strips"): split blades glide back together from top & bottom edges-in
        const topBlades = loomTopRefs.current.filter(Boolean);
        const bottomBlades = loomBottomRefs.current.filter(Boolean);
        const tl = gsap.timeline({ onComplete: onStageSealed });
        revealTimelineRef.current = tl;
        tl.to(
          topBlades,
          {
            yPercent: 0,
            duration: 1.24,
            stagger: { each: 0.05, from: "edges" },
            ease: "power3.inOut",
          },
          0,
        );
        tl.to(
          bottomBlades,
          {
            yPercent: 0,
            duration: 1.24,
            stagger: { each: 0.05, from: "edges" },
            ease: "power3.inOut",
          },
          0,
        );
        tl.add(() => setCounterValue(0, true), 0.58);
      }, REPLAY_UI_FADE_MS);
    },
    [
      arcLiningPathRef,
      clearScheduledTimeouts,
      counterLaneRef,
      curtainSvgRef,
      heroSectionRef,
      loomBottomRefs,
      loomStageRef,
      loomTopRefs,
      scheduleTimeout,
      setCounterValue,
      silkPathRef,
      syncArcPath,
      syncVelvetPaths,
    ],
  );

  const replay = useCallback(() => {
    closeAndThen(() => runSequence(true));
  }, [closeAndThen, runSequence]);

  const switchVariant = useCallback(
    (commitSwitch: () => void) => {
      closeAndThen(() => {
        pendingVariantSwitchRef.current = true;
        isReplayingRef.current = false;
        commitSwitch();
      });
    },
    [closeAndThen],
  );

  // React to controlled external progress updates when provided
  useEffect(() => {
    if (typeof progress !== "number") return;
    setCounterValue(progress, false);
    showPhraseForPercent(progress);
    if (progress >= 100) {
      triggerReveal();
    }
  }, [progress, setCounterValue, showPhraseForPercent, triggerReveal]);

  // Measure horizontal track, preload hero photograph, and launch sequence on mount or variant change
  useEffect(() => {
    const container = rootRef.current;
    const resizeObserver =
      container && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            syncTrackMetrics();
            if (lastValueRef.current >= 0) {
              positionCarriage(lastValueRef.current, true);
            }
          })
        : null;
    if (container && resizeObserver) resizeObserver.observe(container);

    const intersectionObserver =
      container && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              isIntersectingRef.current = entry.isIntersecting;
              syncPlaybackPause();
            },
            { threshold: 0.01 },
          )
        : null;
    if (container && intersectionObserver) intersectionObserver.observe(container);

    // Keep dark stage sealed immediately while the next variant's hero image decodes (zero flash)
    setStageClosedForVariant(variant);

    let isCancelled = false;
    const fromVariantSwitch = pendingVariantSwitchRef.current;
    pendingVariantSwitchRef.current = false;

    preloadImage(imageSrc).then(() => {
      if (!isCancelled) runSequence(fromVariantSwitch);
    });

    return () => {
      isCancelled = true;
      isReplayingRef.current = false;
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      killCounterTweens();
      sequenceTimelineRef.current?.kill();
      sequenceTimelineRef.current = null;
      phraseTimelineRef.current?.kill();
      phraseTimelineRef.current = null;
      heroOverlayTimelineRef.current?.kill();
      heroOverlayTimelineRef.current = null;
      revealTimelineRef.current?.kill();
      revealTimelineRef.current = null;
      if (visibilityHandlerRef.current) {
        document.removeEventListener("visibilitychange", visibilityHandlerRef.current);
        visibilityHandlerRef.current = null;
      }
      clearScheduledTimeouts();
    };
  }, [
    clearScheduledTimeouts,
    imageSrc,
    killCounterTweens,
    positionCarriage,
    rootRef,
    runSequence,
    setStageClosedForVariant,
    syncPlaybackPause,
    syncTrackMetrics,
    variant,
  ]);

  return { replay, switchVariant };
}
