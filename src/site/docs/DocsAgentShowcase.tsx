"use client";

import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  buildAgentLaunchUrl,
  CATALOG_AGENT_PROMPT,
  type AgentLaunchTarget,
} from "@/lib/agent-prompt";
import { GlidingHoverPill, useGlidingHoverPill } from "@/site/ui/GlidingHoverPill";
import { AgentBuddyFace, type BuddyMood } from "./AgentBuddyFace";
import { rgbStr, useAgentBuddy, type BuddyPalette } from "./use-agent-buddy";

type DocsAgentId = "cursor" | "claude" | "antigravity" | "codex";

interface DocsAgentItem {
  id: DocsAgentId;
  name: string;
  darkSrc: string;
  lightSrc?: string;
  palette: BuddyPalette;
  inkColor: string;
  blushColor: string;
  selectMood: BuddyMood;
  selectCaption: string;
  spinImpulse: number;
  webLaunchTarget?: AgentLaunchTarget;
}

const AGENT_ITEMS: readonly DocsAgentItem[] = [
  {
    id: "cursor",
    name: "Cursor",
    darkSrc: "/icons/agents/cursor-dark.svg",
    lightSrc: "/icons/agents/cursor-light.svg",
    palette: {
      stops: [
        [255, 255, 255],
        [220, 222, 228],
        [154, 160, 173],
        [96, 102, 116],
      ],
      tailRgb: [132, 138, 152],
      glowRgb: [215, 220, 232],
    },
    inkColor: "#141518",
    blushColor: "#ff7a90",
    selectMood: "proud",
    selectCaption: "Cursor ready — I'll wire every file.",
    spinImpulse: 95,
  },
  {
    id: "claude",
    name: "Claude Code",
    darkSrc: "/icons/agents/claude.svg",
    palette: {
      stops: [
        [255, 222, 200],
        [242, 142, 104],
        [217, 107, 67],
        [156, 62, 32],
      ],
      tailRgb: [204, 92, 54],
      glowRgb: [217, 119, 87],
    },
    inkColor: "#240e07",
    blushColor: "#ff4f6e",
    selectMood: "happy",
    selectCaption: "Claude Code on it — zero manual setup.",
    spinImpulse: -95,
    webLaunchTarget: "claude",
  },
  {
    id: "antigravity",
    name: "Antigravity",
    darkSrc: "/icons/agents/antigravity.svg",
    palette: {
      stops: [
        [255, 240, 138],
        [99, 164, 255],
        [49, 134, 255],
        [23, 84, 201],
      ],
      tailRgb: [41, 120, 242],
      glowRgb: [49, 134, 255],
    },
    inkColor: "#0c1936",
    blushColor: "#ff5c7c",
    selectMood: "stars",
    selectCaption: "Antigravity locked — just drop the prompt!",
    spinImpulse: 220,
  },
  {
    id: "codex",
    name: "Codex",
    darkSrc: "/icons/agents/codex-dark.svg?v=2",
    lightSrc: "/icons/agents/codex-light.svg?v=2",
    palette: {
      stops: [
        [202, 250, 233],
        [52, 201, 155],
        [16, 163, 127],
        [8, 99, 77],
      ],
      tailRgb: [14, 146, 113],
      glowRgb: [16, 163, 127],
    },
    inkColor: "#062119",
    blushColor: "#ff7b9c",
    selectMood: "wink",
    selectCaption: "Codex here — leave the wiring to me.",
    spinImpulse: -130,
    webLaunchTarget: "chatgpt",
  },
];

