"use client";

import React, { useEffect, useMemo, useRef, type CSSProperties } from "react";

import {
  DEFAULT_PANEL_COUNT,
  DEFAULT_PLAQUE_ITEMS,
  DEFAULT_SPEED,
  MAX_PANEL_COUNT,
  MIN_PANEL_COUNT,
  type PlaqueSpineItem,
  type PlaqueSpineProps,
} from "./config";
import { usePlaqueShelf } from "./use-plaque-shelf";

import styles from "./styles.module.css";

export const PlaqueSpine: React.FC<PlaqueSpineProps> = ({
  items,
  defaultActiveIndex = 0,
  panelCount = DEFAULT_PANEL_COUNT,
  speed = DEFAULT_SPEED,
  onSelect,
  className = "",
  style,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const shelfRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const revealRefs = useRef<(HTMLDivElement | null)[]>([]);

  const visibleItems: PlaqueSpineItem[] = useMemo(() => {
    const clampedCount = Math.max(MIN_PANEL_COUNT, Math.min(MAX_PANEL_COUNT, panelCount));
    const source = items && items.length > 0 ? items : DEFAULT_PLAQUE_ITEMS;
    return source.slice(0, clampedCount);
  }, [items, panelCount]);

  // Keep ref arrays aligned with visible spine count
  useEffect(() => {
    slotRefs.current = slotRefs.current.slice(0, visibleItems.length);
    revealRefs.current = revealRefs.current.slice(0, visibleItems.length);
  }, [visibleItems.length]);

  const { activeIndex, metrics, activateSlot, handleSpineHover, handleShelfKeyDown } =
    usePlaqueShelf({
      itemCount: visibleItems.length,
      defaultActiveIndex,
      speed,
      containerRef,
      shelfRef,
      slotRefs,
      revealRefs,
      onSelect,
    });

  const hasMeasured = metrics.slotWidth > 0;
  const stageStyle = {
    "--scoop": `${metrics.scoopRadius}px`,
    ...style,
  } as CSSProperties;

  return (
    <div
      ref={containerRef}
      className={`${styles.stage} ${className}`}
      style={stageStyle}
      data-ready={hasMeasured}
      data-mobile={metrics.isMobile}
    >
      <div ref={shelfRef} className={styles.shelf} onKeyDown={handleShelfKeyDown}>
        {visibleItems.map((item, idx) => {
          const isActive = idx === activeIndex;
          const indexLabel = item.id || String(idx + 1).padStart(2, "0");

          const slotStyle: CSSProperties = metrics.isMobile
            ? {}
            : {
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
                <span className={styles.spineTitle}>{item.title}</span>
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

export default PlaqueSpine;
