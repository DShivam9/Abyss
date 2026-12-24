"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";

import { COMPONENT_DETAILS } from "@/lib/registry/generated-meta";
import { ArcHoverLink } from "@/site/ui/ArcHoverLink";

const COLLECTION_CATEGORIES: readonly { id: string; label: string }[] = [
  { id: "3d", label: "3D" },
  { id: "gallery", label: "Gallery" },
  { id: "interaction", label: "Interaction" },
  { id: "scroll", label: "Scroll" },
  { id: "text", label: "Text" },
];

const ALL_COMPONENTS = Object.values(COMPONENT_DETAILS);
const LATEST_COMPONENT = ALL_COMPONENTS[0];
const LATEST_POSTER_RAW = LATEST_COMPONENT
  ? (LATEST_COMPONENT.posterSrc ?? LATEST_COMPONENT.filename)
  : "";
const LATEST_POSTER_SRC = LATEST_POSTER_RAW
  ? LATEST_POSTER_RAW.startsWith("http") || LATEST_POSTER_RAW.startsWith("/")
    ? LATEST_POSTER_RAW
    : `/${LATEST_POSTER_RAW}`
  : "";

interface DockCollectionPanelProps {
  isActive: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onLinkClick: (e?: React.MouseEvent<HTMLElement>) => void;
  onCardClick: () => void;
}

export function DockCollectionPanel({
  isActive,
  videoRef,
  onLinkClick,
  onCardClick,
}: DockCollectionPanelProps) {
  const tabIndex = isActive ? 0 : -1;

  return (
    <>
      <div className="drawer-impact-column">
        <h3 className="drawer-impact-heading">Built to make people stop.</h3>
        <p className="drawer-summary-copy">
          {ALL_COMPONENTS.length} hand-built React pieces. No bloat, no wrappers. Take the source
          and ship it.
        </p>
      </div>

      <div className="drawer-center-grid">
        <div className="drawer-link-group">
          <span className="drawer-group-label">By category</span>
          <div className="drawer-category-list">
            {COLLECTION_CATEGORIES.map((cat) => (
              <ArcHoverLink
                key={cat.id}
                href={`/collection?category=${cat.id}`}
                label={cat.label}
                pill
                tabIndex={tabIndex}
                onClick={onLinkClick}
              />
            ))}
          </div>
        </div>

        <div className="drawer-link-group">
          <span className="drawer-group-label">Collection</span>
          <div className="drawer-category-list">
            <ArcHoverLink
              href="/collection"
              left="All"
              right="components"
              pill
              trailing={<span className="drawer-count-badge">{ALL_COMPONENTS.length}</span>}
              tabIndex={tabIndex}
              onClick={onLinkClick}
            />
            {LATEST_COMPONENT && (
              <ArcHoverLink
                href={`/components/${LATEST_COMPONENT.slug}`}
                left="Latest"
                right="drop"
                pill
                tabIndex={tabIndex}
                onClick={onLinkClick}
              />
            )}
            <ArcHoverLink
              href="/releases"
              label="Releases"
              pill
              tabIndex={tabIndex}
              onClick={onLinkClick}
            />
          </div>
        </div>
      </div>

      {LATEST_COMPONENT && (
        <Link
          href={`/components/${LATEST_COMPONENT.slug}`}
          className="drawer-featured-card"
          tabIndex={tabIndex}
          onClick={onCardClick}
        >
          <div className="drawer-featured-media">
            {LATEST_COMPONENT.videoSrc ? (
              <video
                ref={videoRef}
                src={LATEST_COMPONENT.videoSrc}
                muted
                loop
                playsInline
                preload={isActive ? "metadata" : "none"}
                className="drawer-featured-video"
              />
            ) : (
              <Image
                src={LATEST_POSTER_SRC}
                alt={LATEST_COMPONENT.label}
                fill
                sizes="420px"
                unoptimized
                className="drawer-featured-img"
              />
            )}
          </div>
          <span className="drawer-featured-caption">
            <span>{LATEST_COMPONENT.label}</span>
            <span className="drawer-featured-caption-tag">Latest</span>
          </span>
        </Link>
      )}
    </>
  );
}