export function DocsAgentShowcase() {
  const [activeId, setActiveId] = useState<DocsAgentId>("claude");

  const stageRef = useRef<HTMLDivElement | null>(null);
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const buddyRef = useRef<HTMLButtonElement | null>(null);
  const tailGroupRef = useRef<SVGGElement | null>(null);
  const hatGroupRef = useRef<SVGGElement | null>(null);
  const pomRef = useRef<SVGCircleElement | null>(null);
  const faceWrapRef = useRef<HTMLDivElement | null>(null);
  const peekerSvgRef = useRef<SVGSVGElement | null>(null);
  const pinchBridgeRef = useRef<SVGPathElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const drop0Ref = useRef<SVGCircleElement | null>(null);
  const drop1Ref = useRef<SVGCircleElement | null>(null);
  const drop2Ref = useRef<SVGCircleElement | null>(null);
  const drop3Ref = useRef<SVGCircleElement | null>(null);
  const drop4Ref = useRef<SVGCircleElement | null>(null);
  const drop5Ref = useRef<SVGCircleElement | null>(null);
  const snow0Ref = useRef<SVGCircleElement | null>(null);
  const snow1Ref = useRef<SVGCircleElement | null>(null);
  const snow2Ref = useRef<SVGCircleElement | null>(null);
  const snow3Ref = useRef<SVGCircleElement | null>(null);
  const snow4Ref = useRef<SVGCircleElement | null>(null);
  const snow5Ref = useRef<SVGCircleElement | null>(null);
  const dropStop0Ref = useRef<SVGStopElement | null>(null);
  const dropStop1Ref = useRef<SVGStopElement | null>(null);
  const stop0Ref = useRef<SVGStopElement | null>(null);
  const stop1Ref = useRef<SVGStopElement | null>(null);
  const stop2Ref = useRef<SVGStopElement | null>(null);
  const stop3Ref = useRef<SVGStopElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const stopRefs = useMemo(
    () => [stop0Ref, stop1Ref, stop2Ref, stop3Ref] as const,
    [],
  );

  const dropStopRefs = useMemo(
    () => [dropStop0Ref, dropStop1Ref] as const,
    [],
  );

  const dropletRefs = useMemo(
    () => [drop0Ref, drop1Ref, drop2Ref, drop3Ref, drop4Ref, drop5Ref] as const,
    [],
  );

  const snowRefs = useMemo(
    () => [snow0Ref, snow1Ref, snow2Ref, snow3Ref, snow4Ref, snow5Ref] as const,
    [],
  );

  const activeItem = AGENT_ITEMS.find((item) => item.id === activeId) ?? AGENT_ITEMS[1];

  const {
    mood,
    caption,
    isBlinking,
    showPeeker,
    handleBuddyPointerDown,
    handleBuddyClick,
    celebrateToolSwitch,
  } = useAgentBuddy({
    stageRef,
    arenaRef,
    buddyRef,
    tailGroupRef,
    hatGroupRef,
    pomRef,
    faceWrapRef,
    peekerSvgRef,
    pinchBridgeRef,
    shadowRef,
    dropletRefs,
    snowRefs,
    stopRefs,
    dropStopRefs,
    palette: activeItem.palette,
  });

  const { containerRef, moveToElement, pillProps } = useGlidingHoverPill<HTMLDivElement>({
    axis: "x",
  });

  useLayoutEffect(() => {
    const sync = () => {
      const el = btnRefs.current[activeId];
      if (el) moveToElement(el);
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [activeId, moveToElement]);

  const handleSelectAgent = (item: DocsAgentItem) => {
    setActiveId(item.id);
    if (item.webLaunchTarget) {
      window.open(buildAgentLaunchUrl(item.webLaunchTarget, CATALOG_AGENT_PROMPT), "_blank", "noopener,noreferrer");
      celebrateToolSwitch("stars", `opening in ${item.name}!!`, item.spinImpulse);
      return;
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(CATALOG_AGENT_PROMPT).catch(() => {});
      celebrateToolSwitch(item.selectMood, `copied prompt for ${item.name}!`, item.spinImpulse);
      return;
    }
    celebrateToolSwitch(item.selectMood, item.selectCaption, item.spinImpulse);
  };

  return (
    <div ref={stageRef} className="docs-agent-showcase">
      <div className="docs-agent-center">
        <div ref={arenaRef} className="docs-buddy-arena">
          {/* Real-pixel SVG overlay for 3D satin mini-droplets + festive snow puff */}
          <svg className="docs-buddy-droplets-svg" fill="none" aria-hidden="true">
            <defs>
              <radialGradient id="buddy-drop-grad" cx="32%" cy="28%" r="72%">
                <stop ref={dropStop0Ref} offset="0%" stopColor={rgbStr(activeItem.palette.stops[1])} />
                <stop ref={dropStop1Ref} offset="100%" stopColor={rgbStr(activeItem.palette.stops[3])} />
              </radialGradient>
            </defs>
            {/* Vector liquid-neck bridge that stretches & snaps off from the tail tip */}
            <path ref={pinchBridgeRef} fill="url(#buddy-drop-grad)" opacity="0" />
            {dropletRefs.map((ref, idx) => (
              <circle
                key={`drop-${idx}`}
                ref={ref}
                cx="0"
                cy="0"
                r="0"
                fill="url(#buddy-drop-grad)"
                opacity="0"
              />
            ))}
            {snowRefs.map((ref, idx) => (
              <circle
                key={`snow-${idx}`}
                ref={ref}
                cx="0"
                cy="0"
                r="0"
                fill="#ffffff"
                opacity="0"
              />
            ))}
          </svg>

          <button
            ref={buddyRef}
            type="button"
            className="docs-buddy-stage-btn"
            onPointerDown={handleBuddyPointerDown}
            onClick={handleBuddyClick}
            aria-label={`Interactive ${activeItem.name} buddy — poke, pet, drag, or bop hat`}
          >
            <svg
              className="docs-buddy-body-svg"
              viewBox="0 -26 212 190"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="buddy-body-grad" cx="34%" cy="26%" r="76%">
                  <stop ref={stop0Ref} offset="0%" stopColor={rgbStr(activeItem.palette.stops[0])} />
                  <stop ref={stop1Ref} offset="36%" stopColor={rgbStr(activeItem.palette.stops[1])} />
                  <stop ref={stop2Ref} offset="74%" stopColor={rgbStr(activeItem.palette.stops[2])} />
                  <stop ref={stop3Ref} offset="100%" stopColor={rgbStr(activeItem.palette.stops[3])} />
                </radialGradient>
                <radialGradient id="buddy-gloss-grad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.56" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="buddy-rim-shadow" cx="46%" cy="46%" r="58%">
                  <stop offset="68%" stopColor="#000000" stopOpacity="0" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
                </radialGradient>
                <linearGradient id="buddy-hat-red" x1="25%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="#ef4444" />
                  <stop offset="55%" stopColor="#c81e1e" />
                  <stop offset="100%" stopColor="#881313" />
                </linearGradient>
              </defs>

              {/* Opposing orbiting tail tucked behind solid circle */}
              <g ref={tailGroupRef}>
                <path
                  d="M 106 82 C 138 86, 168 102, 188 114 C 197 119, 194 128, 182 130 C 162 134, 134 140, 106 138 Z"
                  fill="url(#buddy-body-grad)"
                />
              </g>

              {/* Solid round orb */}
              <circle cx="106" cy="82" r="72" fill="url(#buddy-body-grad)" />
              <circle cx="106" cy="82" r="72" fill="url(#buddy-rim-shadow)" />
              <ellipse
                cx="76"
                cy="38"
                rx="26"
                ry="12"
                transform="rotate(-24 76 38)"
                fill="url(#buddy-gloss-grad)"
              />

              {/* Plush Christmas Santa Hat + spring-driven dangling pom-pom */}
              <g ref={hatGroupRef}>
                <path
                  d="M 62 22 C 74 -12, 126 -24, 158 4 C 142 0, 130 8, 134 22 Z"
                  fill="url(#buddy-hat-red)"
                />
                <rect
                  x="56"
                  y="15"
                  width="86"
                  height="15"
                  rx="7.5"
                  transform="rotate(-5 99 22)"
                  fill="#faf7f2"
                />
                <circle ref={pomRef} cx="162" cy="8" r="9.5" fill="#faf7f2" />
              </g>
            </svg>

            <div ref={faceWrapRef} className="docs-buddy-face-wrap">
              <AgentBuddyFace
                mood={mood}
                isBlinking={isBlinking}
                inkColor={activeItem.inkColor}
                blushColor={activeItem.blushColor}
              />
            </div>
          </button>

          <div ref={shadowRef} className="docs-buddy-shadow" aria-hidden="true" />
          <span className="docs-buddy-caption">{caption}</span>
        </div>

        <div
          ref={containerRef}
          className="docs-agent-dock"
          role="tablist"
          aria-label="Supported AI coding agents"
          onMouseLeave={() => {
            const el = btnRefs.current[activeId];
            if (el) moveToElement(el);
          }}
        >
          <GlidingHoverPill {...pillProps} className="docs-agent-dock-glide" />
          {AGENT_ITEMS.map((item) => {
            const isActive = item.id === activeId;
            return (
              <button
                key={item.id}
                ref={(node) => {
                  btnRefs.current[item.id] = node;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`docs-agent-dock-btn ${isActive ? "is-active" : ""}`}
                onMouseEnter={(e) => {
                  moveToElement(e.currentTarget);
                  if (activeId !== item.id) setActiveId(item.id);
                }}
                onFocus={(e) => {
                  moveToElement(e.currentTarget);
                  if (activeId !== item.id) setActiveId(item.id);
                }}
                onClick={() => handleSelectAgent(item)}
                title={
                  item.webLaunchTarget
                    ? `Open Abyss catalog prompt in ${item.name}`
                    : `Copy Abyss catalog prompt for ${item.name}`
                }
              >
                <span className="docs-agent-icon" aria-hidden="true">
                  {item.lightSrc ? (
                    <>
                      <img src={item.darkSrc} alt="" className="docs-agent-img is-dark" />
                      <img src={item.lightSrc} alt="" className="docs-agent-img is-light" />
                    </>
                  ) : (
                    <img src={item.darkSrc} alt="" className="docs-agent-img" />
                  )}
                </span>
                <span>{item.name}</span>
                {item.webLaunchTarget ? (
                  <ArrowUpRight size={12} aria-hidden="true" className="docs-agent-dock-arrow" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scroll-away shy corner peeker — 2-beat spy-peek entrance + gripping paws */}
      <button
        type="button"
        className={`docs-buddy-peeker ${showPeeker ? "is-visible" : ""}`}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Scroll back up to agent buddy"
      >
        <span className="docs-buddy-peeker-pill" aria-hidden="true">
          found you
        </span>
        <span className="docs-buddy-peeker-clip">
          <svg
            ref={peekerSvgRef}
            viewBox="0 -24 128 106"
            fill="none"
            className="docs-buddy-peeker-svg"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="peeker-body-grad" cx="34%" cy="24%" r="76%">
                <stop offset="0%" stopColor={rgbStr(activeItem.palette.stops[0])} />
                <stop offset="40%" stopColor={rgbStr(activeItem.palette.stops[1])} />
                <stop offset="78%" stopColor={rgbStr(activeItem.palette.stops[2])} />
                <stop offset="100%" stopColor={rgbStr(activeItem.palette.stops[3])} />
              </radialGradient>
              <radialGradient id="peeker-gloss" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.56" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="peeker-hat-red" x1="25%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#ef4444" />
                <stop offset="60%" stopColor="#c81e1e" />
                <stop offset="100%" stopColor="#881313" />
              </linearGradient>
            </defs>

            <g className="peeker-head-bob">
              {/* Peeking plush head + gloss */}
              <circle cx="64" cy="70" r="46" fill="url(#peeker-body-grad)" />
              <ellipse
                cx="46"
                cy="44"
                rx="16"
                ry="7.5"
                transform="rotate(-24 46 44)"
                fill="url(#peeker-gloss)"
              />

              {/* Santa hat + gently swaying pom-pom */}
              <path d="M 34 32 C 42 2, 78 -6, 98 14 C 88 12, 80 18, 82 32 Z" fill="url(#peeker-hat-red)" />
              <rect x="30" y="26" width="56" height="10" rx="5" transform="rotate(-5 58 31)" fill="#faf7f2" />
              <circle cx="100" cy="16" r="6.5" fill="#faf7f2" className="peeker-pom" />

              {/* Soft rosy cheeks on hover */}
              <g className="peeker-blush">
                <ellipse cx="34" cy="67" rx="7" ry="4" fill={activeItem.blushColor} />
                <ellipse cx="94" cy="67" rx="7" ry="4" fill={activeItem.blushColor} />
              </g>

              {/* Blinking + live cursor-tracking eyes */}
              <g className={`peeker-eyes ${isBlinking ? "is-blinking" : ""}`}>
                <g className="peeker-eyes-track">
                  <ellipse cx="48" cy="58" rx="6.8" ry="7.8" fill={activeItem.inkColor} />
                  <ellipse cx="80" cy="58" rx="6.8" ry="7.8" fill={activeItem.inkColor} />
                  <g className="peeker-pupil-rig">
                    <circle cx="46.5" cy="56" r="2.3" fill="#ffffff" />
                    <circle cx="78.5" cy="56" r="2.3" fill="#ffffff" />
                  </g>
                </g>
              </g>
            </g>

            {/* Cute tiny plush paws planted on the bottom viewport rim */}
            <ellipse cx="26" cy="79" rx="10" ry="6.5" fill={rgbStr(activeItem.palette.stops[1])} />
            <ellipse cx="102" cy="79" rx="10" ry="6.5" fill={rgbStr(activeItem.palette.stops[1])} />
          </svg>
        </span>
      </button>
    </div>
  );
}
