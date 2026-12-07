"use client";

import React, { useMemo } from "react";

import { COMPONENT_DETAILS } from "@/lib/registry/generated-meta";
import type { ComponentDetail, ControlConfig } from "@/lib/registry/types";

interface SpecimenInfoSheetProps {
  component: ComponentDetail;
  controls: readonly ControlConfig[];
}

const SORTED_SLUGS = Object.values(COMPONENT_DETAILS)
  .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: "base" }))
  .map((c) => c.slug);

function formatControlBadges(ctrl: ControlConfig): {
  typeLabel: string;
  defaultLabel: string;
  rangeLabel?: string;
} {
  const unit = ctrl.unit ?? "";
  if (ctrl.type === "slider") {
    return {
      typeLabel: "number",
      defaultLabel: `${ctrl.default}${unit}`,
      rangeLabel:
        ctrl.min !== undefined && ctrl.max !== undefined
          ? `${ctrl.min}–${ctrl.max}${unit}`
          : undefined,
    };
  }
  if (ctrl.type === "select") {
    return {
      typeLabel: "enum",
      defaultLabel: `"${ctrl.default}"`,
      rangeLabel:
        ctrl.options && ctrl.options.length > 0
          ? ctrl.options.map((o) => o.value).join(" | ")
          : undefined,
    };
  }
  if (ctrl.type === "toggle") {
    return {
      typeLabel: "boolean",
      defaultLabel: String(ctrl.default),
    };
  }
  return {
    typeLabel: "string",
    defaultLabel: `"${ctrl.default}"`,
  };
}

function formatMonthYear(isoDate?: string): string | null {
  if (!isoDate) return null;
  const parts = isoDate.split("-");
  if (parts.length >= 2) return `${parts[0]}.${parts[1]}`;
  return isoDate;
}

export function SpecimenInfoSheet({ component, controls }: SpecimenInfoSheetProps) {
  const indexPosition = useMemo(() => {
    const idx = SORTED_SLUGS.indexOf(component.slug);
    return idx >= 0 ? idx + 1 : 1;
  }, [component.slug]);

  const overviewText =
    component.overview ||
    component.desc ||
    "Standalone interactive motion component ready to copy into React.";

  const peerEntries = Object.entries(component.peerDependencies ?? {});
  const engineeringNotes = component.engineeringNotes ?? [];
  const useCases = component.useCases ?? [];
  const updates = component.updates ?? [];
  const addedStamp = formatMonthYear(component.added);

  const formattedIndex = String(indexPosition).padStart(2, "0");
  const formattedTotal = String(SORTED_SLUGS.length).padStart(2, "0");

  return (
    <article className="specimen-sheet">
      {/* 1. Editorial Hero */}
      <header className="specimen-hero">
        <div className="specimen-eyebrow-row">
          <div className="specimen-eyebrow-left">
            <span className="specimen-index">
              {formattedIndex} / {formattedTotal}
            </span>
            <span className="specimen-eyebrow-sep" aria-hidden="true">
              ·
            </span>
            <span className="specimen-eyebrow-meta">{component.category}</span>
            {component.type && (
              <>
                <span className="specimen-eyebrow-sep" aria-hidden="true">
                  ·
                </span>
                <span className="specimen-eyebrow-meta">{component.type}</span>
              </>
            )}
          </div>
          {addedStamp && <span className="specimen-date">ADDED {addedStamp}</span>}
        </div>

        <h1 className="specimen-title">{component.label}</h1>
        <p className="specimen-thesis">{overviewText}</p>
      </header>

      {/* 2. Clean 2-Column Technical Summary (single top/bottom rule) */}
      <section className="specimen-specs" aria-label="Technical specifications">
        <div className="specimen-spec-col">
          <span className="specimen-kicker">Stack</span>
          <span className="specimen-spec-val">
            {component.techStack && component.techStack.length > 0
              ? component.techStack.join(" · ")
              : "React · TypeScript"}
          </span>
        </div>

        <div className="specimen-spec-col">
          <span className="specimen-kicker">Dependencies</span>
          <span className="specimen-spec-val is-mono">
            {peerEntries.length > 0
              ? peerEntries.map(([pkg, ver]) => `${pkg} ${ver}`).join(", ")
              : "Zero external dependencies"}
          </span>
        </div>
      </section>

      {/* 3. Engineering Architecture */}
      {engineeringNotes.length > 0 && (
        <section className="specimen-block">
          <h2 className="specimen-kicker">Engineering</h2>
          <ol className="specimen-notes-list">
            {engineeringNotes.map((note, idx) => (
              <li key={idx} className="specimen-note-row">
                <span className="specimen-note-idx">{String(idx + 1).padStart(2, "0")}</span>
                <p className="specimen-note-copy">{note}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* 4. Where to Use (proper editorial bullets) */}
      {useCases.length > 0 && (
        <section className="specimen-block">
          <h2 className="specimen-kicker">Where to use</h2>
          <ul className="specimen-use-list">
            {useCases.map((useCase, idx) => (
              <li key={idx} className="specimen-use-row">
                {useCase}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 5. API / Props Table */}
      {controls.length > 0 && (
        <section className="specimen-block">
          <div className="specimen-block-head">
            <h2 className="specimen-kicker">Props API</h2>
            <span className="specimen-block-count">{controls.length}</span>
          </div>
          <div className="specimen-table-wrap">
            <table className="specimen-table">
              <thead>
                <tr>
                  <th scope="col">Prop</th>
                  <th scope="col">Type</th>
                  <th scope="col">Default</th>
                  <th scope="col">Description</th>
                </tr>
              </thead>
              <tbody>
                {controls.map((ctrl, idx) => {
                  const spec = formatControlBadges(ctrl);
                  return (
                    <tr key={`${ctrl.key}-${idx}`}>
                      <td className="specimen-td-prop">
                        <code>{ctrl.key}</code>
                      </td>
                      <td className="specimen-td-type">
                        <code>{spec.typeLabel}</code>
                        {spec.rangeLabel && (
                          <span className="specimen-td-range">{spec.rangeLabel}</span>
                        )}
                      </td>
                      <td className="specimen-td-default">
                        <code>{spec.defaultLabel}</code>
                      </td>
                      <td className="specimen-td-desc">
                        {ctrl.description || ctrl.desc || `Controls ${ctrl.label.toLowerCase()}.`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 6. Changelog */}
      {updates.length > 0 && (
        <section className="specimen-block">
          <h2 className="specimen-kicker">Changelog</h2>
          <div className="specimen-log-list">
            {[...updates].reverse().map((entry, idx) => (
              <div key={`${entry.date}-${idx}`} className="specimen-log-row">
                <time className="specimen-log-date" dateTime={entry.date}>
                  {entry.date}
                </time>
                <p className="specimen-log-note">{entry.note}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
