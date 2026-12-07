"use client";

import React from "react";
import { ArrowUpRight } from "lucide-react";

import "./diagonal-arrow.css";

interface DiagonalArrowProps {
  mode?: "swap" | "reveal";
  size?: number;
  className?: string;
}

function DiagonalArrowGlyph({ size }: { size: number }) {
  return <ArrowUpRight size={size} strokeWidth={2.2} aria-hidden="true" />;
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
