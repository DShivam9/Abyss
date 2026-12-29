"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { DEFAULT_ITEMS, FILMSTRIP_MOTION, type ReelCarouselProps } from "./config";
import { useReelCarousel, type HeroOverlayState } from "./use-reel-carousel";

import styles from "./styles.module.css";

export const ReelCarousel: React.FC<ReelCarouselProps> = ({
  items = DEFAULT_ITEMS,
  title = "Reel Carousel",
  edgeFilter = "anamorphic",
  driftSpeed = FILMSTRIP_MOTION.AUTO_DRIFT_SPEED,
  curveDepth = FILMSTRIP_MOTION.CONCAVE_DEPTH,
  edgeFlare = FILMSTRIP_MOTION.EDGE_FLARE_STRENGTH,
  filterStrength = 1,
  enableAudio = true,
  dpr,
  onSelectItem,
  className = "",
  style,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const scrubberFillRef = useRef<HTMLDivElement>(null);
  const scrubberDotRef = useRef<HTMLSpanElement>(null);

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [heroState, setHeroState] = useState<HeroOverlayState>({
    ready: false,
    video: null,
    widthPx: 960,
    heightPx: 540,
  });

  const streamItems = useMemo(() => {
    return items && items.length > 0 ? items : DEFAULT_ITEMS;
  }, [items]);

  const handleFocusIndexChange = useCallback(
    (nextIndex: number | null) => {
      setFocusedIndex(nextIndex);
      if (nextIndex !== null) {
        const item = streamItems[nextIndex];
        if (item && onSelectItem) {
          onSelectItem(item, nextIndex);
        }
      }
    },
    [onSelectItem, streamItems],
  );

  // Sync live progress rail directly to DOM refs at 60fps (zero React re-renders during playback)
  useEffect(() => {
    const video = heroState.video;
    const fillEl = scrubberFillRef.current;
    const dotEl = scrubberDotRef.current;
    if (!heroState.ready || !video) {
      if (fillEl) fillEl.style.transform = "scaleX(0)";
      if (dotEl) dotEl.style.left = "0%";
      return;
    }

    let rafId = 0;
    const tick = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        const ratio = Math.max(0, Math.min(1, video.currentTime / video.duration));
        if (fillEl) fillEl.style.transform = `scaleX(${ratio})`;
        if (dotEl) dotEl.style.left = `${ratio * 100}%`;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
  }, [heroState.ready, heroState.video]);

  const handleSeek = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      event.stopPropagation();
      const video = heroState.video;
      if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(rect.width, 1)));
      video.currentTime = ratio * video.duration;
      if (scrubberFillRef.current) scrubberFillRef.current.style.transform = `scaleX(${ratio})`;
      if (scrubberDotRef.current) scrubberDotRef.current.style.left = `${ratio * 100}%`;
    },
    [heroState.video],
  );

  useReelCarousel({
    containerRef,
    stageRef,
    cursorRef,
    streamItems,
    title,
    focusedIndex,
    edgeFilter,
    driftSpeed,
    curveDepth,
    edgeFlare,
    filterStrength,
    enableAudio,
    dpr,
    onHoverIndexChange: setHoveredIndex,
    onFocusIndexChange: handleFocusIndexChange,
    onHeroStateChange: setHeroState,
  });

  const stageClassName = [
    styles.stage,
    hoveredIndex !== null && focusedIndex === null ? styles.stageHovering : "",
  ]
    .filter(Boolean)
    .join(" ");

  const activeItem = focusedIndex !== null ? streamItems[focusedIndex] : null;
  const indexLabel = focusedIndex !== null ? String(focusedIndex + 1).padStart(2, "0") : "";

  return (
    <div ref={containerRef} className={`${styles.wrapper} ${className}`} style={style}>
      <div
        ref={stageRef}
        className={stageClassName}
        role="region"
        aria-label={title || "Reel Carousel"}
      />

      {/* Filter-matched translucent glass pointer pill ("Play" / "Close") driven via cursorRef */}
      <div
        ref={cursorRef}
        className={styles.cursorPill}
        data-mode="hidden"
        data-filter={edgeFilter}
        aria-hidden="true"
      >
        <span className={styles.cursorPlayContent}>
          <svg width="9" height="10" viewBox="0 0 11 12" fill="none">
            <path d="M1.5 1.2L9.8 6L1.5 10.8V1.2Z" fill="currentColor" />
          </svg>
          <span>Play</span>
        </span>
        <span className={styles.cursorCloseContent}>
          <svg width="9" height="9" viewBox="0 0 11 11" fill="none">
            <path
              d="M1.5 1.5L9.5 9.5M9.5 1.5L1.5 9.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span>Close</span>
        </span>
      </div>

      {/* Museum Screening Plate framing centered around the selected hero video */}
      <div
        className={styles.heroHud}
        data-visible={heroState.ready && activeItem !== null ? "true" : "false"}
        style={
          {
            "--hero-w": `${heroState.widthPx}px`,
            "--hero-h": `${heroState.heightPx}px`,
          } as React.CSSProperties
        }
      >
        <div className={styles.heroTopPlate}>
          <span className={styles.heroIndex}>{indexLabel}</span>
          <h2 className={styles.heroTitle}>{activeItem?.title ?? ""}</h2>
        </div>

        <div className={styles.heroBottomPlate}>
          <div
            className={styles.heroScrubber}
            onClick={handleSeek}
            role="slider"
            aria-label="Video progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
          >
            <div className={styles.heroScrubberTrack}>
              <div ref={scrubberFillRef} className={styles.heroScrubberFill} />
              <span ref={scrubberDotRef} className={styles.heroScrubberDot} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReelCarousel;
