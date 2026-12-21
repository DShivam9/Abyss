"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import { GALLERY_ITEMS, type SphereGalleryItem, type SphereGalleryProps } from "./config";
import { useSphereGallery, type SphereControlHandle } from "./use-sphere-gallery";

import styles from "./styles.module.css";

export function SphereGallery({
  images,
  headline = "Sphere Gallery",
  lensBlur = 0.85,
  dragSensitivity = 1,
  parallaxStrength = 1,
  autoRotateSpeed = 0.016,
  dpr,
  className = "",
  style,
  onSelectIndex,
  onReady,
}: SphereGalleryProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<SphereControlHandle | null>(null);

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [arrowsReady, setArrowsReady] = useState(false);
  const [titleBlocked, setTitleBlocked] = useState(false);
  const [isInsideSphere, setIsInsideSphere] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const resolvedItems: SphereGalleryItem[] = useMemo(() => {
    if (images && images.length > 0) {
      return images.map((entry, idx) =>
        typeof entry === "string"
          ? { src: entry, title: GALLERY_ITEMS[idx % GALLERY_ITEMS.length].title }
          : entry,
      );
    }
    return GALLERY_ITEMS;
  }, [images]);

  const handleSelectChange = useCallback(
    (nextIndex: number | null) => {
      setSelectedIndex(nextIndex);
      onSelectIndex?.(nextIndex);
    },
    [onSelectIndex],
  );

  const handleReady = useCallback(() => {
    onReady?.();
  }, [onReady]);

  const handleInsideSphere = useCallback(() => {
    setIsInsideSphere(true);
  }, []);

  const handleInteract = useCallback(() => {
    setHasInteracted(true);
  }, []);

  useSphereGallery({
    rootRef,
    items: resolvedItems,
    lensBlur,
    dragSensitivity,
    parallaxStrength,
    autoRotateSpeed,
    dpr,
    controlRef,
    onSelectIndex: handleSelectChange,
    onArrowsReadyChange: setArrowsReady,
    onTitleBlockedChange: setTitleBlocked,
    onReady: handleReady,
    onInsideSphere: handleInsideSphere,
    onInteract: handleInteract,
  });

  const isFocused = selectedIndex !== null;

  return (
    <div
      ref={rootRef}
      data-inside={isInsideSphere ? "true" : "false"}
      data-selected={isFocused ? "true" : "false"}
      data-title-blocked={titleBlocked ? "true" : "false"}
      data-interacted={hasInteracted ? "true" : "false"}
      className={`${styles.wrapper} ${className}`}
      style={style}
    >
      {headline ? (
        <header className={styles.domeHeader} aria-live="polite">
          <h2 className={styles.headlineText}>{headline}</h2>
          <p className={styles.microHint} aria-hidden="true">
            Drag to orbit · Select plate
          </p>
        </header>
      ) : null}

      <button
        type="button"
        className={`${styles.navArrow} ${styles.navArrowPrev}`}
        data-visible={arrowsReady ? "true" : "false"}
        tabIndex={arrowsReady ? 0 : -1}
        aria-label="Previous image"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          controlRef.current?.step(-1);
        }}
      >
        <span className={styles.arrowGlyph} aria-hidden="true">
          <svg className={styles.arrowHead} viewBox="0 0 12 20" fill="none">
            <path
              d="M10 2L2 10L10 18"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className={styles.arrowStem} />
        </span>
      </button>

      <button
        type="button"
        className={`${styles.navArrow} ${styles.navArrowNext}`}
        data-visible={arrowsReady ? "true" : "false"}
        tabIndex={arrowsReady ? 0 : -1}
        aria-label="Next image"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          controlRef.current?.step(1);
        }}
      >
        <span className={styles.arrowGlyph} aria-hidden="true">
          <span className={styles.arrowStem} />
          <svg className={styles.arrowHead} viewBox="0 0 12 20" fill="none">
            <path
              d="M2 2L10 10L2 18"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>
    </div>
  );
}

export type { SphereGalleryProps };
export default SphereGallery;
