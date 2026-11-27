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

export function ReleaseDate({
  date,
  className = "",
}: {
  date: string;
  className?: string;
}) {
  const { monthDay, year } = splitReleaseDate(date);
  return (
    <time
      dateTime={date}
      className={`inline-flex items-baseline gap-1.5 tabular-nums tracking-normal select-none whitespace-nowrap ${className}`}
      style={{ fontFamily: "var(--font-soehne, sans-serif)" }}
    >
      <span className="text-[18px] md:text-[20px] font-medium text-[var(--rel-date)] leading-none">
        {monthDay}{year ? "," : ""}
      </span>
      {year && (
        <span className="text-[14px] md:text-[15px] font-normal text-[var(--rel-year)] leading-none">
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
