"use client";

import React, { useEffect, useState } from "react";
import { STACK_LAYERS, type StackLayerDef } from "./docs-data";

interface HubNodeLayout {
  id: StackLayerDef["id"];
  // Node anchor position in 680x320 SVG viewBox coordinates
  x: number;
  y: number;
  // Wire start (just outside logo) and end (at cuboid intake port)
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  // Curved bezier path from logo exit -> cuboid intake port
  path: string;
  signalColor: string;
  durationSec: number;
  delaySec: number;
}

// Balanced 3-left / 3-right concave arc with continuous staggered current into the center cuboid
const HUB_LAYOUT: HubNodeLayout[] = [
  {
    id: "react",
    x: 94,
    y: 58,
    startX: 122,
    startY: 58,
    endX: 306,
    endY: 138,
    path: "M 122 58 C 218 58, 224 138, 306 138",
    signalColor: "#61dafb",
    durationSec: 1.85,
    delaySec: 0.0,
  },
  {
    id: "gsap",
    x: 68,
    y: 152,
    startX: 100,
    startY: 152,
    endX: 302,
    endY: 152,
    path: "M 100 152 C 172 152, 230 152, 302 152",
    signalColor: "#88ce02",
    durationSec: 1.55,
    delaySec: -0.45,
  },
  {
    id: "html-css",
    x: 94,
    y: 246,
    startX: 122,
    startY: 246,
    endX: 306,
    endY: 166,
    path: "M 122 246 C 218 246, 224 166, 306 166",
    signalColor: "#e34f26",
    durationSec: 2.05,
    delaySec: -1.1,
  },
  {
    id: "threejs",
    x: 586,
    y: 58,
    startX: 558,
    startY: 58,
    endX: 374,
    endY: 138,
    path: "M 558 58 C 462 58, 456 138, 374 138",
    signalColor: "#f5f5f5",
    durationSec: 1.95,
    delaySec: -0.3,
  },
  {
    id: "webgl",
    x: 612,
    y: 152,
    startX: 578,
    startY: 152,
    endX: 378,
    endY: 152,
    path: "M 578 152 C 506 152, 448 152, 378 152",
    signalColor: "#c4b5fd",
    durationSec: 1.65,
    delaySec: -0.85,
  },
  {
    id: "framer-motion",
    x: 586,
    y: 246,
    startX: 558,
    startY: 246,
    endX: 374,
    endY: 166,
    path: "M 558 246 C 462 246, 456 166, 374 166",
    signalColor: "#facc15",
    durationSec: 1.75,
    delaySec: -1.35,
  },
];

