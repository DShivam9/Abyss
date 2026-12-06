import { useEffect, useRef, type RefObject } from "react";

import { playToggleSfx } from "./audio";
import {
  ANCHOR_MIN_X,
  ANCHOR_RIGHT_INSET,
  BEAD_RADIUS,
  CORD_HIT_RADIUS,
  DEFAULT_FRAME_DELTA,
  DEFAULT_THEME_TOGGLE_CONFIG,
  FALLBACK_CANVAS_HEIGHT,
  FALLBACK_CANVAS_WIDTH,
  FOB_BASE_WIDTH,
  FOB_HEIGHT,
  FOB_TOP_WIDTH,
  LAMP_ENGAGE_VIBRATE_MS,
  LAMP_RELEASE_VIBRATE_PATTERN,
  MAX_DELTA_TIME,
  PULL_HORIZONTAL_FACTOR,
  PULL_MAX_STRETCH,
  PULL_STRETCH_SCALE,
  PULL_TRIGGER_OFFSET,
  SETTLE_SPARK_EPSILON,
  SETTLE_VELOCITY_EPSILON,
  SPARK_DECAY,
  SPARK_MIN_VISIBLE,
  STAGE_PRIMED_SCALE,
  STAGE_RELEASE_RESET_MS,
  STAGE_RELEASE_SCALE,
  VERLET_DAMPING_NORMAL,
  VERLET_DAMPING_REDUCED,
  VERLET_GRAVITY,
  VERLET_ITERATIONS,
} from "./config";

interface UseLampCordProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  lampIconStageRef: RefObject<HTMLDivElement | null>;
  variant: "dial" | "lamp";
  theme: "dark" | "light";
  onToggleTheme: () => void;
  enableAudio?: boolean;
  dpr?: number;
  reducedMotion?: boolean;
}

interface CordBead {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
  pinned: boolean;
}

