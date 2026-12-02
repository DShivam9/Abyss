"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { GlidingHoverPill, useGlidingHoverPill } from "@/site/ui/GlidingHoverPill";

export interface CodeTabOption {
  id: string;
  label: string;
  code: string;
}

interface DocsCodeBlockProps {
  filename?: string;
  code?: string;
  tabs?: CodeTabOption[];
}

export function DocsCodeBlock({ filename, code, tabs }: DocsCodeBlockProps) {
  const [activeTabId, setActiveTabId] = useState(tabs?.[0]?.id ?? "");
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number>(0);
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

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const activeCode = tabs
    ? (tabs.find((tab) => tab.id === activeTabId)?.code ?? tabs[0]?.code ?? "")
    : (code ?? "");

  const returnHome = () => {
    const el = tabRefs.current[activeTabId];
    if (el) moveToElement(el);
  };

  const handleCopy = async () => {
    if (!activeCode) return;
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="docs-code-block">
      <div className="docs-code-bar">
        {tabs && tabs.length > 0 ? (
          <div
            ref={containerRef}
            className="docs-code-tabs"
            role="tablist"
            aria-label="Package manager"
            onMouseLeave={returnHome}
          >
            <GlidingHoverPill {...pillProps} className="docs-glide-pill" />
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
                  onClick={() => setActiveTabId(tab.id)}
                  onMouseEnter={(e) => moveToElement(e.currentTarget)}
                  className={`docs-code-tab ${isActive ? "is-active" : ""}`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        ) : (
          <span className="docs-code-filename">{filename ?? "Snippet"}</span>
        )}

        <button
          type="button"
          onClick={handleCopy}
          className={`docs-copy-btn ${copied ? "is-copied" : ""}`}
          aria-label={copied ? "Copied to clipboard" : "Copy code"}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <pre className="docs-code-pre">
        <code>{activeCode}</code>
      </pre>
    </div>
  );
}
