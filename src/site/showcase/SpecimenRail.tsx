"use client";

import React from "react";
import { ArrowUpRight, Code2, FileText, SlidersHorizontal } from "lucide-react";

export type StudioPanelMode = "info" | "code" | null;

interface SpecimenRailProps {
  currentSlug: string;
  activePanel: StudioPanelMode;
  controlsOpen: boolean;
  hasControls: boolean;
  onTogglePanel: (panel: Exclude<StudioPanelMode, null>) => void;
  onToggleControls: () => void;
}

export function SpecimenRail({
  currentSlug,
  activePanel,
  controlsOpen,
  hasControls,
  onTogglePanel,
  onToggleControls,
}: SpecimenRailProps) {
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
        <FileText size={15} strokeWidth={1.85} aria-hidden="true" />
      </button>

      <button
        type="button"
        className={`studio-dock-icon-btn ${activePanel === "code" ? "is-active" : ""}`}
        onClick={() => onTogglePanel("code")}
        aria-pressed={activePanel === "code"}
        aria-label="Install and source code"
        title="Code & Install (C)"
      >
        <Code2 size={15} strokeWidth={1.85} aria-hidden="true" />
      </button>

      {hasControls && (
        <button
          type="button"
          className={`studio-dock-icon-btn ${controlsOpen ? "is-active" : ""}`}
          onClick={onToggleControls}
          aria-pressed={controlsOpen}
          aria-label="Live parameters"
          title="Parameters (P)"
        >
          <SlidersHorizontal size={15} strokeWidth={1.85} aria-hidden="true" />
        </button>
      )}

      <span className="studio-dock-sep" aria-hidden="true" />

      <button
        type="button"
        className="studio-dock-icon-btn"
        onClick={handleOpenIsolated}
        aria-label="Open isolated fullscreen preview"
        title="Open isolated preview"
      >
        <ArrowUpRight size={15} strokeWidth={1.85} aria-hidden="true" />
      </button>
    </nav>
  );
}
