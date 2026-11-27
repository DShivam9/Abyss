"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { openCookieSettings } from "@/lib/cookie-preferences";
import {
  ICON_IN_FRAMES,
  ICON_OUT_FRAMES,
  LEFT_IN_FRAMES,
  LEFT_OUT_FRAMES,
  RIGHT_IN_FRAMES,
  RIGHT_OUT_FRAMES,
  SINGLE_IN_FRAMES,
  SINGLE_OUT_FRAMES,
  hadRecentPointerMovement,
  runOneShotArc,
  useTrackPointerMovement,
} from "@/lib/arc-hover";

const GITHUB_URL = "https://github.com/dshivam9/abyss";

interface NavActionProps {
  className: string;
  href?: string;
  external?: boolean;
  ariaLabel?: string;
  onClick?: () => void;
  onTrigger: () => void;
  children: React.ReactNode;
}

function NavAction({
  className,
  href,
  external,
  ariaLabel,
  onClick,
  onTrigger,
  children,
}: NavActionProps) {
  const handleHoverEnter = () => {
    if (!hadRecentPointerMovement()) return;
    onTrigger();
  };

  if (href && external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ariaLabel}
        className={className}
        onMouseEnter={handleHoverEnter}
      >
        {children}
      </a>
    );
  }

  if (href) {
    return (
      <Link
        href={href}
        aria-label={ariaLabel}
        className={className}
        onMouseEnter={handleHoverEnter}
      >
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={className}
      onMouseEnter={handleHoverEnter}
    >
      {children}
    </button>
  );
}

interface ArcButtonProps {
  className: string;
  left?: string;
  right?: string;
  label?: string;
  href?: string;
  onClick?: () => void;
}

function ArcButton({ className, left, right, label, href, onClick }: ArcButtonProps) {
  const leftBaseRef = useRef<HTMLSpanElement>(null);
  const leftHoverRef = useRef<HTMLSpanElement>(null);
  const rightBaseRef = useRef<HTMLSpanElement>(null);
  const rightHoverRef = useRef<HTMLSpanElement>(null);
  const singleBaseRef = useRef<HTMLSpanElement>(null);
  const singleHoverRef = useRef<HTMLSpanElement>(null);
  const inFlightRef = useRef(false);

  const isSplit = Boolean(left && right);

  const handleTrigger = () => {
    if (isSplit) {
      runOneShotArc(inFlightRef, [
        { el: leftBaseRef.current, frames: LEFT_OUT_FRAMES, role: "out" },
        { el: rightBaseRef.current, frames: RIGHT_OUT_FRAMES, role: "out" },
        { el: leftHoverRef.current, frames: LEFT_IN_FRAMES, role: "in" },
        { el: rightHoverRef.current, frames: RIGHT_IN_FRAMES, role: "in" },
      ]);
      return;
    }

    runOneShotArc(inFlightRef, [
      { el: singleBaseRef.current, frames: SINGLE_OUT_FRAMES, role: "out" },
      { el: singleHoverRef.current, frames: SINGLE_IN_FRAMES, role: "in" },
    ]);
  };

  return (
    <NavAction className={className} href={href} onClick={onClick} onTrigger={handleTrigger}>
      <span className="legal-nav-stage">
        {isSplit ? (
          <>
            <span className="legal-arc-word is-left">
              <span ref={leftBaseRef} className="legal-arc-layer is-base">
                {left}
              </span>
              <span ref={leftHoverRef} className="legal-arc-layer is-hover" aria-hidden="true">
                {left}
              </span>
            </span>
            <span className="legal-arc-space" aria-hidden="true" />
            <span className="legal-arc-word is-right">
              <span ref={rightBaseRef} className="legal-arc-layer is-base">
                {right}
              </span>
              <span ref={rightHoverRef} className="legal-arc-layer is-hover" aria-hidden="true">
                {right}
              </span>
            </span>
          </>
        ) : (
          <span className="legal-arc-word is-single">
            <span ref={singleBaseRef} className="legal-arc-layer is-base">
              {label}
            </span>
            <span ref={singleHoverRef} className="legal-arc-layer is-hover" aria-hidden="true">
              {label}
            </span>
          </span>
        )}
      </span>
    </NavAction>
  );
}

interface ArcIconButtonProps {
  href?: string;
  external?: boolean;
  onClick?: () => void;
  ariaLabel: string;
  title?: string;
  className: string;
  glyph: React.ReactNode;
}

