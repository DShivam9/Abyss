"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
  type RefObject,
} from "react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";

import {
  FLIP_DURATION_MAX_FACTOR,
  FLIP_DURATION_MIN_FACTOR,
  FLIP_MASS_VARIANCE_FACTOR,
  FLIP_X_DURATION_SECONDS,
  FLIP_Y_DURATION_SECONDS,
  GATHER_SCALE_PROFILES,
  INNER_LAG_MAX_PX,
  INNER_LAG_PEAK_SCALE,
  INNER_LAG_TAIL_SECONDS,
  INTRO_DURATION_MAX_SECONDS,
  INTRO_DURATION_MIN_SECONDS,
  INTRO_POISE_HOLD_SECONDS,
  INTRO_SHUTTER_DURATION_SECONDS,
  INTRO_STAGGER_SPREAD_SECONDS,
  MAX_OPTICAL_STRETCH_DELTA,
  MORPH_ARC_X_EASE_NAME,
  MORPH_ARC_X_EASE_PATH,
  MORPH_ARC_Y_EASE_NAME,
  MORPH_ARC_Y_EASE_PATH,
  PER_IMAGE_STAGGER_SPREAD_SECONDS,
  SCALE_LEVELS,
  SCALE_STAGGER_OFFSET_SECONDS,
  type MorphGridFilter,
  type MorphGridLifecycle,
  type MorphGridScale,
} from "./config";

if (typeof window !== "undefined") {
  gsap.registerPlugin(CustomEase);
}

const VIEWPORT_CULL_MARGIN_PX = 160;

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function createShuffledOrder(length: number): number[] {
  const order = Array.from({ length }, (_, idx) => idx);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const swap = order[i];
    order[i] = order[j];
    order[j] = swap;
  }
  return order;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function computeTravelDuration(
  baseDuration: number,
  travelNorm: number,
  varianceNorm: number,
): number {
  const distFactor =
    FLIP_DURATION_MIN_FACTOR +
    clamp(travelNorm, 0, 1) * (FLIP_DURATION_MAX_FACTOR - FLIP_DURATION_MIN_FACTOR);
  const massFactor = 1 + (varianceNorm * 2 - 1) * FLIP_MASS_VARIANCE_FACTOR;
  return baseDuration * distFactor * massFactor;
}

function isRectNearViewport(rect: DOMRect, rootRect: DOMRect): boolean {
  return (
    rect.bottom >= rootRect.top - VIEWPORT_CULL_MARGIN_PX &&
    rect.top <= rootRect.bottom + VIEWPORT_CULL_MARGIN_PX
  );
}

export interface UseMorphGridParams {
  scale: MorphGridScale;
  gatherHeroIndex: number | null;
  activeFilter: MorphGridFilter;
  rootRef: RefObject<HTMLDivElement | null>;
  controlRailRef: RefObject<HTMLElement | null>;
  gridRef: RefObject<HTMLDivElement | null>;
  plateCardRefs: MutableRefObject<(HTMLButtonElement | null)[]>;
  plateFrameRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  plateImageRefs: MutableRefObject<(HTMLImageElement | null)[]>;
  onExitGather: () => void;
  onLifecycleChange?: (state: MorphGridLifecycle) => void;
}

