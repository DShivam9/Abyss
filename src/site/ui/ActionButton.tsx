"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";

import { ArcHoverText, type ArcHoverTextProps } from "./ArcHoverLink";
import { DiagonalArrow } from "./DiagonalArrow";

import "./action-button.css";

interface ActionButtonProps {
  label?: string;
  arc?: ArcHoverTextProps;
  count?: number;
  href?: string;
  external?: boolean;
  onClick?: (e?: React.MouseEvent<HTMLElement>) => void;
  arrow?: "left" | "right" | "up-right";
  variant?: "matte" | "solid";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  tabIndex?: number;
  className?: string;
}

export function ActionButton({
  label,
  arc,
  count,
  href,
  external = false,
  onClick,
  arrow = "right",
  variant = "matte",
  size = "sm",
  fullWidth = false,
  tabIndex,
  className = "",
}: ActionButtonProps) {
  const isArc = Boolean(arc);

  const classes = [
    "ui-action-btn",
    isArc
      ? "is-arc"
      : arrow === "left"
        ? "is-dir-left"
        : arrow === "up-right"
          ? "is-dir-up-right"
          : "is-dir-right",
    variant === "solid" ? "is-solid" : "",
    size === "md" ? "is-md" : size === "lg" ? "is-lg" : "",
    fullWidth ? "is-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  let inner: React.ReactNode;

  if (isArc && arc) {
    inner = (
      <>
        <span className="ui-action-arc-left">
          <ArcHoverText {...arc} />
          {count !== undefined && <span className="ui-action-count">{count}</span>}
        </span>
        <DiagonalArrow mode="swap" size={14} />
      </>
    );
  } else {
    const Icon = arrow === "left" ? ArrowLeft : arrow === "up-right" ? ArrowUpRight : ArrowRight;
    inner =
      arrow === "left" ? (
        <span className="ui-action-inner">
          <Icon
            aria-hidden="true"
            className="ui-action-arrow-rest-left w-3.5 h-3.5 shrink-0"
            strokeWidth={1.8}
          />
          <span className="ui-action-label">{label}</span>
          <Icon
            aria-hidden="true"
            className="ui-action-arrow-enter-right w-3.5 h-3.5 shrink-0"
            strokeWidth={1.8}
          />
        </span>
      ) : (
        <span className="ui-action-inner">
          <Icon
            aria-hidden="true"
            className="ui-action-arrow-left w-3.5 h-3.5 shrink-0"
            strokeWidth={1.8}
          />
          <span className="ui-action-label">{label}</span>
          <Icon
            aria-hidden="true"
            className="ui-action-arrow-right w-3.5 h-3.5 shrink-0"
            strokeWidth={1.8}
          />
        </span>
      );
  }

  if (href && external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
        tabIndex={tabIndex}
        onClick={onClick}
      >
        {inner}
      </a>
    );
  }

  if (href) {
    return (
      <Link href={href} className={classes} tabIndex={tabIndex} onClick={onClick}>
        {inner}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={classes} tabIndex={tabIndex}>
      {inner}
    </button>
  );
}
