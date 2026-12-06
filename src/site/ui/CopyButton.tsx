"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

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
        timerRef.current = window.setTimeout(() => setCopied(false), 1600);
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
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5" strokeWidth={1.9} />
          <span>{copiedLabel}</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
