"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";

import { buildMinimalUsageSnippet } from "@/lib/agent-prompt";
import type { ComponentDetail } from "@/lib/registry/types";
import { AnimatedCopyIcon, StrokeCheckIcon } from "@/site/ui/AnimatedIcons";
import { CodeBlock, type CodeTabOption } from "@/site/ui/CodeBlock";
import { CopyButton } from "@/site/ui/CopyButton";
import { GlidingHoverPill, useGlidingHoverPill } from "@/site/ui/GlidingHoverPill";

type AgentToolId = "cursor" | "claude" | "antigravity" | "codex";

interface AgentToolConfig {
  id: AgentToolId;
  name: string;
  shortName: string;
  darkSrc: string;
  lightSrc?: string;
  buttonIconSrc: string;
  buttonIconLightSrc?: string;
}

const AGENT_TOOLS: readonly AgentToolConfig[] = [
  {
    id: "cursor",
    name: "Cursor",
    shortName: "Cursor",
    darkSrc: "/icons/agents/cursor-dark.svg",
    lightSrc: "/icons/agents/cursor-light.svg",
    buttonIconSrc: "/icons/agents/cursor-light.svg",
    buttonIconLightSrc: "/icons/agents/cursor-dark.svg",
  },
  {
    id: "claude",
    name: "Claude Code",
    shortName: "Claude",
    darkSrc: "/icons/agents/claude.svg",
    buttonIconSrc: "/icons/agents/claude.svg",
  },
  {
    id: "antigravity",
    name: "Antigravity",
    shortName: "Antigravity",
    darkSrc: "/icons/agents/antigravity.svg",
    buttonIconSrc: "/icons/agents/antigravity.svg",
  },
  {
    id: "codex",
    name: "Codex",
    shortName: "Codex",
    darkSrc: "/icons/agents/codex-dark.svg?v=2",
    lightSrc: "/icons/agents/codex-light.svg?v=2",
    buttonIconSrc: "/icons/agents/codex-dark.svg?v=2",
  },
];

interface InfoQuickStartProps {
  component: ComponentDetail;
  installTabs: readonly CodeTabOption[];
  tunedUsageSnippet: string;
  agentPrompt: string;
}

