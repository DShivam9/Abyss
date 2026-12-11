"use client";

import React from "react";

import {
  AnimatedBracesIcon,
  AnimatedCommandIcon,
  AnimatedExternalPreviewIcon,
  AnimatedScrollIcon,
} from "@/site/ui/AnimatedIcons";

export type StudioPanelMode = "info" | "code" | null;

interface SpecimenRailProps {
  currentSlug: string;
  activePanel: StudioPanelMode;
  onTogglePanel: (panel: Exclude<StudioPanelMode, null>) => void;
}

export function SpecimenRail({ currentSlug, activePanel, onTogglePanel }: SpecimenRailProps) {
  const handleOpenCommand = () => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "k",
        metaKey: true,
        ctrlKey: true,
        bubbles: true,
      }),
    );
  };

  const handleOpenIsolated = () => {
    if (currentSlug) {
      window.open(`/preview/${encodeURIComponent(currentSlug)}`, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <nav className="studio-top-right-dock" aria-label="Component stage controls">
      <button
        type="button"
        className={`studio-dock-icon-btn ${activePanel === "info" ? "is-active" : ""}`}
        onClick={() => onTogglePanel("info")}
        aria-pressed={activePanel === "info"}
        aria-label="Component overview"
        title="Overview (I)"
      >
        <AnimatedScrollIcon size={16} />
      </button>

      <button
        type="button"
        className={`studio-dock-icon-btn ${activePanel === "code" ? "is-active" : ""}`}
        onClick={() => onTogglePanel("code")}
        aria-pressed={activePanel === "code"}
        aria-label="Install and source code"
        title="Code & Install (C)"
      >
        <AnimatedBracesIcon size={16} />
      </button>

      <button
        type="button"
        className="studio-dock-icon-btn"
        onClick={handleOpenCommand}
        aria-label="Open command menu"
        title="Command menu (⌘K)"
      >
        <AnimatedCommandIcon size={15.5} />
      </button>

      <button
        type="button"
        className="studio-dock-icon-btn"
        onClick={handleOpenIsolated}
        aria-label="Open isolated fullscreen preview"
        title="Open isolated preview"
      >
        <AnimatedExternalPreviewIcon size={15.5} />
      </button>
    </nav>
  );
}
