"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import type { ReleaseEntry } from "@/lib/data/releases-data";
import { EASE_OUT_EXPO } from "@/lib/engine/motion";
import {
  formatShortReleaseDate,
  getReleaseKind,
  ReleaseKindAsterisk,
} from "@/site/ui/ReleaseKindMark";

const CHEVRON_SPRING = { type: "spring", stiffness: 420, damping: 30, mass: 0.6 } as const;

interface ReleaseLogItemProps {
  entry: ReleaseEntry;
  expandCommand?: { open: boolean; version: number } | null;
  staggerIndex?: number;
}

export function splitItems(items: string[]): {
  improvements: string[];
  performance: string[];
  fixes: string[];
} {
  const fixes: string[] = [];
  const performance: string[] = [];
  const improvements: string[] = [];

  const fixKeywords =
    /^(fix|fixed|resolve|resolved|patch|patched|prevent|prevented|correct|corrected|eliminate|eliminated|address|addressed|clean.*prevent|avoid|repair|restore|restored)|(\b(bug|crash|memory leak|leak|flicker|stutter|regression|issue|freeze|glitch|broken|drift)\b)/i;

  const perfKeywords =
    /^(optimized|accelerated|lazy-loaded|reduced|replaced heavy)|(\b(60fps|gpu|raf-batched|zero-dependency|lightweight|lazy loading|memoization)\b)/i;

  for (const item of items) {
    if (fixKeywords.test(item)) {
      fixes.push(item);
    } else if (perfKeywords.test(item)) {
      performance.push(item);
    } else {
      improvements.push(item);
    }
  }

  return { improvements, performance, fixes };
}

export function LogChevron({ isOpen, size = 15 }: { isOpen: boolean; size?: number }) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial={false}
      animate={{ rotate: isOpen ? 0 : -90 }}
      transition={prefersReduced ? { duration: 0 } : CHEVRON_SPRING}
      className="shrink-0"
    >
      <polyline points="6 9 12 15 18 9" />
    </motion.svg>
  );
}

