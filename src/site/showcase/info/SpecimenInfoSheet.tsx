"use client";

import React, { useState } from "react";
import { ArrowUpRight, ChevronRight, Info } from "lucide-react";

import { GITHUB_REPO_URL } from "@/lib/constants";
import type { ComponentDetail } from "@/lib/registry/types";
import { ActionButton } from "@/site/ui/ActionButton";
import {
  AnimatedCopyIcon,
  AnimatedFileDownIcon,
  AnimatedSparklesIcon,
  StrokeCheckIcon,
} from "@/site/ui/AnimatedIcons";
import type { CodeTabOption } from "@/site/ui/CodeBlock";
import { ReleaseUpdatesForm } from "@/site/ui/ReleaseUpdatesForm";
import { TicketTag } from "@/site/ui/TicketTag";

import {
  downloadMarkdownFile,
  formatCategoryLabel,
  formatHumanDate,
  formatInteractionLabel,
  formatWeightSummary,
  getTechIcon,
  getTechUrl,
  isRecentlyAdded,
} from "./format-helpers";

import { InfoQuickStart } from "./InfoQuickStart";

import "./specimen-info.css";

const WEIGHT_GUIDANCE: Record<string, string> = {
  light: "Light on first load",
  medium: "Moderate footprint; smooth on most devices",
  heavy: "Heavy 3D engine; lazy-load if below the fold",
};

export interface SpecimenInfoSheetProps {
  component: ComponentDetail;
  installTabs: readonly CodeTabOption[];
  tunedUsageSnippet: string;
  agentPrompt: string;
  markdownDocs: string;
}

/**
 * Editorial documentation sheet for every component.
 */
