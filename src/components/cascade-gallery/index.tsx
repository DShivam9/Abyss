"use client";

import { useRef } from "react";
import { CascadeGalleryProps } from "./types";
import { DEFAULT_IMAGES } from "./constants";
import { useCascadeGallery } from "./use-cascade-gallery";
import styles from "./styles.module.css";

export type { CascadeGalleryProps };

export function CascadeGallery({
  images = DEFAULT_IMAGES,
  ambientDriftSpeed = 0.016,
  scrollSensitivity = 0.0065,
  stepDist = 0.22,
  hoverLiftMultiplier = 1.75,
  dominoLean = 1.0,
  dpr,
  className = "",
  style,
}: CascadeGalleryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const monthRef = useRef<HTMLSpanElement>(null);
  const dayYearRef = useRef<HTMLSpanElement>(null);
  const phraseLeftRef = useRef<HTMLDivElement>(null);
  const phraseRightRef = useRef<HTMLDivElement>(null);
  const hoursRef = useRef<HTMLSpanElement>(null);
  const minsRef = useRef<HTMLSpanElement>(null);
  const secsRef = useRef<HTMLSpanElement>(null);

  useCascadeGallery({
    containerRef,
    monthRef,
    dayYearRef,
    phraseLeftRef,
    phraseRightRef,
    hoursRef,
    minsRef,
    secsRef,
    images,
    ambientDriftSpeed,
    scrollSensitivity,
    stepDist,
    hoverLiftMultiplier,
    dominoLean,
    dpr,
  });

  return (
    <div ref={containerRef} className={`${styles.container} ${className}`} style={style}>
      <div className={`cascade-hud ${styles.hud}`}>
        <div className={styles.dateRow}>
          <span ref={monthRef} className={styles.month}>
            September
          </span>
          <span ref={dayYearRef} className={styles.dayYear}>
            20, 2026
          </span>
        </div>
        <div className={styles.timeRow}>
          <span ref={hoursRef}>20</span>
          <span className={styles.timeColon}>:</span>
          <span ref={minsRef}>01</span>
          <span className={styles.timeColon}>:</span>
          <span ref={secsRef}>29</span>
        </div>
      </div>

      <div className={styles.flankingBackdrop}>
        <div ref={phraseLeftRef} className={styles.phraseLeft}>
          In the silent strike,
        </div>
        <div ref={phraseRightRef} className={styles.phraseRight}>
          the spirit stays unyielding.
        </div>
      </div>
    </div>
  );
}

export default CascadeGallery;
