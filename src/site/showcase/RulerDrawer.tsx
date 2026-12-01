"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { COMPONENT_DETAILS } from "@/lib/registry";
import { BrandLogo } from "@/site/layout/BrandLogo";

interface RulerDrawerProps {
  currentSlug: string;
  onClose: () => void;
}

const ALL_COMPONENTS = Object.values(COMPONENT_DETAILS).sort((a, b) =>
  a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: "base" }),
);

export function RulerDrawer({ currentSlug, onClose }: RulerDrawerProps) {
  const router = useRouter();
  const listRef = useRef<HTMLDivElement>(null);
  const activeItemRef = useRef<HTMLButtonElement | null>(null);

  // Keyboard Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Auto-center active specimen row when drawer is opened or slug changes
  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeItemRef.current) {
        activeItemRef.current.scrollIntoView({
          block: "center",
          behavior: "smooth",
        });
      }
    }, 120);

    return () => clearTimeout(timer);
  }, [currentSlug]);

  const handleSelect = (slug: string) => {
    onClose();
    if (slug !== currentSlug) {
      router.push(`/components/${slug}`);
    }
  };

  const handleGoCollection = () => {
    onClose();
    router.push("/collection");
  };

  const handleGoDocs = () => {
    onClose();
    router.push("/docs");
  };

  const handleGoReleases = () => {
    onClose();
    router.push("/releases");
  };

  return (
    <aside
      className="ruler-drawer"
      aria-label="Component Navigator"
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
    >
      <div ref={listRef} className="ruler-list-wrap">
        <div style={{ marginBottom: "16px" }}>
          <Link href="/" className="brand-emblem-anchor" aria-label="Home" onClick={onClose}>
            <BrandLogo />
          </Link>
        </div>

        {/* Top Primary Navigation Links */}
        <div className="top-links-group">
          <button type="button" className="top-nav-link" onClick={handleGoCollection}>
            <span className="arrow-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="7" y1="17" x2="17" y2="7" />
                <polyline points="7 7 17 7 17 17" />
              </svg>
            </span>
            <span className="label">Collection</span>
          </button>
          <button type="button" className="top-nav-link" onClick={handleGoDocs}>
            <span className="arrow-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="7" y1="17" x2="17" y2="7" />
                <polyline points="7 7 17 7 17 17" />
              </svg>
            </span>
            <span className="label">Docs</span>
          </button>
          <button type="button" className="top-nav-link" onClick={handleGoReleases}>
            <span className="arrow-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="7" y1="17" x2="17" y2="7" />
                <polyline points="7 7 17 7 17 17" />
              </svg>
            </span>
            <span className="label">Releases</span>
          </button>
        </div>

        {/* Section Divider: COLLECTION */}
        <div className="section-divider">
          <div className="divider-line line-left" />
          <span className="divider-label">Collection</span>
          <div className="divider-line line-right" />
        </div>

        {/* Numbered Components List */}
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          {ALL_COMPONENTS.map((comp, idx) => {
            const isActive = comp.slug === currentSlug;
            const formattedIdx = String(idx + 1).padStart(2, "0");

            return (
              <button
                key={comp.slug}
                ref={isActive ? activeItemRef : null}
                type="button"
                className={`nav-item ${isActive ? "active" : ""}`}
                onClick={() => handleSelect(comp.slug)}
              >
                <span className="bracket">[{formattedIdx}]</span>
                <span className="title">{comp.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
