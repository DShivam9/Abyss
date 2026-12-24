"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowUp, ChevronsDownUp, ChevronsUpDown, RotateCcw } from "lucide-react";

import { RELEASES_DATA, type ReleaseEntry } from "@/lib/data/releases-data";
import { COMPONENT_DETAILS } from "@/lib/registry/generated-meta";
import { ReleaseLogItem } from "@/site/releases/ReleaseLogItem";
import { ReleaseMajorDrop } from "@/site/releases/ReleaseMajorDrop";
import { ReleaseSearchInput } from "@/site/releases/ReleaseSearchInput";
import { GlidingHoverPill, useGlidingHoverPill } from "@/site/ui/GlidingHoverPill";
import { formatMonthHeading, ReleaseKindAsterisk } from "@/site/ui/ReleaseKindMark";

import "@/site/releases/releases.css";

const SEARCH_SETTLE_MS = 140;
const FAR_JUMP_THRESHOLD_PX = 1800;
const MAX_STAGGER_ROWS = 5;
const SCROLL_TOP_REVEAL_PX = 260;
const STREAM_ENTER_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const STREAM_EXIT_EASE: [number, number, number, number] = [0.4, 0, 1, 1];

type FilterType = "all" | "milestones" | "components" | "improvements" | "fixes";
type SortOrder = "newest" | "oldest";

const FILTER_OPTIONS: { key: FilterType; label: string; kindClass?: string }[] = [
  { key: "all", label: "All" },
  { key: "milestones", label: "Milestones" },
  { key: "components", label: "Components", kindClass: "is-component" },
  { key: "improvements", label: "Improvements", kindClass: "is-improvement" },
  { key: "fixes", label: "Fixes", kindClass: "is-fix" },
];

function hasTag(entry: ReleaseEntry, tag: "COMPONENT" | "IMPROVEMENT" | "FIX"): boolean {
  return Boolean(entry.tags?.includes(tag) || entry.tag === tag);
}

function isMajorDrop(entry: ReleaseEntry): boolean {
  const hasShowcaseSlug = Boolean(
    entry.affectedSlugs &&
    entry.affectedSlugs.length >= 1 &&
    entry.affectedSlugs.length <= 3 &&
    entry.affectedSlugs.some((slug) => slug in COMPONENT_DETAILS),
  );

  return Boolean(hasTag(entry, "COMPONENT") && hasShowcaseSlug);
}

interface MonthGroup {
  key: string;
  label: string;
  entries: ReleaseEntry[];
  changeCount: number;
}

function countEntryChanges(entry: ReleaseEntry): number {
  return entry.sections && entry.sections.length > 0 ? entry.sections.length : 1;
}

