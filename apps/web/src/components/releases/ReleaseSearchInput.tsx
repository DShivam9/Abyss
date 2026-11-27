"use client";

import React, { useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Search, X } from "lucide-react";

interface Bead {
  id: number;
  x: number;
}

interface ReleaseSearchInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  onClear: () => void;
}

let cachedMeasureCtx: CanvasRenderingContext2D | null = null;

function readInputFont(inputEl: HTMLInputElement): string {
  const styles = getComputedStyle(inputEl);
  return `${styles.fontWeight} ${styles.fontSize} ${styles.fontFamily}`;
}

function measureTypedTextWidth(text: string, font: string): number {
  if (typeof document === "undefined") return text.length * 8;
  if (!cachedMeasureCtx) {
    cachedMeasureCtx = document.createElement("canvas").getContext("2d");
  }
  if (!cachedMeasureCtx) return text.length * 8;
  cachedMeasureCtx.font = font;
  return cachedMeasureCtx.measureText(text).width;
}

export function ReleaseSearchInput({
  value,
  onChange,
  onClear,
}: ReleaseSearchInputProps) {
  const prefersReduced = useReducedMotion();
  const gooFilterId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const cachedFontRef = useRef<string>("");
  const nextIdRef = useRef(0);
  const [beads, setBeads] = useState<Bead[]>([]);

  const handleFocus = () => {
    if (!inputRef.current || cachedFontRef.current) return;
    cachedFontRef.current = readInputFont(inputRef.current);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = e.target.value;
    const isAdding = nextValue.length > value.length;
    onChange(nextValue);

    if (prefersReduced || !isAdding || !inputRef.current) return;

    if (!cachedFontRef.current) {
      cachedFontRef.current = readInputFont(inputRef.current);
    }
    const caretPos = e.target.selectionStart ?? nextValue.length;
    const typedSlice = nextValue.slice(0, caretPos);
    const textWidth = measureTypedTextWidth(typedSlice, cachedFontRef.current);
    const boxWidth = inputRef.current.clientWidth || 260;
    // 44px matches the left text inset past the search icon
    const clampedX = Math.max(44, Math.min(boxWidth - 38, 44 + textWidth));

    const id = ++nextIdRef.current;
    // Cap active beads to 2 so fast typing stays calm instead of noisy
    setBeads((prev) => [...prev.slice(-1), { id, x: clampedX }]);
  };

  const removeBead = (id: number) => {
    setBeads((prev) => prev.filter((b) => b.id !== id));
  };

  return (
    <div className="releases-search-container relative flex-1 sm:flex-initial">
      {/* Hidden metaball SVG filter for bottom surface-tension bead */}
      <svg aria-hidden="true" className="absolute w-0 h-0 overflow-hidden pointer-events-none">
        <defs>
          <filter
            id={gooFilterId}
            x="-20%"
            y="-40%"
            width="140%"
            height="200%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
              result="goo"
            />
          </filter>
        </defs>
      </svg>

      {/* Surface-tension layer: stays invisible behind input until a keystroke bead forms */}
      {!prefersReduced && beads.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{ filter: `url(#${gooFilterId})` }}
        >
          <div className="w-full h-full rounded-full bg-[var(--rel-search-solid)]" />
          {beads.map((bead) => (
            <motion.span
              key={bead.id}
              className="absolute bottom-0 w-3.5 h-3.5 rounded-full bg-[var(--rel-search-solid)]"
              style={{ left: bead.x - 7 }}
              initial={{ y: -2, scaleX: 0.7, scaleY: 0.4, opacity: 1 }}
              animate={{
                y: [0, 6, 0],
                scaleX: [0.9, 1.15, 0.65],
                scaleY: [0.55, 0.95, 0.25],
                opacity: [1, 1, 0],
              }}
              transition={{
                duration: 0.24,
                times: [0, 0.42, 1],
                ease: [0.22, 1, 0.36, 1],
              }}
              onAnimationComplete={() => removeBead(bead.id)}
            />
          ))}
        </div>
      )}

      <input
        ref={inputRef}
        type="text"
        value={value}
        onFocus={handleFocus}
        onChange={handleInputChange}
        placeholder="Search releases..."
        aria-label="Search releases"
        className="releases-search-box relative z-[1]"
      />
      <Search
        aria-hidden="true"
        className="w-4 h-4 text-[var(--rel-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10"
      />
      {value && (
        <button
          type="button"
          onClick={onClear}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--rel-muted)] hover:text-[var(--rel-title)] transition-colors z-10"
          aria-label="Clear search"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

