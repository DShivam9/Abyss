"use client";

import { useRef } from "react";

import { DEFAULT_VIDEOS, type DarkMirrorAisleProps } from "./config";
import { useDarkMirrorAisle } from "./use-dark-mirror-aisle";

import styles from "./styles.module.css";

export function DarkMirrorAisle({
  videos = DEFAULT_VIDEOS,
  curveFlare = 6.2,
  scrollSpeed = 1.0,
  reflectionSheen = 0.88,
  corridorWidth = 3.5,
  driftSpeed = 2.0,
  dpr,
  className = "",
  style = {},
}: DarkMirrorAisleProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useDarkMirrorAisle({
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

export default DarkMirrorAisle;
