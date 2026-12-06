"use client";

import React, { useEffect, useState } from "react";
import { Menu } from "lucide-react";

import type { ComponentDetail } from "@/lib/registry/types";
import { DockNavbar } from "@/site/layout/navbar/DockNavbar";

import { RulerDrawer } from "./RulerDrawer";
import { SpecimenCodeLedger } from "./SpecimenCodeLedger";
import { SpecimenInfoLedger } from "./SpecimenInfoLedger";
import { SpecimenRail } from "./SpecimenRail";

interface ShowcaseChromeProps {
  component: ComponentDetail;
  children: React.ReactNode;
  controlValues?: Record<string, number | boolean | string>;
  onToggleControls?: () => void;
  controlsOpen?: boolean;
  bgColor?: string;
}

export function ShowcaseChrome({
  component,
  children,
  controlValues,
  onToggleControls,
  controlsOpen = false,
  bgColor,
}: ShowcaseChromeProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);

  // Sync drawer class to body for smooth prototype transition
  useEffect(() => {
    if (drawerOpen) {
      document.body.classList.add("ruler-drawer-open");
    } else {
      document.body.classList.remove("ruler-drawer-open");
    }
    return () => {
      document.body.classList.remove("ruler-drawer-open");
    };
  }, [drawerOpen]);

  // ESC to close drawer and ledgers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (drawerOpen) setDrawerOpen(false);
        if (infoOpen) setInfoOpen(false);
        if (codeOpen) setCodeOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen, infoOpen, codeOpen]);

  const handleToggleInfo = () => {
    setInfoOpen((prev) => {
      if (!prev) setCodeOpen(false);
      return !prev;
    });
  };

  const handleToggleCode = () => {
    setCodeOpen((prev) => {
      if (!prev) setInfoOpen(false);
      return !prev;
    });
  };

  return (
    <div
      className="relative w-full h-screen overflow-hidden"
      style={{ backgroundColor: bgColor || "#0d0d0f" }}
    >
      <div className="showcase-chrome-layer">
        {/* Top-Left Keycap Menu Button */}
        <div className="top-left-menu">
          <button
            type="button"
            className="keycap-symbol"
            onClick={() => setDrawerOpen((prev) => !prev)}
            title={drawerOpen ? "Close Navigator (ESC)" : "Open Component Navigator"}
            aria-label="Component Navigator"
          >
            <Menu size={19} strokeWidth={1.75} />
          </button>
        </div>

        {/* Chameleon Ruler Drawer Navigator */}
        <RulerDrawer currentSlug={component?.slug || ""} onClose={() => setDrawerOpen(false)} />
      </div>

      {/* Main Specimen Viewport */}
      <div className="w-full h-full relative z-0">{children}</div>

      <div className="showcase-chrome-layer">
        {/* Floating Bottom Specimen Rail Dock */}
        <SpecimenRail
          currentSlug={component?.slug || ""}
          infoOpen={infoOpen}
          onToggleInfo={handleToggleInfo}
          codeOpen={codeOpen}
          onToggleCode={handleToggleCode}
          controlsOpen={controlsOpen}
          onToggleControls={() => onToggleControls?.()}
        />

        {/* Right Slide-out Info Ledger */}
        <SpecimenInfoLedger
          component={component}
          isOpen={infoOpen}
          onClose={() => setInfoOpen(false)}
          onOpenCode={() => {
            setInfoOpen(false);
            setCodeOpen(true);
          }}
        />

        {/* Right Slide-out Code Ledger */}
        <SpecimenCodeLedger
          component={component}
          controlValues={controlValues}
          isOpen={codeOpen}
          onClose={() => setCodeOpen(false)}
        />
      </div>

      {/* Cmd+K Search Deck (mounts only when opened) */}
      <DockNavbar searchOnly />
    </div>
  );
}
