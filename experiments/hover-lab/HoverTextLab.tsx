"use client";

import React, { useEffect, useRef } from "react";
import { hadRecentPointerMovement, useTrackPointerMovement } from "@/lib/arc-hover";
import { DiagonalArrow } from "@/site/ui/DiagonalArrow";
import { GlidingHoverPill, useGlidingHoverPill } from "@/site/ui/GlidingHoverPill";
import "./hover-text-lab.css";

const NAV_ITEMS = ["Collection", "Docs", "Releases", "More"] as const;
const LINK_ITEMS = [
  "Quick Start",
  "Installation",
  "AI Agents",
  "All Components",
  "Releases",
  "Privacy Policy",
] as const;

interface Point {
  x: number;
  y: number;
}

interface LiquidArcPreset {
  outFrames: Keyframe[];
  inFrames: Keyframe[];
  outDuration: number;
  inDuration: number;
  inDelay: number;
  charStagger: number;
  maxTotalStagger: number;
  easing: string;
}

function sampleLiquidArcFrames(
  p0: Point,
  p1: Point,
  p2: Point,
  rotStart: number,
  rotEnd: number,
  scaleStart: number,
  scaleEnd: number,
  role: "out" | "in",
  steps = 10,
): Keyframe[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const inv = 1 - t;
    const x = Math.round((inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x) * 100) / 100;
    const y = Math.round((inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y) * 100) / 100;
    const bend = role === "out" ? Math.pow(t, 1.25) : 1 - Math.pow(1 - t, 1.25);
    const rot = Math.round((rotStart + (rotEnd - rotStart) * bend) * 100) / 100;
    const sy = Math.round((scaleStart + (scaleEnd - scaleStart) * t) * 1000) / 1000;
    const opacity =
      role === "out"
        ? Math.round(Math.pow(1 - t, 1.3) * 1000) / 1000
        : Math.round(Math.pow(t, 0.72) * 1000) / 1000;

    return {
      transform: `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg) scaleY(${sy})`,
      opacity,
      offset: t,
    };
  });
}

const SILK_PRESET: LiquidArcPreset = {
  outFrames: sampleLiquidArcFrames(
    { x: 0, y: 0 },
    { x: 8, y: -3 },
    { x: 13, y: -24 },
    0,
    -4.5,
    1,
    0.82,
    "out",
  ),
  inFrames: sampleLiquidArcFrames(
    { x: -13, y: 24 },
    { x: -8, y: 3 },
    { x: 0, y: 0 },
    -4.5,
    0,
    0.82,
    1,
    "in",
  ),
  outDuration: 500,
  inDuration: 540,
  inDelay: 42,
  charStagger: 22,
  maxTotalStagger: 175,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};

const TENSION_PRESET: LiquidArcPreset = {
  outFrames: sampleLiquidArcFrames(
    { x: 0, y: 0 },
    { x: 10, y: -4 },
    { x: 16, y: -26 },
    0,
    -6,
    1,
    0.78,
    "out",
  ),
  inFrames: sampleLiquidArcFrames(
    { x: -16, y: 26 },
    { x: -10, y: 4 },
    { x: 0, y: 0 },
    -6,
    0,
    0.78,
    1,
    "in",
  ),
  outDuration: 460,
  inDuration: 500,
  inDelay: 38,
  charStagger: 20,
  maxTotalStagger: 165,
  easing: "cubic-bezier(0.37, 0.08, 0.18, 1)",
};

