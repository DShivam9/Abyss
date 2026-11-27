"use client";

import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { RELEASES_DATA, type ReleaseEntry } from "@/lib/data/releases-data";
import { COMPONENT_DETAILS } from "@/lib/registry/component-details";
import { DockNavbar } from "@/components/layout/DockNavbar";
import { ReleaseMajorDrop } from "@/components/releases/ReleaseMajorDrop";
import { ReleaseLogItem } from "@/components/releases/ReleaseLogItem";
import { ReleaseSortPopover, type MonthOption, type SortOrder } from "@/components/releases/ReleaseSortPopover";
import { ReleaseSearchInput } from "@/components/releases/ReleaseSearchInput";
import "@/components/releases/releases.css";

const BATCH_SIZE = 6;
const ABYSS_EASE = [0.16, 1, 0.3, 1] as const;
// ponytail: measured pixel bounds prevent layoutId scaleX corner warping; settles <260ms
const PILL_GLIDE_SPRING = { type: "spring", stiffness: 320, damping: 30, mass: 0.75 } as const;

const feedSheetVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir * 14,
  }),
  center: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.195, ease: ABYSS_EASE },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -10,
    transition: { duration: 0.095, ease: [0.4, 0, 1, 1] as const },
  }),
};

type FilterType = "all" | "components" | "improvements" | "fixes";

const FILTER_OPTIONS: { key: FilterType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "components", label: "Components" },
  { key: "improvements", label: "Improvements" },
  { key: "fixes", label: "Fixes" },
];

function hasTag(entry: ReleaseEntry, tag: "COMPONENT" | "IMPROVEMENT" | "FIX"): boolean {
  return Boolean(entry.tags?.includes(tag) || entry.tag === tag);
}

function isMajorDrop(entry: ReleaseEntry): boolean {
  const hasShowcaseSlug = Boolean(
    entry.affectedSlugs &&
    entry.affectedSlugs.length >= 1 &&
    entry.affectedSlugs.length <= 3 &&
    entry.affectedSlugs.some((slug) => slug in COMPONENT_DETAILS)
  );

  return Boolean(hasTag(entry, "COMPONENT") && hasShowcaseSlug);
}

