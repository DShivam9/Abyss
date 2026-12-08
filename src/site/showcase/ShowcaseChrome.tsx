"use client";

import React, { useEffect, useState } from "react";

import type { ComponentDetail, ControlConfig } from "@/lib/registry/types";
import { DockNavbar } from "@/site/layout/navbar/DockNavbar";
import { AnimatedSettingsIcon, AnimatedSidebarIcon } from "@/site/ui/AnimatedIcons";

import { RulerDrawer } from "./RulerDrawer";
import { SpecimenRail, type StudioPanelMode } from "./SpecimenRail";
import { StudioInspector } from "./StudioInspector";
import { StudioParametersPopover } from "./StudioParametersPopover";

function isLightHexColor(hex?: string): boolean {
  if (!hex || !hex.startsWith("#")) return false;
  const clean = hex.slice(1);
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (full.length !== 6) return false;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.52;
}

interface ShowcaseChromeProps {
  component: ComponentDetail;
  children: React.ReactNode;
  controls?: readonly ControlConfig[];
  controlValues?: Record<string, number | boolean | string>;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  onResetControls?: () => void;
  bgColor?: string;
}

export function ShowcaseChrome({
  component,
  children,
  controls = [],
  controlValues = {},
  onControlChange,
  onResetControls,
  bgColor,
}: ShowcaseChromeProps) {
  const [navOpen, setNavOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<StudioPanelMode>(null);
  const [renderedPanel, setRenderedPanel] = useState<Exclude<StudioPanelMode, null>>("info");
  const [controlsOpen, setControlsOpen] = useState(false);

  const hasControls = controls.length > 0;
  const isSplit = activePanel !== null;
  const isLightStage = isLightHexColor(bgColor || component.bgColor);

  const handleStageTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    // Single quiet resize notification once 320ms width glide settles
    if (e.target === e.currentTarget && e.propertyName === "width") {
      window.dispatchEvent(new Event("resize"));
    }
  };

  const handleTogglePanel = (panel: Exclude<StudioPanelMode, null>) => {
    if (navOpen) setNavOpen(false);
    if (panel === "code") {
      if (activePanel === "code") {
        // Closing Code peels plate away to reveal Info underneath (stays 50/50)
        setRenderedPanel("info");
        setActivePanel("info");
      } else {
        setRenderedPanel("code");
        setActivePanel("code");
      }
      return;
    }

    // Info is the main exit for the 50/50 split
    if (activePanel === "info") {
      setActivePanel(null);
    } else {
      setRenderedPanel("info");
      setActivePanel("info");
    }
  };

  // Keyboard shortcuts: ESC closes panels, I = info, C = code, P = parameters popover
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "Escape") {
        if (navOpen) setNavOpen(false);
        else if (controlsOpen) setControlsOpen(false);
        else if (activePanel === "code") {
          setRenderedPanel("info");
          setActivePanel("info");
        } else if (activePanel) {
          setActivePanel(null);
        }
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key === "i" || e.key === "I") {
          handleTogglePanel("info");
        } else if (e.key === "c" || e.key === "C") {
          handleTogglePanel("code");
        } else if ((e.key === "p" || e.key === "P") && hasControls) {
          setControlsOpen((prev) => !prev);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navOpen, activePanel, controlsOpen, hasControls]);

  return (
    <div
      className={`studio-shell ${isSplit ? "is-split" : ""} ${isLightStage ? "is-light-stage" : ""} ${activePanel === "code" ? "is-code-open" : ""} ${navOpen ? "is-nav-open" : ""}`}
      style={{ "--stage-bg": bgColor || "#080808" } as React.CSSProperties}
    >
      {/* Left Navigator Drawer (Components & Pages) */}
      <RulerDrawer
        currentSlug={component.slug}
        isOpen={navOpen}
        onClose={() => setNavOpen(false)}
      />

      {/* Fixed Top-Left Single Toggle Button (opens & closes navigator, stays above drawer) */}
      <button
        type="button"
        className={`studio-top-left-btn ${navOpen ? "is-open" : ""}`}
        onClick={() => setNavOpen((prev) => !prev)}
        aria-expanded={navOpen}
        aria-label={navOpen ? "Close component navigator" : "Open component navigator"}
        title={navOpen ? "Close navigator (ESC)" : "Navigator"}
      >
        <AnimatedSidebarIcon size={19} isOpen={navOpen} />
      </button>

      {/* Fixed Top-Right Icon-Only Dock (permanently anchored over right component stage) */}
      <SpecimenRail
        currentSlug={component.slug}
        activePanel={activePanel}
        onTogglePanel={handleTogglePanel}
      />

      {/* Left 50%: Persistent Info Base + Layered Code Plate Overlay */}
      <StudioInspector
        component={component}
        controls={controls}
        controlValues={controlValues}
        activePanel={renderedPanel}
        isOpen={isSplit}
        onDismissCode={() => {
          setRenderedPanel("info");
          setActivePanel("info");
        }}
        onClose={() => setActivePanel(null)}
      />

      {/* Right-Pinned Live Component Stage — smoothly shrinks 100% -> 50% uncovering left panel */}
      <div className="studio-stage-shell" onTransitionEnd={handleStageTransitionEnd}>
        <div className="studio-stage-frame" style={{ backgroundColor: bgColor || "#080808" }}>
          <div className="studio-stage-content">{children}</div>
        </div>
      </div>

      {/* Standalone Bottom-Right Tune / Parameters Button */}
      {hasControls && (
        <button
          type="button"
          className={`studio-bottom-right-btn ${controlsOpen ? "is-open" : ""}`}
          onClick={() => setControlsOpen((prev) => !prev)}
          aria-expanded={controlsOpen}
          aria-label={controlsOpen ? "Close live parameters" : "Open live parameters"}
          title="Parameters (P)"
        >
          <AnimatedSettingsIcon size={16} />
        </button>
      )}

      {/* Floating Tactile Parameters Popover (anchored directly above bottom-right Tune button) */}
      {hasControls && (
        <StudioParametersPopover
          controls={controls}
          controlValues={controlValues}
          isOpen={controlsOpen}
          onClose={() => setControlsOpen(false)}
          onControlChange={onControlChange}
          onResetControls={onResetControls}
        />
      )}

      {/* Cmd+K Search Deck (mounts only when opened) */}
      <DockNavbar searchOnly />
    </div>
  );
}
