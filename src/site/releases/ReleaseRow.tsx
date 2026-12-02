import React from "react";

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
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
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

export function ReleaseDate({ date, className = "" }: { date: string; className?: string }) {
  const { monthDay, year } = splitReleaseDate(date);
  return (
    <time
      dateTime={date}
      className={`inline-flex items-baseline gap-1.5 tabular-nums tracking-normal select-none whitespace-nowrap ${className}`}
      style={{ fontFamily: "var(--font-soehne, sans-serif)" }}
    >
      <span className="text-[13px] font-medium text-[var(--rel-date)] leading-none">
        {monthDay}
        {year ? "," : ""}
      </span>
      {year && (
        <span className="text-[12.5px] font-normal text-[var(--rel-year)] leading-none">
          {year}
        </span>
      )}
    </time>
  );
}

/**
 * Strips redundant "Added [Component], " prefix if the title already conveys it,
 * allowing the summary to read as a natural description.
 */
export function cleanSummary(summary: string): string {
  const match = summary.match(/^Added\s+[^,]+,\s*(.*)$/i);
  if (match && match[1]) {
    const rest = match[1];
    return rest.charAt(0).toUpperCase() + rest.slice(1);
  }
  return summary;
}
