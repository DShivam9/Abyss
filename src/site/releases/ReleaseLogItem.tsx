"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { ReleaseEntry } from "@/lib/data/releases-data";
import { ReleaseDate } from "./ReleaseRow";

const ABYSS_EASE = [0.16, 1, 0.3, 1] as const;
const CHEVRON_SPRING = { type: "spring", stiffness: 420, damping: 30, mass: 0.6 } as const;

interface ReleaseLogItemProps {
  entry: ReleaseEntry;
  expandCommand?: { open: boolean; version: number } | null;
}

export function splitItems(items: string[]): {
  improvements: string[];
  fixes: string[];
} {
  const fixes: string[] = [];
  const improvements: string[] = [];

  const fixKeywords =
    /^(fix|fixed|resolve|resolved|patch|patched|prevent|prevented|correct|corrected|eliminate|eliminated|address|addressed|clean.*prevent|avoid|repair|restore|restored)|(\b(bug|crash|memory leak|leak|flicker|stutter|regression|issue|freeze|glitch|broken|drift)\b)/i;

  for (const item of items) {
    if (fixKeywords.test(item)) {
      fixes.push(item);
    } else {
      improvements.push(item);
    }
  }

  return { improvements, fixes };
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
                  height: { duration: 0.32, ease: ABYSS_EASE },
                  opacity: { duration: 0.24, delay: 0.04, ease: ABYSS_EASE },
                },
          }}
          exit={
            prefersReduced
              ? { height: 0, opacity: 0, transition: { duration: 0 } }
              : {
                  height: 0,
                  opacity: 0,
                  transition: {
                    height: { duration: 0.26, ease: ABYSS_EASE },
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
              transition: prefersReduced ? { duration: 0 } : { duration: 0.3, ease: ABYSS_EASE },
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
  items: string[];
  isOpen: boolean;
  onToggle: () => void;
}

function LogBulletSection({ label, items, isOpen, onToggle }: LogBulletSectionProps) {
  const prefersReduced = useReducedMotion();

  if (items.length === 0) return null;

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between gap-4 py-1 -mx-3 px-3 text-left group cursor-pointer select-none"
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
                      ease: ABYSS_EASE,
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

export function ReleaseLogItem({ entry, expandCommand }: ReleaseLogItemProps) {
  const { improvements, fixes } = splitItems(entry.items || []);

  // Whole log + improvements open by default; fixes collapsed by default
  const [isLogOpen, setIsLogOpen] = useState(true);
  const [isImprovementsOpen, setIsImprovementsOpen] = useState(true);
  const [isFixesOpen, setIsFixesOpen] = useState(false);

  useEffect(() => {
    if (!expandCommand) return;
    setIsLogOpen(expandCommand.open);
    setIsImprovementsOpen(expandCommand.open);
    setIsFixesOpen(expandCommand.open);
  }, [expandCommand]);

  return (
    <article className="release-row py-10 md:py-12 -mx-4 px-4 rounded-xl">
      <div className="grid grid-cols-1 md:grid-cols-[140px_1fr] gap-4 md:gap-10 items-start">
        {/* Left Column: Date */}
        <ReleaseDate date={entry.date} className="md:pt-[7px]" />

        {/* Right Column: Full-width Header Trigger + Smooth Disclosure Body */}
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => setIsLogOpen((prev) => !prev)}
            aria-expanded={isLogOpen}
            aria-label={isLogOpen ? `Minimize ${entry.title}` : `Expand ${entry.title}`}
            className="w-full flex items-center justify-between gap-6 py-1 -my-1 -mx-3 px-3 text-left group cursor-pointer select-none"
          >
            <h3
              className="text-xl md:text-[23px] font-medium text-[var(--rel-title)] tracking-normal leading-snug group-hover:opacity-90 transition-opacity duration-150"
              style={{ fontFamily: "var(--font-newblack, sans-serif)" }}
            >
              {entry.title}
            </h3>

            <span className="w-10 h-10 -mr-1.5 flex items-center justify-center text-[var(--rel-muted)] group-hover:text-[var(--rel-title)] group-active:scale-90 transition-[color,transform] duration-150 shrink-0">
              <LogChevron isOpen={isLogOpen} size={16} />
            </span>
          </button>

          <AccordionDisclosure isOpen={isLogOpen}>
            <div className="pt-3">
              {entry.summary && (
                <p
                  className="text-[15.5px] text-[var(--rel-summary)] leading-[1.6] font-normal max-w-2xl"
                  style={{ fontFamily: "var(--font-soehne, sans-serif)", textWrap: "pretty" }}
                >
                  {entry.summary}
                </p>
              )}

              {(improvements.length > 0 || fixes.length > 0) && (
                <div className={`${entry.summary ? "mt-5" : ""} space-y-3`}>
                  <LogBulletSection
                    label="Improvements"
                    items={improvements}
                    isOpen={isImprovementsOpen}
                    onToggle={() => setIsImprovementsOpen((prev) => !prev)}
                  />

                  <LogBulletSection
                    label="Fixes"
                    items={fixes}
                    isOpen={isFixesOpen}
                    onToggle={() => setIsFixesOpen((prev) => !prev)}
                  />
                </div>
              )}
            </div>
          </AccordionDisclosure>
        </div>
      </div>
    </article>
  );
}