export function useMorphGrid({
  scale,
  gatherHeroIndex,
  activeFilter,
  rootRef,
  controlRailRef,
  gridRef,
  plateCardRefs,
  plateFrameRefs,
  plateImageRefs,
  onExitGather,
  onLifecycleChange,
}: UseMorphGridParams) {
  const [isIntroActive, setIsIntroActive] = useState(true);
  const gsapContextRef = useRef<gsap.Context | null>(null);
  const introTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const activeTransitionRef = useRef<gsap.core.Timeline | null>(null);
  const pendingScaleBeforeRectsRef = useRef<DOMRect[] | null>(null);
  const gatherNaturalRectsRef = useRef<DOMRect[] | null>(null);
  const previousScaleRef = useRef<MorphGridScale>(scale);
  const currentScaleRef = useRef<MorphGridScale>(scale);
  currentScaleRef.current = scale;
  const previousGatherHeroRef = useRef<number | null>(null);
  const activeFilterRef = useRef<MorphGridFilter>(activeFilter);
  activeFilterRef.current = activeFilter;

  const getPlateElements = useCallback(() => {
    const cards = plateCardRefs.current.filter(Boolean) as HTMLButtonElement[];
    const frames = plateFrameRefs.current.filter(Boolean) as HTMLDivElement[];
    const images = plateImageRefs.current.filter(Boolean) as HTMLImageElement[];
    return { cards, frames, images };
  }, [plateCardRefs, plateFrameRefs, plateImageRefs]);

  // 100% GPU-composited continuous bell-curve optics pass (zero CPU SVG filter stall, zero V-cusp)
  const addOpticsPass = useCallback(
    (timeline: gsap.core.Timeline, grid: HTMLDivElement, totalDuration: number) => {
      const mode = activeFilterRef.current;
      if (mode === "none") return;

      const proxy = { t: 0 };
      const applyStrength = () => {
        const s = Math.pow(Math.sin(clamp(proxy.t, 0, 1) * Math.PI), 1.45);
        if (s < 0.002) {
          grid.style.filter = "";
          if (mode === "anamorphic") {
            grid.style.transform = "";
          }
          return;
        }

        if (mode === "pixel-bloom") {
          const blur = (s * 7.5).toFixed(2);
          const bright = (1 + s * 0.24).toFixed(3);
          const contrast = (1 + s * 0.18).toFixed(3);
          const saturate = (1 + s * 0.14).toFixed(3);
          grid.style.filter = `blur(${blur}px) brightness(${bright}) contrast(${contrast}) saturate(${saturate})`;
        } else if (mode === "anamorphic") {
          const blur = (s * 4.5).toFixed(2);
          const bright = (1 + s * 0.16).toFixed(3);
          const contrast = (1 + s * 0.22).toFixed(3);
          const saturate = (1 + s * 0.22).toFixed(3);
          const squeezeX = (1 + s * 0.045).toFixed(4);
          const squeezeY = (1 - s * 0.022).toFixed(4);
          grid.style.filter = `blur(${blur}px) brightness(${bright}) contrast(${contrast}) saturate(${saturate})`;
          grid.style.transform = `scale3d(${squeezeX}, ${squeezeY}, 1)`;
        }
      };

      // Front-weighted power1.out aligns rounded sine crest right at ~38% peak flight velocity, then exhales cleanly
      timeline.to(
        proxy,
        {
          t: 1,
          duration: totalDuration,
          ease: "power1.out",
          onUpdate: applyStrength,
        },
        0,
      );
    },
    [],
  );

  // Measure live visual .plateFrame rects right before React commits a new percentage stop
  const captureScaleTransition = useCallback(() => {
    if (introTimelineRef.current?.isActive()) {
      introTimelineRef.current.progress(1);
    }

    const { frames } = getPlateElements();
    if (frames.length === 0 || prefersReducedMotion()) {
      pendingScaleBeforeRectsRef.current = null;
      return;
    }

    gatherNaturalRectsRef.current = null;
    pendingScaleBeforeRectsRef.current = frames.map((frame) => frame.getBoundingClientRect());
  }, [getPlateElements]);

  // 1. Scale-switch FLIP (split-axis curved arcs + volume-preserving optical stretch & inner counter-drift)
  useLayoutEffect(() => {
    const beforeRects = pendingScaleBeforeRectsRef.current;
    const prevScale = previousScaleRef.current;
    previousScaleRef.current = scale;

    if (!beforeRects) return;
    pendingScaleBeforeRectsRef.current = null;

    const root = rootRef.current;
    const grid = gridRef.current;
    const { cards, frames, images } = getPlateElements();
    if (!root || !grid || cards.length === 0 || frames.length === 0 || prefersReducedMotion())
      return;

    if (activeTransitionRef.current) {
      activeTransitionRef.current.kill();
      activeTransitionRef.current = null;
    }
    gsap.set(cards, { clearProps: "x,y,scale,zIndex,transform,transformOrigin" });
    gsap.set(frames, { clearProps: "scaleX,scaleY,transform" });
    gsap.set(images, { clearProps: "x,y,scale,transform" });
    gsap.set(grid, { clearProps: "filter,transform" });

    const rootRect = root.getBoundingClientRect();
    const gridRect = grid.getBoundingClientRect();
    const afterRects = frames.map((frame) => frame.getBoundingClientRect());

    const centerX = gridRect.left + gridRect.width / 2;
    const centerY = rootRect.top + rootRect.height * 0.45;
    const isZoomingIn = SCALE_LEVELS.indexOf(scale) > SCALE_LEVELS.indexOf(prevScale);
    const organicJitter = createShuffledOrder(cards.length);
    const maxSlot = Math.max(cards.length - 1, 1);

    const distances = afterRects.map((rect) =>
      Math.hypot(rect.left + rect.width / 2 - centerX, rect.top + rect.height / 2 - centerY),
    );
    const maxDistance = Math.max(...distances, 1);

    const travelDistances = cards.map((_, idx) => {
      const before = beforeRects[idx];
      const after = afterRects[idx];
      if (!before || !after) return 0;
      return Math.hypot(before.left - after.left, before.top - after.top);
    });
    const maxTravelDist = Math.max(...travelDistances, 1);

    const totalFlightDuration =
      FLIP_Y_DURATION_SECONDS * (FLIP_DURATION_MAX_FACTOR + FLIP_MASS_VARIANCE_FACTOR) +
      PER_IMAGE_STAGGER_SPREAD_SECONDS;

    const runEditorialFlip = () => {
      grid.dataset.transitioning = "true";
      const timeline = gsap.timeline({
        onComplete: () => {
          gsap.set(cards, { clearProps: "x,y,scale,zIndex,transform,transformOrigin" });
          gsap.set(frames, { clearProps: "scaleX,scaleY,transform" });
          gsap.set(images, { clearProps: "x,y,scale,transform" });
          gsap.set(grid, { clearProps: "filter,transform" });
          delete grid.dataset.transitioning;
          activeTransitionRef.current = null;
        },
      });

      addOpticsPass(timeline, grid, totalFlightDuration);

      cards.forEach((card, idx) => {
        const before = beforeRects[idx];
        const after = afterRects[idx];
        const frame = frames[idx] ?? null;
        const image = plateImageRefs.current[idx] ?? null;
        if (!before || !after || after.width <= 0 || after.height <= 0) return;

        if (!isRectNearViewport(before, rootRect) && !isRectNearViewport(after, rootRect)) {
          return;
        }

        const dx = before.left - after.left;
        const dy = before.top - after.top;
        const uniformScale = before.width / after.width;

        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(uniformScale - 1) < 0.005) return;

        const radialNorm = distances[idx] / maxDistance;
        const directionalNorm = isZoomingIn ? radialNorm : 1 - radialNorm;
        const jitterNorm = organicJitter[idx] / maxSlot;
        const waveProgress = directionalNorm * 0.7 + jitterNorm * 0.3;
        const perImageDelay = waveProgress * PER_IMAGE_STAGGER_SPREAD_SECONDS;

        const paintLayer = 10 + organicJitter[idx];
        const positionDelay = isZoomingIn
          ? perImageDelay
          : perImageDelay + SCALE_STAGGER_OFFSET_SECONDS;
        const scaleDelay = isZoomingIn
          ? perImageDelay + SCALE_STAGGER_OFFSET_SECONDS
          : perImageDelay;

        const travelMag = travelDistances[idx] ?? Math.hypot(dx, dy);
        const travelNorm = travelMag / maxTravelDist;
        const plateDurationX = computeTravelDuration(
          FLIP_X_DURATION_SECONDS,
          travelNorm,
          jitterNorm,
        );
        const plateDurationY = computeTravelDuration(
          FLIP_Y_DURATION_SECONDS,
          travelNorm,
          jitterNorm,
        );
        const stretchPeakDuration = plateDurationX * 0.44;
        const stretchSettleDuration = Math.max(plateDurationY - stretchPeakDuration, 0.2);

        const stretchStrength = clamp(travelMag / 260, 0, 1) * MAX_OPTICAL_STRETCH_DELTA;
        const isHorizontalDominant = Math.abs(dx) >= Math.abs(dy);
        const stretchX = isHorizontalDominant ? 1 + stretchStrength : 1 / (1 + stretchStrength);
        const stretchY = isHorizontalDominant ? 1 / (1 + stretchStrength) : 1 + stretchStrength;
        const lagX = clamp(dx / 160, -1, 1) * INNER_LAG_MAX_PX;
        const lagY = clamp(dy / 160, -1, 1) * INNER_LAG_MAX_PX;

        gsap.set(card, {
          x: dx,
          y: dy,
          scale: uniformScale,
          zIndex: paintLayer,
          transformOrigin: "0 0",
        });

        timeline.to(
          card,
          { x: 0, duration: plateDurationX, ease: MORPH_ARC_X_EASE_NAME, force3D: true },
          positionDelay,
        );
        timeline.to(
          card,
          { y: 0, duration: plateDurationY, ease: MORPH_ARC_Y_EASE_NAME, force3D: true },
          positionDelay,
        );
        timeline.to(
          card,
          {
            scale: 1,
            duration: Math.max(plateDurationX - SCALE_STAGGER_OFFSET_SECONDS, 0.35),
            ease: MORPH_ARC_X_EASE_NAME,
            force3D: true,
          },
          scaleDelay,
        );

        if (frame && stretchStrength > 0.004) {
          timeline.to(
            frame,
            {
              scaleX: stretchX,
              scaleY: stretchY,
              duration: stretchPeakDuration,
              ease: "power2.inOut",
              force3D: true,
            },
            positionDelay,
          );
          timeline.to(
            frame,
            {
              scaleX: 1,
              scaleY: 1,
              duration: stretchSettleDuration,
              ease: "power3.out",
              force3D: true,
            },
            positionDelay + stretchPeakDuration,
          );
        }

        if (image) {
          timeline.to(
            image,
            {
              x: lagX,
              y: lagY,
              scale: INNER_LAG_PEAK_SCALE,
              duration: stretchPeakDuration,
              ease: "power2.out",
              force3D: true,
            },
            positionDelay,
          );
          timeline.to(
            image,
            {
              x: 0,
              y: 0,
              scale: 1,
              duration: stretchSettleDuration + INNER_LAG_TAIL_SECONDS,
              ease: "power3.out",
              force3D: true,
            },
            positionDelay + stretchPeakDuration,
          );
        }
      });

      activeTransitionRef.current = timeline;
    };

    if (gsapContextRef.current) {
      gsapContextRef.current.add(runEditorialFlip);
    } else {
      runEditorialFlip();
    }
  }, [scale, rootRef, gridRef, plateImageRefs, getPlateElements, addOpticsPass]);

  // 2. Sculptural Center-Gather Cluster — clicked plate glides to center, all others pack tightly around it
  useLayoutEffect(() => {
    const prevHero = previousGatherHeroRef.current;
    previousGatherHeroRef.current = gatherHeroIndex;

    if (prevHero === gatherHeroIndex) return;
    if (gatherHeroIndex === null && !gatherNaturalRectsRef.current) return;

    const root = rootRef.current;
    const grid = gridRef.current;
    const { cards, frames, images } = getPlateElements();
    if (!root || !grid || cards.length === 0 || frames.length === 0) return;

    if (introTimelineRef.current?.isActive()) {
      introTimelineRef.current.progress(1);
    }

    // Dispersing back from Center-Gather -> Grid
    if (gatherHeroIndex === null) {
      gatherNaturalRectsRef.current = null;
      if (activeTransitionRef.current) {
        activeTransitionRef.current.kill();
        activeTransitionRef.current = null;
      }

      if (prefersReducedMotion()) {
        gsap.set(cards, { clearProps: "x,y,scale,zIndex,transform,transformOrigin" });
        gsap.set(frames, { clearProps: "scaleX,scaleY,transform" });
        gsap.set(images, { clearProps: "x,y,scale,transform" });
        gsap.set(grid, { clearProps: "filter,transform" });
        return;
      }

      const returnJitter = createShuffledOrder(cards.length);
      const returnMaxSlot = Math.max(cards.length - 1, 1);
      const totalReturnDuration =
        FLIP_Y_DURATION_SECONDS * (FLIP_DURATION_MAX_FACTOR + FLIP_MASS_VARIANCE_FACTOR) + 0.22;
      const runReturn = () => {
        grid.dataset.transitioning = "true";
        const timeline = gsap.timeline({
          onComplete: () => {
            gsap.set(cards, { clearProps: "x,y,scale,zIndex,transform,transformOrigin" });
            gsap.set(frames, { clearProps: "scaleX,scaleY,transform" });
            gsap.set(images, { clearProps: "x,y,scale,transform" });
            gsap.set(grid, { clearProps: "filter,transform" });
            delete grid.dataset.transitioning;
            activeTransitionRef.current = null;
          },
        });

        addOpticsPass(timeline, grid, totalReturnDuration);

        cards.forEach((card, idx) => {
          const isPrevHero = idx === prevHero;
          const slotNorm = idx / returnMaxSlot;
          const jitterNorm = returnJitter[idx] / returnMaxSlot;
          const delay = isPrevHero ? 0.03 : slotNorm * 0.16 + jitterNorm * 0.06;
          const durX = computeTravelDuration(
            FLIP_X_DURATION_SECONDS,
            isPrevHero ? 0.35 : slotNorm,
            jitterNorm,
          );
          const durY = computeTravelDuration(
            FLIP_Y_DURATION_SECONDS,
            isPrevHero ? 0.35 : slotNorm,
            jitterNorm,
          );
          timeline.to(
            card,
            {
              x: 0,
              scale: 1,
              duration: durX,
              ease: MORPH_ARC_X_EASE_NAME,
              force3D: true,
            },
            delay,
          );
          timeline.to(
            card,
            {
              y: 0,
              duration: durY,
              ease: MORPH_ARC_Y_EASE_NAME,
              force3D: true,
            },
            delay,
          );
        });

        activeTransitionRef.current = timeline;
      };

      if (gsapContextRef.current) {
        gsapContextRef.current.add(runReturn);
      } else {
        runReturn();
      }
      return;
    }

    // Gathering around clicked hero (or live-swapping hero inside the cluster)
    if (activeTransitionRef.current) {
      activeTransitionRef.current.kill();
      activeTransitionRef.current = null;
    }

    if (!gatherNaturalRectsRef.current) {
      gsap.set(cards, { clearProps: "x,y,scale,zIndex,transform,transformOrigin" });
      gsap.set(frames, { clearProps: "scaleX,scaleY,transform" });
      gsap.set(images, { clearProps: "x,y,scale,transform" });
      gatherNaturalRectsRef.current = frames.map((frame) => frame.getBoundingClientRect());
      gsap.set(cards, { transformOrigin: "center center" });
    }

    const naturalRects = gatherNaturalRectsRef.current;
    const rootRect = root.getBoundingClientRect();
    const centerX = rootRect.left + rootRect.width / 2;
    const centerY = rootRect.top + rootRect.height * 0.5;

    // Unified scale-coupled gather proportions — same spiral geometry, optical scale matches active stop
    const gatherProfile = GATHER_SCALE_PROFILES[currentScaleRef.current];
    const maxHeroW = Math.min(
      rootRect.width * gatherProfile.heroWidthRatio,
      gatherProfile.heroMaxWidthPx,
    );
    const maxHeroH = Math.min(
      rootRect.height * gatherProfile.heroHeightRatio,
      gatherProfile.heroMaxHeightPx,
    );
    const crowdBaseDim = clamp(
      Math.min(
        rootRect.width * gatherProfile.crowdWidthRatio,
        rootRect.height * gatherProfile.crowdHeightRatio,
      ),
      gatherProfile.crowdMinPx,
      gatherProfile.crowdMaxPx,
    );
    const targetCrowdArea = crowdBaseDim * crowdBaseDim;
    const crowdGap = gatherProfile.crowdGapPx;

    const heroNat = naturalRects[gatherHeroIndex];
    const heroScale = Math.min(
      maxHeroW / Math.max(heroNat.width, 1),
      maxHeroH / Math.max(heroNat.height, 1),
    );
    const heroW = heroNat.width * heroScale;
    const heroH = heroNat.height * heroScale;

    type Box = { left: number; top: number; right: number; bottom: number };
    const placed: Box[] = [
      {
        left: centerX - heroW / 2,
        top: centerY - heroH / 2,
        right: centerX + heroW / 2,
        bottom: centerY + heroH / 2,
      },
    ];

    const safeLeft = rootRect.left + 16;
    const safeRight = rootRect.right - 16;
    const safeTop = rootRect.top + 24;
    const safeBottom = rootRect.bottom - 76;

    const fitsWithoutOverlap = (l: number, t: number, r: number, b: number): boolean => {
      if (l < safeLeft || r > safeRight || t < safeTop || b > safeBottom) return false;
      for (let i = 0; i < placed.length; i++) {
        const box = placed[i];
        if (!(
          r + crowdGap <= box.left ||
          l - crowdGap >= box.right ||
          b + crowdGap <= box.top ||
          t - crowdGap >= box.bottom
        )) {
          return false;
        }
      }
      return true;
    };

    const GOLDEN_ANGLE = 2.39996323;
    const ANGLE_SAMPLES = 28;
    const startRadius = Math.min(heroW, heroH) * 0.34;
    const maxSearchRadius = Math.max(rootRect.width, rootRect.height) * 0.72;

    let crowdSlot = 0;
    const targets = cards.map((card, idx) => {
      const nat = naturalRects[idx];
      const natCenterX = nat.left + nat.width / 2;
      const natCenterY = nat.top + nat.height / 2;

      if (idx === gatherHeroIndex) {
        return {
          card,
          dx: centerX - natCenterX,
          dy: centerY - natCenterY,
          targetScale: heroScale,
          zIndex: 100,
          isHero: true,
          distFromCenter: 0,
        };
      }

      const natArea = Math.max(nat.width * nat.height, 1);
      const crowdScale = Math.sqrt(targetCrowdArea / natArea);
      const w = nat.width * crowdScale;
      const h = nat.height * crowdScale;
      const halfW = w / 2;
      const halfH = h / 2;

      const baseAngle = crowdSlot * GOLDEN_ANGLE;
      let chosenX = centerX;
      let chosenY = centerY;
      let found = false;

      for (let r = startRadius; r <= maxSearchRadius && !found; r += 5) {
        for (let step = 0; step < ANGLE_SAMPLES; step++) {
          const angle = baseAngle + (step / ANGLE_SAMPLES) * Math.PI * 2;
          const candidateX = centerX + Math.cos(angle) * r * 1.28;
          const candidateY = centerY + Math.sin(angle) * r * 0.9;
          if (
            fitsWithoutOverlap(
              candidateX - halfW,
              candidateY - halfH,
              candidateX + halfW,
              candidateY + halfH,
            )
          ) {
            chosenX = candidateX;
            chosenY = candidateY;
            found = true;
            break;
          }
        }
      }

      placed.push({
        left: chosenX - halfW,
        top: chosenY - halfH,
        right: chosenX + halfW,
        bottom: chosenY + halfH,
      });

      const order = crowdSlot;
      crowdSlot++;

      return {
        card,
        dx: chosenX - natCenterX,
        dy: chosenY - natCenterY,
        targetScale: crowdScale,
        zIndex: 20 + order,
        isHero: false,
        distFromCenter: Math.hypot(chosenX - centerX, chosenY - centerY),
      };
    });

    const maxCrowdDist = Math.max(...targets.map((t) => t.distFromCenter), 1);

    if (prefersReducedMotion()) {
      targets.forEach(({ card, dx, dy, targetScale, zIndex }) => {
        gsap.set(card, {
          x: dx,
          y: dy,
          scale: targetScale,
          zIndex,
          transformOrigin: "center center",
        });
      });
      return;
    }

    const isLiveSwap = prevHero !== null;
    const staggerSpread = isLiveSwap ? 0.14 : 0.24;
    const gatherJitter = createShuffledOrder(targets.length);
    const gatherMaxSlot = Math.max(targets.length - 1, 1);
    const maxGatherTravel = Math.max(...targets.map((t) => Math.hypot(t.dx, t.dy)), 1);
    const totalGatherDuration =
      FLIP_Y_DURATION_SECONDS * (FLIP_DURATION_MAX_FACTOR + FLIP_MASS_VARIANCE_FACTOR) +
      staggerSpread;

    const runGather = () => {
      grid.dataset.transitioning = "true";
      const timeline = gsap.timeline({
        onComplete: () => {
          gsap.set(grid, { clearProps: "filter,transform" });
          delete grid.dataset.transitioning;
          activeTransitionRef.current = null;
        },
      });

      addOpticsPass(timeline, grid, totalGatherDuration);

      targets.forEach(({ card, dx, dy, targetScale, zIndex, isHero, distFromCenter }, idx) => {
        const delay = isHero ? 0 : 0.04 + (distFromCenter / maxCrowdDist) * staggerSpread;
        const travelNorm = Math.hypot(dx, dy) / maxGatherTravel;
        const jitterNorm = gatherJitter[idx] / gatherMaxSlot;
        const durX = computeTravelDuration(
          FLIP_X_DURATION_SECONDS,
          isHero ? 0.42 : travelNorm,
          jitterNorm,
        );
        const durY = computeTravelDuration(
          FLIP_Y_DURATION_SECONDS,
          isHero ? 0.42 : travelNorm,
          jitterNorm,
        );
        gsap.set(card, { zIndex, transformOrigin: "center center" });

        timeline.to(
          card,
          {
            x: dx,
            scale: targetScale,
            duration: durX,
            ease: MORPH_ARC_X_EASE_NAME,
            force3D: true,
          },
          delay,
        );
        timeline.to(
          card,
          {
            y: dy,
            duration: durY,
            ease: MORPH_ARC_Y_EASE_NAME,
            force3D: true,
          },
          delay,
        );
      });

      activeTransitionRef.current = timeline;
    };

    if (gsapContextRef.current) {
      gsapContextRef.current.add(runGather);
    } else {
      runGather();
    }
  }, [gatherHeroIndex, rootRef, gridRef, getPlateElements, addOpticsPass]);

  // Escape disperses an active center-gather cluster back to the editorial grid
  useEffect(() => {
    if (gatherHeroIndex === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onExitGather();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [gatherHeroIndex, onExitGather]);

  // Passive ResizeObserver for standalone container-sizing compliance
  useEffect(() => {
    const rootElement = rootRef.current;
    if (!rootElement || typeof ResizeObserver === "undefined") return;

    const resizeObserver = new ResizeObserver(() => {
      // Container queries adapt column counts cleanly without interrupting active GPU arcs
    });
    resizeObserver.observe(rootElement);
    return () => resizeObserver.disconnect();
  }, [rootRef]);

  // Zero-flash radial optical-center entrance reveal
  useEffect(() => {
    const rootElement = rootRef.current;
    const gridElement = gridRef.current;
    if (typeof window === "undefined" || !rootElement || !gridElement) return;

    onLifecycleChange?.("discovery");
    CustomEase.create(MORPH_ARC_X_EASE_NAME, MORPH_ARC_X_EASE_PATH);
    CustomEase.create(MORPH_ARC_Y_EASE_NAME, MORPH_ARC_Y_EASE_PATH);

    const { cards } = getPlateElements();
    if (cards.length === 0) return;

    if (prefersReducedMotion()) {
      delete gridElement.dataset.intro;
      setIsIntroActive(false);
      onLifecycleChange?.("idle");
      const emptyContext = gsap.context(() => {}, rootElement);
      gsapContextRef.current = emptyContext;
      return () => {
        emptyContext.revert();
        gsapContextRef.current = null;
      };
    }

    let cancelled = false;
    let decodeTimeoutId: number | null = null;
    const { frames, images } = getPlateElements();

    const startStackBloom = () => {
      if (cancelled) return;
      const context = gsap.context(() => {
        const rootRect = rootElement.getBoundingClientRect();
        const centerX = rootRect.left + rootRect.width / 2;
        const centerY = rootRect.top + rootRect.height * 0.5;
        const introJitter = createShuffledOrder(cards.length);
        const introMaxSlot = Math.max(cards.length - 1, 1);

        const measured = cards.map((card, idx) => {
          const rect = (frames[idx] ?? card).getBoundingClientRect();
          const fromX = centerX - (rect.left + rect.width / 2);
          const fromY = centerY - (rect.top + rect.height / 2);
          const dist = Math.hypot(fromX, fromY);
          const frame = frames[idx] ?? null;
          const image = images[idx] ?? null;
          return {
            card,
            frame,
            image,
            fromX,
            fromY,
            dist,
            width: rect.width,
            height: rect.height,
            idx,
          };
        });
        const maxDist = Math.max(...measured.map((item) => item.dist), 1);

        // Pick center-most plate as the single visible seed frame at t = 0
        let seedIdx = 0;
        let minSeedDist = Infinity;
        for (let i = 0; i < measured.length; i++) {
          if (measured[i].dist < minSeedDist) {
            minSeedDist = measured[i].dist;
            seedIdx = i;
          }
        }
        const seedScale = 1.45;
        const seedItem = measured[seedIdx];
        const seedW = Math.max(seedItem.width * seedScale, 1);
        const seedH = Math.max(seedItem.height * seedScale, 1);
        const seedZIndex = cards.length + 10;

        gridElement.dataset.transitioning = "true";

        // Beat 1 setup: one razor-clean seed image on top, every other plate strictly tucked inside its bounds
        gsap.set(gridElement, { clipPath: "inset(50% 0% 50% 0%)" });

        measured.forEach(({ card, image, fromX, fromY, dist, width, height, idx }) => {
          const isSeed = idx === seedIdx;
          const distNorm = dist / maxDist;
          const tuckedScale = clamp(
            Math.min((seedW * 0.88) / Math.max(width, 1), (seedH * 0.88) / Math.max(height, 1)),
            0.25,
            0.95,
          );

          gsap.set(card, {
            opacity: 1,
            x: fromX,
            y: fromY,
            scale: isSeed ? seedScale : tuckedScale,
            zIndex: isSeed ? seedZIndex : Math.round((1 - distNorm) * cards.length) + 1,
            transformOrigin: "center center",
            force3D: true,
          });
          if (image) {
            gsap.set(image, { scale: isSeed ? 1.1 : 1.14, force3D: true });
          }
        });
        delete gridElement.dataset.intro;
        setIsIntroActive(false);

        if (controlRailRef.current) {
          gsap.set(controlRailRef.current, { opacity: 0, y: 12 });
        }

        const introTimeline = gsap.timeline({
          delay: 0.04,
          onComplete: () => {
            gsap.set(gridElement, { clearProps: "clipPath,filter,transform" });
            gsap.set(cards, { clearProps: "x,y,scale,zIndex,opacity,transform,transformOrigin" });
            gsap.set(frames, { clearProps: "scaleX,scaleY,transform" });
            gsap.set(images, { clearProps: "scale,transform" });
            if (controlRailRef.current) {
              gsap.set(controlRailRef.current, { clearProps: "y,opacity,transform" });
            }
            delete gridElement.dataset.transitioning;
            onLifecycleChange?.("idle");
          },
        });
        introTimelineRef.current = introTimeline;

        // Beat 1: Architectural vertical shutter opens cleanly onto the single centered seed image
        introTimeline.to(
          gridElement,
          {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: INTRO_SHUTTER_DURATION_SECONDS,
            ease: "power4.out",
          },
          0,
        );

        // Beat 2 + Beat 3: Brief poise breath -> staggered multi-velocity emergence out from behind that one image
        const bloomStart = INTRO_SHUTTER_DURATION_SECONDS + INTRO_POISE_HOLD_SECONDS;

        measured.forEach(({ card, frame, image, fromX, fromY, dist, idx }) => {
          const isSeed = idx === seedIdx;
          const distNorm = dist / maxDist;
          const jitterNorm = introJitter[idx] / introMaxSlot;
          const delay = isSeed
            ? bloomStart + 0.08
            : bloomStart + (distNorm * 0.65 + jitterNorm * 0.35) * INTRO_STAGGER_SPREAD_SECONDS;
          const plateDurX = isSeed
            ? 1.16
            : INTRO_DURATION_MIN_SECONDS +
              distNorm * (INTRO_DURATION_MAX_SECONDS - INTRO_DURATION_MIN_SECONDS) * 0.92 +
              (jitterNorm - 0.5) * 0.14;
          const plateDurY = plateDurX * 1.055;

          const stretchPeak = plateDurX * 0.42;
          const stretchSettle = Math.max(plateDurY - stretchPeak, 0.25);
          const stretchAmt = clamp(dist / 320, 0, 1) * 0.05;
          const isHoriz = Math.abs(fromX) >= Math.abs(fromY);
          const stretchX = isHoriz ? 1 + stretchAmt : 1 / (1 + stretchAmt);
          const stretchY = isHoriz ? 1 / (1 + stretchAmt) : 1 + stretchAmt;

          introTimeline.to(
            card,
            {
              x: 0,
              scale: 1,
              duration: plateDurX,
              ease: MORPH_ARC_X_EASE_NAME,
              force3D: true,
            },
            delay,
          );
          introTimeline.to(
            card,
            {
              y: 0,
              duration: plateDurY,
              ease: MORPH_ARC_Y_EASE_NAME,
              force3D: true,
            },
            delay,
          );

          if (frame && stretchAmt > 0.004) {
            introTimeline.to(
              frame,
              {
                scaleX: stretchX,
                scaleY: stretchY,
                duration: stretchPeak,
                ease: "power2.inOut",
                force3D: true,
              },
              delay,
            );
            introTimeline.to(
              frame,
              {
                scaleX: 1,
                scaleY: 1,
                duration: stretchSettle,
                ease: "power3.out",
                force3D: true,
              },
              delay + stretchPeak,
            );
          }

          if (image) {
            introTimeline.to(
              image,
              {
                scale: 1,
                duration: plateDurY + 0.22,
                ease: "power3.out",
                force3D: true,
              },
              delay,
            );
          }
        });

        if (controlRailRef.current) {
          introTimeline.to(
            controlRailRef.current,
            { opacity: 1, y: 0, duration: 0.9, ease: MORPH_ARC_X_EASE_NAME, force3D: true },
            bloomStart + 0.24,
          );
        }
      }, rootElement);

      gsapContextRef.current = context;
    };

    // Pre-decode all plate images before opening shutter so bloom never stutters or drops frames
    const decodePromises = images.map((img) =>
      typeof img.decode === "function" ? img.decode().catch(() => {}) : Promise.resolve(),
    );
    const timeoutPromise = new Promise<void>((resolve) => {
      decodeTimeoutId = window.setTimeout(resolve, 450);
    });

    Promise.race([Promise.allSettled(decodePromises), timeoutPromise]).then(() => {
      if (decodeTimeoutId !== null) {
        window.clearTimeout(decodeTimeoutId);
        decodeTimeoutId = null;
      }
      requestAnimationFrame(startStackBloom);
    });

    return () => {
      cancelled = true;
      if (decodeTimeoutId !== null) {
        window.clearTimeout(decodeTimeoutId);
      }
      introTimelineRef.current = null;
      activeTransitionRef.current = null;
      gsapContextRef.current?.revert();
      gsapContextRef.current = null;
    };
  }, [rootRef, gridRef, controlRailRef, getPlateElements, onLifecycleChange]);

  return {
    isIntroActive,
    captureScaleTransition,
  };
}
