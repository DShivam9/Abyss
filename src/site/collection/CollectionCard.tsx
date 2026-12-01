"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";

const FADE_OUT_MS = 460;

export interface CollectionCardProps {
  slug: string;
  title: string;
  filename: string;
  videoSrc?: string;
  priority?: boolean;
  isNew?: boolean;
}

export function CollectionCard({
  slug,
  title,
  filename,
  videoSrc,
  priority = false,
  isNew = false,
}: CollectionCardProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [shouldMountVideo, setShouldMountVideo] = useState(false);
  const [isVideoVisible, setIsVideoVisible] = useState(false);
  const isHoveredRef = useRef(false);
  const unmountTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const imageSrc = filename.startsWith("/") ? filename : `/${filename}`;

  useEffect(() => {
    return () => {
      if (unmountTimerRef.current !== null) window.clearTimeout(unmountTimerRef.current);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseEnter = () => {
    isHoveredRef.current = true;
    if (unmountTimerRef.current !== null) {
      window.clearTimeout(unmountTimerRef.current);
      unmountTimerRef.current = null;
    }

    if (!videoSrc) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // If re-hovered mid-fade while still mounted, dissolve straight back in
    if (shouldMountVideo) {
      setIsVideoVisible(true);
      return;
    }

    setShouldMountVideo(true);
  };

  const handleVideoPlaying = () => {
    if (!isHoveredRef.current) return;
    // Wait one compositor frame so decoded video frame is ready before dissolving opacity in
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (isHoveredRef.current) {
        setIsVideoVisible(true);
      }
    });
  };

  const handleMouseLeave = () => {
    isHoveredRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    // Dissolve out first while live frame stays visible; unmount decoder only after fade finishes
    setIsVideoVisible(false);

    if (unmountTimerRef.current !== null) {
      window.clearTimeout(unmountTimerRef.current);
    }
    unmountTimerRef.current = window.setTimeout(() => {
      unmountTimerRef.current = null;
      if (!isHoveredRef.current) {
        setShouldMountVideo(false);
      }
    }, FADE_OUT_MS);
  };

  return (
    <Link
      href={`/components/${slug}`}
      className="card"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="card-media">
        <Image
          src={imageSrc}
          alt={title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          priority={priority}
          className={`card-poster ${isLoaded ? "is-loaded" : ""}`}
          onLoad={() => setIsLoaded(true)}
        />
        {videoSrc && shouldMountVideo && (
          <video
            src={videoSrc}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            onPlaying={handleVideoPlaying}
            className={`card-video ${isVideoVisible ? "is-visible" : ""}`}
          />
        )}
      </div>

      <div className="card-info">
        <div className="card-title-row">
          <span className="card-title">{title}</span>
          {isNew && <span className="card-tag-new">NEW</span>}
        </div>
      </div>
    </Link>
  );
}