function AccordionDisclosure({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) {
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          initial={prefersReduced ? false : { height: 0, opacity: 0 }}
          animate={{
            height: "auto",
            opacity: 1,
            transition: prefersReduced
              ? { duration: 0 }
              : {
                  height: { duration: 0.32, ease: EASE_OUT_EXPO },
                  opacity: { duration: 0.24, delay: 0.04, ease: EASE_OUT_EXPO },
                },
          }}
          exit={
            prefersReduced
              ? { height: 0, opacity: 0, transition: { duration: 0 } }
              : {
                  height: 0,
                  opacity: 0,
                  transition: {
                    height: { duration: 0.26, ease: EASE_OUT_EXPO },
                    opacity: { duration: 0.14, ease: "easeOut" },
                  },
                }
          }
          className="overflow-hidden"
        >
          <motion.div
            initial={prefersReduced ? false : { y: -6 }}
            animate={{
              y: 0,
              transition: prefersReduced ? { duration: 0 } : { duration: 0.3, ease: EASE_OUT_EXPO },
            }}
            exit={
              prefersReduced ? { y: 0 } : { y: -4, transition: { duration: 0.16, ease: "easeOut" } }
            }
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface LogBulletSectionProps {
  label: string;
  slug?: string;
  items: string[];
  isOpen: boolean;
  onToggle: () => void;
}

function LogBulletSection({ label, slug, items, isOpen, onToggle }: LogBulletSectionProps) {
  const prefersReduced = useReducedMotion();

  if (items.length === 0) return null;

  return (
    <div>
      <div className="flex items-center justify-between gap-4 -mx-3 px-3">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          className="flex-1 flex items-center justify-between gap-4 py-1 text-left group cursor-pointer select-none"
        >
          <span
            className="inline-flex items-baseline gap-2 text-[13.5px] font-medium text-[var(--rel-group-label)] group-hover:text-[var(--rel-title)] transition-colors duration-150"
            style={{ fontFamily: "var(--font-soehne, sans-serif)" }}
          >
            <span className="text-[var(--rel-group-muted)] select-none" aria-hidden="true">
              –
            </span>
            <span>{label}</span>
            <span className="text-xs font-normal tabular-nums text-[var(--rel-group-muted)]">
              ({items.length})
            </span>
          </span>
          <span className="w-10 h-7 -mr-1.5 flex items-center justify-center text-[var(--rel-muted)] group-hover:text-[var(--rel-title)] group-active:scale-90 transition-[color,transform] duration-150 shrink-0">
            <LogChevron isOpen={isOpen} size={13} />
          </span>
        </button>

        {slug && (
          <Link
            href={`/components/${slug}`}
            className="text-xs font-mono text-[var(--rel-muted)] hover:text-[var(--rel-title)] transition-colors duration-150 shrink-0"
          >
            View
          </Link>
        )}
      </div>

      <AccordionDisclosure isOpen={isOpen}>
        <ul className="space-y-2 pl-4 pt-2 pb-1 max-w-2xl">
          {items.map((item, idx) => (
            <motion.li
              key={idx}
              initial={prefersReduced ? false : { opacity: 0, y: -3 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: prefersReduced
                  ? { duration: 0 }
                  : {
                      duration: 0.24,
                      delay: Math.min(idx * 0.025, 0.125),
                      ease: EASE_OUT_EXPO,
                    },
              }}
              className="flex items-baseline gap-2.5 text-[14.5px] text-[var(--rel-bullet-text)] leading-[1.6]"
              style={{ fontFamily: "var(--font-soehne, sans-serif)", fontWeight: 400 }}
            >
              <span
                className="text-[var(--rel-bullet-dot)] select-none text-xs leading-none shrink-0"
                aria-hidden="true"
              >
                •
              </span>
              <span>{item}</span>
            </motion.li>
          ))}
        </ul>
      </AccordionDisclosure>
    </div>
  );
}

export function ReleaseLogItem({ entry, expandCommand, staggerIndex = 0 }: ReleaseLogItemProps) {
  const customSections = entry.sections ?? [];
  const hasCustomSections = customSections.length > 0;
  const { improvements, performance, fixes } = splitItems(entry.items || []);
  const isMilestone = Boolean(entry.milestone);

  // Milestone entries auto-expand all sections so key releases stand out immediately
  const [isLogOpen, setIsLogOpen] = useState(true);
  const [isImprovementsOpen, setIsImprovementsOpen] = useState(isMilestone);
  const [isPerformanceOpen, setIsPerformanceOpen] = useState(isMilestone);
  const [isFixesOpen, setIsFixesOpen] = useState(isMilestone);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(customSections.map((section) => [section.label, isMilestone])),
  );

  useEffect(() => {
    if (!expandCommand) return;
    setIsLogOpen(expandCommand.open);
    setIsImprovementsOpen(expandCommand.open);
    setIsPerformanceOpen(expandCommand.open);
    setIsFixesOpen(expandCommand.open);
    setOpenSections((prev) => {
      const next: Record<string, boolean> = {};
      for (const key of Object.keys(prev)) {
        next[key] = expandCommand.open;
      }
      return next;
    });
  }, [expandCommand]);

  const kind = getReleaseKind(entry);

  return (
    <article
      className={`release-row ${isMilestone ? "is-milestone" : "py-8 md:py-9"}`}
      style={{ "--row-idx": staggerIndex } as React.CSSProperties}
    >
      <div className="flex flex-wrap items-center gap-2.5 text-[12.5px] tabular-nums select-none">
        {entry.milestone && (
          <span className="release-milestone-pill">{entry.milestone.version}</span>
        )}
        <time dateTime={entry.date} className="text-[var(--rel-muted)]">
          {formatShortReleaseDate(entry.date)}
        </time>
        <span className={`releases-kind-tag ${kind.className}`}>
          <ReleaseKindAsterisk />
          <span>{kind.label}</span>
        </span>
        {entry.milestone?.phase && (
          <span className="release-milestone-phase">{entry.milestone.phase}</span>
        )}
      </div>

      <button
        type="button"
        onClick={() => setIsLogOpen((prev) => !prev)}
        aria-expanded={isLogOpen}
        aria-label={isLogOpen ? `Minimize ${entry.title}` : `Expand ${entry.title}`}
        className="mt-2.5 w-full flex items-center justify-between gap-6 py-0.5 -my-0.5 -mx-2 px-2 text-left group cursor-pointer select-none"
      >
        <h3
          className={`${isMilestone ? "text-[22px] md:text-[24px]" : "text-[19px] md:text-[20px]"} font-medium text-[var(--rel-title)] tracking-[-0.015em] leading-snug group-hover:opacity-85 transition-opacity duration-150`}
          style={{ fontFamily: "var(--font-newblack, sans-serif)" }}
        >
          {entry.title}
        </h3>

        <span className="w-8 h-8 -mr-1.5 flex items-center justify-center text-[var(--rel-muted)] group-hover:text-[var(--rel-title)] transition-colors duration-150 shrink-0">
          <LogChevron isOpen={isLogOpen} size={15} />
        </span>
      </button>

      <AccordionDisclosure isOpen={isLogOpen}>
        <div className="pt-2.5">
          {entry.summary && (
            <p
              className="text-[14.5px] text-[var(--rel-summary)] leading-[1.65] font-normal max-w-[640px]"
              style={{ fontFamily: "var(--font-soehne, sans-serif)", textWrap: "pretty" }}
            >
              {entry.summary}
            </p>
          )}

          {hasCustomSections ? (
            <div className={`${entry.summary ? "mt-4" : ""} space-y-2.5`}>
              {customSections.map((section) => (
                <LogBulletSection
                  key={section.label}
                  label={section.label}
                  slug={section.slug}
                  items={section.items}
                  isOpen={openSections[section.label] ?? isMilestone}
                  onToggle={() =>
                    setOpenSections((prev) => ({
                      ...prev,
                      [section.label]: !(prev[section.label] ?? isMilestone),
                    }))
                  }
                />
              ))}
            </div>
          ) : (
            (improvements.length > 0 || performance.length > 0 || fixes.length > 0) && (
              <div className={`${entry.summary ? "mt-4" : ""} space-y-2.5`}>
                <LogBulletSection
                  label="Improvements"
                  items={improvements}
                  isOpen={isImprovementsOpen}
                  onToggle={() => setIsImprovementsOpen((prev) => !prev)}
                />

                <LogBulletSection
                  label="Performance"
                  items={performance}
                  isOpen={isPerformanceOpen}
                  onToggle={() => setIsPerformanceOpen((prev) => !prev)}
                />

                <LogBulletSection
                  label="Fixes"
                  items={fixes}
                  isOpen={isFixesOpen}
                  onToggle={() => setIsFixesOpen((prev) => !prev)}
                />
              </div>
            )
          )}
        </div>
      </AccordionDisclosure>
    </article>
  );
}
