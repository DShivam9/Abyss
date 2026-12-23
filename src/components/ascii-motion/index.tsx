"use client";

import React, { useMemo, useRef } from "react";

import {
  DEFAULT_CELL_SIZE_PX,
  DEFAULT_HOVER_RADIUS_PX,
  DEFAULT_IMAGE_ALT,
  DEFAULT_IMAGE_SRC,
  DEFAULT_MEDIA_TYPE,
  DEFAULT_TITLE,
  DEFAULT_VIDEO_SRC,
  DEFAULT_WAKE_INTENSITY,
  DEFAULT_ZOOM,
  type AsciiMediaType,
  type AsciiMotionProps,
} from "./config";
import { useAsciiCanvas } from "./use-ascii-canvas";

import styles from "./styles.module.css";

export const AsciiMotion: React.FC<AsciiMotionProps> = ({
  mediaType = DEFAULT_MEDIA_TYPE,
  title = DEFAULT_TITLE,
  videoSrc = DEFAULT_VIDEO_SRC,
  imageSrc = DEFAULT_IMAGE_SRC,
  imageAlt = DEFAULT_IMAGE_ALT,
  cellSize = DEFAULT_CELL_SIZE_PX,
  hoverRadius = DEFAULT_HOVER_RADIUS_PX,
  wakeIntensity = DEFAULT_WAKE_INTENSITY,
  zoom = DEFAULT_ZOOM,
  dpr,
  className = "",
  style,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const { handlePointerEnter, handlePointerMove, handlePointerLeave, isMediaReady } =
    useAsciiCanvas({
      containerRef,
      mediaType,
      videoSrc,
      imageSrc,
      cellSize,
      hoverRadius,
      wakeIntensity,
      zoom,
      dpr,
    });

  const titleSpans = useMemo(() => {
    if (!title) return null;
    const letters = Array.from(title);
    const centerIdx = (letters.length - 1) / 2;
    const maxEnterEnd = 1.35 + centerIdx * 0.075 + 1.15;
    return letters.map((char, index) => {
      const distFromCenter = Math.abs(index - centerIdx);
      const enterDelay = 1.35 + distFromCenter * 0.075;
      const breathDelay = maxEnterEnd + 0.15 + index * 0.14;
      return (
        <span
          key={`${char}-${index}`}
          className={char === " " ? styles.titleSpace : styles.titleChar}
          style={
            char === " "
              ? undefined
              : ({
                  "--enter-delay": `${enterDelay}s`,
                  "--breath-delay": `${breathDelay}s`,
                } as React.CSSProperties)
          }
        >
          {char === " " ? "\u00A0" : char}
        </span>
      );
    });
  }, [title]);

  const safeZoom = Number.isFinite(zoom) ? Math.max(0.25, Math.min(4, zoom)) : DEFAULT_ZOOM;

  return (
    <div
      ref={containerRef}
      style={style}
      role={imageAlt ? "img" : undefined}
      aria-label={imageAlt || undefined}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`${styles.container} ${className}`}
      data-testid="ascii-motion"
    >
      {titleSpans && (
        <div
          className={`${styles.titleOverlay} ${isMediaReady ? styles.titleReady : ""}`}
          style={{ "--title-zoom": safeZoom } as React.CSSProperties}
          aria-hidden="true"
        >
          <h2 className={styles.titleText}>{titleSpans}</h2>
        </div>
      )}
    </div>
  );
};

export type { AsciiMediaType, AsciiMotionProps };
export default AsciiMotion;