export default function ReleasesPage() {
  const prefersReduced = useReducedMotion();
  const [visualFilter, setVisualFilter] = useState<FilterType>("all");
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [filterDirection, setFilterDirection] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [selectedMonth, setSelectedMonth] = useState<string>("all");
  const [expandCommand, setExpandCommand] = useState<{ open: boolean; version: number } | null>(null);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const pillRefs = useRef<Partial<Record<FilterType, HTMLButtonElement | null>>>({});
  const [pillBounds, setPillBounds] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

  const monthOptions = useMemo<MonthOption[]>(() => {
    const seen = new Set<string>();
    const options: MonthOption[] = [];
    for (const entry of RELEASES_DATA) {
      const key = entry.date.slice(0, 7);
      if (!seen.has(key)) {
        seen.add(key);
        const [y, m] = key.split("-").map(Number);
        const label = new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short" });
        options.push({ key, label });
      }
    }
    return options;
  }, []);

  const syncPillBounds = useCallback((filter: FilterType) => {
    const el = pillRefs.current[filter];
    if (!el) return;
    setPillBounds({
      x: el.offsetLeft,
      y: el.offsetTop,
      width: el.offsetWidth,
      height: el.offsetHeight,
    });
  }, []);

  useLayoutEffect(() => {
    syncPillBounds(visualFilter);
    const onResize = () => syncPillBounds(visualFilter);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [visualFilter, syncPillBounds]);

  const filteredEntries = useMemo(() => {
    const matches = RELEASES_DATA.filter((entry) => {
      // 1. Tag / Category filter — exact 1:1 counterpart with release tags
      if (activeFilter === "components" && !hasTag(entry, "COMPONENT")) return false;
      if (activeFilter === "improvements" && !hasTag(entry, "IMPROVEMENT")) return false;
      if (activeFilter === "fixes" && !hasTag(entry, "FIX")) return false;

      // 2. Month filter
      if (selectedMonth !== "all" && !entry.date.startsWith(selectedMonth)) return false;

      // 3. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = entry.title.toLowerCase().includes(q);
        const matchSummary = entry.summary ? entry.summary.toLowerCase().includes(q) : false;
        const matchSlugs = entry.affectedSlugs?.some((s) => s.toLowerCase().includes(q));
        const matchItems = entry.items?.some((it) => it.toLowerCase().includes(q));
        if (!matchTitle && !matchSummary && !matchSlugs && !matchItems) return false;
      }

      return true;
    });

    if (sortOrder === "asc") {
      return [...matches].sort((a, b) => a.date.localeCompare(b.date));
    }
    return matches;
  }, [activeFilter, selectedMonth, searchQuery, sortOrder]);

  const visibleEntries = filteredEntries.slice(0, visibleCount);
  const hasMore = visibleCount < filteredEntries.length;

  const handleShowMore = () => {
    setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, filteredEntries.length));
  };

  const handleFilterChange = (nextFilter: FilterType) => {
    if (nextFilter === visualFilter && nextFilter === activeFilter) return;

    const prevIdx = FILTER_OPTIONS.findIndex((o) => o.key === visualFilter);
    const nextIdx = FILTER_OPTIONS.findIndex((o) => o.key === nextFilter);
    setFilterDirection(nextIdx >= prevIdx ? 1 : -1);

    // Trigger pill glide and directional feed transition together on frame 1
    syncPillBounds(nextFilter);
    setVisualFilter(nextFilter);
    setActiveFilter(nextFilter);
    setVisibleCount(BATCH_SIZE);
  };

  return (
    <div className="releases-page">
      <DockNavbar />

      <main id="main-content" className="w-full max-w-[1560px] mx-auto px-6 md:px-12 lg:px-20 pt-32 md:pt-40 lg:pt-44 pb-12 md:pb-16">
        {/* Page Header: Ultra-widescreen span with left-anchored titles & pills, right-anchored search */}
        <header className="mb-12 md:mb-16">
          {/* Top: Title & Subtitle */}
          <div>
            <h1
              className="text-4xl md:text-5xl lg:text-[56px] text-[var(--rel-title)] tracking-[-0.035em] uppercase select-none font-extrabold leading-none"
              style={{
                fontFamily: "var(--font-neue-machina, sans-serif)",
                fontWeight: 800,
              }}
            >
              Releases
            </h1>
            <p
              className="text-base md:text-lg text-[var(--rel-subtitle)] font-normal mt-4 max-w-2xl leading-relaxed"
              style={{ fontFamily: "var(--font-soehne, sans-serif)" }}
            >
              A continuous record of every new component drop, visual tweak, and stability fix across the library.
            </p>
          </div>

          {/* Bottom: Filter Pills on left, Search on right */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mt-9 md:mt-11">
            {/* Left: Filter Pills */}
            <div className="relative flex flex-wrap items-center gap-2.5">
              {pillBounds && (
                <motion.span
                  aria-hidden="true"
                  className="releases-filter-pill-indicator"
                  initial={false}
                  animate={{
                    x: pillBounds.x,
                    y: pillBounds.y,
                    width: pillBounds.width,
                    height: pillBounds.height,
                  }}
                  transition={prefersReduced ? { duration: 0 } : PILL_GLIDE_SPRING}
                />
              )}
              {FILTER_OPTIONS.map((option) => {
                const isSelected = visualFilter === option.key;
                return (
                  <button
                    key={option.key}
                    ref={(el) => {
                      pillRefs.current[option.key] = el;
                    }}
                    type="button"
                    aria-pressed={activeFilter === option.key}
                    onClick={() => handleFilterChange(option.key)}
                    className={`releases-filter-pill ${isSelected ? "is-selected" : ""} ${!pillBounds ? "is-ssr-fallback" : ""}`}
                  >
                    <span aria-hidden="true" className="releases-filter-pill-glass" />
                    <span className="releases-filter-pill-label">{option.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Right: Search Box & Sort/Filter Popover */}
            <div className="flex items-center gap-2.5 sm:justify-end">
              <ReleaseSearchInput
                value={searchQuery}
                onChange={(nextValue) => {
                  setSearchQuery(nextValue);
                  setVisibleCount(BATCH_SIZE);
                }}
                onClear={() => setSearchQuery("")}
              />

              <ReleaseSortPopover
                sortOrder={sortOrder}
                onSortOrderChange={(order) => {
                  if (order === sortOrder) return;
                  setFilterDirection(order === "asc" ? 1 : -1);
                  setSortOrder(order);
                  setVisibleCount(BATCH_SIZE);
                }}
                monthOptions={monthOptions}
                selectedMonth={selectedMonth}
                onMonthChange={(month) => {
                  if (month === selectedMonth) return;
                  const keys = ["all", ...monthOptions.map((m) => m.key)];
                  const prevIdx = keys.indexOf(selectedMonth);
                  const nextIdx = keys.indexOf(month);
                  setFilterDirection(nextIdx >= prevIdx ? 1 : -1);
                  setSelectedMonth(month);
                  setVisibleCount(BATCH_SIZE);
                }}
                onExpandAll={(open) =>
                  setExpandCommand((prev) => ({ open, version: (prev?.version ?? 0) + 1 }))
                }
                onReset={() => {
                  if (sortOrder === "desc" && selectedMonth === "all") return;
                  setFilterDirection(-1);
                  setSortOrder("desc");
                  setSelectedMonth("all");
                  setVisibleCount(BATCH_SIZE);
                }}
              />
            </div>
          </div>
        </header>

        {/* Directional sheet transition synced to pill travel; row hairlines remain untouched */}
        <AnimatePresence mode="wait" custom={filterDirection} initial={false}>
          <motion.div
            key={`${activeFilter}-${sortOrder}-${selectedMonth}`}
            custom={filterDirection}
            variants={prefersReduced ? undefined : feedSheetVariants}
            initial={prefersReduced ? false : "enter"}
            animate="center"
            exit={prefersReduced ? undefined : "exit"}
          >
            {visibleEntries.length > 0 ? (
              <section className="max-w-4xl mx-auto">
                {visibleEntries.map((entry, idx) =>
                  isMajorDrop(entry) ? (
                    <ReleaseMajorDrop key={entry.id} entry={entry} priority={idx === 0} />
                  ) : (
                    <ReleaseLogItem
                      key={entry.id}
                      entry={entry}
                      expandCommand={expandCommand}
                    />
                  )
                )}
              </section>
            ) : (
              <div className="max-w-4xl mx-auto">
                <div className="release-row py-16 md:py-20 text-center -mx-4 px-4 rounded-xl">
                  <p
                    className="text-2xl md:text-[28px] font-medium text-[var(--rel-body)] leading-snug tracking-normal"
                    style={{ fontFamily: "var(--font-newblack, sans-serif)", textWrap: "balance" }}
                  >
                    Nothing matched that. We checked twice.
                  </p>
                  <p
                    className="mt-2.5 text-[15.5px] md:text-base text-[var(--rel-muted)] leading-relaxed"
                    style={{ fontFamily: "var(--font-soehne, sans-serif)", textWrap: "pretty" }}
                  >
                    Try another word, or reset filters and blame the search bar.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      handleFilterChange("all");
                      setSearchQuery("");
                      setSortOrder("desc");
                      setSelectedMonth("all");
                    }}
                    className="mt-7 releases-show-more-btn"
                  >
                    Reset filters
                  </button>
                </div>
              </div>
            )}

            {/* Show More Button */}
            {hasMore && (
              <div className="max-w-4xl mx-auto pt-8 md:pt-10 flex justify-start">
                <button
                  type="button"
                  onClick={handleShowMore}
                  className="releases-show-more-btn"
                >
                  Show more
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
