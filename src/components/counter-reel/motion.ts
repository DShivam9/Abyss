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
  captureScroll: boolean;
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

function stepPushSpring(
  spring: PushSpring,
  targetX: number,
  targetY: number,
  stiffness: number,
  damping: number,
  steps: number,
  subDt: number,
) {
  for (let step = 0; step < steps; step++) {
    const ax = (targetX - spring.x) * stiffness - spring.vx * damping;
    const ay = (targetY - spring.y) * stiffness - spring.vy * damping;
    spring.vx += ax * subDt;
    spring.vy += ay * subDt;
    spring.x += spring.vx * subDt;
    spring.y += spring.vy * subDt;
  }
}

// Swept-segment cursor collision so fast pointer flicks push columns and cards without tunneling
function applyPointerRepulsion(
  lastX: number,
  lastY: number,
  localX: number,
  localY: number,
  columnCentersX: [number, number],
  columnSprings: [PushSpring, PushSpring],
  cardMetrics: CardMetric[][],
  cardSprings: PushSpring[][],
  trackYList: [number, number],
) {
  const segX = localX - lastX;
  const segY = localY - lastY;
  const segLenSq = segX * segX + segY * segY;
  const segLen = Math.sqrt(segLenSq);
  if (segLen <= 0.5) return;

  const speed = Math.min(segLen, 220);
  const dirX = segX / segLen;
  const dirY = segY / segLen;
  const colRadiusSq = COLUMN_PROXIMITY_RADIUS_PX * COLUMN_PROXIMITY_RADIUS_PX;
  const cardRadiusSq = CARD_PUSH_RADIUS_PX * CARD_PUSH_RADIUS_PX;

  for (let col = 0; col < 2; col++) {
    const minX = Math.min(lastX, localX);
    const maxX = Math.max(lastX, localX);
    const closestColX = clamp(columnCentersX[col], minX, maxX);
    const distColX = columnCentersX[col] - closestColX;
    const colProximity = Math.exp(-(distColX * distColX) / colRadiusSq);

    if (colProximity > 0.04) {
      const approachFromX = columnCentersX[col] - lastX;
      const pushSignX = Math.abs(approachFromX) > 2 ? Math.sign(approachFromX) : Math.sign(dirX);
      if (dirX * pushSignX > 0) {
        columnSprings[col].vx = clamp(
          columnSprings[col].vx + pushSignX * speed * 0.95 * colProximity,
          -180,
          180,
        );
      }
    }

    const metrics = cardMetrics[col];
    const springs = cardSprings[col];
    const trackY = trackYList[col];
    if (!metrics || !springs) continue;

    for (let i = 0; i < metrics.length; i++) {
      const cardMetric = metrics[i];
      const cardSpring = springs[i];
      if (!cardMetric || !cardSpring) continue;

      const cardCenterY = cardMetric.top + trackY + cardMetric.height * 0.5;
      const projection = clamp(
        ((columnCentersX[col] - lastX) * segX + (cardCenterY - lastY) * segY) / segLenSq,
        0,
        1,
      );
      const closestX = lastX + segX * projection;
      const closestY = lastY + segY * projection;

      const dxClosest = columnCentersX[col] - closestX;
      const dyClosest = cardCenterY - closestY;
      const distClosestSq = dxClosest * dxClosest + dyClosest * dyClosest;
      if (distClosestSq > cardRadiusSq * 2.8) continue;

      const fromStartX = columnCentersX[col] - lastX;
      const fromStartY = cardCenterY - lastY;
      const fromStartLen = Math.hypot(fromStartX, fromStartY);
      if (fromStartLen < 1) continue;

      const awayX = fromStartX / fromStartLen;
      const awayY = fromStartY / fromStartLen;
      const approachDot = dirX * awayX + dirY * awayY;

      if (approachDot > 0.1) {
        const cardProximity = Math.exp(-distClosestSq / cardRadiusSq);
        const impulse = speed * approachDot * cardProximity;
        cardSpring.vx = clamp(cardSpring.vx + awayX * impulse * 3.1, -340, 340);
        cardSpring.vy = clamp(cardSpring.vy + awayY * impulse * 0.9, -110, 110);
      }
    }
  }
}

