"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import type { ReleaseEntry } from "@/lib/data/releases-data";
import { COMPONENT_DETAILS } from "@/lib/registry";
import { cleanSummary, ReleaseDate } from "./ReleaseRow";

interface ReleaseMajorDropProps {
  entry: ReleaseEntry;
  priority?: boolean;
}

function DropMediaStage({
  videoSrc,
  imageSrc,
  alt,
  priority = false,
}: {
  videoSrc?: string;
  imageSrc: string;
  alt: string;
  priority?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  // Respect off-screen animation sleep and reduced-motion preference for drop videos
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !videoSrc || videoFailed) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      videoEl.pause();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!videoEl) return;
        if (entry.isIntersecting) {
          videoEl.play().catch(() => {});
        } else {
          videoEl.pause();
        }
      },
      { threshold: 0.15 },
    );

    observer.observe(videoEl);
    return () => observer.disconnect();
  }, [videoSrc, videoFailed]);

  if (videoSrc && !videoFailed) {
    return (
      <video
        ref={videoRef}
        src={videoSrc}
        poster={imageSrc}
        muted
        loop
        playsInline
        preload="metadata"
        onError={() => setVideoFailed(true)}
        className="w-full h-full object-cover block"
      />
    );
  }

  return (
    <Image
      src={imageSrc}
      alt={alt}
      fill
      priority={priority}
      sizes="(max-width: 768px) 100vw, 768px"
      className="object-cover"
    />
  );
}

export function ReleaseMajorDrop({ entry, priority = false }: ReleaseMajorDropProps) {
  const primarySlug = entry.affectedSlugs?.[0];
  const compDetail = primarySlug ? COMPONENT_DETAILS[primarySlug] : null;

  const rawFilename =
    compDetail?.posterSrc || compDetail?.filename || (primarySlug ? `${primarySlug}.png` : "");
  const imageSrc = rawFilename.startsWith("/")
    ? rawFilename
    : rawFilename.startsWith("components/")
      ? `/${rawFilename}`
      : `/images/${rawFilename}`;
  const compName =
    compDetail?.label ||
    entry.title.replace(/^(New in the collection:\s*|Added\s+)/i, "").replace(/\s+Component$/i, "");
  const displaySummary = cleanSummary(entry.summary);

  return (
    <article className="release-row relative py-12 md:py-14 -mx-4 px-4 rounded-xl">
      {/* Left Rail Date aligned consistently with regular log items */}
      <ReleaseDate date={entry.date} className="mb-3 md:mb-0 md:absolute md:left-4 md:top-[64px]" />

      {/* Centered Header: max-w-xl keeps long wrapped titles clear of the left date rail */}
      <div className="max-w-xl mx-auto text-left md:text-center">
        <h2
          className="text-2xl md:text-3xl lg:text-[32px] font-medium text-[var(--rel-title)] tracking-normal leading-tight"
          style={{ fontFamily: "var(--font-newblack, sans-serif)", textWrap: "balance" }}
        >
          {primarySlug ? (
            <Link href={`/components/${primarySlug}`} className="group transition-colors">
              <span>{entry.title}</span>
              <ExternalLink
                aria-hidden="true"
                className="inline-block align-middle ml-2 -mt-1 w-5 h-5 md:w-[20px] md:h-[20px] opacity-25 group-hover:opacity-90 transition-opacity duration-200 text-[var(--rel-body)]"
                strokeWidth={1.8}
              />
            </Link>
          ) : (
            entry.title
          )}
        </h2>
      </div>

      {/* Centered studio media canvas: aligned to the log block center with subtle 4px corners */}
      {primarySlug && (
        <Link
          href={`/components/${primarySlug}`}
          className="releases-media-frame relative block mt-7 md:mt-8 max-w-3xl mx-auto aspect-[16/10] w-full rounded-[4px] overflow-hidden"
        >
          <DropMediaStage
            videoSrc={entry.videoSrc || compDetail?.videoSrc}
            imageSrc={imageSrc}
            alt={compName}
            priority={priority}
          />
        </Link>
      )}

      {displaySummary && (
        <p
          className={`${primarySlug ? "mt-5 md:mt-6" : "mt-3.5"} max-w-2xl mx-auto text-left md:text-center text-base md:text-[16.5px] text-[var(--rel-summary)] leading-[1.6] font-normal`}
          style={{ fontFamily: "var(--font-soehne, sans-serif)", textWrap: "balance" }}
        >
          {displaySummary}
        </p>
      )}
    </article>
  );
}
