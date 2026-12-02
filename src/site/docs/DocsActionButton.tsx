"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";

interface DocsActionButtonProps {
  label: string;
  href?: string;
  external?: boolean;
  onClick?: () => void;
  arrow?: "left" | "right" | "up-right";
  variant?: "matte" | "solid";
  size?: "sm" | "md";
  fullWidth?: boolean;
}

export function DocsActionButton({
  label,
  href,
  external = false,
  onClick,
  arrow = "right",
  variant = "matte",
  size = "sm",
  fullWidth = false,
}: DocsActionButtonProps) {
  const Icon =
    arrow === "left" ? ArrowLeft : arrow === "up-right" ? ArrowUpRight : ArrowRight;
  const isLeft = arrow === "left";

  const dirClass =
    arrow === "left"
      ? "is-dir-left"
      : arrow === "up-right"
        ? "is-dir-up-right"
        : "is-dir-right";

  const classes = [
    "docs-action-btn",
    dirClass,
    variant === "solid" ? "is-solid" : "",
    size === "md" ? "is-md" : "",
    fullWidth ? "is-full" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const inner = isLeft ? (
    <span className="docs-action-inner">
      <Icon
        aria-hidden="true"
        className="docs-action-arrow-rest-left w-3.5 h-3.5 shrink-0"
        strokeWidth={1.8}
      />
      <span className="docs-action-label">{label}</span>
      <Icon
        aria-hidden="true"
        className="docs-action-arrow-enter-right w-3.5 h-3.5 shrink-0"
        strokeWidth={1.8}
      />
    </span>
  ) : (
    <span className="docs-action-inner">
      <Icon
        aria-hidden="true"
        className="docs-action-arrow-left w-3.5 h-3.5 shrink-0"
        strokeWidth={1.8}
      />
      <span className="docs-action-label">{label}</span>
      <Icon
        aria-hidden="true"
        className="docs-action-arrow-right w-3.5 h-3.5 shrink-0"
        strokeWidth={1.8}
      />
    </span>
  );

  if (href && external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {inner}
      </a>
    );
  }

  if (href) {
    return (
      <Link href={href} className={classes}>
        {inner}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={classes}>
      {inner}
    </button>
  );
}
