"use client";

import React, { useLayoutEffect, useRef, useState } from "react";

const PILL_HEIGHT = 36;
const RADIUS = PILL_HEIGHT / 2;
const WAIST_PINCH = 9;
const WAIST_HALF_WIDTH = 22;
const DEFAULT_WIDTH = 268;
const DEFAULT_SPLIT_X = 130;

function buildDoubleCapsulePath(width: number, splitX: number): string {
  const r = RADIUS;
  const h = PILL_HEIGHT;
  const d = WAIST_PINCH;
  const maxHalf = Math.min(
    WAIST_HALF_WIDTH,
    Math.max(8, splitX - r),
    Math.max(8, width - r - splitX)
  );
  const split = Math.min(Math.max(splitX, r + maxHalf), width - r - maxHalf);
  const leftStart = split - maxHalf;
  const rightEnd = split + maxHalf;

  return [
    `M 0 ${r}`,
    `A ${r} ${r} 0 0 1 ${r} 0`,
    `L ${leftStart} 0`,
    `C ${leftStart + maxHalf * 0.48} 0 ${split - maxHalf * 0.42} ${d} ${split} ${d}`,
    `C ${split + maxHalf * 0.42} ${d} ${rightEnd - maxHalf * 0.48} 0 ${rightEnd} 0`,
    `L ${width - r} 0`,
    `A ${r} ${r} 0 0 1 ${width} ${r}`,
    `A ${r} ${r} 0 0 1 ${width - r} ${h}`,
    `L ${rightEnd} ${h}`,
    `C ${rightEnd - maxHalf * 0.48} ${h} ${split + maxHalf * 0.42} ${h - d} ${split} ${h - d}`,
    `C ${split - maxHalf * 0.42} ${h - d} ${leftStart + maxHalf * 0.48} ${h} ${leftStart} ${h}`,
    `L ${r} ${h}`,
    `A ${r} ${r} 0 0 1 0 ${r}`,
    "Z",
  ].join(" ");
}

interface LegalDatePillProps {
  label: string;
  value: string;
  dateTime: string;
}

export function LegalDatePill({ label, value, dateTime }: LegalDatePillProps) {
  const pillRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const valueRef = useRef<HTMLTimeElement>(null);
  const [{ width, splitX }, setMetrics] = useState({
    width: DEFAULT_WIDTH,
    splitX: DEFAULT_SPLIT_X,
  });

  useLayoutEffect(() => {
    const el = pillRef.current;
    const labelEl = labelRef.current;
    const valueEl = valueRef.current;
    if (!el || !labelEl || !valueEl) return;

    const measure = () => {
      const pillRect = el.getBoundingClientRect();
      const labelRect = labelEl.getBoundingClientRect();
      const valueRect = valueEl.getBoundingClientRect();
      const w = Math.round(pillRect.width);
      const split = Math.round(
        (labelRect.right + valueRect.left) / 2 - pillRect.left
      );
      if (w > 0 && split > 0) {
        setMetrics((prev) =>
          prev.width === w && prev.splitX === split
            ? prev
            : { width: w, splitX: split }
        );
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [label, value]);

  return (
    <div ref={pillRef} className="legal-doc-date-pill">
      <svg
        width={width}
        height={PILL_HEIGHT}
        viewBox={`0 0 ${width} ${PILL_HEIGHT}`}
        className="legal-doc-date-svg"
        aria-hidden="true"
      >
        <path
          d={buildDoubleCapsulePath(width, splitX)}
          fill="var(--legal-pill-bg)"
        />
      </svg>
      <span ref={labelRef} className="legal-doc-date-label">
        {label}
      </span>
      <time ref={valueRef} className="legal-doc-date-value" dateTime={dateTime}>
        {value}
      </time>
    </div>
  );
}