function LiquidArcText({ label, preset }: { label: string; preset: LiquidArcPreset }) {
  const stageRef = useRef<HTMLSpanElement>(null);
  const outRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const inRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const inFlightRef = useRef(false);
  const chars = label.split("");

  useEffect(() => {
    const host = stageRef.current?.closest("a, button");
    if (!host) return;

    const handleEnter = () => {
      if (!hadRecentPointerMovement() || inFlightRef.current) return;
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
      if (chars.length === 0) return;

      inFlightRef.current = true;
      const step =
        chars.length > 1
          ? Math.min(preset.charStagger, preset.maxTotalStagger / (chars.length - 1))
          : 0;
      const running: Animation[] = [];

      for (let idx = 0; idx < chars.length; idx++) {
        const outEl = outRefs.current[idx];
        const inEl = inRefs.current[idx];
        const delay = idx * step;

        if (outEl) {
          running.push(
            outEl.animate(preset.outFrames, {
              duration: preset.outDuration,
              delay,
              easing: preset.easing,
              fill: "forwards",
            }),
          );
        }

        if (inEl) {
          running.push(
            inEl.animate(preset.inFrames, {
              duration: preset.inDuration,
              delay: delay + preset.inDelay,
              easing: preset.easing,
              fill: "forwards",
            }),
          );
        }
      }

      Promise.allSettled(running.map((a) => a.finished)).then(() => {
        running.forEach((a) => a.cancel());
        inFlightRef.current = false;
      });
    };

    host.addEventListener("mouseenter", handleEnter);
    return () => host.removeEventListener("mouseenter", handleEnter);
  }, [chars.length, label, preset]);

  return (
    <span ref={stageRef} className="liquid-arc-stage" aria-label={label}>
      {chars.map((char, idx) => {
        const glyph = char === " " ? "\u00A0" : char;
        return (
          <span key={`${idx}-${char}`} className="liquid-arc-cell" aria-hidden="true">
            <span
              ref={(el) => {
                outRefs.current[idx] = el;
              }}
              className="liquid-arc-char is-out"
            >
              {glyph}
            </span>
            <span
              ref={(el) => {
                inRefs.current[idx] = el;
              }}
              className="liquid-arc-char is-in"
            >
              {glyph}
            </span>
          </span>
        );
      })}
    </span>
  );
}

interface ComparisonColumnProps {
  title: string;
  desc: string;
  preset: LiquidArcPreset;
}

function ComparisonColumn({ title, desc, preset }: ComparisonColumnProps) {
  const { containerRef, moveToElement, hide, pillProps } = useGlidingHoverPill({ axis: "x" });

  return (
    <section className="hover-lab-card">
      <div className="hover-lab-card-head">
        <h2 className="hover-lab-card-title">{title}</h2>
        <p className="hover-lab-card-desc">{desc}</p>
      </div>

      <div className="hover-lab-group">
        <span className="hover-lab-section-label">Navbar + Gooey Pill</span>
        <div ref={containerRef} className="hover-lab-nav-strip" onMouseLeave={hide}>
          <GlidingHoverPill {...pillProps} className="hover-lab-nav-pill" />
          {NAV_ITEMS.map((item) => (
            <button
              key={item}
              type="button"
              className="hover-lab-nav-item"
              onMouseEnter={(e) => moveToElement(e.currentTarget)}
              onFocus={(e) => moveToElement(e.currentTarget)}
            >
              <LiquidArcText label={item} preset={preset} />
            </button>
          ))}
        </div>
      </div>

      <div className="hover-lab-group">
        <span className="hover-lab-section-label">Drawer &amp; Footer Links</span>
        <div className="hover-lab-col">
          {LINK_ITEMS.map((label) => (
            <button key={label} type="button" className="hover-lab-link">
              <LiquidArcText label={label} preset={preset} />
            </button>
          ))}
        </div>
      </div>

      <div className="hover-lab-group">
        <span className="hover-lab-section-label">Matte CTA Buttons</span>
        <div className="hover-lab-cta-row">
          <button type="button" className="hover-lab-cta-btn">
            <LiquidArcText label="Open docs" preset={preset} />
            <DiagonalArrow mode="swap" size={14} />
          </button>
          <button type="button" className="hover-lab-cta-btn">
            <LiquidArcText label="All releases" preset={preset} />
            <span className="hover-lab-count">45</span>
            <DiagonalArrow mode="swap" size={14} />
          </button>
          <button type="button" className="hover-lab-cta-btn">
            <LiquidArcText label="Browse Collection" preset={preset} />
            <span className="hover-lab-count">22</span>
            <DiagonalArrow mode="swap" size={14} />
          </button>
        </div>
      </div>
    </section>
  );
}

export function HoverLabView() {
  useTrackPointerMovement();

  return (
    <div className="hover-lab-page">
      <div className="hover-lab-container">
        <header className="hover-lab-header">
          <h1 className="hover-lab-title">Liquid Arc Hybrid</h1>
          <p className="hover-lab-subtitle">
            07 Liquid S-Curve wave fused with Abyss curved Bezier arc — identical across 1-word and
            multi-word labels.
          </p>
        </header>

        <div className="hover-lab-grid">
          <ComparisonColumn
            title="A · Silk Curve"
            desc="Expo-out silk deceleration (520ms), softer -4.5deg arc bank, gentler vertical stretch."
            preset={SILK_PRESET}
          />
          <ComparisonColumn
            title="B · Tension Curve"
            desc="Abyss signature whip-to-silk curve (480ms), deeper -6deg tangent bank, crisp liquid snap."
            preset={TENSION_PRESET}
          />
        </div>
      </div>
    </div>
  );
}
