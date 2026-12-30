"use client";

import { useMemo, useRef, type CSSProperties } from "react";

import {
  DEFAULT_CARD_SIZE_PX,
  DEFAULT_DWELL_DURATION_SECONDS,
  DEFAULT_IMAGES,
  DEFAULT_RECALL_SPEED,
  DEFAULT_SPAWN_DISTANCE_PX,
  DEFAULT_SUBTITLE,
  DEFAULT_TITLE,
  type DeckCursorProps,
} from "./config";
import { useDeckCursor } from "./use-deck-cursor";

import styles from "./styles.module.css";

export function DeckCursor({
  images,
  title = DEFAULT_TITLE,
  subtitle = DEFAULT_SUBTITLE,
  theme = "light",
  spawnDistance = DEFAULT_SPAWN_DISTANCE_PX,
  cardSize = DEFAULT_CARD_SIZE_PX,
  dwellDuration = DEFAULT_DWELL_DURATION_SECONDS,
  recallSpeed = DEFAULT_RECALL_SPEED,
  className = "",
  style,
  onLifecycleChange,
}: DeckCursorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const frameRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imageRefs = useRef<(HTMLImageElement | null)[]>([]);

  const resolvedImages = useMemo(
    () => (images && images.length > 0 ? images : DEFAULT_IMAGES),
    [images],
  );
  const titleWords = useMemo(() => title.trim().split(/\s+/).filter(Boolean), [title]);

  const poolRef = useDeckCursor({
    containerRef,
    frameRefs,
    imageRefs,
    resolvedImages,
    spawnDistance,
    cardSize,
    dwellDuration,
    recallSpeed,
    onLifecycleChange,
  });

  return (
    <div
      ref={containerRef}
      data-theme={theme}
      className={`${styles.container} ${className}`.trim()}
      style={style}
    >
      <div className={styles.stageLayer} aria-hidden="true">
        {poolRef.current.map((card, index) => (
          <div
            key={index}
            ref={(element) => {
              frameRefs.current[index] = element;
            }}
            className={styles.printFrame}
          >
            <img
              ref={(element) => {
                imageRefs.current[index] = element;
              }}
              src={card.src || resolvedImages[index % resolvedImages.length]}
              decoding="async"
              loading="eager"
              alt=""
              draggable={false}
              className={styles.printImage}
            />
          </div>
        ))}
      </div>

      <div className={styles.centerPrompt}>
        <h2 className={styles.promptTitle} aria-label={title}>
          {titleWords.map((word, index) => (
            <span key={`${word}-${index}`} className={styles.titleWordMask}>
              <span className={styles.titleWord} style={{ "--word-index": index } as CSSProperties}>
                {word}
              </span>
            </span>
          ))}
        </h2>
        <span className={styles.subtitleMask}>
          <p className={styles.promptSubtitle}>{subtitle}</p>
        </span>
      </div>
    </div>
  );
}

export type { DeckCursorProps };
export default DeckCursor;
