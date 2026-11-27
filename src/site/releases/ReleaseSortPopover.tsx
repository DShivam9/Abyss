"use client";

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export type SortOrder = "desc" | "asc";

export interface MonthOption {
  key: string;
  label: string;
}

interface ReleaseSortPopoverProps {
  sortOrder: SortOrder;
  onSortOrderChange: (order: SortOrder) => void;
  monthOptions: MonthOption[];
  selectedMonth: string;
  onMonthChange: (month: string) => void;
  onExpandAll: (open: boolean) => void;
  onReset: () => void;
}

const EMIL_EASE = [0.23, 1, 0.32, 1] as const;
const PILL_GLIDE_SPRING = { type: "spring", stiffness: 320, damping: 30, mass: 0.75 } as const;
// Asymmetric open springs: vertical drop launches first, horizontal width blooms after
const OPEN_Y_SPRING = { type: "spring", stiffness: 390, damping: 24, mass: 0.8 } as const;
const OPEN_X_SPRING = { type: "spring", stiffness: 250, damping: 23, mass: 0.9 } as const;
// Asymmetric close springs: horizontal pinches first, vertical pulls cleanly into Sort pill (critically damped for prompt unmount)
const CLOSE_X_SPRING = { type: "spring", stiffness: 500, damping: 38, mass: 0.7 } as const;
const CLOSE_Y_SPRING = { type: "spring", stiffness: 420, damping: 38, mass: 0.75 } as const;
const CONTENT_ROW_SPRING = { type: "spring", stiffness: 380, damping: 28, mass: 0.75 } as const;
const BEAK_HEIGHT = 11;
const CORNER_RADIUS = 20;

function buildPopoverPath(width: number, totalHeight: number, pointerX: number): string {
  const r = CORNER_RADIUS;
  const b = BEAK_HEIGHT;
  const cx = Math.max(r + 22, Math.min(width - r - 22, pointerX));

  return [
    `M 0 ${b + r}`,
    `A ${r} ${r} 0 0 1 ${r} ${b}`,
    `L ${cx - 21} ${b}`,
    `C ${cx - 11} ${b} ${cx - 5.5} 2.4 ${cx - 2} 0.5`,
    `Q ${cx} -0.5 ${cx + 2} 0.5`,
    `C ${cx + 5.5} 2.4 ${cx + 11} ${b} ${cx + 21} ${b}`,
    `L ${width - r} ${b}`,
    `A ${r} ${r} 0 0 1 ${width} ${b + r}`,
    `L ${width} ${totalHeight - r}`,
    `A ${r} ${r} 0 0 1 ${width - r} ${totalHeight}`,
    `L ${r} ${totalHeight}`,
    `A ${r} ${r} 0 0 1 0 ${totalHeight - r}`,
    "Z",
  ].join(" ");
}

function getRowAnimation(index: number, isOpen: boolean, prefersReduced: boolean | null) {
  if (prefersReduced) {
    return {
      animate: { opacity: isOpen ? 1 : 0, y: 0 },
      transition: { duration: 0 },
    };
  }
  if (isOpen) {
    return {
      animate: { opacity: 1, y: 0 },
      transition: {
        y: { ...CONTENT_ROW_SPRING, delay: 0.045 + index * 0.028 },
        opacity: { duration: 0.14, delay: 0.055 + index * 0.028, ease: "easeOut" as const },
      },
    };
  }
  return {
    animate: { opacity: 0, y: -14 - index * 3 },
    transition: {
      duration: 0.09,
      delay: (2 - index) * 0.014,
      ease: EMIL_EASE,
    },
  };
}

