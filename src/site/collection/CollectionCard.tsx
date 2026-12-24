"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { prefetchComponent } from "@/lib/registry/component-imports";
import { TicketTag } from "@/site/ui/TicketTag";

import type { CollectionView } from "./CollectionDock";

const VIDEO_INTENT_DELAY_MS = 80;
const VIDEO_FADE_OUT_MS = 500;
const LOOP_FADE_LEAD_SECONDS = 0.52;
const LOOP_RESTART_DELAY_MS = 460;

// Track posters decoded this session so SPA back navigation avoids a 320ms fade-in flash
const LOADED_POSTER_SRCS = new Set<string>();

export interface CollectionCardProps {
  slug: string;
  title: string;
  categoryLabel: string;
  filename: string;
  videoSrc?: string;
  priority?: boolean;
  isNew?: boolean;
  isHidden?: boolean;
  view?: CollectionView;
  onListHover?: (slug: string) => void;
}

export const CollectionCard = React.memo(function CollectionCard({
  slug,
  title,
  categoryLabel,
  filename,
  videoSrc,
  priority = false,
  isNew = false,
  isHidden = false,
  view = "grid",
  onListHover,
}: CollectionCardProps) {
  const imageSrc =
    filename.startsWith("http") || filename.startsWith("/") ? filename : `/${filename}`;

  const [isLoaded, setIsLoaded] = useState(() => LOADED_POSTER_SRCS.has(imageSrc));
  const [shouldMountVideo, setShouldMountVideo] = useState(false);
  const [isVideoVisible, setIsVideoVisible] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isHoveredRef = useRef(false);
  const isLoopResettingRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const intentTimerRef = useRef<number | null>(null);
  const unmountTimerRef = useRef<number | null>(null);
  const loopTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const clearPendingTimers = () => {
    if (intentTimerRef.current !== null) {
      window.clearTimeout(intentTimerRef.current);
      intentTimerRef.current = null;
    }
    if (unmountTimerRef.current !== null) {
      window.clearTimeout(unmountTimerRef.current);
      unmountTimerRef.current = null;
    }
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  // Cache reduced-motion preference once and clean up pending video timers on unmount
  useEffect(() => {
    reducedMotionRef.current =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    return () => {
      clearPendingTimers();
    };
  }, []);

  // Immediately stop and release video decoder when card is filtered out
  useEffect(() => {
    if (!isHidden) return;
    isHoveredRef.current = false;
    isLoopResettingRef.current = false;
    clearPendingTimers();
    setIsVideoVisible(false);
    setShouldMountVideo(false);
  }, [isHidden]);

  const scheduleLoopRestart = () => {
    if (isLoopResettingRef.current || !isHoveredRef.current) return;
    isLoopResettingRef.current = true;
    setIsVideoVisible(false);

    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current);
    }

    loopTimerRef.current = window.setTimeout(() => {
      loopTimerRef.current = null;
      const video = videoRef.current;
      if (!isHoveredRef.current || !video) {
        isLoopResettingRef.current = false;
        return;
      }

      video.currentTime = 0;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          isLoopResettingRef.current = false;
        });
      }

      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        isLoopResettingRef.current = false;
        if (isHoveredRef.current) {
          setIsVideoVisible(true);
        }
      });
    }, LOOP_RESTART_DELAY_MS);
  };

  const handleMouseEnter = () => {
    isHoveredRef.current = true;
    prefetchComponent(slug);
    if (unmountTimerRef.current !== null) {
      window.clearTimeout(unmountTimerRef.current);
      unmountTimerRef.current = null;
    }

    if (!videoSrc || reducedMotionRef.current) return;

    if (shouldMountVideo) {
      isLoopResettingRef.current = false;
      const video = videoRef.current;
      if (video && video.paused) {
        video.play().catch(() => {});
      }
      setIsVideoVisible(true);
      return;
    }

    if (intentTimerRef.current !== null) {
      window.clearTimeout(intentTimerRef.current);
    }

    intentTimerRef.current = window.setTimeout(() => {
      intentTimerRef.current = null;
      if (isHoveredRef.current) {
        setShouldMountVideo(true);
      }
    }, VIDEO_INTENT_DELAY_MS);
  };

  const handleVideoPlaying = () => {
    if (!isHoveredRef.current || isLoopResettingRef.current) return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (isHoveredRef.current && !isLoopResettingRef.current) {
        setIsVideoVisible(true);
      }
    });
  };

  const handleTimeUpdate = () => {
    if (!isHoveredRef.current || isLoopResettingRef.current) return;
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 1.2) return;

    if (video.duration - video.currentTime <= LOOP_FADE_LEAD_SECONDS) {
      scheduleLoopRestart();
    }
  };

  const handleVideoEnded = () => {
    if (!isHoveredRef.current) return;
    scheduleLoopRestart();
  };

  const handleMouseLeave = () => {
    isHoveredRef.current = false;
    isLoopResettingRef.current = false;
    clearPendingTimers();

    setIsVideoVisible(false);

    unmountTimerRef.current = window.setTimeout(() => {
      unmountTimerRef.current = null;
      if (!isHoveredRef.current) {
        setShouldMountVideo(false);
      }
    }, VIDEO_FADE_OUT_MS);
  };

  const sizes =
    view === "cinema"
      ? "(max-width: 768px) 100vw, 50vw"
      : "(max-width: 540px) 100vw, (max-width: 860px) 50vw, (max-width: 1180px) 33vw, 25vw";

  // Full-width matte studio slat in list view (video plays in shared top-right preview)
  if (view === "list") {
    return (
      <Link
        href={`/components/${slug}`}
        data-flip-id={slug}
        className={`collection-card is-list${isHidden ? " is-hidden" : ""}`}
        aria-hidden={isHidden || undefined}
        tabIndex={isHidden ? -1 : undefined}
        onMouseEnter={() => {
          prefetchComponent(slug);
          onListHover?.(slug);
        }}
        onFocus={() => {
          prefetchComponent(slug);
          onListHover?.(slug);
        }}
      >
        <div className="collection-list-left">
          <span className="collection-list-title">{title}</span>
          {isNew && <TicketTag>NEW</TicketTag>}
        </div>

        <span className="collection-list-leader" aria-hidden="true" />

        <div className="collection-list-right">
          <span className="collection-list-category">{categoryLabel}</span>
          <span className="collection-list-arrow-chip" aria-hidden="true">
            <ArrowUpRight
              className="collection-list-arrow"
              size={14}
              strokeWidth={1.85}
              aria-hidden="true"
            />
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/components/${slug}`}
      data-flip-id={slug}
      className={`collection-card is-${view}${isHidden ? " is-hidden" : ""}`}
      aria-hidden={isHidden || undefined}
      tabIndex={isHidden ? -1 : undefined}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={() => prefetchComponent(slug)}
    >
      <div className="collection-card-media">
        <Image
          src={imageSrc}
          alt={title}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized
          className={`collection-card-poster ${isLoaded ? "is-loaded" : ""}`}
          onLoad={() => {
            LOADED_POSTER_SRCS.add(imageSrc);
            setIsLoaded(true);
          }}
        />

        {videoSrc && shouldMountVideo && (
          <video
            ref={videoRef}
            src={videoSrc}
            autoPlay
            muted
            playsInline
            preload="auto"
            onPlaying={handleVideoPlaying}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleVideoEnded}
            className={`collection-card-video ${isVideoVisible ? "is-visible" : ""}`}
          />
        )}

        {isNew && <TicketTag className="collection-card-new is-overlay">NEW</TicketTag>}

        <span className="collection-card-notch" aria-hidden="true">
          <ArrowUpRight
            className="collection-card-notch-glyph"
            size={14}
            strokeWidth={1.85}
            aria-hidden="true"
          />
        </span>
      </div>

      <div className="collection-card-footer">
        <div className="collection-card-left">
          <span className="collection-card-title">{title}</span>
        </div>

        <span className="collection-card-category">{categoryLabel}</span>
      </div>
    </Link>
  );
});
