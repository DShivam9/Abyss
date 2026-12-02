"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import {
  ICON_IN_FRAMES,
  ICON_OUT_FRAMES,
  SOFT_LEFT_IN_FRAMES,
  SOFT_LEFT_OUT_FRAMES,
  SOFT_RIGHT_IN_FRAMES,
  SOFT_RIGHT_OUT_FRAMES,
  SOFT_SINGLE_IN_FRAMES,
  SOFT_SINGLE_OUT_FRAMES,
  type ArcTiming,
  hadRecentPointerMovement,
  runOneShotArc,
} from "@/lib/arc-hover";
import "./arc-hover-link.css";

const SHARED_ARC_TIMING: ArcTiming = {
  outDuration: 390,
  inDuration: 430,
  inDelay: 35,
  easing: "cubic-bezier(0.37, 0.08, 0.18, 1)",
};

export interface ArcHoverTextProps {
  left?: string;
  right?: string;
  label?: string;
}

export function ArcHoverText({ left, right, label }: ArcHoverTextProps) {
  const stageRef = useRef<HTMLSpanElement>(null);
  const leftBaseRef = useRef<HTMLSpanElement>(null);
  const leftHoverRef = useRef<HTMLSpanElement>(null);
  const rightBaseRef = useRef<HTMLSpanElement>(null);
  const rightHoverRef = useRef<HTMLSpanElement>(null);
  const singleBaseRef = useRef<HTMLSpanElement>(null);
  const singleHoverRef = useRef<HTMLSpanElement>(null);
  const inFlightRef = useRef(false);
  const isSplit = Boolean(left && right);

  useEffect(() => {
    const host = stageRef.current?.closest("a, button");
    if (!host) return;

    const handleEnter = () => {
      if (!hadRecentPointerMovement()) return;
      if (isSplit) {
        runOneShotArc(
          inFlightRef,
          [
            { el: leftBaseRef.current, frames: SOFT_LEFT_OUT_FRAMES, role: "out" },
            { el: rightBaseRef.current, frames: SOFT_RIGHT_OUT_FRAMES, role: "out" },
            { el: leftHoverRef.current, frames: SOFT_LEFT_IN_FRAMES, role: "in" },
            { el: rightHoverRef.current, frames: SOFT_RIGHT_IN_FRAMES, role: "in" },
          ],
          SHARED_ARC_TIMING,
        );
        return;
      }
      runOneShotArc(
        inFlightRef,
        [
          { el: singleBaseRef.current, frames: SOFT_SINGLE_OUT_FRAMES, role: "out" },
          { el: singleHoverRef.current, frames: SOFT_SINGLE_IN_FRAMES, role: "in" },
        ],
        SHARED_ARC_TIMING,
      );
    };

    host.addEventListener("mouseenter", handleEnter);
    return () => host.removeEventListener("mouseenter", handleEnter);
  }, [isSplit]);

  return (
    <span ref={stageRef} className="arc-hover-stage">
      {isSplit ? (
        <>
          <span className="arc-hover-word is-left">
            <span ref={leftBaseRef} className="arc-hover-layer is-base">
              {left}
            </span>
            <span ref={leftHoverRef} className="arc-hover-layer is-hover" aria-hidden="true">
              {left}
            </span>
          </span>
          <span className="arc-hover-space" aria-hidden="true" />
          <span className="arc-hover-word is-right">
            <span ref={rightBaseRef} className="arc-hover-layer is-base">
              {right}
            </span>
            <span ref={rightHoverRef} className="arc-hover-layer is-hover" aria-hidden="true">
              {right}
            </span>
          </span>
        </>
      ) : (
        <span className="arc-hover-word is-single">
          <span ref={singleBaseRef} className="arc-hover-layer is-base">
            {label}
          </span>
          <span ref={singleHoverRef} className="arc-hover-layer is-hover" aria-hidden="true">
            {label}
          </span>
        </span>
      )}
    </span>
  );
}

export interface ArcHoverLinkProps extends ArcHoverTextProps {
  href?: string;
  external?: boolean;
  pill?: boolean;
  className?: string;
  tabIndex?: number;
  trailing?: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
}

export function ArcHoverLink({
  href,
  external = false,
  pill = false,
  className = "",
  tabIndex,
  trailing,
  onClick,
  left,
  right,
  label,
}: ArcHoverLinkProps) {
  const classes = `arc-hover-link ${pill ? "is-pill" : ""} ${className}`.trim();
  const content = (
    <>
      <ArcHoverText left={left} right={right} label={label} />
      {trailing}
    </>
  );

  if (href && external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
        tabIndex={tabIndex}
        onClick={onClick}
      >
        {content}
      </a>
    );
  }

  if (href) {
    return (
      <Link href={href} className={classes} tabIndex={tabIndex} onClick={onClick}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" className={classes} tabIndex={tabIndex} onClick={onClick}>
      {content}
    </button>
  );
}

export function ArcHoverIcon({ children }: { children: React.ReactNode }) {
  const stageRef = useRef<HTMLSpanElement>(null);
  const baseRef = useRef<HTMLSpanElement>(null);
  const hoverRef = useRef<HTMLSpanElement>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    const host = stageRef.current?.closest("a, button");
    if (!host) return;

    const handleEnter = () => {
      if (!hadRecentPointerMovement()) return;
      runOneShotArc(inFlightRef, [
        { el: baseRef.current, frames: ICON_OUT_FRAMES, role: "out" },
        { el: hoverRef.current, frames: ICON_IN_FRAMES, role: "in" },
      ]);
    };

    host.addEventListener("mouseenter", handleEnter);
    return () => host.removeEventListener("mouseenter", handleEnter);
  }, []);

  return (
    <span ref={stageRef} className="arc-hover-icon-stage">
      <span ref={baseRef} className="arc-hover-icon-layer is-base">
        {children}
      </span>
      <span ref={hoverRef} className="arc-hover-icon-layer is-hover" aria-hidden="true">
        {children}
      </span>
    </span>
  );
}
