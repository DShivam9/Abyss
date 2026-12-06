"use client";

import { useRef } from "react";

import { DEFAULT_VIDEOS, type CinemaAisleProps } from "./config";
import { useCinemaAisle } from "./use-cinema-aisle";

import styles from "./styles.module.css";

export function CinemaAisle({
  videos = DEFAULT_VIDEOS,
  curveFlare = 6.2,
  scrollSpeed = 1.0,
  reflectionSheen = 0.88,
  corridorWidth = 3.5,
  driftSpeed = 2.0,
  dpr,
  className = "",
  style = {},
}: CinemaAisleProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useCinemaAisle({
    containerRef,
    videos,
    curveFlare,
    scrollSpeed,
    reflectionSheen,
    corridorWidth,
    driftSpeed,
    dpr,
  });

  return (
    <div ref={containerRef} className={`${styles.container} ${className}`} style={{ ...style }} />
  );
}

export default CinemaAisle;
