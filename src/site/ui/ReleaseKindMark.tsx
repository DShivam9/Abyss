import React from "react";

import type { ReleaseEntry } from "@/lib/data/releases-data";

export function splitReleaseDate(dateStr: string): { monthDay: string; year: string } {
  const parts = dateStr.split("-").map(Number);
  if (parts.length < 3 || parts.some(isNaN)) return { monthDay: dateStr, year: "" };
  const [year, month, day] = parts;
  const d = new Date(year, month - 1, day);
  return {
    monthDay: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    year: String(year),
  };
}

export function formatShortReleaseDate(dateStr: string): string {
  const { monthDay } = splitReleaseDate(dateStr);
  return monthDay;
}

export function formatMonthHeading(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  if (!year || !month) return monthKey;
  const monthName = new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
  });
  return `${monthName} '${String(year).slice(-2)}`;
}

export function getReleaseKind(entry: ReleaseEntry): {
  label: "Component" | "Fix" | "Improvement";
  className: "is-component" | "is-fix" | "is-improvement";
} {
  const tags = entry.tags ?? (entry.tag ? [entry.tag] : []);
  if (tags.includes("FIX")) {
    return { label: "Fix", className: "is-fix" };
  }
  if (tags.includes("COMPONENT")) {
    return { label: "Component", className: "is-component" };
  }
  return { label: "Improvement", className: "is-improvement" };
}

export function ReleaseKindAsterisk({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      width="9"
      height="9"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      className={`releases-kind-mark shrink-0 ${className}`.trim()}
    >
      <line x1="6" y1="1.2" x2="6" y2="10.8" />
      <line x1="1.84" y1="3.6" x2="10.16" y2="8.4" />
      <line x1="10.16" y1="3.6" x2="1.84" y2="8.4" />
    </svg>
  );
}
