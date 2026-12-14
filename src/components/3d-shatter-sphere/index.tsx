"use client";

import { useCallback, useRef, useState } from "react";

import { type AtlasItem, type ShatterSphereProps } from "./config";
import { useShatterSphere } from "./use-shatter-sphere";

import styles from "./styles.module.css";

export function ShatterSphere({
  variant = "atlas",
  images,
  headline = "Orbital Atlas",
  domeRadius = 520,
  autoRotateSpeed = 0.05,
  dragSensitivity = 1,
  outlineOpacity = 0.55,
  emojiScale = 1,
  dpr,
  className = "",
  style,
  onSelectIndex,
}: ShatterSphereProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [activeItem, setActiveItem] = useState<AtlasItem | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [renderedSrc, setRenderedSrc] = useState<string | null>(null);
  const [previousSrc, setPreviousSrc] = useState<string | null>(null);

  const handleActiveItemChange = useCallback((item: AtlasItem | null) => {
    setHasInteracted(true);
    setActiveItem(item);
    if (item?.src) {
      setRenderedSrc((prev) => {
        if (prev && prev !== item.src) {
          setPreviousSrc(prev);
        }
        return item.src ?? null;
      });
    }
  }, []);

  useShatterSphere({
    containerRef,
    variant,
    images,
    domeRadius,
    autoRotateSpeed,
    dragSensitivity,
    outlineOpacity,
    emojiScale,
    dpr,
    onSelectIndex,
    onActiveItemChange: handleActiveItemChange,
  });

  const displayTitle = activeItem ? activeItem.title : headline;
  const words = displayTitle.trim().split(/\s+/);
  const firstLine = words[0] ?? "";
  const secondLine = words.slice(1).join(" ");

  return (
    <div ref={containerRef} className={`${styles.wrapper} ${className}`} style={style}>
      <div
        className={`${styles.previewStage} ${activeItem ? styles.previewStageVisible : ""}`}
        aria-hidden={!activeItem}
      >
        {previousSrc && previousSrc !== renderedSrc ? (
          <img src={previousSrc} alt="" className={styles.previewImageUnderlay} draggable={false} />
        ) : null}
        {renderedSrc ? (
          <img
            key={renderedSrc}
            src={renderedSrc}
            alt={activeItem?.title ?? ""}
            className={styles.previewImage}
            draggable={false}
          />
        ) : null}
      </div>

      <div className={styles.editorialColumn}>
        {displayTitle ? (
          <div className={styles.posterTitle}>
            <h2
              key={displayTitle}
              className={`${styles.headlineText} ${!hasInteracted ? styles.headlineIntro : ""}`}
            >
              <span className={styles.lineMask}>
                <span className={styles.linePrimary}>{firstLine}</span>
              </span>
              {secondLine ? (
                <span className={styles.lineMask}>
                  <span className={styles.lineOffset}>{secondLine}</span>
                </span>
              ) : null}
            </h2>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export const ThreeDShatterSphere = ShatterSphere;
export type { ShatterSphereProps };
export default ShatterSphere;
