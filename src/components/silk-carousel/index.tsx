"use client";

import { useCallback, useRef, useState } from "react";

import {
  DEFAULT_AIR_DRAG,
  DEFAULT_CLOTH_SOFTNESS,
  DEFAULT_SCROLL_FLOW,
  DEFAULT_SPREADS,
  DEFAULT_WEAVE_SHEEN,
  type SilkCarouselProps,
} from "./config";
import { useSilkCarousel } from "./use-silk-carousel";

import styles from "./styles.module.css";

export function SilkCarousel({
  clothSoftness = DEFAULT_CLOTH_SOFTNESS,
  airDrag = DEFAULT_AIR_DRAG,
  weaveSheen = DEFAULT_WEAVE_SHEEN,
  scrollFlow = DEFAULT_SCROLL_FLOW,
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
    clothSoftness,
    airDrag,
    weaveSheen,
    scrollFlow,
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
