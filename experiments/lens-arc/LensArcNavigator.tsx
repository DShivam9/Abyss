"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";

import { COMPONENT_DETAILS } from "@/lib/registry/generated-meta";
import {
  CursorVideoPreview,
  type CursorVideoPreviewHandle,
} from "@/site/ui/CursorVideoPreview";

import { useLensArc } from "./use-lens-arc";

import "./lens-arc.css";

const SORTED_COMPONENTS = Object.values(COMPONENT_DETAILS).sort((a, b) =>
  a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: "base" }),
);

type LensEntry =
  | { kind: "page"; id: string; href: string; label: string }
  | { kind: "component"; id: string; slug: string; label: string };

const SITE_PAGES: readonly LensEntry[] = [
  { kind: "page", id: "page-collection", href: "/collection", label: "Collection" },
  { kind: "page", id: "page-docs", href: "/docs", label: "Docs" },
  { kind: "page", id: "page-releases", href: "/releases", label: "Releases" },
];

const LENS_ENTRIES: readonly LensEntry[] = [
  ...SITE_PAGES,
  ...SORTED_COMPONENTS.map((comp): LensEntry => ({
    kind: "component",
    id: `comp-${comp.slug}`,
    slug: comp.slug,
    label: comp.label,
  })),
];

const TICK_ANGLES = Array.from({ length: 12 }, (_, idx) => idx * 30);

export interface LensArcNavigatorProps {
  currentSlug?: string;
  isOpen?: boolean;
  onClose?: () => void;
}

export function LensArcNavigator({
  currentSlug = "logo-folio",
  isOpen = true,
  onClose,
}: LensArcNavigatorProps) {
  const router = useRouter();
  const previewRef = useRef<CursorVideoPreviewHandle>(null);
  const hideTimerRef = useRef<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const activeEntryIndex = useMemo(() => {
    const compIdx = SORTED_COMPONENTS.findIndex((c) => c.slug === currentSlug);
    return SITE_PAGES.length + (compIdx >= 0 ? compIdx : 0);
  }, [currentSlug]);

  useEffect(() => {
    if (!isOpen) {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      previewRef.current?.hide();
      setHoveredIndex(null);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  const handleSelectByIndex = useCallback(
    (index: number) => {
      const entry = LENS_ENTRIES[index];
      if (!entry) return;
      previewRef.current?.hide();
      onClose?.();
      if (entry.kind === "page") {
        router.push(entry.href);
      } else if (entry.slug !== currentSlug) {
        router.push(`/components/${entry.slug}`);
      }
    },
    [currentSlug, onClose, router],
  );

  const {
    itemElsRef,
    barrelElRef,
    outerRingRef,
    innerPrismRef,
    focusedIndex,
    setHoveredPointerIndex,
    handleWheel,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  } = useLensArc({
    itemCount: LENS_ENTRIES.length,
    pageCount: SITE_PAGES.length,
    initialIndex: activeEntryIndex,
    isOpen,
    onSelectIndex: handleSelectByIndex,
  });

  const handleEntryHover = (entry: LensEntry, index: number) => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setHoveredIndex(index);
    setHoveredPointerIndex(index);
    if (entry.kind === "component") {
      previewRef.current?.show(entry.slug);
    } else {
      previewRef.current?.hide();
    }
  };

  const handleEntryLeave = () => {
    if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      setHoveredIndex(null);
      setHoveredPointerIndex(null);
      previewRef.current?.hide();
      hideTimerRef.current = null;
    }, 90);
  };

  return (
    <>
      <div
        className={`lens-arc-overlay ${isOpen ? "is-open" : ""}`}
        role="dialog"
        aria-label="Lens Arc Navigator"
        aria-hidden={!isOpen}
        onClick={onClose}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="lens-arc-stage" onClick={(e) => e.stopPropagation()}>
          <div ref={barrelElRef} className="lens-arc-barrel" aria-hidden="true">
            <svg
              width="48"
              height="44"
              viewBox="0 0 48 44"
              fill="none"
              className="lens-arc-barrel-svg"
            >
              <path
                d="M 35.99 14.88 L 45.5 22 L 35.99 29.12 A 17.5 17.5 0 1 1 35.99 14.88 Z"
                fill="rgba(255, 255, 255, 0.035)"
                stroke="currentColor"
                strokeOpacity="0.46"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />

              <g ref={outerRingRef} className="lens-arc-barrel-outer">
                <circle
                  cx="20"
                  cy="22"
                  r="13.2"
                  stroke="currentColor"
                  strokeOpacity="0.22"
                  strokeWidth="0.85"
                />
                {TICK_ANGLES.map((deg) => {
                  const isCardinal = deg % 90 === 0;
                  return (
                    <line
                      key={deg}
                      x1="20"
                      y1={isCardinal ? "8.8" : "9.8"}
                      x2="20"
                      y2="11.6"
                      stroke="currentColor"
                      strokeOpacity={isCardinal ? "0.6" : "0.24"}
                      strokeWidth={isCardinal ? "1.05" : "0.75"}
                      transform={`rotate(${deg} 20 22)`}
                    />
                  );
                })}
              </g>

              <g ref={innerPrismRef} className="lens-arc-barrel-prism">
                <path
                  d="M 20 15.6 Q 20.65 21.35 26.4 22 Q 20.65 22.65 20 28.4 Q 19.35 22.65 13.6 22 Q 19.35 21.35 20 15.6 Z"
                  fill="rgba(255, 94, 26, 0.18)"
                  stroke="var(--accent, #ff5e1a)"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
          </div>

          <div className="lens-arc-wheel">
            {LENS_ENTRIES.map((entry, index) => {
              const isFocal = index === focusedIndex;
              const isHovered = index === hoveredIndex;
              const isCurrent = entry.kind === "component" && entry.slug === currentSlug;

              return (
                <button
                  key={entry.id}
                  ref={(el) => {
                    itemElsRef.current[index] = el;
                  }}
                  type="button"
                  className={[
                    "lens-arc-item",
                    entry.kind === "page" ? "is-page" : "is-component",
                    isFocal ? "is-focal" : "",
                    isHovered ? "is-hovered" : "",
                    isCurrent ? "is-current" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onMouseEnter={() => handleEntryHover(entry, index)}
                  onMouseLeave={handleEntryLeave}
                  onClick={() => handleSelectByIndex(index)}
                >
                  <span className="lens-arc-item-label">{entry.label}</span>
                  {entry.kind === "page" && (
                    <ArrowUpRight
                      size={14}
                      strokeWidth={1.75}
                      className="lens-arc-page-arrow"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <CursorVideoPreview
        ref={previewRef}
        active={isOpen}
        className="lens-arc-cursor-preview"
        frameClassName="lens-arc-cursor-preview-frame"
        width={192}
        height={120}
      />
    </>
  );
}

export function LensArcExperiment() {
  return (
    <main className="lens-arc-lab-canvas">
      <LensArcNavigator isOpen />
    </main>
  );
}
