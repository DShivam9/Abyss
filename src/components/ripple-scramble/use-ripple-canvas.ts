"use client";

import { RefObject, useCallback, useEffect, useRef } from "react";

import {
  ALPHA_STR_TABLE,
  BAKED_RING_WIDTH,
  BAKED_RIPPLE_POWER,
  BAKED_WAKE_RADIUS,
  CharNode,
  CONTINUOUS_TEXT_WALL,
  RippleScrambleVariant,
  WaveInstance,
} from "./config";
import { getVariantSpecs, getWaveDistance } from "./helpers";

const VARIANT_TRANSITION_MS = 260;
const MAX_ACTIVE_WAVES = 8;

export interface UseRippleCanvasParams {
  containerRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  variant: RippleScrambleVariant;
  waveSpeed: number;
  scrambleDuration: number;
  fontSize: number;
  lineHeightScale: number;
  staticOpacity: number;
  dpr?: number;
}

function getAmbientPulseInterval(variant: RippleScrambleVariant): number {
  if (variant === "matrix") return 5500;
  if (variant === "editorial") return 7200;
  return 6500;
}

export function useRippleCanvas({
  containerRef,
  canvasRef,
  variant,
  waveSpeed,
  scrambleDuration,
  fontSize,
  lineHeightScale,
  staticOpacity,
  dpr,
}: UseRippleCanvasParams) {
  const nodesRef = useRef<CharNode[]>([]);
  const wavesRef = useRef<WaveInstance[]>([]);
  const animFrameRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isVisibleRef = useRef<boolean>(true);

  const resolvedDpr =
    typeof window !== "undefined" ? Math.min(dpr ?? window.devicePixelRatio ?? 1, 2) : 1;
  const reducedMotion =
    typeof window !== "undefined"
      ? (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
      : false;

  const dprRef = useRef(resolvedDpr);
  dprRef.current = resolvedDpr;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const prevVariantRef = useRef<RippleScrambleVariant>(variant);
  const transitionStartRef = useRef<number>(0);
  const wakeRef = useRef<(() => void) | null>(null);

  // Fill container bounds with character coordinate nodes
  const layoutTextOnCanvas = useCallback(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const rect = container.getBoundingClientRect();
    const activeDpr = dprRef.current;
    const width = rect.width;
    const height = rect.height;

    if (width <= 0 || height <= 0) return;

    canvas.width = Math.round(width * activeDpr);
    canvas.height = Math.round(height * activeDpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    ctx.setTransform(activeDpr, 0, 0, activeDpr, 0, 0);

    const specs = getVariantSpecs(variant, staticOpacity);
    const activeFontSize = Math.max(10, fontSize);
    const lineHeight = activeFontSize * Math.max(1.1, lineHeightScale);
    ctx.font = `300 ${activeFontSize}px ${specs.fontFamily}`;

    const words = CONTINUOUS_TEXT_WALL.split(" ");
    const bleedX = width < 640 ? -8 : -16;
    const bleedY = width < 640 ? -6 : -12;
    const maxX = width - bleedX;
    const maxY = height - bleedY;

    let currentX = bleedX;
    let currentY = bleedY + activeFontSize;
    const nodes: CharNode[] = [];
    const spaceWidth = ctx.measureText(" ").width;
    let wordIndex = 0;
    const totalWords = words.length;

    while (currentY <= maxY + lineHeight && wordIndex < totalWords * 10) {
      const word = words[wordIndex % totalWords];
      const wordWidth = ctx.measureText(word).width;

      if (currentX + wordWidth > maxX && currentX > bleedX) {
        currentX = bleedX;
        currentY += lineHeight;
      }

      if (currentY > maxY + lineHeight) break;

      for (let i = 0; i < word.length; i++) {
        const char = word[i];
        const charW = ctx.measureText(char).width;
        nodes.push({
          char,
          x: currentX + charW / 2,
          y: currentY,
          scrambleUntil: 0,
        });
        currentX += charW;
      }

      currentX += spaceWidth;
      wordIndex++;
    }

    nodesRef.current = nodes;
  }, [containerRef, canvasRef, variant, fontSize, lineHeightScale, staticOpacity]);

  // Renders one frame and returns true while waves, scrambles, or variant fade still need rAF
  const renderCanvas = useCallback(
    (now: number): boolean => {
      const canvas = canvasRef.current;
      if (!canvas) return false;
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return false;

      const activeDpr = dprRef.current;
      const width = canvas.width / activeDpr;
      const height = canvas.height / activeDpr;
      if (width <= 0 || height <= 0) return false;

      ctx.setTransform(activeDpr, 0, 0, activeDpr, 0, 0);

      const specs = getVariantSpecs(variant, staticOpacity);
      const prevSpecs = getVariantSpecs(prevVariantRef.current, staticOpacity);

      let bgStyle = specs.bg;
      let isTransitioning = false;
      const elapsedTransition = now - transitionStartRef.current;

      if (elapsedTransition > 0 && elapsedTransition < VARIANT_TRANSITION_MS) {
        isTransitioning = true;
        const progress = elapsedTransition / VARIANT_TRANSITION_MS;
        const easeOutQuint = 1.0 - Math.pow(1.0 - progress, 5);

        const r = Math.round(
          prevSpecs.rgbBg[0] + (specs.rgbBg[0] - prevSpecs.rgbBg[0]) * easeOutQuint,
        );
        const g = Math.round(
          prevSpecs.rgbBg[1] + (specs.rgbBg[1] - prevSpecs.rgbBg[1]) * easeOutQuint,
        );
        const b = Math.round(
          prevSpecs.rgbBg[2] + (specs.rgbBg[2] - prevSpecs.rgbBg[2]) * easeOutQuint,
        );
        bgStyle = `rgb(${r}, ${g}, ${b})`;
      }

      ctx.fillStyle = bgStyle;
      ctx.fillRect(0, 0, width, height);

      const activeFontSize = Math.max(10, fontSize);
      ctx.font = `300 ${activeFontSize}px ${specs.fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const maxRadius = Math.hypot(width, height) + 160;
      const halfRing = BAKED_RING_WIDTH / 2;
      const variantChars = specs.chars;
      const alphaLen = variantChars.length;

      if (now > 0) {
        wavesRef.current.forEach((wave) => {
          wave.radius = ((now - wave.startTime) / 1000) * waveSpeed;
        });
        wavesRef.current = wavesRef.current.filter((wave) => wave.radius < maxRadius);
        if (wavesRef.current.length > MAX_ACTIVE_WAVES) {
          wavesRef.current = wavesRef.current.slice(-MAX_ACTIVE_WAVES);
        }
      }

      const activeWaves = wavesRef.current;
      const nodes = nodesRef.current;
      const staticColor = specs.staticColor;
      let currentStyle = staticColor;
      ctx.fillStyle = staticColor;

      const safeRipplePower = Math.min(BAKED_RIPPLE_POWER, 20);
      const nowInt = Math.floor(now);
      let hasScramblingNode = false;

      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        let maxRippleIntensity = 0;

        for (let j = 0; j < activeWaves.length; j++) {
          const wave = activeWaves[j];
          const outerBound = wave.radius + halfRing;

          if (
            node.x < wave.cx - outerBound ||
            node.x > wave.cx + outerBound ||
            node.y < wave.cy - outerBound ||
            node.y > wave.cy + outerBound
          ) {
            continue;
          }

          const dx = node.x - wave.cx;
          const dy = node.y - wave.cy;
          const dist = getWaveDistance(dx, dy, variant);
          const diff = Math.abs(dist - wave.radius);

          if (diff < halfRing) {
            const rippleIntensity = Math.sin((1.0 - diff / halfRing) * Math.PI);
            if (rippleIntensity > maxRippleIntensity) {
              maxRippleIntensity = rippleIntensity;
            }
          }
        }

        if (maxRippleIntensity > 0.02) {
          hasScramblingNode = true;
          node.scrambleUntil = now + scrambleDuration;
          const glyphIndex = Math.floor((nowInt * 0.006 + i) % alphaLen);
          const randomChar = variantChars[glyphIndex];
          const drawY = node.y - maxRippleIntensity * safeRipplePower;

          const activeStyle = specs.flareColor(maxRippleIntensity);
          if (currentStyle !== activeStyle) {
            ctx.fillStyle = activeStyle;
            currentStyle = activeStyle;
          }
          ctx.fillText(randomChar, node.x, drawY);
        } else if (now < node.scrambleUntil) {
          hasScramblingNode = true;
          const remaining = node.scrambleUntil - now;
          const rawProgress = 1.0 - Math.max(0, remaining / scrambleDuration);
          const easeOutCubic = 1.0 - Math.pow(1.0 - rawProgress, 3);

          const glyphIndex = Math.floor((nowInt * 0.005 + i) % alphaLen);
          const randomChar = rawProgress > 0.65 ? node.char : variantChars[glyphIndex];

          const alphaVal = staticOpacity + (1.0 - easeOutCubic) * 0.45;
          const alphaIdx = Math.min(100, Math.max(0, Math.floor(alphaVal * 100)));
          const scrambleStyle = specs.decayColor(ALPHA_STR_TABLE[alphaIdx]);

          if (currentStyle !== scrambleStyle) {
            ctx.fillStyle = scrambleStyle;
            currentStyle = scrambleStyle;
          }
          ctx.fillText(randomChar, node.x, node.y);
        } else {
          if (currentStyle !== staticColor) {
            ctx.fillStyle = staticColor;
            currentStyle = staticColor;
          }
          ctx.fillText(node.char, node.x, node.y);
        }
      }

      return isTransitioning || activeWaves.length > 0 || hasScramblingNode;
    },
    [canvasRef, variant, scrambleDuration, waveSpeed, fontSize, staticOpacity],
  );

  // Wake/sleep loop + IO + visibilitychange + ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isDisposed = false;

    const clearPulseTimer = () => {
      if (pulseTimerRef.current) {
        clearTimeout(pulseTimerRef.current);
        pulseTimerRef.current = null;
      }
    };

    const stopLoop = () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };

    const spawnAmbientPulse = () => {
      if (isDisposed || !isVisibleRef.current || document.hidden || reducedMotionRef.current) {
        return;
      }
      const canvas = canvasRef.current;
      if (!canvas) return;
      const width = canvas.width / dprRef.current;
      const height = canvas.height / dprRef.current;
      const now = performance.now();

      if (variant === "matrix") {
        wavesRef.current.push(
          {
            cx: Math.random() * (width * 0.45),
            cy: Math.random() * (height * 0.25),
            radius: 0,
            startTime: now,
          },
          {
            cx: width * 0.55 + Math.random() * (width * 0.4),
            cy: Math.random() * (height * 0.25),
            radius: 0,
            startTime: now + 750,
          },
        );
      } else if (variant === "editorial") {
        wavesRef.current.push({ cx: width / 2, cy: 0, radius: 0, startTime: now });
      } else {
        const cornerIdx = Math.floor(Math.random() * 4);
        wavesRef.current.push({
          cx: cornerIdx % 2 === 0 ? 0 : width,
          cy: cornerIdx < 2 ? 0 : height,
          radius: 0,
          startTime: now,
        });
      }
      wake();
    };

    const scheduleAmbientPulse = () => {
      clearPulseTimer();
      if (isDisposed || !isVisibleRef.current || document.hidden || reducedMotionRef.current) {
        return;
      }
      pulseTimerRef.current = setTimeout(spawnAmbientPulse, getAmbientPulseInterval(variant));
    };

    const tick = (now: number) => {
      animFrameRef.current = null;
      if (isDisposed || !isVisibleRef.current || document.hidden) return;

      const needsNextFrame = renderCanvas(now);
      if (needsNextFrame && !reducedMotionRef.current) {
        animFrameRef.current = requestAnimationFrame(tick);
      } else {
        scheduleAmbientPulse();
      }
    };

    const wake = () => {
      if (isDisposed || !isVisibleRef.current || document.hidden) return;
      clearPulseTimer();
      if (animFrameRef.current === null) {
        animFrameRef.current = requestAnimationFrame(tick);
      }
    };

    wakeRef.current = wake;

    if (prevVariantRef.current !== variant) {
      transitionStartRef.current = performance.now();
      if (!reducedMotionRef.current) {
        const now = performance.now();
        nodesRef.current.forEach((node, idx) => {
          node.scrambleUntil = now + 180 + (idx % 12) * 8;
        });
      }
      layoutTextOnCanvas();
      prevVariantRef.current = variant;
    } else {
      layoutTextOnCanvas();
    }

    wake();

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
        clearPulseTimer();
      } else {
        wake();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries[0]?.isIntersecting ?? true;
          if (visible !== isVisibleRef.current) {
            isVisibleRef.current = visible;
            if (visible) {
              wake();
            } else {
              stopLoop();
              clearPulseTimer();
            }
          }
        },
        { threshold: 0 },
      );
      observer.observe(container);
    }

    const resizeObserver = new ResizeObserver(() => {
      layoutTextOnCanvas();
      renderCanvas(performance.now());
      wake();
    });
    resizeObserver.observe(container);

    return () => {
      isDisposed = true;
      wakeRef.current = null;
      clearPulseTimer();
      stopLoop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      observer?.disconnect();
      resizeObserver.disconnect();
    };
  }, [variant, layoutTextOnCanvas, renderCanvas, containerRef, canvasRef]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (reducedMotionRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();

      wavesRef.current.push({
        cx: e.clientX - rect.left,
        cy: e.clientY - rect.top,
        radius: 0,
        startTime: performance.now(),
      });
      wakeRef.current?.();
    },
    [canvasRef],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (reducedMotionRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      const now = performance.now();
      const nodes = nodesRef.current;
      const activeWakeRadius = BAKED_WAKE_RADIUS;
      let hitAny = false;

      if (variant === "matrix") {
        for (let i = 0; i < nodes.length; i++) {
          const node = nodes[i];
          const dx = node.x - cx;
          const dy = node.y - cy;

          if (dy >= -16 && dy < 220) {
            const taperFactor = 1.0 + (dy / 220) * 0.8;
            const dist = Math.hypot(
              dx * (1.6 / taperFactor),
              dy < 0 ? Math.abs(dy) * 2.0 : dy * 0.55,
            );
            if (dist < 64) {
              const intensity = 1.0 - dist / 64;
              node.scrambleUntil = now + scrambleDuration + intensity * 240;
              hitAny = true;
            }
          }
        }
      } else if (variant === "editorial") {
        for (let i = 0; i < nodes.length; i++) {
          const node = nodes[i];
          const dx = node.x - cx;
          const dy = node.y - cy;

          if (Math.abs(dy) < 24 && Math.abs(dx) < 220) {
            const intensity = 1.0 - Math.abs(dx) / 220;
            node.scrambleUntil = now + scrambleDuration + intensity * 180;
            hitAny = true;
          }
        }
      } else {
        const minX = cx - activeWakeRadius;
        const maxX = cx + activeWakeRadius;
        const minY = cy - activeWakeRadius;
        const maxY = cy + activeWakeRadius;

        for (let i = 0; i < nodes.length; i++) {
          const node = nodes[i];
          if (node.x < minX || node.x > maxX || node.y < minY || node.y > maxY) continue;

          const dx = node.x - cx;
          const dy = node.y - cy;
          if (getWaveDistance(dx, dy, variant) < activeWakeRadius) {
            node.scrambleUntil = now + scrambleDuration;
            hitAny = true;
          }
        }
      }

      if (hitAny) wakeRef.current?.();
    },
    [canvasRef, variant, scrambleDuration],
  );

  return { handleClick, handlePointerMove };
}
