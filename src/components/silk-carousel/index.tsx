"use client";

import { useCallback, useRef, useState } from "react";

import {
  DEFAULT_BANNER_WIND,
  DEFAULT_CLOTH_WAVE,
  DEFAULT_IMAGE_GAP,
  DEFAULT_SCROLL_SPEED,
  DEFAULT_SPREADS,
  type SilkCarouselProps,
} from "./config";
import { useSilkCarousel } from "./use-silk-carousel";

import styles from "./styles.module.css";

export function SilkCarousel({
  scrollSpeed = DEFAULT_SCROLL_SPEED,
  clothWave = DEFAULT_CLOTH_WAVE,
  bannerWind = DEFAULT_BANNER_WIND,
  imageGap = DEFAULT_IMAGE_GAP,
  spreads = DEFAULT_SPREADS,
  dpr,
  className = "",
  style,
}: SilkCarouselProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const handleFocusChange = useCallback((nextIndex: number | null) => {
    setFocusedIndex(nextIndex);
  }, []);

  useSilkCarousel({
    rootRef,
    onFocusChange: handleFocusChange,
    spreads,
    scrollSpeed,
    clothWave,
    bannerWind,
    imageGap,
    dpr,
  });

  const activeSpread = focusedIndex !== null ? (spreads[focusedIndex] ?? null) : null;

  return (
    <div
      ref={rootRef}
      data-lenis-prevent
      data-focused={activeSpread ? "true" : "false"}
      className={`${styles.root} ${className}`}
      style={style}
    >
      <div className={styles.ambientWall} aria-hidden="true" />
      <h1 className={styles.srOnly}>Silk Carousel</h1>
      {activeSpread && (
        <aside className={styles.srOnly} aria-live="polite">
          <h2>{activeSpread.title}</h2>
          <p>{activeSpread.caption}</p>
          {activeSpread.study && <p>{activeSpread.study}</p>}
          {activeSpread.notes?.map((note, idx) => (
            <p key={idx}>{note}</p>
          ))}
        </aside>
      )}
    </div>
  );
}

export default SilkCarousel;
