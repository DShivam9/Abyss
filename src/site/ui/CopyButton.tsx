"use client";

import React, { useEffect, useRef, useState } from "react";

import { AnimatedCopyIcon, StrokeCheckIcon } from "./AnimatedIcons";

import "./copy-button.css";

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  ariaLabel?: string;
  tabIndex?: number;
  className?: string;
}

export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  ariaLabel,
  tabIndex,
  className = "",
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setCopied(false);
  }, [text]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = () => {
    if (!text || typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
        }
        timerRef.current = window.setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => setCopied(false));
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!text}
      tabIndex={tabIndex}
      className={`ui-copy-btn ${copied ? "is-copied" : ""} ${className}`.trim()}
      aria-label={copied ? "Copied to clipboard" : (ariaLabel ?? "Copy to clipboard")}
    >
      <span className="ui-copy-icon-slot" aria-hidden="true">
        <span className="ui-copy-icon is-idle">
          <AnimatedCopyIcon size={14} />
        </span>
        <span className="ui-copy-icon is-done">
          <StrokeCheckIcon size={14} />
        </span>
      </span>

      <span className="ui-roll-slot">
        <span className="ui-roll-text is-idle">{label}</span>
        <span className="ui-roll-text is-done" aria-hidden={!copied}>
          {copiedLabel}
        </span>
      </span>
    </button>
  );
}