export default function ReleasesPage() {
  const prefersReduced = useReducedMotion();
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [expandCommand, setExpandCommand] = useState<{ open: boolean; version: number } | null>(
    null,
  );
  const [areAllExpanded, setAreAllExpanded] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const {
    containerRef: filterListRef,
    moveToElement: moveFilterPill,
    pillProps: filterPillProps,
  } = useGlidingHoverPill({ axis: "y" });

  const {
    containerRef: monthListRef,
    moveToElement: moveMonthPill,
    pillProps: monthPillProps,
  } = useGlidingHoverPill({ axis: "y" });

  // Pre-fill search filter when opened from a component's Changelog button (?q=...)
  useEffect(() => {
    const queryParam = new URLSearchParams(window.location.search).get("q");
    if (queryParam && queryParam.trim()) {
      const trimmed = queryParam.trim();
      setSearchQuery(trimmed);
      setDebouncedQuery(trimmed);
    }
  }, []);
  const [activeMonthKey, setActiveMonthKey] = useState<string>("");
  const [arrivedMonth, setArrivedMonth] = useState<{ key: string; token: number } | null>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);
  const activeMonthRef = useRef<string>("");
  const scrollLockUntilRef = useRef<number>(0);
  const arrivalTimerRef = useRef<number>(0);
  const filterRefs = useRef<Partial<Record<FilterType, HTMLButtonElement | null>>>({});
  const monthRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const railCardRef = useRef<HTMLDivElement>(null);
  const prevRailHeightRef = useRef<number | null>(null);
  const railHeightAnimRef = useRef<{ stop: () => void } | null>(null);

  const filterCounts = useMemo<Record<FilterType, number>>(() => {
    let milestones = 0;
    let components = 0;
    let improvements = 0;
    let fixes = 0;
    let all = 0;
    for (const entry of RELEASES_DATA) {
      const weight = countEntryChanges(entry);
      all += weight;
      if (entry.milestone) milestones += 1;
      if (hasTag(entry, "COMPONENT")) components += 1;
      if (hasTag(entry, "IMPROVEMENT")) improvements += weight;
      if (hasTag(entry, "FIX")) fixes += 1;
    }
    return { all, milestones, components, improvements, fixes };
  }, []);

  const handleToggleExpandAll = useCallback(() => {
    setAreAllExpanded((prev) => {
      const next = !prev;
      setExpandCommand((cmd) => ({ open: next, version: (cmd?.version ?? 0) + 1 }));
      return next;
    });
  }, []);

  const handleScrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
  }, [prefersReduced]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setDebouncedQuery("");
      return;
    }

    const timer = window.setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, SEARCH_SETTLE_MS);

    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const filteredEntries = useMemo(() => {
    const matched = RELEASES_DATA.filter((entry) => {
      if (activeFilter === "milestones" && !entry.milestone) return false;
      if (activeFilter === "components" && !hasTag(entry, "COMPONENT")) return false;
      if (activeFilter === "improvements" && !hasTag(entry, "IMPROVEMENT")) return false;
      if (activeFilter === "fixes" && !hasTag(entry, "FIX")) return false;

      if (debouncedQuery) {
        const q = debouncedQuery.toLowerCase();
        const qNormalized = q.replace(/[-_]+/g, " ");
        const matches = (value?: string) => {
          if (!value) return false;
          const lower = value.toLowerCase();
          return lower.includes(q) || lower.replace(/[-_]+/g, " ").includes(qNormalized);
        };

        const matchTitle = matches(entry.title);
        const matchSummary = matches(entry.summary);
        const matchMilestone = matches(entry.milestone?.version) || matches(entry.milestone?.phase);
        const matchSlugs = entry.affectedSlugs?.some((s) => matches(s));
        const matchItems = entry.items?.some((it) => matches(it));
        const matchSections = entry.sections?.some(
          (sec) => matches(sec.label) || matches(sec.slug) || sec.items.some((it) => matches(it)),
        );

        if (
          !matchTitle &&
          !matchSummary &&
          !matchMilestone &&
          !matchSlugs &&
          !matchItems &&
          !matchSections
        ) {
          return false;
        }
      }

      return true;
    });

    return sortOrder === "oldest" ? [...matched].reverse() : matched;
  }, [activeFilter, debouncedQuery, sortOrder]);

  const monthGroups = useMemo<MonthGroup[]>(() => {
    const groups: MonthGroup[] = [];
    const byKey = new Map<string, MonthGroup>();

    for (const entry of filteredEntries) {
      const key = entry.date.slice(0, 7);
      let group = byKey.get(key);
      if (!group) {
        group = { key, label: formatMonthHeading(key), entries: [], changeCount: 0 };
        byKey.set(key, group);
        groups.push(group);
      }
      group.entries.push(entry);
      group.changeCount += countEntryChanges(entry);
    }

    return groups;
  }, [filteredEntries]);

  useLayoutEffect(() => {
    const syncToActive = () => {
      const activeEl = filterRefs.current[activeFilter];
      if (activeEl) moveFilterPill(activeEl);
    };
    syncToActive();
    window.addEventListener("resize", syncToActive);
    return () => window.removeEventListener("resize", syncToActive);
  }, [activeFilter, moveFilterPill]);

  const returnFilterPillHome = () => {
    const activeEl = filterRefs.current[activeFilter];
    if (activeEl) moveFilterPill(activeEl);
  };

  const hasActiveFilters =
    activeFilter !== "all" || sortOrder !== "newest" || searchQuery.trim().length > 0;

  const handleResetAll = () => {
    setActiveFilter("all");
    setSortOrder("newest");
    setSearchQuery("");
    setDebouncedQuery("");
  };

  // Keep activeMonthKey valid whenever the filtered month groups change
  useEffect(() => {
    if (monthGroups.length === 0) {
      activeMonthRef.current = "";
      setActiveMonthKey("");
      return;
    }
    const nextKey = monthGroups.some((g) => g.key === activeMonthRef.current)
      ? activeMonthRef.current
      : monthGroups[0].key;
    activeMonthRef.current = nextKey;
    setActiveMonthKey(nextKey);
  }, [monthGroups]);

  // Smoothly glide the left rail card height whenever Timeline months expand/collapse
  const monthCountKey = monthGroups.map((g) => g.key).join(",");
  useLayoutEffect(() => {
    const card = railCardRef.current;
    if (!card) return;

    railHeightAnimRef.current?.stop();
    const fromH = prevRailHeightRef.current;
    card.style.height = "auto";
    const toH = Math.ceil(card.getBoundingClientRect().height);
    prevRailHeightRef.current = toH;

    if (fromH === null || Math.abs(toH - fromH) < 2 || prefersReduced) {
      return;
    }

    card.style.height = `${fromH}px`;
    card.style.overflow = "hidden";
    railHeightAnimRef.current = animate(fromH, toH, {
      duration: 0.3,
      ease: STREAM_ENTER_EASE,
      onUpdate: (latest) => {
        card.style.height = `${latest}px`;
      },
      onComplete: () => {
        card.style.height = "auto";
        card.style.overflow = "";
        railHeightAnimRef.current = null;
      },
    });

    return () => {
      railHeightAnimRef.current?.stop();
      card.style.height = "auto";
      card.style.overflow = "";
    };
  }, [monthCountKey, prefersReduced]);

  useLayoutEffect(() => {
    const syncToActive = () => {
      const activeEl = activeMonthKey ? monthRefs.current[activeMonthKey] : null;
      if (activeEl) moveMonthPill(activeEl);
    };
    syncToActive();
    window.addEventListener("resize", syncToActive);
    return () => window.removeEventListener("resize", syncToActive);
  }, [activeMonthKey, monthGroups, moveMonthPill]);

  const returnMonthPillHome = () => {
    const activeEl = activeMonthKey ? monthRefs.current[activeMonthKey] : null;
    if (activeEl) moveMonthPill(activeEl);
  };

  // Zero-reflow scroll-top visibility via sentinel IntersectionObserver (no scroll listener)
  useEffect(() => {
    const sentinel = topSentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const shouldShow = !entry.isIntersecting;
        setShowScrollTop((prev) => (prev === shouldShow ? prev : shouldShow));
      },
      { threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  // Zero-reflow active month tracking via IntersectionObserver (never calls getBoundingClientRect on scroll)
  useEffect(() => {
    if (monthGroups.length === 0) return;
    const visibleKeys = new Set<string>();
    const orderedKeys = monthGroups.map((g) => g.key);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const key = (entry.target as HTMLElement).dataset.monthKey;
          if (!key) continue;
          if (entry.isIntersecting) visibleKeys.add(key);
          else visibleKeys.delete(key);
        }

        if (performance.now() < scrollLockUntilRef.current) return;
        const firstVisible = orderedKeys.find((k) => visibleKeys.has(k));
        if (firstVisible && firstVisible !== activeMonthRef.current) {
          activeMonthRef.current = firstVisible;
          const nextEl = monthRefs.current[firstVisible];
          if (nextEl) moveMonthPill(nextEl);
          setActiveMonthKey(firstVisible);
        }
      },
      { rootMargin: "-168px 0px -65% 0px", threshold: 0 },
    );

    for (const group of monthGroups) {
      const el = document.getElementById(`release-month-${group.key}`);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [monthGroups, moveMonthPill]);

  useEffect(() => {
    return () => {
      if (arrivalTimerRef.current) window.clearTimeout(arrivalTimerRef.current);
    };
  }, []);

  const handleFilterChange = (nextFilter: FilterType) => {
    if (nextFilter === activeFilter) return;
    setActiveFilter(nextFilter);
  };

  const handleJumpToMonth = (monthKey: string) => {
    activeMonthRef.current = monthKey;
    const targetBtn = monthRefs.current[monthKey];
    if (targetBtn) moveMonthPill(targetBtn);
    setActiveMonthKey(monthKey);

    const target = document.getElementById(`release-month-${monthKey}`);
    if (!target) return;

    const targetTop = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 96);
    const distance = Math.abs(targetTop - window.scrollY);
    const isFarJump = distance > FAR_JUMP_THRESHOLD_PX;

    // Lock scroll-spy while gliding so the rail needle doesn't flicker through intermediate months
    scrollLockUntilRef.current = performance.now() + (isFarJump || prefersReduced ? 120 : 620);

    window.scrollTo({
      top: targetTop,
      behavior: prefersReduced || isFarJump ? "auto" : "smooth",
    });

    if (!prefersReduced) {
      const token = Date.now();
      setArrivedMonth({ key: monthKey, token });
      if (arrivalTimerRef.current) window.clearTimeout(arrivalTimerRef.current);
      arrivalTimerRef.current = window.setTimeout(() => {
        setArrivedMonth((curr) => (curr?.token === token ? null : curr));
      }, 720);
    }
  };

  return (
    <div className="releases-page">
      {/* Zero-cost scroll sentinel for showing the Top button past 260px */}
      <div
        ref={topSentinelRef}
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 1,
          height: SCROLL_TOP_REVEAL_PX,
          pointerEvents: "none",
        }}
      />
      <main
        id="main-content"
        className="w-full max-w-[1048px] mx-auto px-6 md:px-10 pt-32 md:pt-40 pb-24 md:pb-32"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[224px_minmax(0,680px)] gap-x-10 lg:gap-x-16 items-start">
          {/* Full-width Editorial Masthead spanning both rail and stream columns */}
          <header className="lg:col-span-2 pb-9 border-b border-[var(--rel-divider)]">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 lg:gap-12">
              <h1
                className="text-[44px] sm:text-[56px] lg:text-[68px] text-[var(--rel-title)] tracking-[-0.035em] select-none font-medium leading-[0.98]"
                style={{ fontFamily: "var(--font-newblack, sans-serif)" }}
              >
                Releases
              </h1>
              <p
                className="text-[15px] md:text-[16px] text-[var(--rel-subtitle)] font-normal max-w-[340px] lg:text-right leading-[1.55] pb-1"
                style={{ fontFamily: "var(--font-soehne, sans-serif)", textWrap: "pretty" }}
              >
                New components, motion tweaks, and the small fixes that keep the library feeling
                sharp.
              </p>
            </div>

            {/* Mobile Search + Minimal Filter Links */}
            <div className="lg:hidden mt-6 space-y-4">
              <ReleaseSearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                onClear={() => setSearchQuery("")}
              />

              <div className="flex flex-wrap items-center gap-4">
                {FILTER_OPTIONS.map((option) => {
                  const isSelected = activeFilter === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleFilterChange(option.key)}
                      className={`releases-mobile-tab inline-flex items-center gap-1.5 ${isSelected ? "is-active" : ""}`}
                    >
                      {option.kindClass && <ReleaseKindAsterisk className={option.kindClass} />}
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </header>

          {/* Left Sticky Navigation Rail: Aligned directly with the logs stream below header */}
          <aside className="hidden lg:block lg:col-start-1 lg:row-start-2 lg:sticky lg:top-28 pt-8 space-y-2.5 select-none">
            <div ref={railCardRef} className="releases-rail-card">
              <div className="releases-rail-search">
                <ReleaseSearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  onClear={() => setSearchQuery("")}
                />
              </div>

              <nav aria-label="Filter releases by category" className="releases-rail-section">
                <div className="releases-rail-head-row">
                  <p className="releases-rail-heading">Filter</p>
                  <AnimatePresence>
                    {hasActiveFilters && (
                      <motion.button
                        key="inline-reset"
                        type="button"
                        onClick={handleResetAll}
                        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
                        transition={{
                          duration: prefersReduced ? 0.08 : 0.18,
                          ease: STREAM_ENTER_EASE,
                        }}
                        className="releases-inline-reset"
                      >
                        <RotateCcw size={11} strokeWidth={2} aria-hidden="true" />
                        <span>Reset</span>
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>
                <div
                  ref={filterListRef}
                  className="releases-filter-list"
                  onMouseLeave={returnFilterPillHome}
                >
                  <GlidingHoverPill {...filterPillProps} className="releases-filter-hover-pill" />
                  {FILTER_OPTIONS.map((option) => {
                    const isSelected = activeFilter === option.key;
                    return (
                      <button
                        key={option.key}
                        ref={(el) => {
                          filterRefs.current[option.key] = el;
                        }}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleFilterChange(option.key)}
                        onMouseEnter={(e) => moveFilterPill(e.currentTarget)}
                        onFocus={(e) => {
                          if (e.currentTarget.matches(":focus-visible")) {
                            moveFilterPill(e.currentTarget);
                          }
                        }}
                        className={`releases-filter-btn ${isSelected ? "is-active" : ""}`}
                      >
                        <span className="inline-flex items-center gap-2">
                          {option.kindClass ? (
                            <ReleaseKindAsterisk className={option.kindClass} />
                          ) : option.key === "milestones" ? (
                            <span className="releases-milestone-dot" aria-hidden="true" />
                          ) : null}
                          <span>{option.label}</span>
                        </span>
                        <span className="releases-rail-count">{filterCounts[option.key]}</span>
                      </button>
                    );
                  })}
                </div>
              </nav>

              {monthGroups.length > 0 && (
                <nav aria-label="Jump to release month" className="releases-rail-section">
                  <p className="releases-rail-heading">Timeline</p>
                  <div
                    ref={monthListRef}
                    className="releases-filter-list"
                    onMouseLeave={returnMonthPillHome}
                  >
                    <GlidingHoverPill {...monthPillProps} className="releases-filter-hover-pill" />
                    {monthGroups.map((group) => {
                      const isActive = activeMonthKey === group.key;
                      return (
                        <button
                          key={group.key}
                          ref={(el) => {
                            monthRefs.current[group.key] = el;
                          }}
                          type="button"
                          aria-current={isActive ? "true" : undefined}
                          onClick={() => handleJumpToMonth(group.key)}
                          onMouseEnter={(e) => moveMonthPill(e.currentTarget)}
                          onFocus={(e) => {
                            if (e.currentTarget.matches(":focus-visible")) {
                              moveMonthPill(e.currentTarget);
                            }
                          }}
                          className={`releases-filter-btn releases-month-btn ${isActive ? "is-active" : ""}`}
                        >
                          <span className="releases-month-left">
                            <span
                              aria-hidden="true"
                              className={`releases-month-tick ${isActive ? "is-active" : ""}`}
                            />
                            <span className="releases-month-label">{group.label}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </nav>
              )}
            </div>

            {/* External Stream Controls Dock: Order + Expand/Collapse + Top */}
            <div className="releases-controls-pill">
              <div
                className={`releases-sort-track ${sortOrder === "oldest" ? "is-oldest" : ""}`}
                role="group"
                aria-label="Sort releases"
              >
                <span className="releases-sort-thumb" aria-hidden="true" />
                <button
                  type="button"
                  aria-pressed={sortOrder === "newest"}
                  onClick={() => {
                    if (sortOrder === "newest") return;
                    setSortOrder("newest");
                  }}
                  className={`releases-sort-btn ${sortOrder === "newest" ? "is-active" : ""}`}
                >
                  <ArrowDown size={12} strokeWidth={2} aria-hidden="true" />
                  <span>Newest</span>
                </button>
                <button
                  type="button"
                  aria-pressed={sortOrder === "oldest"}
                  onClick={() => {
                    if (sortOrder === "oldest") return;
                    setSortOrder("oldest");
                  }}
                  className={`releases-sort-btn ${sortOrder === "oldest" ? "is-active" : ""}`}
                >
                  <ArrowUp size={12} strokeWidth={2} aria-hidden="true" />
                  <span>Oldest</span>
                </button>
              </div>

              <div className={`releases-utility-row ${showScrollTop ? "has-top" : ""}`}>
                <button
                  type="button"
                  onClick={handleToggleExpandAll}
                  className="releases-utility-btn is-expand"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={areAllExpanded ? "collapse" : "expand"}
                      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                      transition={{
                        duration: prefersReduced ? 0.08 : 0.14,
                        ease: STREAM_ENTER_EASE,
                      }}
                      className="inline-flex items-center gap-1.5"
                    >
                      {areAllExpanded ? (
                        <ChevronsDownUp size={12} strokeWidth={1.9} aria-hidden="true" />
                      ) : (
                        <ChevronsUpDown size={12} strokeWidth={1.9} aria-hidden="true" />
                      )}
                      <span>{areAllExpanded ? "Collapse all" : "Expand all"}</span>
                    </motion.span>
                  </AnimatePresence>
                </button>

                <button
                  type="button"
                  onClick={handleScrollToTop}
                  disabled={!showScrollTop}
                  tabIndex={showScrollTop ? 0 : -1}
                  aria-hidden={!showScrollTop}
                  aria-label="Scroll to top"
                  className={`releases-utility-btn is-top ${showScrollTop ? "is-visible" : ""}`}
                >
                  <ArrowUp size={12} strokeWidth={1.9} aria-hidden="true" />
                  <span>Top</span>
                </button>
              </div>
            </div>
          </aside>

          {/* Right Documentation Stream */}
          <div className="min-w-0 lg:col-start-2 lg:row-start-2">
            {/* Full Continuous Documentation Stream grouped by Month */}
            <div className="relative min-h-[50vh]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${activeFilter}-${sortOrder}-${debouncedQuery.toLowerCase()}`}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    prefersReduced
                      ? { opacity: 0, transition: { duration: 0.08 } }
                      : {
                          opacity: 0,
                          y: -6,
                          transition: { duration: 0.12, ease: STREAM_EXIT_EASE },
                        }
                  }
                  transition={{
                    duration: prefersReduced ? 0.1 : 0.26,
                    ease: STREAM_ENTER_EASE,
                  }}
                  className="releases-stream"
                >
                  {monthGroups.length > 0 ? (
                    <div className="divide-y divide-[var(--rel-divider)]">
                      {(() => {
                        let globalRowIdx = 0;
                        return monthGroups.map((group) => {
                          const isArriving = arrivedMonth?.key === group.key;
                          return (
                            <section
                              key={group.key}
                              id={`release-month-${group.key}`}
                              data-month-key={group.key}
                              className="releases-month-section pt-9 pb-4 first:pt-8"
                            >
                              <div className="releases-month-header mb-5">
                                <span
                                  className="block text-[12px] text-[var(--rel-muted)] tabular-nums"
                                  style={{ fontFamily: "var(--font-soehne, sans-serif)" }}
                                >
                                  {group.changeCount}{" "}
                                  {group.changeCount === 1 ? "entry" : "entries"}
                                </span>
                                <div className="releases-month-title-wrap mt-1">
                                  <h2
                                    className={`releases-month-title text-[21px] md:text-[23px] font-medium text-[var(--rel-title)] tracking-[-0.015em] leading-snug ${isArriving ? "is-arriving" : ""}`}
                                    style={{ fontFamily: "var(--font-newblack, sans-serif)" }}
                                  >
                                    {group.label}
                                  </h2>
                                  {isArriving && (
                                    <span
                                      key={arrivedMonth.token}
                                      aria-hidden="true"
                                      className="releases-month-arrival-line"
                                    />
                                  )}
                                </div>
                              </div>

                              <div className="releases-month-entries">
                                {group.entries.map((entry) => {
                                  const staggerIndex = Math.min(globalRowIdx++, MAX_STAGGER_ROWS);
                                  return isMajorDrop(entry) ? (
                                    <ReleaseMajorDrop
                                      key={entry.id}
                                      entry={entry}
                                      expandCommand={expandCommand}
                                      staggerIndex={staggerIndex}
                                    />
                                  ) : (
                                    <ReleaseLogItem
                                      key={entry.id}
                                      entry={entry}
                                      expandCommand={expandCommand}
                                      staggerIndex={staggerIndex}
                                    />
                                  );
                                })}
                              </div>
                            </section>
                          );
                        });
                      })()}
                    </div>
                  ) : (
                    <div className="py-16 md:py-20">
                      <p
                        className="text-xl md:text-[22px] font-medium text-[var(--rel-body)] leading-snug"
                        style={{ fontFamily: "var(--font-newblack, sans-serif)" }}
                      >
                        Nothing matched that.
                      </p>
                      <p
                        className="mt-2 text-[14.5px] text-[var(--rel-muted)] leading-relaxed"
                        style={{ fontFamily: "var(--font-soehne, sans-serif)" }}
                      >
                        Try another word or clear the active filters.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          handleFilterChange("all");
                          setSearchQuery("");
                        }}
                        className="mt-5 releases-open-link"
                      >
                        Reset filters
                      </button>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
