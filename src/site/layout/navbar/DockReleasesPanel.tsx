"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { RELEASES_DATA } from "@/lib/data/releases-data";
import { ActionButton } from "@/site/ui/ActionButton";
import { DiagonalArrow } from "@/site/ui/DiagonalArrow";
import { GlidingHoverPill, useGlidingHoverPill } from "@/site/ui/GlidingHoverPill";
import {
  formatShortReleaseDate,
  getReleaseKind,
  ReleaseKindAsterisk,
} from "@/site/ui/ReleaseKindMark";

interface DockReleasesPanelProps {
  isActive: boolean;
  onNavigate: () => void;
}

const MARQUEE_SPEED_PX = 34; // px/s calm readable glide
const HOLD_START_SEC = 1.35;
const HOLD_END_SEC = 0.95;
const FADE_SEC = 0.36;

interface SpotifyMarqueeTextProps {
  text: string;
  active: boolean;
  className?: string;
}

function SpotifyMarqueeText({ text, active, className = "" }: SpotifyMarqueeTextProps) {
  const clipRef = useRef<HTMLSpanElement>(null);
  const trackRef = useRef<HTMLSpanElement>(null);
  const [hasOverflow, setHasOverflow] = useState(false);

  useEffect(() => {
    const clip = clipRef.current;
    const track = trackRef.current;
    if (!clip || !track) return;

    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let overflowPx = 0;
    const measure = () => {
      overflowPx = Math.max(0, Math.ceil(track.scrollWidth - clip.clientWidth));
      setHasOverflow(overflowPx > 4);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(clip);
    ro.observe(track);

    if (!active || prefersReduced) {
      track.style.transform = "translate3d(0, 0, 0)";
      track.style.opacity = "1";
      return () => ro.disconnect();
    }

    type Phase = "holdStart" | "scroll" | "holdEnd" | "fadeOut" | "fadeIn";
    let phase: Phase = "holdStart";
    let timer = 0;
    let offsetX = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = 0;
      if (document.hidden) return;
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;

      if (overflowPx <= 4) {
        if (offsetX !== 0) {
          offsetX = 0;
          track.style.transform = "translate3d(0, 0, 0)";
          track.style.opacity = "1";
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (phase === "holdStart") {
        timer += dt;
        if (timer >= HOLD_START_SEC) {
          phase = "scroll";
          timer = 0;
        }
      } else if (phase === "scroll") {
        offsetX = Math.min(overflowPx, offsetX + MARQUEE_SPEED_PX * dt);
        track.style.transform = `translate3d(${(-offsetX).toFixed(2)}px, 0, 0)`;
        if (offsetX >= overflowPx) {
          phase = "holdEnd";
          timer = 0;
        }
      } else if (phase === "holdEnd") {
        timer += dt;
        if (timer >= HOLD_END_SEC) {
          phase = "fadeOut";
          timer = 0;
        }
      } else if (phase === "fadeOut") {
        timer += dt;
        const t = Math.min(1, timer / FADE_SEC);
        track.style.opacity = (1 - t).toFixed(3);
        if (t >= 1) {
          offsetX = 0;
          track.style.transform = "translate3d(0, 0, 0)";
          phase = "fadeIn";
          timer = 0;
        }
      } else if (phase === "fadeIn") {
        timer += dt;
        const t = Math.min(1, timer / FADE_SEC);
        track.style.opacity = t.toFixed(3);
        if (t >= 1) {
          track.style.opacity = "1";
          phase = "holdStart";
          timer = 0;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (document.hidden || rafId) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!document.hidden) {
        startLoop();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    startLoop();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      track.style.transform = "translate3d(0, 0, 0)";
      track.style.opacity = "1";
    };
  }, [active, text]);

  return (
    <span
      ref={clipRef}
      className={`drawer-marquee-clip ${hasOverflow ? "is-overflowing" : ""} ${className}`.trim()}
    >
      <span ref={trackRef} className="drawer-marquee-track">
        {text}
      </span>
    </span>
  );
}

const LATEST_RELEASE = RELEASES_DATA[0];
const RECENT_LIST = RELEASES_DATA.slice(1, 3);

export function DockReleasesPanel({ isActive, onNavigate }: DockReleasesPanelProps) {
  const { containerRef, moveToElement, hide, pillProps } = useGlidingHoverPill({ axis: "y" });
  const tabIndex = isActive ? 0 : -1;

  if (!LATEST_RELEASE) return null;
  const latestKind = getReleaseKind(LATEST_RELEASE);

  return (
    <>
      {/* Left Column: Statement + Bottom-Anchored All Releases CTA */}
      <div className="drawer-impact-column drawer-releases-anchor">
        <div className="drawer-releases-intro">
          <h3 className="drawer-impact-heading">Latest changes</h3>
          <p className="drawer-summary-copy">
            Every new component and small fix we push lands here first.
          </p>
        </div>

        <ActionButton
          href="/releases"
          arc={{ left: "All", right: "releases" }}
          count={RELEASES_DATA.length}
          tabIndex={tabIndex}
          onClick={onNavigate}
        />
      </div>

      {/* Right Column: Featured Latest Drop + 2 Recent Rows with Gliding Hover Pill */}
      <div className="drawer-releases-feed">
        <Link
          href="/releases"
          className="drawer-release-featured"
          tabIndex={tabIndex}
          onClick={onNavigate}
        >
          <div className="drawer-release-featured-meta">
            <span className={`drawer-release-kind ${latestKind.className}`}>
              <ReleaseKindAsterisk />
              <span>{latestKind.label}</span>
            </span>
            <span className="drawer-release-latest-pill">Latest</span>
            <time dateTime={LATEST_RELEASE.date} className="drawer-release-date is-featured">
              {formatShortReleaseDate(LATEST_RELEASE.date)}
            </time>
          </div>

          <div className="drawer-release-featured-body">
            <div className="drawer-release-featured-text">
              <SpotifyMarqueeText
                text={LATEST_RELEASE.title}
                active={isActive}
                className="drawer-release-featured-title"
              />
              <SpotifyMarqueeText
                text={LATEST_RELEASE.summary}
                active={isActive}
                className="drawer-release-featured-summary"
              />
            </div>
            <DiagonalArrow mode="swap" size={14} />
          </div>
        </Link>

        <div ref={containerRef} className="drawer-releases-list" onMouseLeave={hide}>
          <GlidingHoverPill {...pillProps} className="drawer-release-hover-pill" />
          {RECENT_LIST.map((entry) => {
            const kind = getReleaseKind(entry);
            return (
              <Link
                key={entry.id}
                href="/releases"
                className="drawer-release-entry"
                tabIndex={tabIndex}
                onMouseEnter={(e) => moveToElement(e.currentTarget)}
                onFocus={(e) => moveToElement(e.currentTarget)}
                onClick={onNavigate}
              >
                <span className={`drawer-release-kind-dot ${kind.className}`} title={kind.label}>
                  <ReleaseKindAsterisk />
                </span>
                <SpotifyMarqueeText
                  text={entry.title}
                  active={isActive}
                  className="drawer-release-title"
                />
                <time dateTime={entry.date} className="drawer-release-date">
                  {formatShortReleaseDate(entry.date)}
                </time>
                <DiagonalArrow mode="reveal" size={14} />
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
