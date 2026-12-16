"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";

import {
  DEFAULT_CLOTH_INTENSITY,
  DEFAULT_CURVATURE,
  DEFAULT_DEPTH_PARALLAX,
  DEFAULT_MOMENTUM_FLEX,
  DEFAULT_SPREADS,
  type LinenScrollProps,
} from "./config";
import { useLinenScroll } from "./use-linen-scroll";

import styles from "./styles.module.css";

export function LinenScroll({
  clothIntensity = DEFAULT_CLOTH_INTENSITY,
  momentumFlex = DEFAULT_MOMENTUM_FLEX,
  depthParallax = DEFAULT_DEPTH_PARALLAX,
  curvature = DEFAULT_CURVATURE,
  spreads = DEFAULT_SPREADS,
  dpr,
  className = "",
  style,
}: LinenScrollProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLElement>(null);

  const [activeSpreadIndex, setActiveSpreadIndex] = useState(0);

  const spreadKey = useMemo(
    () => spreads.map((spread) => `${spread.id}:${spread.src}`).join("|"),
    [spreads],
  );

  const activeSpread = spreads[Math.min(activeSpreadIndex, Math.max(spreads.length - 1, 0))];
  const totalCountLabel = String(spreads.length).padStart(2, "0");

  useLinenScroll({
    rootRef,
    scrollViewportRef,
    contentRef,
    clothIntensity,
    momentumFlex,
    depthParallax,
    curvature,
    spreadKey,
    dpr,
    onActiveSpreadChange: setActiveSpreadIndex,
  });

  return (
    <div ref={rootRef} data-lenis-prevent className={`${styles.root} ${className}`} style={style}>
      <footer className={styles.posterFooter} aria-live="polite">
        <div className={styles.posterTitleBlock}>
          <div className={styles.counterMask}>
            <span className={styles.indexCounter}>
              <span className={styles.indexCurrent}>{activeSpread?.number ?? "01"}</span>
              <span className={styles.indexDivider}>/</span>
              {totalCountLabel}
            </span>
          </div>

          <div className={styles.titleMask}>
            <h2 key={`title-${activeSpread?.id}`} className={styles.activeTitle}>
              {activeSpread?.title ?? ""}
            </h2>
          </div>
        </div>

        <div className={styles.captionMask}>
          <p key={`caption-${activeSpread?.id}`} className={styles.activeCaption}>
            {activeSpread?.caption ?? ""}
          </p>
        </div>
      </footer>

      <div ref={scrollViewportRef} className={styles.scrollViewport}>
        <main ref={contentRef} className={styles.streamContainer}>
          {spreads.map((spread, spreadIndex) => (
            <section key={spread.id} aria-label={spread.title} className={styles.spreadSection}>
              <div
                className={styles.card}
                data-src={spread.src}
                data-type={spread.type}
                data-aspect={spread.aspectRatio}
                data-drift={spread.driftDirection ?? 0}
                data-spread-index={spreadIndex}
              >
                <div
                  role="img"
                  aria-label={spread.alt}
                  className={styles.mediaSlot}
                  style={{ "--plate-aspect": spread.aspectRatio } as CSSProperties}
                />
              </div>
            </section>
          ))}
        </main>
      </div>
    </div>
  );
}

export default LinenScroll;
