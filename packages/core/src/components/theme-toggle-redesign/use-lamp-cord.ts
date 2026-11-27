import { useEffect, useRef, type RefObject } from "react";
import { playToggleSfx } from "./audio";
import {
  CORD_HIT_RADIUS,
  DEFAULT_FRAME_DELTA,
  DEFAULT_THEME_TOGGLE_CONFIG,
  FALLBACK_CANVAS_HEIGHT,
  FALLBACK_CANVAS_WIDTH,
  MAX_DELTA_TIME,
  PULL_HORIZONTAL_FACTOR,
  PULL_MAX_STRETCH,
  PULL_STRETCH_SCALE,
  PULL_TRIGGER_OFFSET,
  SETTLE_SPARK_EPSILON,
  SETTLE_VELOCITY_EPSILON,
  SPARK_DECAY,
  STAGE_RELEASE_RESET_MS,
} from "./constants";
import { createCordBeads, drawLampCord, getAnchorX, stepCordPhysics } from "./lamp-cord-renderer";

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
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const onToggleThemeRef = useRef(onToggleTheme);
  onToggleThemeRef.current = onToggleTheme;
  const enableAudioRef = useRef(enableAudio);
  enableAudioRef.current = enableAudio;
  const dprRef = useRef(dpr);
  dprRef.current = dpr;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const wakeRef = useRef<(() => void) | null>(null);

  // Redraw sleeping canvas immediately when theme or DPR changes
  useEffect(() => {
    wakeRef.current?.();
  }, [theme, dpr]);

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
      const currentDpr = dprRef.current;
      canvas.width = Math.round(containerWidth * currentDpr);
      canvas.height = Math.round(containerHeight * currentDpr);
      ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
    };

    const frame = (now: number) => {
      rafId = 0;
      if (!isVisible || document.hidden) return;

      const expectedWidth = Math.round(containerWidth * dprRef.current);
      const expectedHeight = Math.round(containerHeight * dprRef.current);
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
        reducedMotion: reducedMotionRef.current,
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
        isLight: themeRef.current === "light",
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
          playToggleSfx("engage", enableAudioRef.current);
          if (lampIconStageRef.current) lampIconStageRef.current.style.transform = "scale(1.14)";
          if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(10);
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
        onToggleThemeRef.current();
        if (lampIconStageRef.current) {
          lampIconStageRef.current.style.transform = "scale(0.9)";
          if (releaseTimer) clearTimeout(releaseTimer);
          releaseTimer = setTimeout(() => {
            if (lampIconStageRef.current) lampIconStageRef.current.style.transform = "";
          }, STAGE_RELEASE_RESET_MS);
        }
        playToggleSfx("release", enableAudioRef.current);
        if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate([8, 12, 10]);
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