export function useLampCord({
  canvasRef,
  containerRef,
  lampIconStageRef,
  variant,
  theme,
  onToggleTheme,
  enableAudio = true,
  dpr = 1,
  reducedMotion = false,
}: UseLampCordProps) {
  const latestRef = useRef({ theme, onToggleTheme, enableAudio, dpr, reducedMotion });
  latestRef.current = { theme, onToggleTheme, enableAudio, dpr, reducedMotion };
  const wakeRef = useRef<(() => void) | null>(null);

  // Redraw sleeping canvas immediately when theme or DPR changes
  useEffect(() => {
    wakeRef.current?.();
  }, [theme, dpr]);

  // Run Verlet physics loop and scoped pointer drag handlers while lamp variant is active
  useEffect(() => {
    if (variant !== "lamp") return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const segmentCount = DEFAULT_THEME_TOGGLE_CONFIG.chainSegments;
    const segmentLength = DEFAULT_THEME_TOGGLE_CONFIG.segmentLength;
    const restLength = segmentCount * segmentLength;

    let containerWidth = container.clientWidth || FALLBACK_CANVAS_WIDTH;
    let containerHeight = container.clientHeight || FALLBACK_CANVAS_HEIGHT;
    const beads = createCordBeads(segmentCount, segmentLength, getAnchorX(containerWidth));

    let rafId = 0;
    let lastTime = 0;
    let isVisible = true;
    let isDragging = false;
    let isPrimed = false;
    let targetX = getAnchorX(containerWidth);
    let targetY = restLength;
    let spark = 0;
    let releaseTimer: ReturnType<typeof setTimeout> | null = null;

    const syncCanvasSize = () => {
      containerWidth = container.clientWidth || FALLBACK_CANVAS_WIDTH;
      containerHeight = container.clientHeight || FALLBACK_CANVAS_HEIGHT;
      const currentDpr = latestRef.current.dpr;
      canvas.width = Math.round(containerWidth * currentDpr);
      canvas.height = Math.round(containerHeight * currentDpr);
      ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
    };

    const frame = (now: number) => {
      rafId = 0;
      if (!isVisible || document.hidden) return;

      const latest = latestRef.current;
      const expectedWidth = Math.round(containerWidth * latest.dpr);
      const expectedHeight = Math.round(containerHeight * latest.dpr);
      if (canvas.width !== expectedWidth || canvas.height !== expectedHeight) {
        syncCanvasSize();
      }

      const rawDt = lastTime ? (now - lastTime) / 1000 : DEFAULT_FRAME_DELTA;
      const dt = Math.min(rawDt, MAX_DELTA_TIME);
      lastTime = now;
      const dtRatio = dt * 60;

      const maxMovement = stepCordPhysics({
        beads,
        segmentLength,
        anchorX: getAnchorX(containerWidth),
        dtRatio,
        reducedMotion: latest.reducedMotion,
        isDragging,
        targetX,
        targetY,
      });

      if (spark > 0) {
        spark *= Math.pow(SPARK_DECAY, dtRatio);
        if (spark < SETTLE_SPARK_EPSILON) spark = 0;
      }

      drawLampCord({
        ctx,
        beads,
        containerWidth,
        containerHeight,
        isLight: latest.theme === "light",
        spark,
      });

      if (isDragging || maxMovement > SETTLE_VELOCITY_EPSILON || spark > 0) {
        rafId = requestAnimationFrame(frame);
      }
    };

    const wake = () => {
      if (!rafId && isVisible && !document.hidden) {
        lastTime = 0;
        rafId = requestAnimationFrame(frame);
      }
    };
    wakeRef.current = wake;

    const onPointerDown = (event: PointerEvent) => {
      const tip = beads[beads.length - 1];
      const rect = canvas.getBoundingClientRect();
      const pointerX = event.clientX - rect.left;
      const pointerY = event.clientY - rect.top;

      if (Math.hypot(pointerX - tip.x, pointerY - tip.y) < CORD_HIT_RADIUS) {
        isDragging = true;
        isPrimed = false;
        targetX = pointerX;
        targetY = pointerY;
        try {
          canvas.setPointerCapture?.(event.pointerId);
        } catch {
          // Pointer capture unsupported or rejected
        }
        wake();
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!isDragging) return;
      const rect = canvas.getBoundingClientRect();
      const pointerX = event.clientX - rect.left;
      const pointerY = event.clientY - rect.top;
      const anchorX = getAnchorX(containerWidth);

      targetX = anchorX + (pointerX - anchorX) * PULL_HORIZONTAL_FACTOR;
      const stretchY = pointerY - restLength;
      targetY =
        stretchY > 0
          ? restLength + PULL_MAX_STRETCH * Math.tanh(stretchY / PULL_STRETCH_SCALE)
          : restLength;

      if (targetY - restLength >= PULL_TRIGGER_OFFSET) {
        if (!isPrimed) {
          isPrimed = true;
          spark = 1;
          playToggleSfx("engage", latestRef.current.enableAudio);
          if (lampIconStageRef.current) {
            lampIconStageRef.current.style.transform = `scale(${STAGE_PRIMED_SCALE})`;
          }
          if (typeof navigator !== "undefined" && navigator.vibrate) {
            navigator.vibrate(LAMP_ENGAGE_VIBRATE_MS);
          }
        }
      } else if (isPrimed) {
        isPrimed = false;
        if (lampIconStageRef.current) lampIconStageRef.current.style.transform = "";
      }
      wake();
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (lampIconStageRef.current) lampIconStageRef.current.style.transform = "";
      try {
        canvas.releasePointerCapture?.(event.pointerId);
      } catch {
        // Ignore if pointer was not captured
      }

      if (isPrimed) {
        latestRef.current.onToggleTheme();
        if (lampIconStageRef.current) {
          lampIconStageRef.current.style.transform = `scale(${STAGE_RELEASE_SCALE})`;
          if (releaseTimer) clearTimeout(releaseTimer);
          releaseTimer = setTimeout(() => {
            if (lampIconStageRef.current) lampIconStageRef.current.style.transform = "";
          }, STAGE_RELEASE_RESET_MS);
        }
        playToggleSfx("release", latestRef.current.enableAudio);
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate(LAMP_RELEASE_VIBRATE_PATTERN);
        }
        isPrimed = false;
      }
      wake();
    };

    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSize();
      wake();
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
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

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);

    syncCanvasSize();
    wake();

    return () => {
      wakeRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      if (releaseTimer) clearTimeout(releaseTimer);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
    };
  }, [variant, canvasRef, containerRef, lampIconStageRef]);
}

