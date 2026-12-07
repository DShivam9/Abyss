"use client";

import React, { useEffect, useState } from "react";
import { PanelLeft, PanelLeftClose, RotateCcw, X } from "lucide-react";

import type { ComponentDetail, ControlConfig } from "@/lib/registry/types";
import { DockNavbar } from "@/site/layout/navbar/DockNavbar";

import { RulerDrawer } from "./RulerDrawer";
import { SpecimenRail, type StudioPanelMode } from "./SpecimenRail";
import { StudioInspector } from "./StudioInspector";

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

  const handleStageTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    // Single quiet resize notification once 320ms width glide settles
    if (e.target === e.currentTarget && e.propertyName === "width") {
      window.dispatchEvent(new Event("resize"));
    }
  };

  const handleTogglePanel = (panel: Exclude<StudioPanelMode, null>) => {
    if (navOpen) setNavOpen(false);
    if (activePanel === panel) {
      setActivePanel(null);
    } else {
      setRenderedPanel(panel);
      setActivePanel(panel);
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
        else if (activePanel) setActivePanel(null);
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
      className={`studio-shell ${isSplit ? "is-split" : ""} ${navOpen ? "is-nav-open" : ""}`}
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
        {navOpen ? (
          <PanelLeftClose size={16} strokeWidth={1.85} aria-hidden="true" />
        ) : (
          <PanelLeft size={16} strokeWidth={1.85} aria-hidden="true" />
        )}
      </button>

      {/* Fixed Top-Right Icon-Only Dock (permanently anchored over right component stage) */}
      <SpecimenRail
        currentSlug={component.slug}
        activePanel={activePanel}
        controlsOpen={controlsOpen}
        hasControls={hasControls}
        onTogglePanel={handleTogglePanel}
        onToggleControls={() => setControlsOpen((prev) => !prev)}
      />

      {/* Left 50%: Dedicated Info OR Code Panel sliding in smoothly from left */}
      <StudioInspector
        component={component}
        controls={controls}
        controlValues={controlValues}
        activePanel={renderedPanel}
        isOpen={isSplit}
        onClose={() => setActivePanel(null)}
      />

      {/* Right-Pinned Live Component Stage — smoothly shrinks 100% -> 50% uncovering left panel */}
      <div className="studio-stage-shell" onTransitionEnd={handleStageTransitionEnd}>
        <div className="studio-stage-frame" style={{ backgroundColor: bgColor || "#080808" }}>
          <div className="studio-stage-content">{children}</div>
        </div>
      </div>

      {/* Floating Tactile Parameters Popover (anchored directly below top-right controls) */}
      {hasControls && (
        <div
          className={`studio-controls-popover ${controlsOpen ? "is-open" : ""}`}
          role="dialog"
          aria-label="Component parameters"
          aria-hidden={!controlsOpen}
          onClick={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
        >
          <div className="studio-popover-head">
            <span className="studio-section-label">Parameters</span>
            <div className="studio-popover-actions">
              <button
                type="button"
                className="studio-popover-icon-btn"
                onClick={() => onResetControls?.()}
                aria-label="Reset parameters"
                title="Reset defaults"
              >
                <RotateCcw size={13} strokeWidth={1.9} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="studio-popover-icon-btn"
                onClick={() => setControlsOpen(false)}
                aria-label="Close parameters"
                title="Close (ESC)"
              >
                <X size={14} strokeWidth={1.9} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="studio-controls-list">
            {controls.map((ctrl, idx) => {
              const val = controlValues[ctrl.key] ?? ctrl.default;
              const key = `${ctrl.key}-${idx}`;

              if (ctrl.type === "slider") {
                const min = ctrl.min ?? 0;
                const max = ctrl.max ?? 100;
                const step = ctrl.step ?? (max <= 2 ? 0.01 : 1);
                const numVal = Number(val);
                const pct = Math.min(100, Math.max(0, ((numVal - min) / (max - min)) * 100));

                return (
                  <div key={key} className="studio-scrubber">
                    <div className="studio-scrubber-fill" style={{ width: `${pct}%` }} />
                    <span className="studio-scrubber-label">{ctrl.label}</span>
                    <span className="studio-scrubber-val">
                      {numVal.toFixed(step < 1 ? 2 : 0)}
                      {ctrl.unit || ""}
                    </span>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={numVal}
                      onChange={(e) => onControlChange?.(ctrl.key, parseFloat(e.target.value))}
                      className="studio-scrubber-input"
                      aria-label={ctrl.label}
                    />
                  </div>
                );
              }

              if (ctrl.type === "select" && ctrl.options) {
                return (
                  <div key={key} className="studio-control-group">
                    <span className="studio-control-name">{ctrl.label}</span>
                    <div className="studio-segmented">
                      {ctrl.options.map((opt) => {
                        const optVal = typeof opt === "string" ? opt : opt.value;
                        const optLabel = typeof opt === "string" ? opt : opt.label;
                        const active = String(val) === String(optVal);
                        return (
                          <button
                            key={optVal}
                            type="button"
                            className={`studio-seg-btn ${active ? "is-active" : ""}`}
                            onClick={() => onControlChange?.(ctrl.key, optVal)}
                          >
                            {optLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              if (ctrl.type === "toggle") {
                const checked = Boolean(val);
                return (
                  <div key={key} className="studio-toggle-row">
                    <span className="studio-control-name">{ctrl.label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      className={`studio-switch ${checked ? "is-on" : ""}`}
                      onClick={() => onControlChange?.(ctrl.key, !checked)}
                    >
                      <span className="studio-switch-thumb" />
                    </button>
                  </div>
                );
              }

              return null;
            })}
          </div>
        </div>
      )}

      {/* Cmd+K Search Deck (mounts only when opened) */}
      <DockNavbar searchOnly />
    </div>
  );
}
