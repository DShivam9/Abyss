"use client";

import React from "react";
import { ArrowUpRight } from "lucide-react";

import type { ReleaseEntry } from "@/lib/data/releases-data";
import { formatShortReleaseDate, ReleaseKindAsterisk } from "@/site/ui/ReleaseKindMark";

import { cleanSummary } from "./ReleaseRow";

interface ReleaseMajorDropProps {
  entry: ReleaseEntry;
  staggerIndex?: number;
}

export function ReleaseMajorDrop({ entry, staggerIndex = 0 }: ReleaseMajorDropProps) {
  const primarySlug = entry.affectedSlugs?.[0];
  const displaySummary = cleanSummary(entry.summary);

  return (
    <article
      className="release-row py-8 md:py-9"
      style={{ "--row-idx": staggerIndex } as React.CSSProperties}
    >
      <div className="flex items-center gap-3 text-[12.5px] tabular-nums select-none">
        <time dateTime={entry.date} className="text-[var(--rel-muted)]">
          {formatShortReleaseDate(entry.date)}
        </time>
        <span className="releases-kind-tag is-component">
          <ReleaseKindAsterisk />
          <span>Component</span>
        </span>
      </div>

      <h3
        className="mt-2 text-[19px] md:text-[20px] font-medium text-[var(--rel-title)] tracking-[-0.01em] leading-snug"
        style={{ fontFamily: "var(--font-newblack, sans-serif)", textWrap: "balance" }}
      >
        {entry.title}
      </h3>

      {displaySummary && (
        <p
          className="mt-2.5 text-[14.5px] text-[var(--rel-summary)] leading-[1.65] font-normal max-w-[640px]"
          style={{ fontFamily: "var(--font-soehne, sans-serif)", textWrap: "pretty" }}
        >
          {displaySummary}
        </p>
      )}

      {entry.items && entry.items.length > 0 && (
        <ul className="mt-3.5 space-y-1.5 max-w-[640px]">
          {entry.items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-baseline gap-2.5 text-[13.5px] text-[var(--rel-bullet-text)] leading-[1.6]"
              style={{ fontFamily: "var(--font-soehne, sans-serif)" }}
            >
              <span
                className="text-[var(--rel-bullet-dot)] select-none shrink-0"
                aria-hidden="true"
              >
                –
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}

      {primarySlug && (
        <div className="mt-4">
          <a
            href={`/components/${primarySlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="releases-open-link"
          >
            <span>See it live</span>
            <ArrowUpRight
              aria-hidden="true"
              className="releases-open-link-arrow w-3.5 h-3.5 shrink-0"
              strokeWidth={1.75}
            />
          </a>
        </div>
      )}
    </article>
  );
}
