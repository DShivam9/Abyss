"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { openCookieSettings } from "@/lib/cookie-preferences";
import { GITHUB_REPO_URL } from "@/lib/constants";
import {
  SOFT_LEFT_IN_FRAMES,
  SOFT_LEFT_OUT_FRAMES,
  SOFT_RIGHT_IN_FRAMES,
  SOFT_RIGHT_OUT_FRAMES,
  SOFT_SINGLE_IN_FRAMES,
  SOFT_SINGLE_OUT_FRAMES,
  type ArcTiming,
  hasInteractedWithPointer,
  runOneShotArc,
  useTrackPointerMovement,
} from "@/lib/arc-hover";
import "./footer.css";

interface FooterArcLinkProps {
  href?: string;
  external?: boolean;
  onClick?: () => void;
  left?: string;
  right?: string;
  label?: string;
}

const SOFT_ARC_TIMING: ArcTiming = {
  outDuration: 240,
  inDuration: 280,
  inDelay: 15,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};

const WORDMARK_GLYPHS = [
  { char: "A", delay: 0.28, depth: 84, scale: 0.92, tilt: 12 },
  { char: "B", delay: 0.14, depth: 110, scale: 0.89, tilt: 15 },
  { char: "Y", delay: 0, depth: 136, scale: 0.86, tilt: 18 },
  { char: "S", delay: 0.14, depth: 110, scale: 0.89, tilt: 15 },
  { char: "S", delay: 0.28, depth: 84, scale: 0.92, tilt: 12 },
] as const;

function FooterArcLink({
  href,
  external = false,
  onClick,
  left,
  right,
  label,
}: FooterArcLinkProps) {
  const leftBaseRef = useRef<HTMLSpanElement>(null);
  const leftHoverRef = useRef<HTMLSpanElement>(null);
  const rightBaseRef = useRef<HTMLSpanElement>(null);
  const rightHoverRef = useRef<HTMLSpanElement>(null);
  const singleBaseRef = useRef<HTMLSpanElement>(null);
  const singleHoverRef = useRef<HTMLSpanElement>(null);
  const inFlightRef = useRef(false);

  const isSplit = Boolean(left && right);

  const handleMouseEnter = () => {
    if (!hasInteractedWithPointer()) return;

    if (isSplit) {
      runOneShotArc(
        inFlightRef,
        [
          { el: leftBaseRef.current, frames: SOFT_LEFT_OUT_FRAMES, role: "out" },
          { el: rightBaseRef.current, frames: SOFT_RIGHT_OUT_FRAMES, role: "out" },
          { el: leftHoverRef.current, frames: SOFT_LEFT_IN_FRAMES, role: "in" },
          { el: rightHoverRef.current, frames: SOFT_RIGHT_IN_FRAMES, role: "in" },
        ],
        SOFT_ARC_TIMING,
      );
      return;
    }

    runOneShotArc(
      inFlightRef,
      [
        { el: singleBaseRef.current, frames: SOFT_SINGLE_OUT_FRAMES, role: "out" },
        { el: singleHoverRef.current, frames: SOFT_SINGLE_IN_FRAMES, role: "in" },
      ],
      SOFT_ARC_TIMING,
    );
  };

  const content = (
    <span className="abyss-footer-stage">
      {isSplit ? (
        <>
          <span className="abyss-footer-arc-word is-left">
            <span ref={leftBaseRef} className="abyss-footer-arc-layer is-base">
              {left}
            </span>
            <span
              ref={leftHoverRef}
              className="abyss-footer-arc-layer is-hover"
              aria-hidden="true"
            >
              {left}
            </span>
          </span>
          <span className="abyss-footer-arc-space" aria-hidden="true" />
          <span className="abyss-footer-arc-word is-right">
            <span ref={rightBaseRef} className="abyss-footer-arc-layer is-base">
              {right}
            </span>
            <span
              ref={rightHoverRef}
              className="abyss-footer-arc-layer is-hover"
              aria-hidden="true"
            >
              {right}
            </span>
          </span>
        </>
      ) : (
        <span className="abyss-footer-arc-word is-single">
          <span ref={singleBaseRef} className="abyss-footer-arc-layer is-base">
            {label}
          </span>
          <span
            ref={singleHoverRef}
            className="abyss-footer-arc-layer is-hover"
            aria-hidden="true"
          >
            {label}
          </span>
        </span>
      )}
    </span>
  );

  if (href && external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="abyss-footer-link"
        onMouseEnter={handleMouseEnter}
      >
        {content}
      </a>
    );
  }

  if (href) {
    return (
      <Link href={href} className="abyss-footer-link" onMouseEnter={handleMouseEnter}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className="abyss-footer-link"
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
    >
      {content}
    </button>
  );
}

