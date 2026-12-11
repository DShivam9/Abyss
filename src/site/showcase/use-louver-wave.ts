import { useCallback, useEffect, useRef } from "react";

const WAVE_SIGMA_PX = 26;
const WAVE_SIGMA_SQ_2 = 2 * WAVE_SIGMA_PX * WAVE_SIGMA_PX;
const POSITION_LERP = 0.36;
const STRENGTH_LERP = 0.24;

interface BarCache {
  el: HTMLSpanElement;
  centerY: number;
  isPrimary: boolean;
  isActive: boolean;
}

export function useLouverWave(isOpen: boolean, activeKey: string) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const barElsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const cacheRef = useRef<BarCache[]>([]);

  const targetYRef = useRef(0);
  const smoothYRef = useRef(0);
  const targetStrengthRef = useRef(0);
  const smoothStrengthRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const hasPointerRef = useRef(false);

  const rebuildCache = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const trackRect = track.getBoundingClientRect();
    const list: BarCache[] = [];

    for (const el of barElsRef.current) {
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      list.push({
        el,
        centerY: rect.top - trackRect.top + rect.height / 2,
        isPrimary: el.dataset.primary === "true",
        isActive: el.dataset.active === "true",
      });
    }
    cacheRef.current = list;
  }, []);

  const paintWave = useCallback(() => {
    const strength = smoothStrengthRef.current;
    const y = smoothYRef.current;
    const bars = cacheRef.current;

    for (let i = 0; i < bars.length; i++) {
      const bar = bars[i];
      const baseScaleX = bar.isActive ? 0.9 : bar.isPrimary ? 0.44 : 0.24;
      const baseOpacity = bar.isActive ? 1 : bar.isPrimary ? 0.3 : 0.14;

      if (strength < 0.004) {
        bar.el.style.transform = `scaleX(${baseScaleX})`;
        bar.el.style.opacity = String(baseOpacity);
        bar.el.dataset.peak = "false";
        continue;
      }

      const dist = bar.centerY - y;
      const influence = Math.exp(-(dist * dist) / WAVE_SIGMA_SQ_2) * strength;
      const maxScale = bar.isPrimary ? 1 : 0.78;
      const scaleX = baseScaleX + influence * (maxScale - baseScaleX);
      const opacity = Math.min(1, baseOpacity + influence * (bar.isPrimary ? 0.7 : 0.56));

      bar.el.style.transform = `scaleX(${scaleX.toFixed(3)})`;
      bar.el.style.opacity = opacity.toFixed(3);
      bar.el.dataset.peak = influence > 0.76 ? "true" : "false";
    }
  }, []);

  const runLoop = useCallback(() => {
    smoothYRef.current += (targetYRef.current - smoothYRef.current) * POSITION_LERP;
    smoothStrengthRef.current +=
      (targetStrengthRef.current - smoothStrengthRef.current) * STRENGTH_LERP;

    paintWave();

    const yDone = Math.abs(targetYRef.current - smoothYRef.current) < 0.15;
    const sDone = Math.abs(targetStrengthRef.current - smoothStrengthRef.current) < 0.004;

    if (yDone && sDone) {
      smoothYRef.current = targetYRef.current;
      smoothStrengthRef.current = targetStrengthRef.current;
      paintWave();
      rafRef.current = null;
      return;
    }

    rafRef.current = window.requestAnimationFrame(runLoop);
  }, [paintWave]);

  const kickLoop = useCallback(() => {
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(runLoop);
    }
  }, [runLoop]);

  useEffect(() => {
    if (!isOpen) {
      targetStrengthRef.current = 0;
      smoothStrengthRef.current = 0;
      hasPointerRef.current = false;
      paintWave();
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      rebuildCache();
      paintWave();
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [isOpen, activeKey, rebuildCache, paintWave]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const track = trackRef.current;
      if (!track) return;
      if (cacheRef.current.length === 0) rebuildCache();
      const rect = track.getBoundingClientRect();
      const localY = e.clientY - rect.top;

      if (!hasPointerRef.current) {
        hasPointerRef.current = true;
        smoothYRef.current = localY;
      }
      targetYRef.current = localY;
      targetStrengthRef.current = 1;
      kickLoop();
    },
    [kickLoop, rebuildCache],
  );

  const handlePointerLeave = useCallback(() => {
    hasPointerRef.current = false;
    targetStrengthRef.current = 0;
    kickLoop();
  }, [kickLoop]);

  return {
    trackRef,
    barElsRef,
    handlePointerMove,
    handlePointerLeave,
  };
}
