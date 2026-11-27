import { useEffect, useRef, RefObject, MutableRefObject } from "react";
import {
  CARD_IMAGE_CURSOR_SHIFT_PX,
  CARD_PROXIMITY_FORCE_PX,
  CARD_PUSH_DAMPING,
  CARD_PUSH_MAX_X,
  CARD_PUSH_MAX_Y,
  CARD_PUSH_RADIUS_PX,
  CARD_PUSH_STIFFNESS,
  COLUMN_CONFIGS,
  COLUMN_PROXIMITY_FORCE_PX,
  COLUMN_PROXIMITY_RADIUS_PX,
  COLUMN_PUSH_DAMPING,
  COLUMN_PUSH_MAX_X,
  COLUMN_PUSH_MAX_Y,
  COLUMN_PUSH_STIFFNESS,
  DRUM_EDGE_END,
  DRUM_EDGE_START,
  DRUM_MAX_RECEDE_Z_PX,
  DRUM_MAX_ROTATE_X_DEG,
  DRUM_PERSPECTIVE_PX,
  HORIZON_LINGER_PX,
  IDLE_DRIFT_PX_PER_SEC,
  SEAM_BREATH_MAX_PX,
  VELOCITY_SMOOTH_DAMPING,
  VIEWFINDER_BASE_SCALE,
  VIEWFINDER_PARALLAX_X_PX,
  VIEWFINDER_PARALLAX_Y_PX,
  VIEWFINDER_VEL_BOOST_PX,
  VIEWFINDER_ZOOM_BREATH,
  ZOOM_BREATH_DAMPING,
} from "./constants";

export interface CardElementRefs {
  card: HTMLDivElement | null;
  image: HTMLImageElement | null;
  shadow: HTMLDivElement | null;
}

export interface ColumnScrollParams {
  stageRef: RefObject<HTMLDivElement | null>;
  columnRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  trackRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  cardsRefs: MutableRefObject<CardElementRefs[][]>;
  scrollProgress: number;
  imageGap: number;
  parallaxIntensity: number;
  rollIntensity: number;
  isPaused: boolean;
}

interface CardMetric {
  top: number;
  height: number;
  width: number;
}

