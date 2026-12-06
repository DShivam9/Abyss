"use client";

import { useRef } from "react";

import type { GimbalStreamProps } from "./config";
import { useGimbalStream } from "./use-gimbal-stream";

import styles from "./styles.module.css";

export type { GimbalStreamProps };

export function GimbalStream({
  gridVariant = "plus",
  autoRotateSpeed = 0.1,
  scrollSpeed = 0.0045,
  cardBendMultiplier: _cardBendMultiplier = 6.5,
  glowIntensity: _glowIntensity = 3.2,
  waveBrightness = 1.0,
  waveSpeed = 1.0,
  dpr,
  className = "",
  style,
}: GimbalStreamProps) {
  void _cardBendMultiplier;
  void _glowIntensity;

  const containerRef = useRef<HTMLDivElement>(null);
  const textContainerRef = useRef<HTMLDivElement>(null);
  const leftTextRef = useRef<HTMLDivElement>(null);
  const rightTextRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const pillTextRef = useRef<HTMLSpanElement>(null);

  useGimbalStream({
    containerRef,
    textContainerRef,
    leftTextRef,
    rightTextRef,
    pillRef,
    pillTextRef,
    gridVariant,
    autoRotateSpeed,
    scrollSpeed,
    waveBrightness,
    waveSpeed,
    dpr,
  });

  return (
    <div ref={containerRef} className={`${styles.container} ${className}`.trim()} style={style}>
      <div ref={textContainerRef} className={styles.textContainer}>
        <div ref={leftTextRef} className={styles.leftText}>
          <span className={styles.textSpan}>GIMBAL</span>
        </div>

        <div ref={rightTextRef} className={styles.rightText}>
          <span className={styles.textSpan}>STREAM</span>
        </div>
      </div>

      <div ref={pillRef} className={styles.pill}>
        <span ref={pillTextRef} className={styles.pillText}>
          POSTAL IMPRINT
        </span>
      </div>
    </div>
  );
}

export default GimbalStream;