export function InfoQuickStart({
  component,
  installTabs,
  tunedUsageSnippet,
  agentPrompt,
}: InfoQuickStartProps) {
  const [selectedToolId, setSelectedToolId] = useState<AgentToolId | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);

  const copyTimerRef = useRef<number | null>(null);
  const toolButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const { containerRef, moveToElement, hide, pillProps } = useGlidingHoverPill<HTMLDivElement>({
    axis: "x",
  });

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Keep gliding pill synced to selected tool (or hidden when default)
  useLayoutEffect(() => {
    const sync = () => {
      if (selectedToolId) {
        const el = toolButtonRefs.current[selectedToolId];
        if (el) moveToElement(el);
      } else {
        hide();
      }
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [selectedToolId, moveToElement, hide]);

  const activeTool = selectedToolId
    ? (AGENT_TOOLS.find((tool) => tool.id === selectedToolId) ?? null)
    : null;

  const peerEntries = Object.entries(component.peerDependencies ?? {});
  const minimalUsage = useMemo(() => buildMinimalUsageSnippet(component), [component]);

  const installLead =
    peerEntries.length > 0
      ? "Adds the component files to your project and installs required packages in one command."
      : "Adds the component files directly into your project in one command.";

  const sizingNote =
    component.sizing === "fullscreen"
      ? "Put it inside a box with a real height (like 100vh), or it will not show."
      : component.sizing === "contained" || component.sizing === "any"
        ? "Put it inside a box that has a height, or it will not show."
        : undefined;

  const returnPillHome = () => {
    if (selectedToolId) {
      const el = toolButtonRefs.current[selectedToolId];
      if (el) moveToElement(el);
    } else {
      hide();
    }
  };

  const handleCopyPrompt = () => {
    if (!agentPrompt || typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(agentPrompt)
      .then(() => {
        setCopiedPrompt(true);
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => setCopiedPrompt(false), 2000);
      })
      .catch(() => setCopiedPrompt(false));
  };

  const promptTargetLabel = activeTool ? activeTool.shortName : "AI";

  return (
    <>
      <section className="info-section" aria-label="Install">
        <div className="info-section-intro">
          <h2 className="info-heading">Install</h2>
          <p className="info-lead">{installLead}</p>
        </div>

        <CodeBlock tabs={installTabs} variant="compact" />
      </section>

      <section className="info-section" aria-label="Use it">
        <div className="info-section-intro">
          <div className="info-section-bar">
            <h2 className="info-heading">Use it</h2>
            <CopyButton
              text={tunedUsageSnippet}
              label="Copy tuned code"
              copiedLabel="Copied"
              ariaLabel="Copy JSX with current playground settings"
              className="info-secondary-copy"
            />
          </div>
          <p className="info-lead">
            Drop it into a sized box, or use the button above to copy your live playground settings.
          </p>
        </div>

        <CodeBlock filename={`${component.slug}.tsx`} code={minimalUsage} />

        {sizingNote && <p className="info-caption">{sizingNote}</p>}
      </section>

      <section className="info-section" aria-label="Give it to your AI">
        <div className="info-section-intro">
          <div className="info-section-bar">
            <h2 className="info-heading">Give it to your AI</h2>

            <button
              type="button"
              onClick={handleCopyPrompt}
              className={`info-ai-brand-btn ${activeTool ? `is-${activeTool.id}` : "is-default"} ${copiedPrompt ? "is-copied" : ""}`}
              aria-label={`Copy prompt for ${promptTargetLabel}`}
            >
              <span key={activeTool?.id ?? "default"} className="info-ai-brand-btn-content">
                <span className="info-morph-slot is-md" aria-hidden="true">
                  <span className="info-morph-icon is-idle">
                    {activeTool ? (
                      <>
                        <img
                          src={activeTool.buttonIconSrc}
                          alt=""
                          width={15}
                          height={15}
                          className={`info-brand-btn-icon ${activeTool.buttonIconLightSrc ? "is-dark-only" : ""}`}
                        />
                        {activeTool.buttonIconLightSrc && (
                          <img
                            src={activeTool.buttonIconLightSrc}
                            alt=""
                            width={15}
                            height={15}
                            className="info-brand-btn-icon is-light-only"
                          />
                        )}
                      </>
                    ) : (
                      <AnimatedCopyIcon size={14} />
                    )}
                  </span>
                  <span className="info-morph-icon is-done">
                    <StrokeCheckIcon size={15} />
                  </span>
                </span>
                <span className="ui-roll-slot">
                  <span className="ui-roll-text is-idle">
                    {`Copy prompt for ${promptTargetLabel}`}
                  </span>
                  <span className="ui-roll-text is-done" aria-hidden={!copiedPrompt}>
                    {`Copied for ${promptTargetLabel}`}
                  </span>
                </span>
              </span>
            </button>
          </div>

          <p className="info-lead">
            Pick your coding agent and copy the setup prompt. It installs the component, sizes the
            container, keeps your tuned settings, and wires your content.
          </p>
        </div>

        <div className="info-ai-controls">
          <div
            ref={containerRef}
            className="info-ai-strip"
            role="radiogroup"
            aria-label="Select AI coding tool"
            onMouseLeave={returnPillHome}
          >
            <GlidingHoverPill {...pillProps} className="info-ai-glide-pill" />

            {AGENT_TOOLS.map((tool) => {
              const isSelected = tool.id === selectedToolId;
              return (
                <button
                  key={tool.id}
                  ref={(el) => {
                    toolButtonRefs.current[tool.id] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`info-ai-tool-btn ${isSelected ? "is-selected" : ""}`}
                  onMouseEnter={(e) => moveToElement(e.currentTarget)}
                  onFocus={(e) => moveToElement(e.currentTarget)}
                  onClick={() => {
                    setSelectedToolId((prev) => (prev === tool.id ? null : tool.id));
                    setCopiedPrompt(false);
                  }}
                >
                  <img
                    src={tool.darkSrc}
                    alt=""
                    width={17}
                    height={17}
                    className={`info-tech-icon ${tool.lightSrc ? "is-dark-only" : ""}`}
                    aria-hidden="true"
                  />
                  {tool.lightSrc && (
                    <img
                      src={tool.lightSrc}
                      alt=""
                      width={17}
                      height={17}
                      className="info-tech-icon is-light-only"
                      aria-hidden="true"
                    />
                  )}
                  <span>{tool.name}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className={`info-ai-preview-toggle ${showPromptPreview ? "is-open" : ""}`}
            onClick={() => setShowPromptPreview((prev) => !prev)}
            aria-expanded={showPromptPreview}
          >
            <ChevronRight
              className="info-ai-preview-chevron"
              size={14}
              strokeWidth={1.85}
              aria-hidden="true"
            />
            <span>{showPromptPreview ? "Hide prompt" : "Preview prompt"}</span>
          </button>

          <div
            className={`info-prompt-drawer ${showPromptPreview ? "is-open" : ""}`}
            aria-hidden={!showPromptPreview}
          >
            <div className="info-prompt-drawer-inner">
              <div className="info-prompt-drawer-pad">
                <pre className="info-prompt-preview">
                  <code>{agentPrompt}</code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