function getAnchorX(containerWidth: number): number {
  return Math.max(ANCHOR_MIN_X, containerWidth - ANCHOR_RIGHT_INSET);
}

function createCordBeads(segmentCount: number, segmentLength: number, anchorX: number): CordBead[] {
  const restLength = segmentCount * segmentLength;
  return Array.from({ length: segmentCount + 1 }, (_, index) => ({
    x: anchorX,
    y: (index / segmentCount) * restLength,
    oldX: anchorX,
    oldY: (index / segmentCount) * restLength,
    pinned: index === 0,
  }));
}

// Advances Verlet integration and relaxation constraints, returning peak bead displacement
function stepCordPhysics(params: {
  beads: CordBead[];
  segmentLength: number;
  anchorX: number;
  dtRatio: number;
  reducedMotion: boolean;
  isDragging: boolean;
  targetX: number;
  targetY: number;
}): number {
  const { beads, segmentLength, anchorX, dtRatio, reducedMotion, isDragging, targetX, targetY } =
    params;

  const damping = Math.pow(reducedMotion ? VERLET_DAMPING_REDUCED : VERLET_DAMPING_NORMAL, dtRatio);
  const gravityStep = VERLET_GRAVITY * dtRatio;

  beads[0].x = anchorX;
  beads[0].y = 0;

  let maxMovement = 0;
  const tipIndex = beads.length - 1;

  for (let index = 1; index < beads.length; index += 1) {
    const bead = beads[index];
    if (index === tipIndex && isDragging) {
      bead.x = targetX;
      bead.y = targetY;
      bead.oldX = targetX;
      bead.oldY = targetY;
      continue;
    }

    const velocityX = (bead.x - bead.oldX) * damping;
    const velocityY = (bead.y - bead.oldY) * damping;
    bead.oldX = bead.x;
    bead.oldY = bead.y;
    bead.x += velocityX;
    bead.y += velocityY + gravityStep;
  }

  for (let iter = 0; iter < VERLET_ITERATIONS; iter += 1) {
    for (let index = 0; index < tipIndex; index += 1) {
      const first = beads[index];
      const second = beads[index + 1];
      const deltaX = second.x - first.x;
      const deltaY = second.y - first.y;
      const distance = Math.hypot(deltaX, deltaY);
      const correction = (distance - segmentLength) / (distance || 1);

      if (!first.pinned) {
        first.x += deltaX * 0.5 * correction;
        first.y += deltaY * 0.5 * correction;
      }
      if (!second.pinned && !(index + 1 === tipIndex && isDragging)) {
        second.x -= deltaX * 0.5 * correction;
        second.y -= deltaY * 0.5 * correction;
      }
    }
  }

  for (let index = 1; index < beads.length; index += 1) {
    const bead = beads[index];
    const movement = Math.hypot(bead.x - bead.oldX, bead.y - bead.oldY);
    if (movement > maxMovement) {
      maxMovement = movement;
    }
  }

  return maxMovement;
}

