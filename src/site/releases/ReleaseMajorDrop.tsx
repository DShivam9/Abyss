"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";

import type { ReleaseEntry } from "@/lib/data/releases-data";
import { COMPONENT_DETAILS } from "@/lib/registry/generated-meta";
import { DiagonalArrow } from "@/site/ui/DiagonalArrow";
import { formatShortReleaseDate, ReleaseKindAsterisk } from "@/site/ui/ReleaseKindMark";

import { LogChevron } from "./ReleaseLogItem";
import { cleanSummary } from "./ReleaseRow";

import "@/site/ui/action-button.css";

interface ReleaseMajorDropProps {
  entry: ReleaseEntry;
  expandCommand?: { open: boolean; version: number } | null;
  staggerIndex?: number;
}

function normalizeAssetSrc(raw?: string): string | undefined {
  if (!raw) return undefined;
  return raw.startsWith("http") || raw.startsWith("/") ? raw : `/${raw}`;
}

export const ReleaseMajorDrop = React.memo(function ReleaseMajorDrop({
  entry,
  expandCommand,
  staggerIndex = 0,
}: ReleaseMajorDropProps) {
  const prefersReduced = useReducedMotion();
  const primarySlug = entry.affectedSlugs?.[0];
  const componentDetail = primarySlug ? COMPONENT_DETAILS[primarySlug] : undefined;
  const displaySummary = cleanSummary(entry.summary);

  const posterSrc = normalizeAssetSrc(componentDetail?.posterSrc ?? componentDetail?.filename);
  const videoSrc = normalizeAssetSrc(entry.videoSrc ?? componentDetail?.videoSrc);

  const articleRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLAnchorElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [shouldMountVideo, setShouldMountVideo] = useState(false);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // Sync with Expand All / Collapse All (snap off-screen drops instantly)
  useEffect(() => {
    if (!expandCommand) return;
    const article = articleRef.current;
    const rect = article?.getBoundingClientRect();
    const isNearViewport =
      rect !== undefined && rect.top < window.innerHeight + 240 && rect.bottom > -240;

    let rafId = 0;
    if (article && !isNearViewport) {
      article.setAttribute("data-instant-accordion", "true");
      rafId = window.requestAnimationFrame(() => {
        rafId = window.requestAnimationFrame(() => {
          article.removeAttribute("data-instant-accordion");
        });
      });
    }

    setIsDetailsOpen(expandCommand.open);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      article?.removeAttribute("data-instant-accordion");
    };
  }, [expandCommand]);

  // Play preview video only while visible in the viewport so off-screen drops never decode
  useEffect(() => {
    if (!videoSrc || prefersReduced) return;
    const node = mediaRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entryItem]) => {
        const visible = entryItem.isIntersecting;
        setIsInView(visible);
        if (visible) {
          setShouldMountVideo(true);
        }
      },
      { threshold: 0.35, rootMargin: "80px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [videoSrc, prefersReduced]);

  // Pause/resume playback cleanly on viewport visibility and browser tab hide
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !shouldMountVideo) return;

    const syncPlayback = () => {
      if (isInView && !prefersReduced && !document.hidden) {
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => document.removeEventListener("visibilitychange", syncPlayback);
  }, [isInView, shouldMountVideo, prefersReduced]);

  const hasItems = Boolean(entry.items && entry.items.length > 0);
  const displayTitle = entry.title.replace(/^New in the collection:\s*/i, "");

  return (
    <article
      ref={articleRef}
      className="release-row release-component-drop py-8 md:py-10"
      style={{ "--row-idx": staggerIndex } as React.CSSProperties}
    >
      <div className="flex items-center gap-3 text-[12.5px] tabular-nums select-none">
        <time dateTime={entry.date} className="text-[var(--rel-muted)]">
          {formatShortReleaseDate(entry.date)}
        </time>
        <span className="releases-kind-tag is-component">
          <ReleaseKindAsterisk />
          <span>Component</span>
        </span>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-4">
        <h3
          className="text-[22px] md:text-[24px] font-medium text-[var(--rel-title)] tracking-[-0.02em] leading-[1.15] min-w-0"
          style={{ fontFamily: "var(--font-newblack, sans-serif)", textWrap: "balance" }}
        >
          {displayTitle}
        </h3>

        {primarySlug && (
          <Link
            href={`/components/${primarySlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ui-action-btn is-arc is-sm shrink-0"
          >
            <span>Try it</span>
            <DiagonalArrow mode="swap" size={13} />
          </Link>
        )}
      </div>

      {displaySummary && (
        <p
          className="mt-2.5 text-[14.5px] text-[var(--rel-summary)] leading-[1.6] font-normal max-w-[520px]"
          style={{ fontFamily: "var(--font-soehne, sans-serif)", textWrap: "pretty" }}
        >
          {displaySummary}
        </p>
      )}

      {primarySlug && (posterSrc || videoSrc) && (
        <Link
          ref={mediaRef}
          href={`/components/${primarySlug}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${componentDetail?.label ?? entry.title} live showcase`}
          className="release-drop-media group"
        >
          {posterSrc && (
            <Image
              src={posterSrc}
              alt={componentDetail?.label ?? entry.title}
              fill
              sizes="(max-width: 768px) 100vw, 680px"
              unoptimized
              className="release-drop-poster"
            />
          )}

          {videoSrc && shouldMountVideo && !prefersReduced && (
            <video
              ref={videoRef}
              src={videoSrc}
              muted
              loop
              playsInline
              preload="none"
              onPlaying={() => setIsVideoReady(true)}
              className={`release-drop-video ${isVideoReady ? "is-visible" : ""}`}
            />
          )}

          <span className="release-drop-vignette" aria-hidden="true" />
        </Link>
      )}

      {hasItems && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setIsDetailsOpen((prev) => !prev)}
            aria-expanded={isDetailsOpen}
            className="inline-flex items-center gap-2 py-1 text-left group cursor-pointer select-none"
          >
            <span className="w-4 h-4 flex items-center justify-center text-[var(--rel-muted)] group-hover:text-[var(--rel-title)] transition-colors duration-150 shrink-0">
              <LogChevron isOpen={isDetailsOpen} size={13} />
            </span>
            <span
              className="inline-flex items-baseline gap-1.5 text-[13px] font-medium text-[var(--rel-muted)] group-hover:text-[var(--rel-title)] transition-colors duration-150"
              style={{ fontFamily: "var(--font-soehne, sans-serif)" }}
            >
              <span>{isDetailsOpen ? "Hide details" : "Details"}</span>
              <span className="text-xs font-normal tabular-nums text-[var(--rel-group-muted)]">
                ({entry.items.length})
              </span>
            </span>
          </button>

          <div
            className={`release-accordion ${isDetailsOpen ? "is-open" : ""}`}
            aria-hidden={!isDetailsOpen}
            inert={!isDetailsOpen || undefined}
          >
            <div className="release-accordion-inner">
              <div className="release-accordion-content">
                <ul className="space-y-1.5 pl-6 pt-2.5 pb-1 max-w-[640px]">
                  {entry.items.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-baseline gap-2.5 text-[13.5px] text-[var(--rel-bullet-text)] leading-[1.6]"
                      style={{ fontFamily: "var(--font-soehne, sans-serif)" }}
                    >
                      <span
                        className="text-[var(--rel-bullet-dot)] select-none shrink-0"
                        aria-hidden="true"
                      >
                        –
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
});
