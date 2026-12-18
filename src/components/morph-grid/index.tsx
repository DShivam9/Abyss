"use client";

import React, { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import {
  DEFAULT_MORPH_ITEMS,
  FILTER_OPTIONS,
  SCALE_LEVELS,
  type MorphGridFilter,
  type MorphGridProps,
  type MorphGridScale,
} from "./config";
import { useMorphGrid } from "./use-morph-grid";

import styles from "./styles.module.css";

export * from "./config";

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`${styles.filterChevron} ${open ? styles.filterChevronOpen : ""}`}
      width="10"
      height="10"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 7.5L6 4.5L9 7.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const MorphGrid: React.FC<MorphGridProps> = ({
  items = DEFAULT_MORPH_ITEMS,
  defaultScale = "50",
  defaultFilter = "pixel-bloom",
  showControls = true,
  className = "",
  style,
  onLifecycleChange,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const controlRailRef = useRef<HTMLElement>(null);
  const filterControlRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const plateCardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const plateFrameRefs = useRef<(HTMLDivElement | null)[]>([]);
  const plateImageRefs = useRef<(HTMLImageElement | null)[]>([]);

  const [scale, setScale] = useState<MorphGridScale>(defaultScale);
  const [gatherHeroIndex, setGatherHeroIndex] = useState<number | null>(null);
  const [activeFilter, setActiveFilter] = useState<MorphGridFilter>(defaultFilter);
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);

  const handleExitGather = useCallback(() => {
    setGatherHeroIndex(null);
  }, []);

  const { isIntroActive, captureScaleTransition } = useMorphGrid({
    scale,
    gatherHeroIndex,
    activeFilter,
    rootRef,
    controlRailRef,
    gridRef,
    plateCardRefs,
    plateFrameRefs,
    plateImageRefs,
    onExitGather: handleExitGather,
    onLifecycleChange,
  });

  // Close filter tray on outside pointerdown or Escape
  useEffect(() => {
    if (!isFilterMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (filterControlRef.current && !filterControlRef.current.contains(event.target as Node)) {
        setIsFilterMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsFilterMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFilterMenuOpen]);

  const activeScaleIndex = Math.max(0, SCALE_LEVELS.indexOf(scale));
  const activeFilterOption =
    FILTER_OPTIONS.find((option) => option.id === activeFilter) ?? FILTER_OPTIONS[0];

  const handleSelectScale = useCallback(
    (nextScale: MorphGridScale) => {
      setIsFilterMenuOpen(false);
      if (nextScale === scale && gatherHeroIndex === null) return;
      captureScaleTransition();
      setGatherHeroIndex(null);
      setScale(nextScale);
    },
    [scale, gatherHeroIndex, captureScaleTransition],
  );

  const handleSelectFilter = useCallback((nextFilter: MorphGridFilter) => {
    setActiveFilter(nextFilter);
    setIsFilterMenuOpen(false);
  }, []);

  const handlePlateClick = useCallback((idx: number) => {
    setIsFilterMenuOpen(false);
    setGatherHeroIndex((current) => (current === idx ? null : idx));
  }, []);

  return (
    <div
      ref={rootRef}
      data-lenis-prevent
      data-gather={gatherHeroIndex !== null ? "active" : undefined}
      className={`${styles.root} ${className}`}
      style={style}
    >
      <main className={styles.stageCanvas}>
        <div
          ref={gridRef}
          className={styles.plateGrid}
          data-scale={scale}
          data-intro={isIntroActive ? "active" : undefined}
        >
          {items.map((item, idx) => {
            const isHero = gatherHeroIndex === idx;
            return (
              <button
                key={`${item.src}-${idx}`}
                ref={(el) => {
                  plateCardRefs.current[idx] = el;
                }}
                type="button"
                className={styles.plateCard}
                data-gather-hero={isHero ? "true" : undefined}
                aria-pressed={isHero}
                aria-label={`${isHero ? "Return to grid from" : "Gather cluster around"} ${item.alt ?? `plate ${idx + 1}`}`}
                onClick={() => handlePlateClick(idx)}
              >
                <div
                  ref={(el) => {
                    plateFrameRefs.current[idx] = el;
                  }}
                  className={styles.plateFrame}
                  style={{ aspectRatio: item.aspectRatio }}
                >
                  <img
                    ref={(el) => {
                      plateImageRefs.current[idx] = el;
                    }}
                    className={styles.plateImage}
                    src={item.src}
                    alt={item.alt ?? ""}
                    decoding="async"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {showControls && (
        <nav
          ref={controlRailRef}
          className={styles.controlRail}
          aria-label="Grid magnification and transition filter"
        >
          <div className={styles.scaleTrack} role="group" aria-label="Scale percentage">
            <span
              className={styles.scaleThumb}
              style={{ "--active-index": activeScaleIndex } as CSSProperties}
              aria-hidden="true"
            />
            {SCALE_LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                className={`${styles.scaleButton} ${scale === level ? styles.scaleButtonActive : ""}`}
                aria-pressed={scale === level}
                onClick={() => handleSelectScale(level)}
              >
                {level}%
              </button>
            ))}
          </div>

          <span className={styles.railDivider} aria-hidden="true" />

          <div ref={filterControlRef} className={styles.filterControl}>
            <div
              className={`${styles.filterTray} ${isFilterMenuOpen ? styles.filterTrayOpen : ""}`}
              role="menu"
              aria-label="Transition filter"
              aria-hidden={!isFilterMenuOpen}
            >
              {FILTER_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={activeFilter === option.id}
                  tabIndex={isFilterMenuOpen ? 0 : -1}
                  className={`${styles.filterOption} ${activeFilter === option.id ? styles.filterOptionActive : ""}`}
                  onClick={() => handleSelectFilter(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className={`${styles.opticsToggle} ${activeFilter !== "none" ? styles.opticsToggleActive : ""}`}
              aria-haspopup="menu"
              aria-expanded={isFilterMenuOpen}
              onClick={() => setIsFilterMenuOpen((prev) => !prev)}
            >
              <span>{activeFilterOption.label}</span>
              <ChevronIcon open={isFilterMenuOpen} />
            </button>
          </div>
        </nav>
      )}
    </div>
  );
};

export default MorphGrid;