function drawLampCord(params: {
  ctx: CanvasRenderingContext2D;
  beads: CordBead[];
  containerWidth: number;
  containerHeight: number;
  isLight: boolean;
  spark: number;
}): void {
  const { ctx, beads, containerWidth, containerHeight, isLight, spark } = params;

  ctx.clearRect(0, 0, containerWidth, containerHeight);

  // Wire core connecting beads
  ctx.beginPath();
  ctx.moveTo(beads[0].x, beads[0].y);
  for (let index = 1; index < beads.length - 1; index += 1) {
    ctx.quadraticCurveTo(
      beads[index].x,
      beads[index].y,
      (beads[index].x + beads[index + 1].x) / 2,
      (beads[index].y + beads[index + 1].y) / 2,
    );
  }
  ctx.strokeStyle = isLight ? "#71717a" : "#444450";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Metallic chain beads
  for (let index = 1; index < beads.length - 1; index += 1) {
    const bead = beads[index];
    ctx.beginPath();
    ctx.arc(bead.x, bead.y, BEAD_RADIUS, 0, Math.PI * 2);

    const beadGradient = ctx.createRadialGradient(
      bead.x - 0.7,
      bead.y - 0.7,
      0.4,
      bead.x,
      bead.y,
      BEAD_RADIUS,
    );
    if (isLight) {
      beadGradient.addColorStop(0, "#ffffff");
      beadGradient.addColorStop(0.5, "#d4d4d8");
      beadGradient.addColorStop(1, "#8e8e98");
    } else {
      beadGradient.addColorStop(0, "#a1a1aa");
      beadGradient.addColorStop(0.5, "#484852");
      beadGradient.addColorStop(1, "#18181c");
    }
    ctx.fillStyle = beadGradient;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(bead.x - 0.8, bead.y - 0.8, 0.7, 0, Math.PI * 2);
    ctx.fillStyle = isLight ? "#ffffff" : "rgba(255,255,255,0.6)";
    ctx.fill();
  }

  // Bell fob at cord tip
  const tip = beads[beads.length - 1];
  const previous = beads[beads.length - 2];
  const angle = Math.atan2(tip.y - previous.y, tip.x - previous.x) - Math.PI / 2;

  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.rotate(angle);

  ctx.shadowColor = isLight ? "rgba(0, 0, 0, 0.18)" : "rgba(0, 0, 0, 0.8)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;

  ctx.beginPath();
  ctx.roundRect(-FOB_TOP_WIDTH - 1, -4, (FOB_TOP_WIDTH + 1) * 2, 4.5, 2);
  ctx.fillStyle = isLight ? "#d4d4d8" : "#27272a";
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-FOB_TOP_WIDTH, 0);
  ctx.bezierCurveTo(
    -FOB_TOP_WIDTH - 1,
    10,
    -FOB_BASE_WIDTH - 1.5,
    26,
    -FOB_BASE_WIDTH,
    FOB_HEIGHT - 4,
  );
  ctx.quadraticCurveTo(-FOB_BASE_WIDTH, FOB_HEIGHT, 0, FOB_HEIGHT);
  ctx.quadraticCurveTo(FOB_BASE_WIDTH, FOB_HEIGHT, FOB_BASE_WIDTH, FOB_HEIGHT - 4);
  ctx.bezierCurveTo(FOB_BASE_WIDTH + 1.5, 26, FOB_TOP_WIDTH + 1, 10, FOB_TOP_WIDTH, 0);
  ctx.closePath();

  const fobGradient = ctx.createLinearGradient(-FOB_BASE_WIDTH, 0, FOB_BASE_WIDTH, 0);
  if (isLight) {
    fobGradient.addColorStop(0, "#9e9ea8");
    fobGradient.addColorStop(0.2, "#dedee6");
    fobGradient.addColorStop(0.5, "#ffffff");
    fobGradient.addColorStop(0.8, "#d4d4dc");
    fobGradient.addColorStop(1, "#92929e");
  } else {
    fobGradient.addColorStop(0, "#141418");
    fobGradient.addColorStop(0.25, "#32323e");
    fobGradient.addColorStop(0.5, "#4a4a58");
    fobGradient.addColorStop(0.75, "#22222a");
    fobGradient.addColorStop(1, "#0c0c0f");
  }
  ctx.fillStyle = fobGradient;
  ctx.fill();

  ctx.shadowColor = "transparent";

  ctx.strokeStyle = isLight ? "rgba(0, 0, 0, 0.15)" : "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-FOB_TOP_WIDTH - 1, 9);
  ctx.lineTo(FOB_TOP_WIDTH + 1, 9);
  ctx.moveTo(-FOB_TOP_WIDTH - 2, 14);
  ctx.lineTo(FOB_TOP_WIDTH + 2, 14);
  ctx.moveTo(-FOB_BASE_WIDTH + 2, FOB_HEIGHT - 9);
  ctx.lineTo(FOB_BASE_WIDTH - 2, FOB_HEIGHT - 9);
  ctx.stroke();

  ctx.strokeStyle = isLight ? "rgba(255, 255, 255, 0.95)" : "rgba(255, 255, 255, 0.4)";
  ctx.beginPath();
  ctx.moveTo(-0.5, 1);
  ctx.lineTo(-1.5, FOB_HEIGHT - 4);
  ctx.stroke();

  if (spark > SPARK_MIN_VISIBLE) {
    ctx.beginPath();
    ctx.arc(0, FOB_HEIGHT / 2, FOB_BASE_WIDTH * 1.4 * spark, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(254, 240, 138, ${spark * 0.55})`;
    ctx.fill();
  }

  ctx.restore();
}
