"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { initAudio, playToggleSfx } from "./audio";
import { CelestialIcon } from "./CelestialIcon";
import {
  DEFAULT_THEME_TOGGLE_CONFIG,
  DIAL_VIBRATE_MS,
  MAX_DPR,
  WAVE_DARK_COLOR,
  WAVE_EASING,
  WAVE_LIGHT_COLOR,
} from "./constants";
import styles from "./styles.module.css";
import type { ThemeToggleRedesignProps } from "./types";
import { useLampCord } from "./use-lamp-cord";

export function ThemeToggleRedesign({
  variant = DEFAULT_THEME_TOGGLE_CONFIG.variant,
  enableAudio = DEFAULT_THEME_TOGGLE_CONFIG.enableAudio,
  dpr,
  className = "",
  style,
}: ThemeToggleRedesignProps) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [resolvedDpr, setResolvedDpr] = useState(1);
  const [reducedMotion, setReducedMotion] = useState(false);

  const themeRef = useRef(theme);
  themeRef.current = theme;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const containerRef = useRef<HTMLDivElement>(null);
  const waveLayerRef = useRef<HTMLDivElement>(null);
  const dialBtnRef = useRef<HTMLButtonElement>(null);
  const lampIconStageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeAnimRef = useRef<Animation | null>(null);

  useEffect(() => {
    setResolvedDpr(Math.min(dpr ?? window.devicePixelRatio ?? 1, MAX_DPR));
  }, [dpr]);

  useEffect(() => {
    const mediaQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mediaQuery) return;
    setReducedMotion(mediaQuery.matches);
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mediaQuery.addEventListener("change", onChange);
    return () => mediaQuery.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (enableAudio) initAudio().catch(() => {});
  }, [enableAudio]);

  const handleDialClick = useCallback(() => {
    const nextTheme = themeRef.current === "dark" ? "light" : "dark";
    const button = dialBtnRef.current;
    const wave = waveLayerRef.current;
    const container = containerRef.current;

    if (button && wave && container) {
      const containerRect = container.getBoundingClientRect();
      const buttonRect = button.getBoundingClientRect();
      const originX = buttonRect.left - containerRect.left + buttonRect.width / 2;
      const originY = buttonRect.top - containerRect.top + buttonRect.height / 2;
      const maxRadius = Math.hypot(
        Math.max(originX, containerRect.width - originX),
        Math.max(originY, containerRect.height - originY),
      );

      activeAnimRef.current?.cancel();
      wave.style.background = nextTheme === "light" ? WAVE_LIGHT_COLOR : WAVE_DARK_COLOR;
      wave.style.opacity = "1";

      const waveAnimation = wave.animate(
        [
          { clipPath: `circle(0px at ${originX}px ${originY}px)` },
          { clipPath: `circle(${maxRadius}px at ${originX}px ${originY}px)` },
        ],
        {
          duration: reducedMotionRef.current ? 0 : DEFAULT_THEME_TOGGLE_CONFIG.waveDuration,
          easing: WAVE_EASING,
          fill: "forwards",
        },
      );
      activeAnimRef.current = waveAnimation;
      waveAnimation.onfinish = () => {
        wave.style.opacity = "0";
        activeAnimRef.current = null;
      };
    }

    setTheme(nextTheme);
    playToggleSfx("release", enableAudio);
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(DIAL_VIBRATE_MS);
  }, [enableAudio]);

  const handleLampToggle = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  useLampCord({
    canvasRef,
    containerRef,
    lampIconStageRef,
    variant,
    theme,
    onToggleTheme: handleLampToggle,
    enableAudio,
    dpr: resolvedDpr,
    reducedMotion,
  });

  const isDark = theme === "dark";
  const containerClass =
    `${styles.container} ${isDark ? styles.containerDark : styles.containerLight} ${className}`.trim();

  return (
    <div ref={containerRef} className={containerClass} style={style}>
      <div ref={waveLayerRef} className={styles.waveLayer} />
      <div
        className={styles.lampGlow}
        style={{ opacity: variant === "lamp" && theme === "light" ? 1 : 0 }}
      />
      {variant === "dial" && (
        <div
          className={`${styles.dialWell} ${isDark ? styles.dialWellDark : styles.dialWellLight}`}
        >
          <button
            ref={dialBtnRef}
            type="button"
            onClick={handleDialClick}
            aria-label="Toggle theme"
            className={`${styles.dialButton} ${isDark ? styles.dialButtonDark : styles.dialButtonLight}`}
          >
            <CelestialIcon theme={theme} />
          </button>
        </div>
      )}
      {variant === "lamp" && (
        <>
          <div ref={lampIconStageRef} className={styles.lampStage}>
            <CelestialIcon theme={theme} />
          </div>
          <canvas ref={canvasRef} className={styles.lampCanvas} />
        </>
      )}
    </div>
  );
}

export default ThemeToggleRedesign;