function SegmentedPillTrack<T extends string>({
  options,
  value,
  onChange,
  columnsClass,
  buttonClass,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (key: T) => void;
  columnsClass: string;
  buttonClass: string;
}) {
  const prefersReduced = useReducedMotion();
  const btnRefs = useRef<Partial<Record<T, HTMLButtonElement | null>>>({});
  const [bounds, setBounds] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);

  const syncBounds = useCallback((selected: T) => {
    const el = btnRefs.current[selected];
    if (!el) return;
    setBounds({
      x: el.offsetLeft,
      y: el.offsetTop,
      width: el.offsetWidth,
      height: el.offsetHeight,
    });
  }, []);

  useLayoutEffect(() => {
    syncBounds(value);
  }, [value, options.length, syncBounds]);

  return (
    <div className={`releases-popover-track grid ${columnsClass}`}>
      {bounds && (
        <motion.span
          aria-hidden="true"
          className="releases-popover-indicator"
          initial={false}
          animate={{
            x: bounds.x,
            y: bounds.y,
            width: bounds.width,
            height: bounds.height,
          }}
          transition={prefersReduced ? { duration: 0 } : PILL_GLIDE_SPRING}
        />
      )}
      {options.map((opt) => {
        const active = value === opt.key;
        return (
          <button
            key={opt.key}
            ref={(el) => {
              btnRefs.current[opt.key] = el;
            }}
            type="button"
            onClick={() => onChange(opt.key)}
            aria-pressed={active}
            className={`relative z-[2] rounded-full font-medium active:scale-[0.975] cursor-pointer transition-[color,transform] duration-200 ${buttonClass} ${
              active
                ? `text-[var(--rel-pill-active-ink)] ${!bounds ? "bg-[var(--rel-pill-active-bg)]" : ""}`
                : "text-[var(--rel-muted)] hover:text-[var(--rel-title)]"
            }`}
            style={{ transitionDelay: active ? "45ms" : "0ms" }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function ReleaseSortPopover({
  sortOrder,
  onSortOrderChange,
  monthOptions,
  selectedMonth,
  onMonthChange,
  onExpandAll,
  onReset,
}: ReleaseSortPopoverProps) {
  const prefersReduced = useReducedMotion();
  const gradientId = useId();
  const gooGradientId = useId();
  const gooFilterId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const [boxGeo, setBoxGeo] = useState({
    width: 280,
    height: 252,
    pointerX: 44,
    triggerWidth: 87,
    isRightAligned: false,
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const hasCustomFilter = sortOrder !== "desc" || selectedMonth !== "all";

  const closePopover = useCallback(() => {
    setHasInteracted(true);
    setIsOpen(false);
  }, []);

  const syncGeometry = useCallback(() => {
    const dialogEl = dialogRef.current;
    const triggerEl = triggerRef.current;
    if (!dialogEl || !triggerEl) return;
    const isRightAligned = !window.matchMedia("(min-width: 1024px)").matches;
    const width = Math.round(dialogEl.offsetWidth);
    const height = Math.round(dialogEl.offsetHeight);
    const triggerWidth = Math.round(triggerEl.offsetWidth);
    const pointerX = isRightAligned ? width - triggerWidth / 2 : triggerWidth / 2;
    setBoxGeo({ width, height, pointerX, triggerWidth, isRightAligned });
  }, []);

  useLayoutEffect(() => {
    if (!shouldRender) return;
    syncGeometry();
    window.addEventListener("resize", syncGeometry);
    return () => window.removeEventListener("resize", syncGeometry);
  }, [shouldRender, syncGeometry]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        closePopover();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closePopover();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closePopover]);

  const handleToggle = () => {
    setHasInteracted(true);
    if (isOpen) {
      setIsOpen(false);
    } else {
      setShouldRender(true);
      setIsOpen(true);
    }
  };

  const monthTrackOptions = [{ key: "all", label: "All" }, ...monthOptions];
  const totalSvgHeight = boxGeo.height + BEAK_HEIGHT;
  const silhouettePath = buildPopoverPath(boxGeo.width, totalSvgHeight, boxGeo.pointerX);
  const anchorLeft = boxGeo.isRightAligned ? boxGeo.width - boxGeo.triggerWidth : 0;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <motion.button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label="Filter releases"
        onClick={handleToggle}
        animate={
          !hasInteracted || prefersReduced
            ? undefined
            : isOpen
              ? {
                  y: [0, 2.5, 0],
                  scaleX: [1, 1.03, 1],
                  transition: { duration: 0.28, ease: EMIL_EASE },
                }
              : {
                  y: [0, -2, 0],
                  scaleX: [1, 0.97, 1],
                  transition: { duration: 0.22, ease: EMIL_EASE },
                }
        }
        className={`releases-sort-btn relative z-[41] ${isOpen ? "is-open" : ""}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4 shrink-0"
        >
          <path d="M13.354 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14v6a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341l1.218-1.348" />
          <path d="M16 6h6" />
          <path d="M19 3v6" />
        </svg>
        <span>Filter</span>
        {hasCustomFilter && (
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-[var(--rel-title)] shrink-0"
          />
        )}
      </motion.button>

      {/* Hidden SVG filter defining metaball threshold for liquid drop neck */}
      <svg aria-hidden="true" className="absolute w-0 h-0 overflow-hidden pointer-events-none">
        <defs>
          <filter
            id={gooFilterId}
            x="-40%"
            y="-40%"
            width="180%"
            height="180%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="6.5" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"
              result="goo"
            />
          </filter>
        </defs>
      </svg>

      {shouldRender && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-label="Sort and filter options"
          style={{
            fontFamily: "var(--font-soehne, sans-serif)",
            pointerEvents: isOpen ? "auto" : "none",
          }}
          className="releases-sort-popover"
        >
          {/* Layer 1: Interruptible asymmetric liquid drop silhouette under #goo filter */}
          {!prefersReduced && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ filter: `url(#${gooFilterId})` }}
              initial={{ opacity: 1 }}
              animate={
                isOpen
                  ? { opacity: 0, transition: { delay: 0.22, duration: 0.1 } }
                  : { opacity: 1, transition: { duration: 0 } }
              }
            >
              {/* Anchor droplet inside Sort pill: pulls taut on launch, catches return cleanly */}
              <motion.div
                key={isOpen ? "anchor-open" : "anchor-close"}
                className="absolute rounded-full bg-[var(--rel-popover-anchor)]"
                style={{
                  left: anchorLeft,
                  top: -58,
                  width: boxGeo.triggerWidth,
                  height: 46,
                }}
                initial={{ opacity: isOpen ? 1 : 0.92, scaleX: 1, scaleY: 1, y: 0 }}
                animate={{
                  opacity: 0,
                  scaleX: 0.82,
                  scaleY: 0.65,
                  y: -8,
                  transition: { delay: isOpen ? 0.06 : 0.09, duration: 0.11, ease: EMIL_EASE },
                }}
              />

              {/* Interruptible drop shape: springs carry live velocity when reversed mid-flight */}
              <motion.svg
                width={boxGeo.width}
                height={totalSvgHeight}
                viewBox={`0 0 ${boxGeo.width} ${totalSvgHeight}`}
                style={{
                  top: -BEAK_HEIGHT,
                  transformOrigin: `${boxGeo.pointerX}px top`,
                }}
                className="pointer-events-none absolute left-0"
                initial={{ scaleX: 0.31, scaleY: 0.18, y: -52, opacity: 1 }}
                variants={{
                  open: {
                    scaleX: 1,
                    scaleY: 1,
                    y: 0,
                    opacity: 1,
                    transition: {
                      scaleX: OPEN_X_SPRING,
                      scaleY: OPEN_Y_SPRING,
                      y: OPEN_Y_SPRING,
                      opacity: { duration: 0.04 },
                    },
                  },
                  closed: {
                    scaleX: 0.31,
                    scaleY: 0.18,
                    y: -52,
                    opacity: 0,
                    transition: {
                      scaleX: CLOSE_X_SPRING,
                      scaleY: CLOSE_Y_SPRING,
                      y: CLOSE_Y_SPRING,
                      opacity: { delay: 0.12, duration: 0.08, ease: "easeOut" },
                    },
                  },
                }}
                animate={isOpen ? "open" : "closed"}
                onAnimationComplete={(definition) => {
                  if (definition === "closed" && !isOpenRef.current) setShouldRender(false);
                }}
              >
                <defs>
                  <linearGradient id={gooGradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--rel-popover-stop-top)" />
                    <stop offset="100%" stopColor="var(--rel-popover-stop-bot)" />
                  </linearGradient>
                </defs>
                <path d={silhouettePath} fill={`url(#${gooGradientId})`} />
              </motion.svg>
            </motion.div>
          )}

          {/* Layer 2: Crisp settled silhouette matching Layer 1 bounds 1:1 */}
          <motion.svg
            aria-hidden="true"
            width={boxGeo.width}
            height={totalSvgHeight}
            viewBox={`0 0 ${boxGeo.width} ${totalSvgHeight}`}
            style={{ top: -BEAK_HEIGHT }}
            className="pointer-events-none absolute left-0"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
            animate={
              prefersReduced
                ? { opacity: isOpen ? 1 : 0, transition: { duration: 0 } }
                : isOpen
                  ? { opacity: 1, transition: { delay: 0.17, duration: 0.11, ease: "easeOut" } }
                  : { opacity: 0, transition: { duration: 0.035, ease: "linear" } }
            }
            onAnimationComplete={() => {
              if (prefersReduced && !isOpenRef.current) setShouldRender(false);
            }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--rel-popover-settled-top)" />
                <stop offset="100%" stopColor="var(--rel-popover-settled-bot)" />
              </linearGradient>
            </defs>
            <path d={silhouettePath} fill={`url(#${gradientId})`} />
          </motion.svg>

          {/* Layer 3: Crisp unwarped controls cascading top-to-bottom / tucking bottom-to-top */}
          <div className="relative z-[1]">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: -14 }}
              {...getRowAnimation(0, isOpen, prefersReduced)}
            >
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-[12px] font-medium text-[var(--rel-popover-label)]">
                  Order
                </span>
                {hasCustomFilter && (
                  <button
                    type="button"
                    onClick={onReset}
                    className="text-[12px] text-[var(--rel-subtitle)] hover:text-[var(--rel-title)] transition-colors cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
              <SegmentedPillTrack
                options={[
                  { key: "desc" as const, label: "Newest" },
                  { key: "asc" as const, label: "Oldest" },
                ]}
                value={sortOrder}
                onChange={onSortOrderChange}
                columnsClass="grid-cols-2"
                buttonClass="h-8 text-[13px]"
              />
            </motion.div>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: -19 }}
              {...getRowAnimation(1, isOpen, prefersReduced)}
              className="mt-4"
            >
              <span className="block text-[12px] font-medium text-[var(--rel-popover-label)] mb-2 px-1">
                Month
              </span>
              <SegmentedPillTrack
                options={monthTrackOptions}
                value={selectedMonth}
                onChange={onMonthChange}
                columnsClass="grid-cols-5"
                buttonClass="h-7 text-[12.5px]"
              />
            </motion.div>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: -24 }}
              {...getRowAnimation(2, isOpen, prefersReduced)}
              className="mt-4"
            >
              <span className="block text-[12px] font-medium text-[var(--rel-popover-label)] mb-2 px-1">
                Details
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onExpandAll(true)}
                  className="releases-popover-detail-btn"
                >
                  Expand all
                </button>
                <button
                  type="button"
                  onClick={() => onExpandAll(false)}
                  className="releases-popover-detail-btn"
                >
                  Collapse all
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </div>
  );
}
