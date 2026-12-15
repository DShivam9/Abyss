"use client";

import React, { useMemo, useRef } from "react";

import {
  DEFAULT_CROSSFADE_DURATION,
  DEFAULT_FULL_TRACK,
  DEFAULT_PREVIEW_DURATION,
  DEFAULT_SCRUB_WEIGHT,
  DEFAULT_STAGE_BG,
  DEFAULT_TITLE_COLOR,
  DEFAULT_TRACKS,
  MIN_RING_SLOTS,
  WAVEFORM_BAR_COUNT,
  type TrackItem,
  type TracklistGalleryProps,
} from "./config";
import { useTracklistGallery } from "./use-tracklist-gallery";

import styles from "./styles.module.css";

const WAVEFORM_INDICES = Array.from({ length: WAVEFORM_BAR_COUNT }, (_, idx) => idx);
const VOLUME_BAR_COUNT = 8;
const VOLUME_INDICES = Array.from({ length: VOLUME_BAR_COUNT }, (_, idx) => idx);

export const TracklistGallery: React.FC<TracklistGalleryProps> = ({
  tracks = [],
  scrubWeight = DEFAULT_SCRUB_WEIGHT,
  crossfadeDuration = DEFAULT_CROSSFADE_DURATION,
  previewDuration = DEFAULT_PREVIEW_DURATION,
  fullTrack = DEFAULT_FULL_TRACK,
  hapticTick = true,
  onTrackChange,
  className = "",
  style,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const bgPlaneARef = useRef<HTMLDivElement>(null);
  const bgPlaneBRef = useRef<HTMLDivElement>(null);
  const artworkStageRef = useRef<HTMLDivElement>(null);
  const hemisphereViewportRef = useRef<HTMLDivElement>(null);
  const tracklistRef = useRef<HTMLDivElement>(null);
  const domeIndicatorRef = useRef<HTMLDivElement>(null);
  const artworkPlaneARef = useRef<HTMLImageElement>(null);
  const artworkPlaneBRef = useRef<HTMLImageElement>(null);
  const waveformRef = useRef<HTMLButtonElement>(null);
  const waveformTooltipRef = useRef<HTMLSpanElement>(null);

  const baseTracks = useMemo<TrackItem[]>(() => {
    return tracks.length > 0 ? tracks : DEFAULT_TRACKS;
  }, [tracks]);

  // Repeat short custom lists so the wrap seam always hides cleanly below the hemisphere horizon.
  const ringTracks = useMemo<TrackItem[]>(() => {
    const copies = Math.max(1, Math.ceil(MIN_RING_SLOTS / baseTracks.length));
    const slots: TrackItem[] = [];
    for (let copy = 0; copy < copies; copy++) {
      slots.push(...baseTracks);
    }
    return slots;
  }, [baseTracks]);

  const {
    activeSlotIndex,
    hoveredSlotIndex,
    isArcHovered,
    displayTrack,
    displayTrackNumber,
    isPlaying,
    hasInteractedAudio,
    isWaveformHovered,
    isMuted,
    volume,
    isFullTrack,
    handleSlotEnter,
    handleSlotLeave,
    jumpToSlot,
    handleWaveformPointerDown,
    handleWaveformPointerMove,
    handleWaveformPointerUp,
    handleWaveformPointerLeave,
    togglePlayPause,
    toggleMute,
    handleVolumeChange,
    toggleFullTrack,
  } = useTracklistGallery({
    containerRef,
    bgPlaneARef,
    bgPlaneBRef,
    artworkStageRef,
    hemisphereViewportRef,
    tracklistRef,
    domeIndicatorRef,
    artworkPlaneARef,
    artworkPlaneBRef,
    waveformRef,
    waveformTooltipRef,
    baseTracks,
    ringLength: ringTracks.length,
    scrubWeight,
    crossfadeDuration,
    previewDuration,
    fullTrack,
    hapticTick,
    onTrackChange,
  });

  const initialBg = baseTracks[0]?.accentBg ?? DEFAULT_STAGE_BG;
  const stageStyle = {
    "--stage-bg": initialBg,
    "--stage-accent": displayTrack.titleColor ?? DEFAULT_TITLE_COLOR,
    ...style,
  } as React.CSSProperties;

  const effectiveVolume = isMuted ? 0 : volume;
  const activeVolumeBars = Math.round(effectiveVolume * VOLUME_BAR_COUNT);

  const updateVolumeFromPointer = (clientX: number, rect: DOMRect) => {
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    handleVolumeChange(ratio);
  };

  return (
    <section
      ref={containerRef}
      tabIndex={0}
      aria-label="Tracklist listening room"
      className={`${styles.container} ${className}`.trim()}
      style={stageStyle}
    >
      <div
        ref={bgPlaneARef}
        className={styles.bgPlane}
        style={{ backgroundColor: initialBg, zIndex: 1, opacity: 1 }}
        aria-hidden="true"
      />
      <div
        ref={bgPlaneBRef}
        className={styles.bgPlane}
        style={{ backgroundColor: initialBg, zIndex: 0, opacity: 0 }}
        aria-hidden="true"
      />
      <div
        className={`${styles.dimBackdrop} ${isArcHovered ? styles.dimBackdropVisible : ""}`.trim()}
        aria-hidden="true"
      />

      <div ref={artworkStageRef} className={styles.artworkStage}>
        <div className={styles.artworkAperture}>
          <img
            ref={artworkPlaneARef}
            src={baseTracks[0].imageSrc}
            alt={`${baseTracks[0].title} by ${baseTracks[0].artist}`}
            className={styles.artworkPlane}
            style={{ zIndex: 2, opacity: 1 }}
          />
          <img
            ref={artworkPlaneBRef}
            src={baseTracks[0].imageSrc}
            alt=""
            aria-hidden="true"
            className={styles.artworkPlane}
            style={{ zIndex: 1, opacity: 0 }}
          />
        </div>

        <div className={styles.waveformWrap}>
          <span
            ref={waveformTooltipRef}
            className={`${styles.waveformTooltip} ${
              isWaveformHovered ? styles.waveformTooltipVisible : ""
            }`.trim()}
            aria-hidden="true"
          >
            0:00
          </span>

          <button
            ref={waveformRef}
            type="button"
            onPointerDown={handleWaveformPointerDown}
            onPointerMove={handleWaveformPointerMove}
            onPointerUp={handleWaveformPointerUp}
            onPointerCancel={handleWaveformPointerUp}
            onPointerLeave={handleWaveformPointerLeave}
            className={styles.waveformScrubber}
            aria-label="Seek audio position"
          >
            {WAVEFORM_INDICES.map((barIdx) => (
              <span key={barIdx} className={styles.waveformBar} data-state="idle" />
            ))}
          </button>
        </div>

        <div className={styles.minimalFooter}>
          <span className={styles.artistName}>{displayTrack.artist}</span>

          <div className={styles.transportGroup}>
            <button
              type="button"
              onClick={toggleFullTrack}
              className={`${styles.modePill} ${isFullTrack ? styles.modePillActive : ""}`}
              aria-label={isFullTrack ? "Switch to preview mode" : "Play full song"}
              title={isFullTrack ? "Playing full song" : `Auto-advancing every ${previewDuration}s`}
            >
              {isFullTrack ? "Full" : `${previewDuration}s`}
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              className={`${styles.iconButton} ${isPlaying ? styles.iconButtonActive : ""} ${
                !hasInteractedAudio && !isPlaying ? styles.iconButtonPrompt : ""
              }`.trim()}
              aria-label={isPlaying ? "Pause audio" : "Play audio"}
            >
              {isPlaying ? (
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <rect x="2.5" y="2" width="3" height="10" rx="0.75" fill="currentColor" />
                  <rect x="8.5" y="2" width="3" height="10" rx="0.75" fill="currentColor" />
                </svg>
              ) : (
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M3.5 2.2L11.8 7L3.5 11.8V2.2Z" fill="currentColor" />
                </svg>
              )}
            </button>

            <div className={styles.volumeControl}>
              <button
                type="button"
                onClick={toggleMute}
                className={styles.iconButton}
                aria-label={isMuted ? "Unmute audio" : "Mute audio"}
              >
                {isMuted || volume === 0 ? (
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M8.5 3.5L5 6.3H2.5V9.7H5L8.5 12.5V3.5Z"
                      stroke="currentColor"
                      strokeWidth="1.35"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M11.3 6.2L14.2 9.8M14.2 6.2L11.3 9.8"
                      stroke="currentColor"
                      strokeWidth="1.35"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M8.5 3.5L5 6.3H2.5V9.7H5L8.5 12.5V3.5Z"
                      stroke="currentColor"
                      strokeWidth="1.35"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M11 5.8C11.9 6.6 11.9 9.4 11 10.2M12.9 4.2C14.6 5.9 14.6 10.1 12.9 11.8"
                      stroke="currentColor"
                      strokeWidth="1.35"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </button>

              <div className={styles.volumeSliderWrap}>
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Audio volume"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(effectiveVolume * 100)}
                  className={styles.volumeFader}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    updateVolumeFromPointer(
                      event.clientX,
                      event.currentTarget.getBoundingClientRect(),
                    );
                  }}
                  onPointerMove={(event) => {
                    if (event.buttons !== 1) return;
                    updateVolumeFromPointer(
                      event.clientX,
                      event.currentTarget.getBoundingClientRect(),
                    );
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
                      event.preventDefault();
                      handleVolumeChange(Math.min(1, effectiveVolume + 0.1));
                    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
                      event.preventDefault();
                      handleVolumeChange(Math.max(0, effectiveVolume - 0.1));
                    }
                  }}
                >
                  {VOLUME_INDICES.map((barIdx) => {
                    const isLit = barIdx < activeVolumeBars;
                    const heightPx = 4 + Math.round((barIdx / (VOLUME_BAR_COUNT - 1)) * 10);
                    return (
                      <span
                        key={barIdx}
                        className={`${styles.volumeBar} ${isLit ? styles.volumeBarLit : ""}`.trim()}
                        style={{ height: `${heightPx}px` }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
        <span
          className={`${styles.soundHint} ${hasInteractedAudio ? styles.soundHintHidden : ""}`.trim()}
          aria-hidden={hasInteractedAudio}
        >
          Click anywhere for sound
        </span>
      </div>

      <div ref={hemisphereViewportRef} className={styles.hemisphereViewport}>
        <div
          ref={tracklistRef}
          className={styles.hemisphereTracklist}
          role="listbox"
          aria-label="Tracks"
        >
          {ringTracks.map((track, idx) => {
            const isSelected = idx === activeSlotIndex;
            const isFocused = hoveredSlotIndex !== null ? idx === hoveredSlotIndex : isSelected;

            return (
              <button
                key={`${track.id}-${idx}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                onPointerEnter={(event) => handleSlotEnter(idx, event.pointerType)}
                onPointerLeave={() => handleSlotLeave(idx)}
                onFocus={() => handleSlotEnter(idx)}
                onBlur={() => handleSlotLeave(idx)}
                onClick={() => jumpToSlot(idx)}
                className={`${styles.trackArcItem} ${isFocused ? styles.trackArcItemFocused : ""}`}
              >
                <span className={styles.trackTitle}>{track.title}</span>
              </button>
            );
          })}
        </div>

        <div ref={domeIndicatorRef} className={styles.innerDomeIndicator} aria-hidden="true">
          <svg
            viewBox="0 0 24 20"
            fill="none"
            className={`${styles.domeChevron} ${isArcHovered ? styles.domeChevronActive : ""}`.trim()}
          >
            <path
              d="M12 1.5L22.5 18.5C19.2 15.2 15.8 13.6 12 13.6C8.2 13.6 4.8 15.2 1.5 18.5L12 1.5Z"
              fill="currentColor"
            />
          </svg>
          <span className={styles.domeIndex}>{displayTrackNumber}</span>
        </div>
      </div>
    </section>
  );
};

export default TracklistGallery;