export function SiteFooter() {
  useTrackPointerMovement();
  const footerRef = useRef<HTMLElement>(null);
  const wordmarkWrapRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const footerEl = footerRef.current;
      const triggerEl = wordmarkWrapRef.current;
      if (!footerEl || !triggerEl) return;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }

      const glyphEls = triggerEl.querySelectorAll<HTMLElement>(".abyss-footer-glyph");
      if (glyphEls.length !== WORDMARK_GLYPHS.length) return;

      gsap.registerPlugin(ScrollTrigger);
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: triggerEl,
          start: "top+=40px bottom",
          end: "bottom-=36px bottom",
          scrub: 0.4,
          invalidateOnRefresh: true,
        },
      });

      WORDMARK_GLYPHS.forEach(({ delay, depth, scale, tilt }, idx) => {
        tl.fromTo(
          glyphEls[idx],
          { y: depth, scale, rotationX: tilt, opacity: 0.24 },
          {
            y: 0,
            scale: 1,
            rotationX: 0,
            opacity: 1,
            duration: 0.68,
            ease: "power1.out",
          },
          delay,
        );
      });

      let cancelled = false;
      document.fonts?.ready.then(() => {
        if (!cancelled) ScrollTrigger.refresh();
      });

      return () => {
        cancelled = true;
      };
    },
    { scope: footerRef },
  );

  return (
    <footer
      ref={footerRef}
      id="site-stage-footer"
      className="abyss-footer"
      aria-label="Site footer"
    >
      <div className="abyss-footer-inner">
        <nav className="abyss-footer-grid" aria-label="Footer navigation">
          <div className="abyss-footer-group">
            <FooterArcLink href="/" label="Home" />
            <FooterArcLink href="/collection" label="Collection" />
            <FooterArcLink href="/docs" label="Docs" />
            <FooterArcLink href="/releases" label="Releases" />
          </div>

          <div className="abyss-footer-group">
            <span className="abyss-footer-upcoming">
              <span>Drops</span>
              <span className="abyss-footer-soon">Soon</span>
            </span>
            <span className="abyss-footer-upcoming">
              <span>Contribute</span>
              <span className="abyss-footer-soon">Soon</span>
            </span>
            <span className="abyss-footer-upcoming">
              <span>Join Abyss</span>
              <span className="abyss-footer-soon">Soon</span>
            </span>
            <FooterArcLink href={GITHUB_REPO_URL} external label="GitHub" />
          </div>

          <div className="abyss-footer-group">
            <FooterArcLink href="/privacy-policy" left="Privacy" right="Policy" />
            <FooterArcLink href="/terms-and-conditions" left="Terms &" right="Conditions" />
            <FooterArcLink href="/cookie-policy" left="Cookie" right="Policy" />
            <FooterArcLink
              onClick={openCookieSettings}
              left="Cookie"
              right="Settings"
            />
          </div>
        </nav>
      </div>

      <div ref={wordmarkWrapRef} className="abyss-footer-wordmark-wrap" aria-hidden="true">
        <span className="abyss-footer-wordmark">
          {WORDMARK_GLYPHS.map((glyph, idx) => (
            <span key={idx} className="abyss-footer-glyph">
              {glyph.char}
            </span>
          ))}
        </span>
      </div>
    </footer>
  );
}