/**
 * Dual-column parallax scroll engine:
 * - Opposing column speeds with frame-rate-independent damping
 * - Center-horizon linger, diagonal inner image parallax, and edge roll perspective
 * - Swept-segment away-from-cursor repulsion springs
 * - Pauses rAF when offscreen, hidden, inspecting, or when reduced motion is idle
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
  captureScroll,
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
  const captureScrollRef = useRef(captureScroll);
  captureScrollRef.current = captureScroll;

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
      resumeLoopRef.current?.();
    }
  }, [scrollProgress]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let lastHoverX = 0;
    let lastHoverY = 0;
    let hasLastHover = false;

    const handleWheel = (event: WheelEvent) => {
      if (isPausedRef.current || !captureScrollRef.current) return;
      event.preventDefault();
      const normalizedDelta = event.deltaMode === 1 ? event.deltaY * 26 : event.deltaY * 0.9;
      targetOffsetRef.current += normalizedDelta;

      isUserScrollingRef.current = true;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        isUserScrollingRef.current = false;
      }, 380);
      resumeLoopRef.current?.();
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
        applyPointerRepulsion(
          lastHoverX,
          lastHoverY,
          localX,
          localY,
          columnCentersXRef.current,
          columnSpringsRef.current,
          cardMetricsRef.current,
          cardSpringsRef.current,
          trackYRef.current,
        );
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
    stage.addEventListener("pointermove", handlePointerMove, { passive: true });
    stage.addEventListener("pointerleave", handlePointerLeave, { passive: true });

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

    const renderFrame = (dt: number) => {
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
          const columnSpring = columnSpringsRef.current[col];
          if (prefersReducedMotion) {
            columnSpring.x = 0;
            columnSpring.y = 0;
            columnSpring.vx = 0;
            columnSpring.vy = 0;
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

            stepPushSpring(
              columnSpring,
              targetColX,
              0,
              COLUMN_PUSH_STIFFNESS,
              COLUMN_PUSH_DAMPING,
              springSteps,
              subDt,
            );

            const renderColX = COLUMN_PUSH_MAX_X * Math.tanh(columnSpring.x / COLUMN_PUSH_MAX_X);
            const renderColY = COLUMN_PUSH_MAX_Y * Math.tanh(columnSpring.y / COLUMN_PUSH_MAX_Y);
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
        const springs = cardSpringsRef.current[col] ?? [];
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
          const cardMetric = metrics[i];
          const cardSpring = springs[i];
          if (!entry?.card || !entry?.image || !cardMetric || cardMetric.height <= 0 || !cardSpring)
            continue;

          const cardTop = cardMetric.top + trackY;
          const cardBottom = cardTop + cardMetric.height;
          if (cardBottom < -140 || cardTop > stageHeight + 140) {
            cardSpring.x *= 0.85;
            cardSpring.y *= 0.85;
            cardSpring.vx *= 0.85;
            cardSpring.vy *= 0.85;
            continue;
          }

          if (prefersReducedMotion) {
            entry.card.style.transform = "translate3d(0px, 0px, 0)";
            entry.image.style.transform = "translate3d(0, 0, 0) scale(1.06)";
            if (entry.shadow) entry.shadow.style.opacity = "0";
            continue;
          }

          const cardCenterY = cardTop + cardMetric.height * 0.5;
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

          stepPushSpring(
            cardSpring,
            targetCardX,
            targetCardY,
            CARD_PUSH_STIFFNESS,
            CARD_PUSH_DAMPING,
            springSteps,
            subDt,
          );

          const renderCardX = CARD_PUSH_MAX_X * Math.tanh(cardSpring.x / CARD_PUSH_MAX_X);
          const renderCardY = CARD_PUSH_MAX_Y * Math.tanh(cardSpring.y / CARD_PUSH_MAX_Y);

          const rollStrength = rollIntensityRef.current;
          const absNorm = Math.abs(normY);
          const rawEdge = clamp(
            (absNorm - DRUM_EDGE_START) / (DRUM_EDGE_END - DRUM_EDGE_START),
            0,
            1,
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
          const diagonalPanX = sCurve * VIEWFINDER_PARALLAX_X_PX * (col === 0 ? 1 : -1) * pStrength;

          const cursorImgX = -(renderCardX / CARD_PUSH_MAX_X) * CARD_IMAGE_CURSOR_SHIFT_PX;
          const cursorImgY = -(renderCardY / CARD_PUSH_MAX_Y) * (CARD_IMAGE_CURSOR_SHIFT_PX * 0.6);

          const maxSafeX = cardMetric.width * (innerScale - 1) * 0.45;
          const maxSafeY = cardMetric.height * (innerScale - 1) * 0.46;
          const parallaxX = clamp(diagonalPanX + cursorImgX, -maxSafeX, maxSafeX);
          const parallaxY = clamp(rawParallaxY + cursorImgY, -maxSafeY, maxSafeY);

          entry.image.style.transform = `translate3d(${parallaxX.toFixed(2)}px, ${parallaxY.toFixed(2)}px, 0) scale(${innerScale.toFixed(4)})`;
        }
      }
    };

    const tick = () => {
      if (isDisposed || !isVisible || isPausedRef.current) {
        frameId = 0;
        return;
      }

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      renderFrame(dt);

      // Under reduced motion, render once per scroll/resize update instead of looping forever
      if (prefersReducedMotion) {
        frameId = 0;
        return;
      }

      frameId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (isDisposed || !isVisible || document.hidden || isPausedRef.current) return;
      lastTime = performance.now();
      if (!frameId) frameId = requestAnimationFrame(tick);
    };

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
          (_, idx) => prevSprings[idx] ?? { x: 0, y: 0, vx: 0, vy: 0 },
        );
      }

      if (prefersReducedMotion) startLoop();
    };

    measureLayout();

    const resizeObserver = new ResizeObserver(measureLayout);
    resizeObserver.observe(stage);
    trackRefs.current.forEach((track) => {
      if (track) resizeObserver.observe(track);
    });

    pauseLoopRef.current = stopLoop;
    resumeLoopRef.current = startLoop;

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
        { threshold: 0 },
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
