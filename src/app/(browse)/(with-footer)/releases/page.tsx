"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

import { RELEASES_DATA, type ReleaseEntry } from "@/lib/data/releases-data";
import { COMPONENT_DETAILS } from "@/lib/registry/generated-meta";
import { ReleaseLogItem } from "@/site/releases/ReleaseLogItem";
import { ReleaseMajorDrop } from "@/site/releases/ReleaseMajorDrop";
import { ReleaseSearchInput } from "@/site/releases/ReleaseSearchInput";
import { formatMonthHeading, ReleaseKindAsterisk } from "@/site/ui/ReleaseKindMark";

import "@/site/releases/releases.css";

const SEARCH_SETTLE_MS = 140;
const FAR_JUMP_THRESHOLD_PX = 1800;
const MAX_STAGGER_ROWS = 5;

type FilterType = "all" | "components" | "improvements" | "fixes";

const FILTER_OPTIONS: { key: FilterType; label: string; kindClass?: string }[] = [
  { key: "all", label: "All" },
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
}

export default function ReleasesPage() {
  const prefersReduced = useReducedMotion();
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [filterDirection, setFilterDirection] = useState<number>(1);
  const [filterEpoch, setFilterEpoch] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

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
  const activeMonthRef = useRef<string>("");
  const scrollLockUntilRef = useRef<number>(0);
  const arrivalTimerRef = useRef<number>(0);
  const filterRefs = useRef<Partial<Record<FilterType, HTMLButtonElement | null>>>({});
  const monthRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const filterNeedleRef = useRef<HTMLSpanElement>(null);
  const monthNeedleRef = useRef<HTMLSpanElement>(null);

  const moveNeedle = useCallback(
    (needle: HTMLSpanElement | null, target: HTMLButtonElement | null) => {
      if (!needle) return;
      if (!target) {
        needle.style.opacity = "0";
        return;
      }
      const centerY = target.offsetTop + target.offsetHeight / 2 - 8;
      needle.style.transform = `translate3d(0, ${centerY}px, 0)`;
      needle.style.opacity = "1";
    },
    [],
  );

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setFilterDirection(0);
      setDebouncedQuery("");
      return;
    }

    const timer = window.setTimeout(() => {
      setFilterDirection(0);
      setDebouncedQuery(trimmed);
    }, SEARCH_SETTLE_MS);

    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const filteredEntries = useMemo(() => {
    return RELEASES_DATA.filter((entry) => {
      if (activeFilter === "components" && !hasTag(entry, "COMPONENT")) return false;
      if (activeFilter === "improvements" && !hasTag(entry, "IMPROVEMENT")) return false;
      if (activeFilter === "fixes" && !hasTag(entry, "FIX")) return false;

      if (debouncedQuery) {
        const q = debouncedQuery.toLowerCase();
        const matchTitle = entry.title.toLowerCase().includes(q);
        const matchSummary = entry.summary ? entry.summary.toLowerCase().includes(q) : false;
        const matchSlugs = entry.affectedSlugs?.some((s) => s.toLowerCase().includes(q));
        const matchItems = entry.items?.some((it) => it.toLowerCase().includes(q));
        if (!matchTitle && !matchSummary && !matchSlugs && !matchItems) return false;
      }

      return true;
    });
  }, [activeFilter, debouncedQuery]);

  const monthGroups = useMemo<MonthGroup[]>(() => {
    const groups: MonthGroup[] = [];
    const byKey = new Map<string, MonthGroup>();

    for (const entry of filteredEntries) {
      const key = entry.date.slice(0, 7);
      let group = byKey.get(key);
      if (!group) {
        group = { key, label: formatMonthHeading(key), entries: [] };
        byKey.set(key, group);
        groups.push(group);
      }
      group.entries.push(entry);
    }

    return groups;
  }, [filteredEntries]);

  useLayoutEffect(() => {
    const update = () =>
      moveNeedle(filterNeedleRef.current, filterRefs.current[activeFilter] ?? null);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [activeFilter, moveNeedle]);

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

  useLayoutEffect(() => {
    const update = () =>
      moveNeedle(
        monthNeedleRef.current,
        activeMonthKey ? (monthRefs.current[activeMonthKey] ?? null) : null,
      );
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [activeMonthKey, monthGroups, moveNeedle]);

  // Deterministic rAF-throttled scroll tracker; pauses briefly during programmatic jumps
  useEffect(() => {
    if (monthGroups.length === 0) return;

    let rafId = 0;
    const syncActiveMonthFromScroll = () => {
      rafId = 0;
      if (performance.now() < scrollLockUntilRef.current) return;

      const triggerY = 168;
      let currentKey = monthGroups[0].key;

      for (const group of monthGroups) {
        const el = document.getElementById(`release-month-${group.key}`);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= triggerY) {
          currentKey = group.key;
        } else {
          break;
        }
      }

      if (currentKey !== activeMonthRef.current) {
        activeMonthRef.current = currentKey;
        moveNeedle(monthNeedleRef.current, monthRefs.current[currentKey] ?? null);
        setActiveMonthKey(currentKey);
      }
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(syncActiveMonthFromScroll);
    };

    syncActiveMonthFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [monthGroups, moveNeedle]);

  useEffect(() => {
    return () => {
      if (arrivalTimerRef.current) window.clearTimeout(arrivalTimerRef.current);
    };
  }, []);

  const handleFilterChange = (nextFilter: FilterType) => {
    if (nextFilter === activeFilter) return;
    const prevIdx = FILTER_OPTIONS.findIndex((o) => o.key === activeFilter);
    const nextIdx = FILTER_OPTIONS.findIndex((o) => o.key === nextFilter);
    setFilterDirection(nextIdx >= prevIdx ? 1 : -1);
    setFilterEpoch((prev) => prev + 1);
    setActiveFilter(nextFilter);
  };

  const handleJumpToMonth = (monthKey: string) => {
    activeMonthRef.current = monthKey;
    moveNeedle(monthNeedleRef.current, monthRefs.current[monthKey] ?? null);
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
      <main
        id="main-content"
        className="w-full max-w-[1080px] mx-auto px-6 md:px-10 pt-32 md:pt-40 pb-24 md:pb-32"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[200px_minmax(0,680px)] gap-10 lg:gap-20 items-start">
          {/* Left Sticky Navigation Rail: Search + Minimal Filter + Live Scroll Date Tracker */}
          <aside className="hidden lg:block lg:sticky lg:top-32 space-y-9 select-none">
            <div>
              <ReleaseSearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                onClear={() => setSearchQuery("")}
              />
            </div>

            <nav aria-label="Filter releases by category">
              <p className="releases-rail-heading">Filter</p>
              <div className="releases-rail-list">
                <span ref={filterNeedleRef} aria-hidden="true" className="releases-rail-needle" />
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
                      className={`releases-rail-btn ${isSelected ? "is-active" : ""}`}
                    >
                      <span className="inline-flex items-center gap-2">
                        {option.kindClass && <ReleaseKindAsterisk className={option.kindClass} />}
                        <span>{option.label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </nav>

            {monthGroups.length > 0 && (
              <nav aria-label="Jump to release month">
                <p className="releases-rail-heading">Timeline</p>
                <div className="releases-rail-list">
                  <span ref={monthNeedleRef} aria-hidden="true" className="releases-rail-needle" />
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
                        className={`releases-rail-btn is-month ${isActive ? "is-active" : ""}`}
                      >
                        <span>{group.label}</span>
                        <span className="releases-rail-count">{group.entries.length}</span>
                      </button>
                    );
                  })}
                </div>
              </nav>
            )}
          </aside>

          {/* Right Documentation Stream */}
          <div className="min-w-0">
            <header className="pb-8 border-b border-[var(--rel-divider)]">
              <h1
                className="text-[34px] md:text-[42px] text-[var(--rel-title)] tracking-[-0.03em] select-none font-medium leading-[1.08]"
                style={{ fontFamily: "var(--font-newblack, sans-serif)" }}
              >
                Releases
              </h1>
              <p
                className="text-[16px] md:text-[17px] text-[var(--rel-subtitle)] font-normal mt-3 max-w-[540px] leading-[1.6]"
                style={{ fontFamily: "var(--font-soehne, sans-serif)", textWrap: "pretty" }}
              >
                New components, motion tweaks, and the small fixes that keep the library feeling
                sharp.
              </p>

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

            {/* Full Continuous Documentation Stream grouped by Month */}
            <div className="relative min-h-[50vh]">
              <div
                key={`${activeFilter}-${debouncedQuery.toLowerCase()}`}
                className={`releases-stream ${filterEpoch > 0 ? "is-switching" : ""}`}
                style={{ "--drift-dir": filterDirection } as React.CSSProperties}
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
                                {group.entries.length}{" "}
                                {group.entries.length === 1 ? "entry" : "entries"}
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
                                    staggerIndex={staggerIndex}
                                  />
                                ) : (
                                  <ReleaseLogItem
                                    key={entry.id}
                                    entry={entry}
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
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