export function DocsStackWorkbench() {
  const [activeId, setActiveId] = useState<StackLayerDef["id"] | null>(null);
  const [isLightTheme, setIsLightTheme] = useState(false);

  useEffect(() => {
    const syncTheme = () => {
      setIsLightTheme(document.documentElement.dataset.theme === "light");
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  const activeLayer = STACK_LAYERS.find((layer) => layer.id === activeId) ?? null;
  const activeNode = HUB_LAYOUT.find((node) => node.id === activeId) ?? null;
  const activeAccent =
    activeNode && !(isLightTheme && activeNode.id === "threejs")
      ? activeNode.signalColor
      : isLightTheme
        ? "#0e0e0e"
        : "#ffffff";

  return (
    <div
      className="docs-hub-shell"
      style={{ "--hub-accent": activeAccent } as React.CSSProperties}
      onMouseLeave={() => setActiveId(null)}
    >
      <div className="docs-hub-stage">
        <svg
          className="docs-hub-svg"
          viewBox="0 0 680 320"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            {HUB_LAYOUT.map((node) => {
              const color =
                isLightTheme && node.id === "threejs" ? "#181818" : node.signalColor;
              return (
                <linearGradient
                  key={node.id}
                  id={`docs-hub-grad-${node.id}`}
                  gradientUnits="userSpaceOnUse"
                  x1={node.startX}
                  y1={node.startY}
                  x2={node.endX}
                  y2={node.endY}
                >
                  <stop offset="0%" stopColor={color} stopOpacity="0.18" />
                  <stop offset="65%" stopColor={color} stopOpacity="0.72" />
                  <stop offset="100%" stopColor={color} stopOpacity="1" />
                </linearGradient>
              );
            })}
          </defs>

          {/* Single rotating segmented arc ring around center cuboid */}
          <g transform="translate(340, 152)" className="docs-hub-halo">
            <circle r="48" pathLength={100} className="docs-hub-halo-ring" />
          </g>

          {/* Base curved traces, terminal pins, and continuous flowing power streams */}
          {HUB_LAYOUT.map((node) => {
            const isActive = activeId === node.id;
            const isDimmed = activeId !== null && !isActive;
            const strokeColor =
              isLightTheme && node.id === "threejs" ? "#181818" : node.signalColor;
            const duration = `${isActive ? 0.85 : node.durationSec}s`;
            const delay = `${node.delaySec}s`;

            return (
              <g key={node.id}>
                {/* Subtle resting curved wire */}
                <path
                  d={node.path}
                  className={`docs-hub-wire ${isActive ? "is-active" : ""}`}
                />

                {/* Continuous silky power stream flowing logo -> cuboid */}
                <path
                  d={node.path}
                  pathLength={100}
                  className={`docs-hub-signal ${isActive ? "is-boosted" : ""} ${isDimmed ? "is-dimmed" : ""}`}
                  style={
                    {
                      stroke: `url(#docs-hub-grad-${node.id})`,
                      animationDuration: duration,
                      animationDelay: delay,
                    } as React.CSSProperties
                  }
                />

                {/* Micro terminal pins at logo exit & live cuboid intake port */}
                <circle
                  cx={node.startX}
                  cy={node.startY}
                  r="1.9"
                  className={`docs-hub-pin ${isActive ? "is-active" : ""}`}
                />
                <circle
                  cx={node.endX}
                  cy={node.endY}
                  r="2.2"
                  className={`docs-hub-pin is-port ${isActive ? "is-active" : ""} ${isDimmed ? "is-dimmed" : ""}`}
                  style={{ fill: strokeColor }}
                />
              </g>
            );
          })}

          {/* Center Isometric Cuboid with powered inner core + crisp geometric shockwave */}
          <g
            className={`docs-hub-cuboid ${activeId ? "is-energized" : ""}`}
            transform="translate(340, 152)"
          >
            {/* Crisp expanding hexagonal power ripple (zero blur) */}
            <path
              d="M 0 -25 L 27 -11.5 L 27 15.5 L 0 29 L -27 15.5 L -27 -11.5 Z"
              className="docs-hub-cuboid-ripple"
            />
            <path
              d="M 0 -25 L 27 -11.5 L 27 15.5 L 0 29 L -27 15.5 L -27 -11.5 Z"
              className="docs-hub-cuboid-ripple is-second"
            />

            {/* Outer isometric faces */}
            <path
              d="M 0 -25 L 27 -11.5 L 0 2 L -27 -11.5 Z"
              className="docs-hub-cuboid-top"
            />
            <path
              d="M -27 -11.5 L 0 2 L 0 29 L -27 15.5 Z"
              className="docs-hub-cuboid-left"
            />
            <path
              d="M 27 -11.5 L 0 2 L 0 29 L 27 15.5 Z"
              className="docs-hub-cuboid-right"
            />

            {/* Powered inner core faces + wireframe */}
            <path
              d="M 0 -12.5 L 13 -6 L 13 8.5 L 0 15 L -13 8.5 L -13 -6 Z"
              className="docs-hub-cuboid-core-fill"
            />
            <path
              d="M 0 -12.5 L 13 -6 L 13 8.5 L 0 15 L -13 8.5 L -13 -6 Z M -13 -6 L 0 0.5 L 13 -6 M 0 0.5 L 0 15"
              className="docs-hub-cuboid-inner"
              strokeLinejoin="round"
            />

            {/* Crisp outer bevel edges */}
            <path
              d="M 0 -25 L 27 -11.5 L 27 15.5 L 0 29 L -27 15.5 L -27 -11.5 Z M -27 -11.5 L 0 2 L 27 -11.5 M 0 2 L 0 29"
              className="docs-hub-cuboid-stroke"
              strokeLinejoin="round"
            />
          </g>
        </svg>

        {/* 6 Real Tech Logos anchored cleanly at each wire endpoint */}
        {HUB_LAYOUT.map((node) => {
          const layer = STACK_LAYERS.find((item) => item.id === node.id);
          if (!layer) return null;

          const isActive = activeId === layer.id;
          const isDimmed = activeId !== null && !isActive;
          const iconSrc = isLightTheme && layer.iconLight ? layer.iconLight : layer.icon;

          return (
            <button
              key={layer.id}
              type="button"
              className={`docs-hub-node ${isActive ? "is-active" : ""} ${isDimmed ? "is-dimmed" : ""}`}
              style={{
                left: `${(node.x / 680) * 100}%`,
                top: `${(node.y / 320) * 100}%`,
              }}
              onMouseEnter={() => setActiveId(layer.id)}
              onMouseLeave={() => setActiveId((prev) => (prev === layer.id ? null : prev))}
              onFocus={() => setActiveId(layer.id)}
              onBlur={() => setActiveId((prev) => (prev === layer.id ? null : prev))}
              onClick={() => setActiveId((prev) => (prev === layer.id ? null : layer.id))}
              aria-label={`${layer.label}: ${layer.role}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={iconSrc}
                alt={layer.label}
                className="docs-hub-icon"
                draggable={false}
              />
            </button>
          );
        })}
      </div>

      <div className="docs-hub-footer">
        {activeLayer ? (
          <>
            <span className="docs-hub-active-name">{activeLayer.label}</span>
            <span className="docs-hub-active-role">{activeLayer.role}</span>
          </>
        ) : (
          <span className="docs-hub-hint">Hover any technology to inspect its role</span>
        )}
      </div>
    </div>
  );
}
