"use client";

import React, { useMemo, useRef } from "react";
import { TracklistGalleryProps, ExtendedTrackItem } from "./types";
import { DEFAULT_TRACKS } from "./constants";
import { playGlobalAudio } from "./audio";
import { useTracklistGallery } from "./use-tracklist-gallery";
import styles from "./styles.module.css";

export const TracklistGallery: React.FC<TracklistGalleryProps> = ({
  tracks = [],
  titleSize = 72,
  className = "",
  style,
  onLifecycleChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const tracklistRef = useRef<HTMLDivElement>(null);

  const baseTracks = useMemo(() => {
    return tracks.length > 0 ? (tracks as ExtendedTrackItem[]) : DEFAULT_TRACKS;
  }, [tracks]);

  const activeTracks = useMemo(() => {
    return [...baseTracks, ...baseTracks, ...baseTracks, ...baseTracks, ...baseTracks];
  }, [baseTracks]);

  const { activeCenterIndex, currentTrack, audioProgress, jumpToTrack, handleScrub } =
    useTracklistGallery({
      containerRef,
      tracklistRef,
      baseTracks,
      titleSize,
      onLifecycleChange,
    });

  return (
    <div
      ref={containerRef}
      onPointerDown={() => {
        playGlobalAudio();
      }}
      className={`${styles.container} ${className}`.trim()}
      style={{ "--tracklist-title-max": `${titleSize}px`, ...style } as React.CSSProperties}
    >
      <div className={styles.artworkColumn}>
        <div className={styles.artworkCover}>
          <img
            key={currentTrack.imageSrc}
            src={currentTrack.imageSrc}
            alt={currentTrack.title}
            className={styles.artworkImage}
          />
        </div>

        <div onClick={handleScrub} className={styles.progressTrack} title="Click to seek audio">
          <div className={styles.progressBar} style={{ width: `${audioProgress}%` }} />
        </div>
      </div>

      <div ref={tracklistRef} className={`${styles.tracklist} ${styles.razorText}`}>
        {activeTracks.map((track, idx) => {
          const isActive = idx === activeCenterIndex;
          const realIdx = ((idx % baseTracks.length) + baseTracks.length) % baseTracks.length;
          const itemTrack = baseTracks[realIdx] || DEFAULT_TRACKS[0];

          return (
            <div
              key={`${track.id}-${idx}`}
              onClick={() => jumpToTrack(idx)}
              className={`${styles.trackRow} ${isActive ? styles.trackRowActive : ""}`}
            >
              <h2
                className={styles.trackTitle}
                style={{
                  fontWeight: isActive ? 500 : 400,
                  color: isActive ? itemTrack.titleColor : "#FFFFFF",
                }}
              >
                {track.title}
              </h2>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TracklistGallery;
