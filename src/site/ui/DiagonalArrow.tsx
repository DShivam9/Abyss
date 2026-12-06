"use client";

import React from "react";

import "./diagonal-arrow.css";

interface DiagonalArrowProps {
  mode?: "swap" | "reveal";
  size?: number;
  className?: string;
}

function DiagonalArrowGlyph({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="6" y1="18" x2="18" y2="6" />
      <polyline points="9 6 18 6 18 15" />
    </svg>
  );
}

export function DiagonalArrow({ mode = "swap", size = 14, className = "" }: DiagonalArrowProps) {
  return (
    <span className={`ui-diagonal-arrow-slot is-${mode} ${className}`.trim()} aria-hidden="true">
      <span className="ui-diagonal-arrow is-primary">
        <DiagonalArrowGlyph size={size} />
      </span>
      {mode === "swap" && (
        <span className="ui-diagonal-arrow is-secondary">
          <DiagonalArrowGlyph size={size} />
        </span>
      )}
    </span>
  );
}