interface PushSpring {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function wrap(value: number, span: number): number {
  return ((value % span) + span) % span;
}

/**
 * Pure Scroll Silk Runway engine:
 * - Opposing foreground/background column speeds + silky inertia (scroll only, no drag)
 * - Center-horizon linger + 2-axis diagonal viewfinder parallax + lagged optical zoom breath
 * - Swept-segment away-from-cursor repulsion push with asymptotic tanh rubber-band peaks
 * - Fully pauses rAF and input when inspecting a selected print (zero background CPU)
 */
export function useColumnScroll({
  stageRef,
  columnRefs,
  trackRefs,
  cardsRefs,
  scrollProgress,
  imageGap,
  parallaxIntensity,
  rollIntensity,
  isPaused,
}: ColumnScrollParams) {
  const targetOffsetRef = useRef(0);
  const currentOffsetsRef = useRef<[number, number]>([0, 0]);
  const smoothVelocitiesRef = useRef<[number, number]>([0, 0]);
  const zoomBreathRef = useRef<[number, number]>([0, 0]);
  const lastScrollProgressRef = useRef(scrollProgress);

  const parallaxIntensityRef = useRef(parallaxIntensity);
  parallaxIntensityRef.current = parallaxIntensity;
  const rollIntensityRef = useRef(rollIntensity);
  rollIntensityRef.current = rollIntensity;

  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const resumeLoopRef = useRef<(() => void) | null>(null);
  const pauseLoopRef = useRef<(() => void) | null>(null);

  const columnSpringsRef = useRef<[PushSpring, PushSpring]>([
    { x: 0, y: 0, vx: 0, vy: 0 },
    { x: 0, y: 0, vx: 0, vy: 0 },
  ]);
  const cardSpringsRef = useRef<PushSpring[][]>([[], []]);
  const columnCentersXRef = useRef<[number, number]>([0, 0]);
  const trackYRef = useRef<[number, number]>([0, 0]);
  const cardMetricsRef = useRef<CardMetric[][]>([[], []]);
  const pointerStateRef = useRef({ active: false, localX: 0, localY: 0 });

  const isUserScrollingRef = useRef(false);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isPaused) {
      pointerStateRef.current.active = false;
      pauseLoopRef.current?.();
    } else {
      resumeLoopRef.current?.();
    }
  }, [isPaused]);

  useEffect(() => {
    const delta = scrollProgress - lastScrollProgressRef.current;
    lastScrollProgressRef.current = scrollProgress;

    if (!isPausedRef.current && Math.abs(delta) > 0.0001) {
      targetOffsetRef.current += delta * 1200;
      isUserScrollingRef.current = true;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        isUserScrollingRef.current = false;
      }, 420);
    }
  }, [scrollProgress]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let lastHoverX = 0;
    let lastHoverY = 0;
    let hasLastHover = false;

    const handleWheel = (event: WheelEvent) => {
      if (isPausedRef.current) return;
      event.preventDefault();
      const normalizedDelta =
        event.deltaMode === 1 ? event.deltaY * 26 : event.deltaY * 0.9;
      targetOffsetRef.current += normalizedDelta;

      isUserScrollingRef.current = true;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        isUserScrollingRef.current = false;
      }, 380);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (isPausedRef.current || event.pointerType !== "mouse") return;

      const rect = stage.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;
      pointerStateRef.current.active = true;
      pointerStateRef.current.localX = localX;
      pointerStateRef.current.localY = localY;

      if (hasLastHover) {
        const segX = localX - lastHoverX;
        const segY = localY - lastHoverY;
        const segLenSq = segX * segX + segY * segY;
        const segLen = Math.sqrt(segLenSq);

        if (segLen > 0.5) {
          const speed = Math.min(segLen, 220);
          const dirX = segX / segLen;
          const dirY = segY / segLen;
          const centers = columnCentersXRef.current;
          const colSprings = columnSpringsRef.current;
          const colRadiusSq = COLUMN_PROXIMITY_RADIUS_PX * COLUMN_PROXIMITY_RADIUS_PX;
          const cardRadiusSq = CARD_PUSH_RADIUS_PX * CARD_PUSH_RADIUS_PX;

          for (let col = 0; col < 2; col++) {
            const minX = Math.min(lastHoverX, localX);
            const maxX = Math.max(lastHoverX, localX);
            const closestColX = clamp(centers[col], minX, maxX);
            const distColX = centers[col] - closestColX;
            const colProximity = Math.exp(-(distColX * distColX) / colRadiusSq);

            if (colProximity > 0.04) {
              const approachFromX = centers[col] - lastHoverX;
              const pushSignX =
                Math.abs(approachFromX) > 2 ? Math.sign(approachFromX) : Math.sign(dirX);
              if (dirX * pushSignX > 0) {
                colSprings[col].vx = clamp(
                  colSprings[col].vx + pushSignX * speed * 0.95 * colProximity,
                  -180,
                  180
                );
              }
            }

            const metrics = cardMetricsRef.current[col];
            const cSprings = cardSpringsRef.current[col];
            const trackY = trackYRef.current[col];
            if (!metrics || !cSprings) continue;

            for (let i = 0; i < metrics.length; i++) {
              const m = metrics[i];
              const cs = cSprings[i];
              if (!m || !cs) continue;

              const cardCenterY = m.top + trackY + m.height * 0.5;
              const t = clamp(
                ((centers[col] - lastHoverX) * segX + (cardCenterY - lastHoverY) * segY) /
                segLenSq,
                0,
                1
              );
              const closestX = lastHoverX + segX * t;
              const closestY = lastHoverY + segY * t;

              const dxClosest = centers[col] - closestX;
              const dyClosest = cardCenterY - closestY;
              const distClosestSq = dxClosest * dxClosest + dyClosest * dyClosest;
              if (distClosestSq > cardRadiusSq * 2.8) continue;

              const fromStartX = centers[col] - lastHoverX;
              const fromStartY = cardCenterY - lastHoverY;
              const fromStartLen = Math.hypot(fromStartX, fromStartY);
              if (fromStartLen < 1) continue;

              const awayX = fromStartX / fromStartLen;
              const awayY = fromStartY / fromStartLen;

              const approachDot = dirX * awayX + dirY * awayY;
              if (approachDot > 0.1) {
                const cardProximity = Math.exp(-distClosestSq / cardRadiusSq);
                const impulse = speed * approachDot * cardProximity;
                cs.vx = clamp(cs.vx + awayX * impulse * 3.1, -340, 340);
                cs.vy = clamp(cs.vy + awayY * impulse * 0.9, -110, 110);
              }
            }
          }
        }
      }

      lastHoverX = localX;
      lastHoverY = localY;
      hasLastHover = true;
    };

    const handlePointerLeave = () => {
      pointerStateRef.current.active = false;
      hasLastHover = false;
    };

    stage.addEventListener("wheel", handleWheel, { passive: false });
    stage.addEventListener("pointermove", handlePointerMove);
    stage.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      stage.removeEventListener("wheel", handleWheel);
      stage.removeEventListener("pointermove", handlePointerMove);
      stage.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [stageRef]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let stageHeight = Math.max(stage.clientHeight, 1);
    const trackSpans: number[] = [1, 1];

    const measureLayout = () => {
      stageHeight = Math.max(stage.clientHeight, 1);
      const stageRect = stage.getBoundingClientRect();

      for (let col = 0; col < COLUMN_CONFIGS.length; col++) {
        const colEl = columnRefs.current[col];
        if (colEl) {
          const colRect = colEl.getBoundingClientRect();
          const currentRenderX =
            COLUMN_PUSH_MAX_X * Math.tanh(columnSpringsRef.current[col].x / COLUMN_PUSH_MAX_X);
          columnCentersXRef.current[col] =
            colRect.left - stageRect.left + colRect.width * 0.5 - currentRenderX;
        }

        const track = trackRefs.current[col];
        if (!track) continue;
        trackSpans[col] = Math.max((track.scrollHeight + imageGap) / 2, 1);

        const cards = cardsRefs.current[col] ?? [];
        cardMetricsRef.current[col] = cards.map((entry) => ({
          top: entry.card ? entry.card.offsetTop : 0,
          height: entry.card ? entry.card.offsetHeight : 0,
          width: entry.card ? entry.card.offsetWidth : 0,
        }));

        const prevSprings = cardSpringsRef.current[col];
        cardSpringsRef.current[col] = cards.map(
          (_, idx) => prevSprings[idx] ?? { x: 0, y: 0, vx: 0, vy: 0 }
        );
      }
    };

    measureLayout();

    const resizeObserver = new ResizeObserver(measureLayout);
    resizeObserver.observe(stage);
    trackRefs.current.forEach((track) => {
      if (track) resizeObserver.observe(track);
    });

    let frameId = 0;
    let lastTime = performance.now();
    let isVisible = true;
    let isDisposed = false;

    const stopLoop = () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const startLoop = () => {
      if (isDisposed || !isVisible || document.hidden || isPausedRef.current) return;
      lastTime = performance.now();
      if (!frameId) frameId = requestAnimationFrame(tick);
    };

    pauseLoopRef.current = stopLoop;
    resumeLoopRef.current = startLoop;

    const tick = () => {
      if (isDisposed || !isVisible || isPausedRef.current) {
        frameId = 0;
        return;
      }
      frameId = requestAnimationFrame(tick);

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const dt60 = dt * 60;

      if (!prefersReducedMotion && !isUserScrollingRef.current) {
        targetOffsetRef.current += IDLE_DRIFT_PX_PER_SEC * dt;
      }

      const halfStage = stageHeight * 0.5;
      const velDamp = 1 - Math.pow(1 - VELOCITY_SMOOTH_DAMPING, dt60);
      const zoomDamp = 1 - Math.pow(1 - ZOOM_BREATH_DAMPING, dt60);

      const springSteps = Math.max(1, Math.ceil(dt / (1 / 120)));
      const subDt = dt / springSteps;
      const pointer = pointerStateRef.current;
      const colRadiusSq = COLUMN_PROXIMITY_RADIUS_PX * COLUMN_PROXIMITY_RADIUS_PX;
      const cardRadiusSq = CARD_PUSH_RADIUS_PX * CARD_PUSH_RADIUS_PX;

      for (let col = 0; col < COLUMN_CONFIGS.length; col++) {
        const colEl = columnRefs.current[col];
        const track = trackRefs.current[col];
        const cfg = COLUMN_CONFIGS[col];
        const span = trackSpans[col];
        if (!track || span <= 1) continue;

        if (colEl) {
          const s = columnSpringsRef.current[col];
          if (prefersReducedMotion) {
            s.x = 0;
            s.y = 0;
            s.vx = 0;
            s.vy = 0;
            colEl.style.transform = "translate3d(0px, 0px, 0)";
          } else {
            let targetColX = 0;
            if (pointer.active) {
              const awayX = columnCentersXRef.current[col] - pointer.localX;
              if (Math.abs(awayX) > 2 && Math.abs(awayX) < COLUMN_PROXIMITY_RADIUS_PX * 1.4) {
                const falloff = Math.exp(-(awayX * awayX) / colRadiusSq);
                targetColX = Math.tanh(awayX / 75) * COLUMN_PROXIMITY_FORCE_PX * falloff;
              }
            }

            for (let step = 0; step < springSteps; step++) {
              const ax = (targetColX - s.x) * COLUMN_PUSH_STIFFNESS - s.vx * COLUMN_PUSH_DAMPING;
              const ay = -s.y * COLUMN_PUSH_STIFFNESS - s.vy * COLUMN_PUSH_DAMPING;
              s.vx += ax * subDt;
              s.vy += ay * subDt;
              s.x += s.vx * subDt;
              s.y += s.vy * subDt;
            }

            const renderColX = COLUMN_PUSH_MAX_X * Math.tanh(s.x / COLUMN_PUSH_MAX_X);
            const renderColY = COLUMN_PUSH_MAX_Y * Math.tanh(s.y / COLUMN_PUSH_MAX_Y);
            colEl.style.transform = `translate3d(${renderColX.toFixed(2)}px, ${renderColY.toFixed(2)}px, 0)`;
          }
        }

        const prevOffset = currentOffsetsRef.current[col];
        if (prefersReducedMotion) {
          currentOffsetsRef.current[col] = targetOffsetRef.current;
          smoothVelocitiesRef.current[col] = 0;
          zoomBreathRef.current[col] = 0;
        } else {
          const damp = 1 - Math.pow(1 - cfg.scrollDamping, dt60);
          currentOffsetsRef.current[col] +=
            (targetOffsetRef.current - currentOffsetsRef.current[col]) * damp;

          const instantVel =
            dt > 0.0005 ? (currentOffsetsRef.current[col] - prevOffset) / (dt * 1100) : 0;
          smoothVelocitiesRef.current[col] +=
            (instantVel - smoothVelocitiesRef.current[col]) * velDamp;

          const targetZoom = clamp(Math.abs(smoothVelocitiesRef.current[col]), 0, 1.3);
          zoomBreathRef.current[col] += (targetZoom - zoomBreathRef.current[col]) * zoomDamp;
        }

        const rawPos =
          currentOffsetsRef.current[col] * cfg.direction * cfg.speedMultiplier +
          span * cfg.initialOffsetRatio;
        const trackY = -wrap(rawPos, span);
        trackYRef.current[col] = trackY;

        const seamShiftX = prefersReducedMotion
          ? 0
          : (col === 0 ? -1 : 1) * zoomBreathRef.current[col] * SEAM_BREATH_MAX_PX;

        track.style.transform = `translate3d(${seamShiftX.toFixed(2)}px, ${trackY.toFixed(2)}px, 0)`;

        const cards = cardsRefs.current[col] ?? [];
        const metrics = cardMetricsRef.current[col] ?? [];
        const cSprings = cardSpringsRef.current[col] ?? [];
        const innerScale = prefersReducedMotion
          ? 1.06
          : VIEWFINDER_BASE_SCALE + zoomBreathRef.current[col] * VIEWFINDER_ZOOM_BREATH;
        const velBoost = prefersReducedMotion
          ? 0
          : clamp(smoothVelocitiesRef.current[col], -1.25, 1.25) *
          VIEWFINDER_VEL_BOOST_PX *
          cfg.direction;

        for (let i = 0; i < cards.length; i++) {
          const entry = cards[i];
          const metric = metrics[i];
          const cs = cSprings[i];
          if (!entry?.card || !entry?.image || !metric || metric.height <= 0 || !cs) continue;

          const cardTop = metric.top + trackY;
          const cardBottom = cardTop + metric.height;
          if (cardBottom < -140 || cardTop > stageHeight + 140) {
            cs.x *= 0.85;
            cs.y *= 0.85;
            cs.vx *= 0.85;
            cs.vy *= 0.85;
            continue;
          }

          if (prefersReducedMotion) {
            entry.card.style.transform = "translate3d(0px, 0px, 0)";
            entry.image.style.transform = "translate3d(0, 0, 0) scale(1.06)";
            if (entry.shadow) entry.shadow.style.opacity = "0";
            continue;
          }

          const cardCenterY = cardTop + metric.height * 0.5;
          const normY = clamp((cardCenterY - halfStage) / halfStage, -1, 1);
          const lingerY = -Math.sin(normY * Math.PI) * HORIZON_LINGER_PX;

          let targetCardX = 0;
          let targetCardY = 0;
          if (pointer.active) {
            const awayX = columnCentersXRef.current[col] - pointer.localX;
            const awayY = cardCenterY - pointer.localY;
            const distSq = awayX * awayX + awayY * awayY;
            if (distSq > 4 && distSq < cardRadiusSq * 3.0) {
              const falloff = Math.exp(-distSq / cardRadiusSq);
              targetCardX = Math.tanh(awayX / 65) * CARD_PROXIMITY_FORCE_PX * falloff;
              targetCardY = Math.tanh(awayY / 85) * (CARD_PROXIMITY_FORCE_PX * 0.45) * falloff;
            }
          }

          for (let step = 0; step < springSteps; step++) {
            const ax = (targetCardX - cs.x) * CARD_PUSH_STIFFNESS - cs.vx * CARD_PUSH_DAMPING;
            const ay = (targetCardY - cs.y) * CARD_PUSH_STIFFNESS - cs.vy * CARD_PUSH_DAMPING;
            cs.vx += ax * subDt;
            cs.vy += ay * subDt;
            cs.x += cs.vx * subDt;
            cs.y += cs.vy * subDt;
          }

          const renderCardX = CARD_PUSH_MAX_X * Math.tanh(cs.x / CARD_PUSH_MAX_X);
          const renderCardY = CARD_PUSH_MAX_Y * Math.tanh(cs.y / CARD_PUSH_MAX_Y);

          // IMAX Drum Fold: dead-flat in center zone, hinges backward into depth at top & bottom edges
          const rollStrength = rollIntensityRef.current;
          const absNorm = Math.abs(normY);
          const rawEdge = clamp(
            (absNorm - DRUM_EDGE_START) / (DRUM_EDGE_END - DRUM_EDGE_START),
            0,
            1
          );
          const edgeEase = rawEdge * rawEdge * (3 - 2 * rawEdge);

          if (edgeEase > 0.001 && rollStrength > 0.01) {
            const isTopEdge = normY < 0;
            entry.card.style.transformOrigin = isTopEdge ? "50% 100%" : "50% 0%";
            const rotateXDeg =
              (isTopEdge ? 1 : -1) * edgeEase * DRUM_MAX_ROTATE_X_DEG * rollStrength;
            const recedeZ = -edgeEase * DRUM_MAX_RECEDE_Z_PX * rollStrength;
            entry.card.style.transform = `perspective(${DRUM_PERSPECTIVE_PX}px) translate3d(${renderCardX.toFixed(2)}px, ${(lingerY + renderCardY).toFixed(2)}px, ${recedeZ.toFixed(2)}px) rotateX(${rotateXDeg.toFixed(2)}deg)`;

            if (entry.shadow) {
              entry.shadow.dataset.edge = isTopEdge ? "top" : "bottom";
              entry.shadow.style.opacity = Math.min(edgeEase * 1.05 * rollStrength, 1).toFixed(3);
            }
          } else {
            entry.card.style.transformOrigin = "50% 50%";
            entry.card.style.transform = `translate3d(${renderCardX.toFixed(2)}px, ${(lingerY + renderCardY).toFixed(2)}px, 0)`;
            if (entry.shadow && entry.shadow.style.opacity !== "0") {
              entry.shadow.style.opacity = "0";
            }
          }

          const pStrength = parallaxIntensityRef.current;
          const sCurve = Math.sin(normY * Math.PI * 0.5);
          const rawParallaxY =
            (sCurve * VIEWFINDER_PARALLAX_Y_PX * cfg.direction + velBoost) * pStrength;
          const diagonalPanX =
            sCurve * VIEWFINDER_PARALLAX_X_PX * (col === 0 ? 1 : -1) * pStrength;

          const cursorImgX = -(renderCardX / CARD_PUSH_MAX_X) * CARD_IMAGE_CURSOR_SHIFT_PX;
          const cursorImgY = -(renderCardY / CARD_PUSH_MAX_Y) * (CARD_IMAGE_CURSOR_SHIFT_PX * 0.6);

          const maxSafeX = metric.width * (innerScale - 1) * 0.45;
          const maxSafeY = metric.height * (innerScale - 1) * 0.46;
          const parallaxX = clamp(diagonalPanX + cursorImgX, -maxSafeX, maxSafeX);
          const parallaxY = clamp(rawParallaxY + cursorImgY, -maxSafeY, maxSafeY);

          entry.image.style.transform = `translate3d(${parallaxX.toFixed(2)}px, ${parallaxY.toFixed(2)}px, 0) scale(${innerScale.toFixed(4)})`;
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries[0]?.isIntersecting ?? true;
          if (visible !== isVisible) {
            isVisible = visible;
            if (isVisible) startLoop();
            else stopLoop();
          }
        },
        { threshold: 0 }
      );
      observer.observe(stage);
    }

    startLoop();
    return () => {
      isDisposed = true;
      pauseLoopRef.current = null;
      resumeLoopRef.current = null;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      observer?.disconnect();
      resizeObserver.disconnect();
      stopLoop();
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [stageRef, columnRefs, trackRefs, cardsRefs, imageGap]);
}
