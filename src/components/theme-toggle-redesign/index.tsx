"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { initAudio, playToggleSfx } from "./audio";
import {
  DEFAULT_THEME_TOGGLE_CONFIG,
  DIAL_VIBRATE_MS,
  MAX_DPR,
  WAVE_DARK_COLOR,
  WAVE_EASING,
  WAVE_LIGHT_COLOR,
  type ThemeToggleRedesignProps,
} from "./config";
import { useLampCord } from "./use-lamp-cord";

import styles from "./styles.module.css";

function CelestialIcon({ theme }: { theme: "dark" | "light" }) {
  const isLight = theme === "light";

  return (
    <div className={styles.celestialIconWrapper}>
      <svg
        className={`${styles.solarRays} ${isLight ? styles.solarRaysLight : styles.solarRaysDark}`}
        viewBox="0 0 24 24"
        fill="none"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <line x1="12" y1="1" x2="12" y2="3.5" />
        <line x1="12" y1="20.5" x2="12" y2="23" />
        <line x1="4.22" y1="4.22" x2="5.99" y2="5.99" />
        <line x1="18.01" y1="18.01" x2="19.78" y2="19.78" />
        <line x1="1" y1="12" x2="3.5" y2="12" />
        <line x1="20.5" y1="12" x2="23" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.99" y2="18.01" />
        <line x1="18.01" y1="5.99" x2="19.78" y2="4.22" />
      </svg>

      <div
        className={`${styles.celestialCore} ${isLight ? styles.celestialCoreLight : styles.celestialCoreDark}`}
      >
        <div
          className={`${styles.lunarShadow} ${isLight ? styles.lunarShadowLight : styles.lunarShadowDark}`}
        />
      </div>
    </div>
  );
}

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

  // Cap DPR to 2x on client mount or when prop changes
  useEffect(() => {
    setResolvedDpr(Math.min(dpr ?? window.devicePixelRatio ?? 1, MAX_DPR));
  }, [dpr]);

  // Track OS reduced-motion preference for dial wave and cord damping
  useEffect(() => {
    const mediaQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mediaQuery) return;
    setReducedMotion(mediaQuery.matches);
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mediaQuery.addEventListener("change", onChange);
    return () => mediaQuery.removeEventListener("change", onChange);
  }, []);

  // Pre-decode embedded click audio when SFX are enabled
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
