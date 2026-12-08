"use client";

import React from "react";
import Link from "next/link";

import "./ticket-tag.css";

export type TicketTagVariant = "accent" | "subtle" | "danger";
export type TicketTagShape = "ticket" | "stub";
export type TicketTagSize = "sm" | "md";

interface TicketTagProps {
  children: React.ReactNode;
  variant?: TicketTagVariant;
  shape?: TicketTagShape;
  size?: TicketTagSize;
  animated?: boolean;
  href?: string;
  className?: string;
}

/**
 * Reusable gallery ticket tag: full perforated stub ("ticket") or quieter micro-notched sibling ("stub").
 */
export function TicketTag({
  children,
  variant = "accent",
  shape = "ticket",
  size = "sm",
  animated = false,
  href,
  className = "",
}: TicketTagProps) {
  const shapeClass = shape === "stub" ? "is-stub" : "";
  const sizeClass = size === "md" ? "is-md" : "";
  const animClass = animated ? "is-animated" : "";
  const classes =
    `ui-ticket-tag is-${variant} ${shapeClass} ${sizeClass} ${animClass} ${className}`.trim();

  if (href) {
    return (
      <Link href={href} className={`${classes} is-link`}>
        {children}
      </Link>
    );
  }

  return <span className={classes}>{children}</span>;
}