export function SpecimenInfoSheet({
  component,
  installTabs,
  tunedUsageSnippet,
  agentPrompt,
  markdownDocs,
}: SpecimenInfoSheetProps) {
  const [copiedMd, setCopiedMd] = useState(false);
  const [copiedAi, setCopiedAi] = useState(false);
  const [downloadedMd, setDownloadedMd] = useState(false);
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  const handleCopyMarkdown = () => {
    if (!markdownDocs || typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(markdownDocs)
      .then(() => {
        setCopiedMd(true);
        window.setTimeout(() => setCopiedMd(false), 2000);
      })
      .catch(() => setCopiedMd(false));
  };

  const handleCopyAi = () => {
    if (!agentPrompt || typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(agentPrompt)
      .then(() => {
        setCopiedAi(true);
        window.setTimeout(() => setCopiedAi(false), 2000);
      })
      .catch(() => setCopiedAi(false));
  };

  const handleDownloadMd = () => {
    if (!markdownDocs) return;
    downloadMarkdownFile(component.slug, markdownDocs);
    setDownloadedMd(true);
    window.setTimeout(() => setDownloadedMd(false), 2000);
  };

  const intro = (component.intro || "").trim();

  const peerEntries = Object.entries(component.peerDependencies ?? {});
  const dependencyNotes = component.dependencyNotes ?? {};
  const categoryLabel = formatCategoryLabel(component.category);
  const interactions = (component.interactions ?? []).filter(
    (item) => formatInteractionLabel(item).toLowerCase() !== categoryLabel.toLowerCase(),
  );
  const props = component.props ?? [];
  const tips = (component.goodToKnow ?? []).filter((item) => item.trim().length > 0);
  const weight = formatWeightSummary(component.bundleWeight);

  const goodFor = Array.isArray(component.goodFor) ? component.goodFor : [];
  const howItWorks = Array.isArray(component.howItWorks) ? component.howItWorks : [];

  const sortedUpdates = Array.isArray(component.updates)
    ? [...component.updates].sort((a, b) =>
        String(b.date || "").localeCompare(String(a.date || "")),
      )
    : [];
  const latestUpdateDate = sortedUpdates[0]?.date;

  const dateParts: string[] = [];
  if (component.added) dateParts.push(`Added ${formatHumanDate(component.added)}`);
  if (latestUpdateDate) dateParts.push(`Updated ${formatHumanDate(latestUpdateDate)}`);

  const showNewBadge = component.isNew || isRecentlyAdded(component.added);

  const weightTier = component.bundleWeight?.label ?? "light";
  const weightSizeNote = component.bundleWeight
    ? `~${component.bundleWeight.componentGzipKb} KB gzipped${
        component.bundleWeight.heavyPeers.length > 0
          ? ` + ${component.bundleWeight.heavyPeers.join(", ")}`
          : ""
      }`
    : "";

  const healthRows: { label: string; value: string; detail?: string }[] = [
    {
      label: "Download size",
      value: weight.level,
      detail: [weightSizeNote, WEIGHT_GUIDANCE[weightTier]].filter(Boolean).join(" · "),
    },
    {
      label: "Off-screen pause",
      value:
        component.performance?.pausesOffscreen === false
          ? "Runs while mounted"
          : "Pauses automatically",
      detail:
        component.performance?.pausesOffscreen === false
          ? undefined
          : "Stops rendering when scrolled away or on hidden tabs",
    },
    {
      label: "Reduced motion",
      value: component.accessibility?.reducedMotion || "Supported",
      detail: component.accessibility?.reducedMotion
        ? undefined
        : "Respects the visitor's system reduced-motion setting",
    },
  ];

  if (component.accessibility?.keyboard) {
    healthRows.push({ label: "Keyboard", value: component.accessibility.keyboard });
  }
  if (component.accessibility?.screenReader) {
    healthRows.push({ label: "Screen readers", value: component.accessibility.screenReader });
  }

  return (
    <article className="info-sheet">
      {/* 1. Editorial Hero (Tags <-> Dates, Title/Subtitle <-> Actions, Intro) */}
      <header className="info-header">
        <div className="info-header-top">
          <div className="info-pills">
            <TicketTag variant="subtle" shape="stub">
              {formatCategoryLabel(component.category)}
            </TicketTag>
            {interactions.map((interaction) => (
              <React.Fragment key={interaction}>
                <span className="info-pill-dots" aria-hidden="true" />
                <TicketTag variant="subtle" shape="stub">
                  {formatInteractionLabel(interaction)}
                </TicketTag>
              </React.Fragment>
            ))}
          </div>

          {dateParts.length > 0 && (
            <>
              <span className="info-leader" aria-hidden="true" />
              <p className="info-date-line">{dateParts.join(" · ")}</p>
            </>
          )}
        </div>

        <div className="info-header-main">
          <div className="info-title-group">
            <div className="info-title-row">
              <h1 className="info-title">{component.label}</h1>
              {showNewBadge && (
                <TicketTag
                  variant="accent"
                  shape="ticket"
                  size="md"
                  animated
                  className="info-title-badge"
                >
                  NEW
                </TicketTag>
              )}
            </div>
            {component.subtitle && <p className="info-subtitle">{component.subtitle}</p>}
          </div>

          <div className="info-md-actions">
            <button
              type="button"
              className={`info-md-btn is-primary is-sparkle ${copiedAi ? "is-copied" : ""}`}
              onClick={handleCopyAi}
              aria-label="Copy AI install prompt"
              title="Copy AI install prompt with current settings"
            >
              <span className="info-morph-slot" aria-hidden="true">
                <span className="info-morph-icon is-idle">
                  <AnimatedSparklesIcon size={14} />
                </span>
                <span className="info-morph-icon is-done">
                  <StrokeCheckIcon size={14} />
                </span>
              </span>
              <span className="ui-roll-slot">
                <span className="ui-roll-text is-idle">Copy for AI</span>
                <span className="ui-roll-text is-done" aria-hidden={!copiedAi}>
                  Copied
                </span>
              </span>
            </button>

            {markdownDocs && (
              <>
                <button
                  type="button"
                  className={`info-md-btn is-copy ${copiedMd ? "is-copied" : ""}`}
                  onClick={handleCopyMarkdown}
                  aria-label="Copy documentation as Markdown"
                  title={copiedMd ? "Copied Markdown" : "Copy documentation as Markdown"}
                >
                  <span className="info-morph-slot" aria-hidden="true">
                    <span className="info-morph-icon is-idle">
                      <AnimatedCopyIcon size={13.5} />
                    </span>
                    <span className="info-morph-icon is-done">
                      <StrokeCheckIcon size={14} />
                    </span>
                  </span>
                  <span className="ui-roll-slot">
                    <span className="ui-roll-text is-idle">Copy Markdown</span>
                    <span className="ui-roll-text is-done" aria-hidden={!copiedMd}>
                      Copied
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  className={`info-md-btn is-icon is-download ${downloadedMd ? "is-copied" : ""}`}
                  onClick={handleDownloadMd}
                  aria-label={`Download ${component.slug}.md`}
                  title={downloadedMd ? "Downloaded" : `Download ${component.slug}.md`}
                >
                  <span className="info-morph-slot" aria-hidden="true">
                    <span className="info-morph-icon is-idle">
                      <AnimatedFileDownIcon size={14.5} />
                    </span>
                    <span className="info-morph-icon is-done">
                      <StrokeCheckIcon size={14} />
                    </span>
                  </span>
                </button>
              </>
            )}
          </div>
        </div>

        {intro && <p className="info-intro">{intro}</p>}
      </header>

      {/* 3. Dependencies */}
      <section className="info-section" aria-label="Dependencies">
        <h2 className="info-heading">Dependencies</h2>
        {peerEntries.length > 0 ? (
          <ul className="info-spec-list">
            {peerEntries.map(([pkg, version]) => {
              const icon = getTechIcon(pkg);
              return (
                <li key={pkg} className="info-spec-row">
                  <a
                    href={getTechUrl(pkg)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="info-spec-link"
                  >
                    <div className="info-spec-head">
                      <span className="info-pkg-inline is-mono">
                        {icon && (
                          <>
                            <img
                              src={icon.darkSrc}
                              alt=""
                              width={16}
                              height={16}
                              className={`info-tech-icon ${icon.lightSrc ? "is-dark-only" : ""}`}
                              aria-hidden="true"
                            />
                            {icon.lightSrc && (
                              <img
                                src={icon.lightSrc}
                                alt=""
                                width={16}
                                height={16}
                                className="info-tech-icon is-light-only"
                                aria-hidden="true"
                              />
                            )}
                          </>
                        )}
                        <span>{pkg}</span>
                      </span>
                      <span className="info-leader" aria-hidden="true" />
                      <span className="info-spec-right">
                        <span className="info-spec-version">{version}</span>
                        <ArrowUpRight
                          size={13}
                          strokeWidth={1.8}
                          className="info-spec-arrow"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                    <p className={`info-spec-sub ${icon ? "has-icon-indent" : ""}`}>
                      {dependencyNotes[pkg] ?? "Installed automatically by the CLI command below."}
                    </p>
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="info-spec-list">
            <li className="info-spec-item">
              <a
                href={getTechUrl("react")}
                target="_blank"
                rel="noopener noreferrer"
                className="info-spec-link"
              >
                <div className="info-spec-head">
                  <span className="info-pkg-inline is-mono">
                    {(() => {
                      const reactIcon = getTechIcon("react");
                      return reactIcon ? (
                        <img
                          src={reactIcon.darkSrc}
                          alt=""
                          width={16}
                          height={16}
                          className="info-tech-icon"
                          aria-hidden="true"
                        />
                      ) : null;
                    })()}
                    <span>React</span>
                  </span>
                  <span className="info-leader" aria-hidden="true" />
                  <span className="info-spec-right">
                    <span className="info-spec-version">Built-in</span>
                    <ArrowUpRight
                      size={13}
                      strokeWidth={1.8}
                      className="info-spec-arrow"
                      aria-hidden="true"
                    />
                  </span>
                </div>
                <p className="info-spec-sub has-icon-indent">
                  Zero extra packages required. Runs on standard React and CSS.
                </p>
              </a>
            </li>
          </ul>
        )}
      </section>

      {/* 4. Install · 5. Use it · 6. Give it to your AI */}
      <InfoQuickStart
        component={component}
        installTabs={installTabs}
        tunedUsageSnippet={tunedUsageSnippet}
        agentPrompt={agentPrompt}
      />

      {/* 7. Good for */}
      {goodFor.length > 0 && (
        <section className="info-section" aria-label="Good for">
          <div className="info-fit-col">
            <h2 className="info-heading">Good for</h2>
            <ul className="info-list is-good-for">
              {goodFor.map((item) => (
                <li key={item} className="info-list-item">
                  <svg
                    className="info-good-for-icon"
                    width="13"
                    height="13"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 8.5L6.4 11.8L13.2 4.5"
                      stroke="currentColor"
                      strokeWidth="1.65"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 8. Settings (Props) */}
      {props.length > 0 && (
        <section className="info-section" aria-label="Settings">
          <h2 className="info-heading">Settings</h2>
          <div className="info-props-list">
            {props.map((prop) => (
              <div key={prop.key} className="info-prop-row">
                <div className="info-prop-meta">
                  <div className="info-prop-name-line">
                    <code className="info-prop-key">{prop.key}</code>
                    {prop.required && <TicketTag variant="accent">REQUIRED</TicketTag>}
                  </div>
                  {prop.defaultValue !== undefined && (
                    <span className="info-prop-default">Default: {prop.defaultValue}</span>
                  )}
                </div>

                <div className="info-prop-detail">
                  <p className="info-prop-desc">{prop.description || "No description yet."}</p>
                  <span className="info-prop-options">{prop.optionsLabel ?? prop.typeLabel}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 9. Good to know */}
      {tips.length > 0 && (
        <section className="info-section" aria-label="Good to know">
          <h2 className="info-heading">Good to know</h2>
          <div className="info-callout">
            <Info className="info-callout-icon" size={16} strokeWidth={1.7} aria-hidden="true" />
            <ul className="info-callout-list">
              {tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 10. Performance and accessibility (+ optional How it works tucked underneath) */}
      {healthRows.length > 0 && (
        <section className="info-section" aria-label="Performance and accessibility">
          <div className="info-section-intro">
            <h2 className="info-heading">Performance and accessibility</h2>
            <p className="info-lead">
              How much weight this adds to your page and how it handles hidden tabs and
              reduced-motion settings.
            </p>
          </div>
          <ul className="info-spec-list">
            {healthRows.map((row) => (
              <li key={row.label} className="info-spec-row">
                <div className="info-spec-head">
                  <span className="info-spec-label">{row.label}</span>
                  <span className="info-leader" aria-hidden="true" />
                  <span className="info-spec-value">{row.value}</span>
                </div>
                {row.detail && <p className="info-spec-sub">{row.detail}</p>}
              </li>
            ))}
          </ul>

          {howItWorks.length > 0 && (
            <div className="info-how-wrap">
              <button
                type="button"
                className={`info-ai-preview-toggle ${showHowItWorks ? "is-open" : ""}`}
                onClick={() => setShowHowItWorks((prev) => !prev)}
                aria-expanded={showHowItWorks}
              >
                <ChevronRight
                  className="info-ai-preview-chevron"
                  size={14}
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
                <span>{showHowItWorks ? "Hide how it works" : "How it works"}</span>
              </button>

              <div
                className={`info-prompt-drawer ${showHowItWorks ? "is-open" : ""}`}
                aria-hidden={!showHowItWorks}
              >
                <div className="info-prompt-drawer-inner">
                  <div className="info-prompt-drawer-pad">
                    <ul className="info-list">
                      {howItWorks.map((bullet) => (
                        <li key={bullet} className="info-list-item">
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 12. Release history (links directly to filtered /releases) */}
      <section className="info-section" aria-label="Release history">
        <div className="info-section-intro">
          <h2 className="info-heading">Changelog</h2>
          <p className="info-lead">
            {latestUpdateDate
              ? `Last updated ${formatHumanDate(latestUpdateDate)}. Browse every update, fix, and improvement for ${component.label} on the Releases page.`
              : `Track updates, fixes, and improvements for ${component.label} on the Releases page.`}
          </p>
        </div>

        <div className="info-release-action">
          <ActionButton
            label={`View ${component.label} releases`}
            href={`/releases?q=${encodeURIComponent(component.label)}`}
            arrow="up-right"
            variant="matte"
            size="sm"
          />
        </div>
      </section>

      {/* License */}
      <section className="info-section" aria-label="License">
        <div className="info-section-intro">
          <h2 className="info-heading">License</h2>
          <p className="info-lead">
            Free for personal and commercial projects under the Apache 2.0 license. Customize it to
            fit your product; just do not repackage or resell the library as-is.
          </p>
        </div>

        <div className="info-links-row">
          <a
            href={`${GITHUB_REPO_URL}/blob/main/LICENSE`}
            target="_blank"
            rel="noopener noreferrer"
            className="info-inline-link"
          >
            <span>Apache 2.0 License</span>
            <ArrowUpRight size={13} strokeWidth={1.8} aria-hidden="true" />
          </a>

          <a
            href={`${GITHUB_REPO_URL}/issues/new?title=${encodeURIComponent(`Feedback: ${component.label}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="info-inline-link"
          >
            <span>Send feedback</span>
            <ArrowUpRight size={13} strokeWidth={1.8} aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Colophon — Inspired from */}
      <section className="info-section info-colophon" aria-label="Inspired from">
        <h2 className="info-heading">Inspired from</h2>

        {component.credit && (
          <div className="info-inspired-list">
            <div className="info-inspired-row">
              {component.credit.url ? (
                <a
                  href={component.credit.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="info-inspired-source"
                >
                  <span className="info-inspired-name">{component.credit.name}</span>
                  <span className="info-metric-leader" aria-hidden="true" />
                  <span className="info-inspired-domain">
                    <span>
                      {component.credit.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                    </span>
                    <ArrowUpRight size={13} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                </a>
              ) : (
                <div className="info-inspired-source">
                  <span className="info-inspired-name">{component.credit.name}</span>
                </div>
              )}
              {component.credit.note && (
                <p className="info-inspired-note">{component.credit.note}</p>
              )}
            </div>
          </div>
        )}

        <p className="info-colophon-copy">
          Every component here is rebuilt from scratch after studying standout motion work across
          the web, with clean controls so you can ship it directly. Original ideas belong to the
          studios and engineers who pioneered them. If a credit is missing, reach out and it goes up
          right away.
        </p>
      </section>

      {/* Closing — Stay in the loop */}
      <footer className="info-section info-updates-section" aria-label="Updates and feedback">
        <div className="info-section-intro">
          <h2 className="info-heading">Stay in the loop</h2>
          <p className="info-lead">
            A quiet note when new components land. No noise, unsubscribe anytime.
          </p>
        </div>

        <div className="info-updates-wrap">
          <ReleaseUpdatesForm
            variant="inline"
            showConsent={false}
            confirmedMessage="You are on the list. Only new drops, nothing else."
          />
        </div>

        <p className="info-caption">
          Spotted an issue or want to suggest an improvement?{" "}
          <a
            href={`${GITHUB_REPO_URL}/issues/new?title=${encodeURIComponent(`Feedback: ${component.label}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="info-colophon-link"
          >
            <span>Send feedback</span>
            <ArrowUpRight size={12} strokeWidth={1.8} aria-hidden="true" />
          </a>
        </p>
      </footer>
    </article>
  );
}
