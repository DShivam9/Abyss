"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";

import { prefetchComponent } from "@/lib/registry/component-imports";
import { COMPONENT_DETAILS } from "@/lib/registry/generated-meta";
import { CursorVideoPreview, type CursorVideoPreviewHandle } from "@/site/ui/CursorVideoPreview";

import { useLouverWave } from "./use-louver-wave";

interface RulerDrawerProps {
  currentSlug: string;
  isOpen: boolean;
  onClose: () => void;
}

export const SORTED_SHOWCASE_COMPONENTS = Object.values(COMPONENT_DETAILS).sort((a, b) =>
  a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: "base" }),
);

const SITE_PAGES = [
  { href: "/collection", label: "Collection" },
  { href: "/docs", label: "Docs" },
  { href: "/releases", label: "Releases" },
] as const;

// 4 precision ticks per 28px row (index 1 aligns dead-center with label)
const ROW_TICKS = [0, 1, 2, 3] as const;

export function RulerDrawer({ currentSlug, isOpen, onClose }: RulerDrawerProps) {
  const router = useRouter();
  const previewRef = useRef<CursorVideoPreviewHandle>(null);
  const hideTimerRef = useRef<number | null>(null);

  const { trackRef, barElsRef, handlePointerMove, handlePointerLeave } = useLouverWave(
    isOpen,
    currentSlug,
  );

  useEffect(() => {
    if (!isOpen) {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      previewRef.current?.hide();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  const handleSelect = (slug: string) => {
    previewRef.current?.hide();
    onClose();
    if (slug !== currentSlug) {
      router.push(`/components/${slug}`);
    }
  };

  const handleComponentHover = (slug: string) => {
    prefetchComponent(slug);
    if (slug !== currentSlug) {
      router.prefetch(`/components/${slug}`);
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    previewRef.current?.show(slug);
  };

  const handlePreviewLeave = () => {
    if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      previewRef.current?.hide();
      hideTimerRef.current = null;
    }, 90);
  };

  let barIndex = 0;
  let rowIndex = 0;

  return (
    <>
      <div
        className={`studio-nav-scrim ${isOpen ? "is-open" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`studio-nav-drawer ${isOpen ? "is-open" : ""}`}
        aria-label="Component Navigator"
        aria-hidden={!isOpen}
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
      >
        <div className="studio-nav-viewport">
          <div
            ref={trackRef}
            className="studio-nav-track"
            onPointerMove={handlePointerMove}
            onPointerLeave={() => {
              handlePointerLeave();
              handlePreviewLeave();
            }}
          >
            {/* Pages at top — exact same typography size & weight as components */}
            <nav className="studio-nav-pages" aria-label="Site pages">
              {SITE_PAGES.map((page) => {
                const staggerIdx = Math.min(rowIndex++, 14);
                return (
                  <Link
                    key={page.href}
                    href={page.href}
                    className="studio-nav-row is-page"
                    style={{ "--row-i": staggerIdx } as React.CSSProperties}
                    onMouseEnter={handlePreviewLeave}
                    onClick={onClose}
                  >
                    <span className="studio-louver-slot" aria-hidden="true">
                      {ROW_TICKS.map((tick) => {
                        const idx = barIndex++;
                        const isPrimary = tick === 1;
                        return (
                          <span
                            key={tick}
                            ref={(el) => {
                              barElsRef.current[idx] = el;
                            }}
                            className={`studio-louver-bar ${isPrimary ? "is-primary" : "is-sub"}`}
                            data-primary={isPrimary ? "true" : "false"}
                            data-active="false"
                          />
                        );
                      })}
                    </span>
                    <span className="studio-nav-page-text">
                      <span>{page.label}</span>
                      <ArrowUpRight
                        size={12}
                        strokeWidth={1.75}
                        className="studio-nav-page-arrow"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                );
              })}
            </nav>

            {/* Components List */}
            <div className="studio-nav-components">
              {SORTED_SHOWCASE_COMPONENTS.map((comp, compIdx) => {
                const isActive = comp.slug === currentSlug;
                const numLabel = String(compIdx + 1).padStart(2, "0");
                const staggerIdx = Math.min(rowIndex++, 14);
                return (
                  <button
                    key={comp.slug}
                    type="button"
                    className={`studio-nav-row is-component ${isActive ? "is-active" : ""}`}
                    style={{ "--row-i": staggerIdx } as React.CSSProperties}
                    onMouseEnter={() => handleComponentHover(comp.slug)}
                    onFocus={() => handleComponentHover(comp.slug)}
                    onMouseLeave={handlePreviewLeave}
                    onClick={() => handleSelect(comp.slug)}
                  >
                    <span className="studio-louver-slot" aria-hidden="true">
                      {ROW_TICKS.map((tick) => {
                        const idx = barIndex++;
                        const isPrimary = tick === 1;
                        const isBarActive = isPrimary && isActive;
                        return (
                          <span
                            key={tick}
                            ref={(el) => {
                              barElsRef.current[idx] = el;
                            }}
                            className={`studio-louver-bar ${isPrimary ? "is-primary" : "is-sub"} ${isBarActive ? "is-active" : ""}`}
                            data-primary={isPrimary ? "true" : "false"}
                            data-active={isBarActive ? "true" : "false"}
                          />
                        );
                      })}
                    </span>
                    <span className="studio-nav-item-label">
                      <span className="studio-nav-item-num">{numLabel}</span>
                      <span>{comp.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      <CursorVideoPreview
        ref={previewRef}
        active={isOpen}
        className="studio-nav-cursor-preview"
        frameClassName="studio-nav-cursor-preview-frame"
        width={192}
        height={120}
      />
    </>
  );
}
