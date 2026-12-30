"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from "react";

import {
  DEFAULT_CARD_SIZE,
  DEFAULT_FALL_SPEED,
  DEFAULT_IMAGES,
  DEFAULT_LIFESPAN_SECONDS,
  DEFAULT_SPAWN_DISTANCE_PX,
  DEFAULT_SUBTITLE,
  DEFAULT_TITLE,
  type VoidCursorProps,
} from "./config";
import { createVoidCursorScene } from "./scene";

import styles from "./styles.module.css";

export function VoidCursor({
  images,
  title = DEFAULT_TITLE,
  subtitle = DEFAULT_SUBTITLE,
  theme = "dark",
  spawnDistance = DEFAULT_SPAWN_DISTANCE_PX,
  cardSize = DEFAULT_CARD_SIZE,
  fallSpeed = DEFAULT_FALL_SPEED,
  lifespan = DEFAULT_LIFESPAN_SECONDS,
  dpr,
  className = "",
  style,
  onLifecycleChange,
}: VoidCursorProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const propsRef = useRef({
    theme,
    spawnDistance,
    cardSize,
    fallSpeed,
    lifespan,
    dpr,
  });
  propsRef.current = {
    theme,
    spawnDistance,
    cardSize,
    fallSpeed,
    lifespan,
    dpr,
  };

  const onLifecycleChangeRef = useRef(onLifecycleChange);
  onLifecycleChangeRef.current = onLifecycleChange;

  const resolvedImages = useMemo(
    () => (images && images.length > 0 ? images : DEFAULT_IMAGES),
    [images],
  );

  const titleWords = useMemo(() => title.trim().split(/\s+/).filter(Boolean), [title]);

  // Mount the standalone WebGL canvas and dispose all GPU resources on unmount
  useEffect(() => {
    const container = containerRef.current;
    if (typeof window === "undefined" || !container) return;

    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    canvas.setAttribute("aria-hidden", "true");
    container.appendChild(canvas);

    const cleanupScene = createVoidCursorScene(
      container,
      canvas,
      resolvedImages,
      propsRef,
      (state) => onLifecycleChangeRef.current?.(state),
    );

    return () => {
      cleanupScene();
      if (container.contains(canvas)) {
        container.removeChild(canvas);
      }
    };
  }, [resolvedImages]);

  return (
    <div
      ref={containerRef}
      data-theme={theme}
      className={`${styles.container} ${className}`.trim()}
      style={style}
    >
      <div className={styles.centerPrompt}>
        <h2 className={styles.promptTitle} aria-label={title}>
          {titleWords.map((word, idx) => (
            <span key={`${word}-${idx}`} className={styles.titleWordMask}>
              <span className={styles.titleWord} style={{ "--word-index": idx } as CSSProperties}>
                {word}
              </span>
            </span>
          ))}
        </h2>
        <span className={styles.subtitleMask}>
          <p className={styles.promptSubtitle}>{subtitle}</p>
        </span>
      </div>
    </div>
  );
}

export type { VoidCursorProps };
export default VoidCursor;
