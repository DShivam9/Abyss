"use client";

import React, { useEffect, useMemo, useRef, type CSSProperties } from "react";

import {
  DEFAULT_CORNER_CUT,
  DEFAULT_IMAGE_WIDTH,
  DEFAULT_PARALLAX,
  DEFAULT_SHELF_ITEMS,
  DEFAULT_SPEED,
  type HoverShelfItem,
  type HoverShelfProps,
} from "./config";
import { useHoverShelf } from "./use-hover-shelf";

import styles from "./styles.module.css";

export const HoverShelf: React.FC<HoverShelfProps> = ({
  items,
  defaultActiveIndex = 0,
  imageWidth = DEFAULT_IMAGE_WIDTH,
  cornerCut = DEFAULT_CORNER_CUT,
  parallax = DEFAULT_PARALLAX,
  speed = DEFAULT_SPEED,
  onSelect,
  className = "",
  style,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const shelfRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const revealRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imageRefs = useRef<(HTMLImageElement | null)[]>([]);
  const titleRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const tickRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const visibleItems: HoverShelfItem[] = useMemo(() => {
    return items && items.length > 0 ? items : DEFAULT_SHELF_ITEMS;
  }, [items]);

  // Keep ref arrays aligned with visible strip count
  useEffect(() => {
    slotRefs.current = slotRefs.current.slice(0, visibleItems.length);
    revealRefs.current = revealRefs.current.slice(0, visibleItems.length);
    imageRefs.current = imageRefs.current.slice(0, visibleItems.length);
    titleRefs.current = titleRefs.current.slice(0, visibleItems.length);
    tickRefs.current = tickRefs.current.slice(0, visibleItems.length);
  }, [visibleItems.length]);

  const {
    activeIndex,
    metrics,
    activateSlot,
    handleSpineHover,
    handleStagePointerMove,
    handleStagePointerLeave,
    handleShelfKeyDown,
  } = useHoverShelf({
    itemCount: visibleItems.length,
    defaultActiveIndex,
    imageWidth,
    parallax,
    speed,
    containerRef,
    shelfRef,
    slotRefs,
    revealRefs,
    imageRefs,
    titleRefs,
    tickRefs,
    onSelect,
  });

  const hasMeasured = metrics.slotWidth > 0;
  const resolvedScoop = metrics.isMobile ? Math.min(cornerCut, 20) : Math.max(0, cornerCut);
  const stageStyle = {
    "--scoop": `${resolvedScoop}px`,
    ...style,
  } as CSSProperties;

  return (
    <div
      ref={containerRef}
      className={`${styles.stage} ${className}`}
      style={stageStyle}
      data-ready={hasMeasured}
      data-mobile={metrics.isMobile}
      data-overflow={metrics.isOverflowing}
      onPointerMove={handleStagePointerMove}
      onPointerLeave={handleStagePointerLeave}
    >
      <div ref={shelfRef} className={styles.shelf} onKeyDown={handleShelfKeyDown}>
        {visibleItems.map((item, idx) => {
          const isActive = idx === activeIndex;
          const indexLabel = item.id || String(idx + 1).padStart(2, "0");

          const slotStyle: CSSProperties & { "--slot-index": number } = metrics.isMobile
            ? { "--slot-index": idx }
            : {
                "--slot-index": idx,
                zIndex: idx + 1,
                width: hasMeasured ? `${metrics.slotWidth}px` : "100%",
              };

          return (
            <article
              key={item.id || idx}
              ref={(el) => {
                slotRefs.current[idx] = el as HTMLDivElement | null;
              }}
              className={styles.slot}
              style={slotStyle}
              data-index={idx}
              data-active={isActive}
              onMouseEnter={() => handleSpineHover(idx)}
            >
              <button
                type="button"
                className={styles.spineButton}
                style={metrics.isMobile ? undefined : { width: `${metrics.spineWidth}px` }}
                aria-expanded={isActive}
                aria-label={`${indexLabel} ${item.title}`}
                onClick={() => activateSlot(idx)}
              >
                <span
                  ref={(el) => {
                    titleRefs.current[idx] = el;
                  }}
                  className={styles.titleMask}
                >
                  <span className={styles.spineTitle}>{item.title}</span>
                </span>
                <span
                  ref={(el) => {
                    tickRefs.current[idx] = el;
                  }}
                  className={styles.activeTick}
                  aria-hidden="true"
                />
              </button>

              <div className={styles.platePocket} aria-hidden={!isActive}>
                <div
                  ref={(el) => {
                    revealRefs.current[idx] = el;
                  }}
                  className={styles.plateReveal}
                >
                  <div className={styles.platePlaque}>
                    <img
                      ref={(el) => {
                        imageRefs.current[idx] = el;
                      }}
                      src={item.image}
                      alt={item.title}
                      className={styles.plateImage}
                      decoding="async"
                      draggable={false}
                    />
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

export default HoverShelf;
