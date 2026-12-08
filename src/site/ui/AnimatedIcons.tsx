"use client";

import React from "react";

import "./animated-icons.css";

interface IconProps {
  size?: number;
}

/**
 * Two-sheet copy icon: front and back sheets peel apart slightly on button hover.
 */
export function AnimatedCopyIcon({ size = 14 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ui-anim-icon ui-anim-copy"
    >
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" className="ui-copy-back" />
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" className="ui-copy-front" />
    </svg>
  );
}

/**
 * Multi-part sparkles icon: main 4-point star rotates gently while accent stars twinkle on hover.
 */
export function AnimatedSparklesIcon({ size = 14 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ui-anim-icon ui-anim-sparkles"
    >
      <path
        d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"
        className="ui-sparkle-main"
      />
      <path d="M20 3v4M22 5h-4" className="ui-sparkle-top" />
      <path d="M4 17v2M5 18H3" className="ui-sparkle-bottom" />
    </svg>
  );
}

/**
 * Anchored-tray download icon: tray stays planted while only the arrow glides down on hover.
 */
export function AnimatedDownloadIcon({ size = 14 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ui-anim-icon ui-anim-download"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" className="ui-dl-tray" />
      <g className="ui-dl-arrow">
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" x2="12" y1="15" y2="3" />
      </g>
    </svg>
  );
}

/**
 * Scroll icon: parchment sheet stays anchored while bottom rolled lip unrolls gently on hover.
 */
export function AnimatedScrollIcon({ size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ui-anim-icon ui-anim-scroll"
    >
      <path d="M19 17V5a2 2 0 0 0-2-2H4" />
      <path
        d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"
        className="ui-scroll-lip"
      />
    </svg>
  );
}

/**
 * Braces icon: left and right curly braces open outward on hover and pinch subtly on click.
 */
export function AnimatedBracesIcon({ size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ui-anim-icon ui-anim-braces"
    >
      <path
        d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1"
        className="ui-brace-left"
      />
      <path
        d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"
        className="ui-brace-right"
      />
    </svg>
  );
}

/**
 * Dual-slider Settings2 icon: tracks stay planted while knobs slide in opposite directions on hover.
 */
export function AnimatedSettingsIcon({ size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ui-anim-icon ui-anim-settings"
    >
      <path d="M14 17H5" />
      <path d="M19 7h-9" />
      <circle cx="17" cy="17" r="3" className="ui-knob-bottom" />
      <circle cx="7" cy="7" r="3" className="ui-knob-top" />
    </svg>
  );
}

/**
 * External preview icon: square frame stays planted while diagonal arrow shoots up-right on hover.
 */
export function AnimatedExternalPreviewIcon({ size = 15.5 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ui-anim-icon ui-anim-external"
    >
      <path d="M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6" />
      <g className="ui-ext-arrow">
        <path d="m21 3-9 9" />
        <path d="M15 3h6v6" />
      </g>
    </svg>
  );
}

/**
 * Single-file download icon (FileDown): document stays planted while inner arrow dips on hover/click.
 */
export function AnimatedFileDownIcon({ size = 14.5 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ui-anim-icon ui-anim-filedown"
    >
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <g className="ui-file-arrow">
        <path d="M12 18v-6" />
        <path d="m9 15 3 3 3-3" />
      </g>
    </svg>
  );
}

/**
 * Folder ZIP download icon (FolderDown): folder stays planted while inner arrow dips inside on hover/click.
 */
export function AnimatedFolderDownIcon({ size = 14.5 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ui-anim-icon ui-anim-folderdown"
    >
      <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
      <g className="ui-folder-arrow">
        <path d="M12 10v6" />
        <path d="m15 13-3 3-3-3" />
      </g>
    </svg>
  );
}

/**
 * Stroke-drawn checkmark SVG (`pathLength={1}`) animated via `stroke-dashoffset`.
 */
export function StrokeCheckIcon({ size = 14 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="ui-stroke-check"
    >
      <path
        d="M3.25 8.5L6.5 11.75L12.75 4.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        className="ui-stroke-check-path"
      />
    </svg>
  );
}

/**
 * Command (⌘) keycap icon: crisp 90deg quarter-turn on hover, tactile press-tuck on click.
 */
export function AnimatedCommandIcon({ size = 15.5 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ui-anim-icon ui-anim-command"
    >
      <path
        d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3"
        className="ui-cmd-glyph"
      />
    </svg>
  );
}

/**
 * Animated sidebar drawer icon: frame stays planted; inner divider glides on hover
 * and a crisp ‹ glides smoothly in when open (zero hard icon swap).
 */
export function AnimatedSidebarIcon({
  size = 16,
  isOpen = false,
}: IconProps & { isOpen?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`ui-anim-icon ui-anim-sidebar ${isOpen ? "is-open" : ""}`}
    >
      <rect width="18" height="18" x="3" y="3" rx="2.5" />
      <path d="M9 3v18" className="ui-sidebar-divider" />
      <path d="m16 15-3-3 3-3" className="ui-sidebar-chevron" />
    </svg>
  );
}
