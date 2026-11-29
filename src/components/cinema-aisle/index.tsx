"use client";

import { useRef } from "react";
import { CinemaAisleProps } from "./types";
import { DEFAULT_VIDEOS } from "./constants";
import { useCinemaAisle } from "./use-cinema-aisle";
import styles from "./styles.module.css";

export function CinemaAisle({
  videos = DEFAULT_VIDEOS,
  curveFlare = 6.2,
  scrollSpeed = 1.0,
  reflectionSheen = 0.88,
  corridorWidth = 3.5,
  driftSpeed = 2.0,
  title = "Cinema Aisle",
  dpr,
  className = "",
  style = {},
}: CinemaAisleProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLHeadingElement>(null);

  useCinemaAisle({
    containerRef,
    headerRef,
    videos,
    curveFlare,
    scrollSpeed,
    reflectionSheen,
    corridorWidth,
    driftSpeed,
    dpr,
  });

  return (
    <div ref={containerRef} className={`${styles.container} ${className}`} style={{ ...style }}>
      {title && (
        <h1 ref={headerRef} className={styles.brandHeader}>
          {title}
        </h1>
      )}
    </div>
  );
}

export default CinemaAisle;
