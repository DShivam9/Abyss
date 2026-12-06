"use client";

import React, { useLayoutEffect, useRef, useState } from "react";

import { CopyButton } from "./CopyButton";
import { GlidingHoverPill, useGlidingHoverPill } from "./GlidingHoverPill";

import "./code-block.css";

export interface CodeTabOption {
  id: string;
  label: string;
  code: string;
}

interface CodeBlockProps {
  filename?: string;
  code?: string;
  tabs?: readonly CodeTabOption[];
  variant?: "default" | "compact";
  note?: string;
  tabIndex?: number;
  className?: string;
}

export function CodeBlock({
  filename,
  code,
  tabs,
  variant = "default",
  note,
  tabIndex,
  className = "",
}: CodeBlockProps) {
  const [activeTabId, setActiveTabId] = useState(tabs?.[0]?.id ?? "");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const { containerRef, moveToElement, pillProps } = useGlidingHoverPill({ axis: "x" });

  useLayoutEffect(() => {
    if (!tabs || tabs.length === 0) return;
    const sync = () => {
      const el = tabRefs.current[activeTabId];
      if (el) moveToElement(el);
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [activeTabId, tabs, moveToElement]);

  const activeCode = tabs
    ? (tabs.find((tab) => tab.id === activeTabId)?.code ?? tabs[0]?.code ?? "")
    : (code ?? "");

  const returnHome = () => {
    const el = tabRefs.current[activeTabId];
    if (el) moveToElement(el);
  };

  return (
    <div
      className={`ui-code-block ${variant === "compact" ? "is-compact" : ""} ${className}`.trim()}
    >
      <div className="ui-code-bar">
        {tabs && tabs.length > 0 ? (
          <div
            ref={containerRef}
            className="ui-code-tabs"
            role="tablist"
            aria-label="Package manager"
            onMouseLeave={returnHome}
          >
            <GlidingHoverPill {...pillProps} className="ui-code-glide-pill" />
            {tabs.map((tab) => {
              const isActive = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={tabIndex}
                  onClick={() => setActiveTabId(tab.id)}
                  onMouseEnter={(e) => moveToElement(e.currentTarget)}
                  className={`ui-code-tab ${isActive ? "is-active" : ""}`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        ) : (
          <span className="ui-code-filename">{filename ?? "Snippet"}</span>
        )}

        <CopyButton text={activeCode} tabIndex={tabIndex} ariaLabel="Copy code" />
      </div>

      {variant === "compact" ? (
        <div className="ui-code-strip">
          <code className="ui-code-strip-code">{activeCode}</code>
        </div>
      ) : (
        <pre className="ui-code-pre">
          <code>{activeCode}</code>
        </pre>
      )}

      {note && <p className="ui-code-note">{note}</p>}
    </div>
  );
}