function ArcIconButton({
  href,
  external = false,
  onClick,
  ariaLabel,
  title,
  className,
  glyph,
}: ArcIconButtonProps) {
  const baseRef = useRef<HTMLSpanElement>(null);
  const hoverRef = useRef<HTMLSpanElement>(null);
  const inFlightRef = useRef(false);

  const handleTrigger = () => {
    runOneShotArc(inFlightRef, [
      { el: baseRef.current, frames: ICON_OUT_FRAMES, role: "out" },
      { el: hoverRef.current, frames: ICON_IN_FRAMES, role: "in" },
    ]);
  };

  return (
    <NavAction
      href={href}
      external={external}
      onClick={onClick}
      ariaLabel={ariaLabel}
      className={className}
      onTrigger={handleTrigger}
    >
      <span className="legal-nav-stage" title={title}>
        <span ref={baseRef} className="legal-icon-layer is-base">
          {glyph}
        </span>
        <span ref={hoverRef} className="legal-icon-layer is-hover" aria-hidden="true">
          {glyph}
        </span>
      </span>
    </NavAction>
  );
}

const GITHUB_GLYPH = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 0.297C5.37 0.297 0 5.67 0 12.3C0 17.6 3.438 22.1 8.205 23.685C8.805 23.795 9.025 23.425 9.025 23.105C9.025 22.82 9.015 22.065 9.01 21.065C5.672 21.79 4.968 19.455 4.968 19.455C4.422 18.07 3.635 17.7 3.635 17.7C2.545 16.955 3.718 16.97 3.718 16.97C4.922 17.055 5.555 18.205 5.555 18.205C6.625 20.04 8.364 19.51 9.05 19.205C9.16 18.43 9.468 17.9 9.81 17.6C7.145 17.295 4.344 16.265 4.344 11.67C4.344 10.36 4.812 9.29 5.58 8.45C5.455 8.145 5.045 6.925 5.698 5.275C5.698 5.275 6.705 4.953 8.998 6.505C9.955 6.238 10.98 6.105 12 6.1C13.02 6.105 14.045 6.238 15.004 6.505C17.295 4.953 18.301 5.275 18.301 5.275C18.955 6.925 18.545 8.145 18.42 8.45C19.19 9.29 19.654 10.36 19.654 11.67C19.654 16.275 16.848 17.292 14.175 17.59C14.605 17.96 14.99 18.695 14.99 19.815C14.99 21.425 14.975 22.72 14.975 23.105C14.975 23.428 15.192 23.802 15.802 23.684C20.565 22.096 24 17.598 24 12.3C24 5.67 18.627 0.297 12 0.297Z" />
  </svg>
);

const SETTINGS_GLYPH = (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M 12.00 2.85 C 14.01 2.85 14.12 5.31 15.42 6.07 C 16.73 6.82 18.92 5.68 19.92 7.42 C 20.93 9.17 18.85 10.49 18.85 12.00 C 18.85 13.51 20.93 14.83 19.92 16.57 C 18.92 18.32 16.73 17.18 15.43 17.93 C 14.12 18.69 14.01 21.15 12.00 21.15 C 9.99 21.15 9.88 18.69 8.58 17.93 C 7.27 17.18 5.08 18.32 4.08 16.58 C 3.07 14.83 5.15 13.51 5.15 12.00 C 5.15 10.49 3.07 9.17 4.08 7.43 C 5.08 5.68 7.27 6.82 8.57 6.07 C 9.88 5.31 9.99 2.85 12.00 2.85 Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

interface LegalSidebarNavProps {
  active: "terms" | "privacy" | "cookies";
}

export function LegalSidebarNav({ active }: LegalSidebarNavProps) {
  useTrackPointerMovement();

  return (
    <aside className="legal-sidebar" aria-label="Legal documents">
      <nav className="legal-nav-stack">
        <ArcButton
          href="/terms-and-conditions"
          left="Terms &"
          right="Conditions"
          className={`legal-nav-btn ${active === "terms" ? "is-active" : ""}`}
        />
        <ArcButton
          href="/privacy-policy"
          left="Privacy"
          right="Policy"
          className={`legal-nav-btn ${active === "privacy" ? "is-active" : ""}`}
        />
        <div className="legal-cookie-row">
          <ArcButton
            href="/cookie-policy"
            left="Cookie"
            right="Policy"
            className={`legal-nav-btn ${active === "cookies" ? "is-active" : ""}`}
          />
          <ArcIconButton
            onClick={openCookieSettings}
            ariaLabel="Open Cookie Settings"
            title="Cookie Settings"
            className="legal-icon-btn is-cookie-settings"
            glyph={SETTINGS_GLYPH}
          />
        </div>
      </nav>

      <div className="legal-sidebar-social">
        <ArcIconButton
          href={GITHUB_URL}
          external
          ariaLabel="Abyss GitHub repository"
          className="legal-icon-btn"
          glyph={GITHUB_GLYPH}
        />
      </div>
    </aside>
  );
}
