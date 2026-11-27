"use client";

import type React from "react";
import { useEffect } from "react";

const TENSION_EASING = "cubic-bezier(0.37, 0.08, 0.18, 1)";
const OUT_DURATION = 460;
const IN_DURATION = 500;
const IN_DELAY = 40;

interface Point {
  x: number;
  y: number;
}

export interface ArcStep {
  el: HTMLElement | null;
  frames: Keyframe[];
  role: "out" | "in";
}

export interface ArcTiming {
  outDuration?: number;
  inDuration?: number;
  inDelay?: number;
  easing?: string;
}

function sampleArcFrames(
  p0: Point,
  p1: Point,
  p2: Point,
  rotStart: number,
  rotEnd: number,
  rotCurve: "exit" | "enter",
  fade?: "out" | "in",
  steps = 12,
): Keyframe[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const inv = 1 - t;
    const x = Math.round((inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x) * 100) / 100;
    const y = Math.round((inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y) * 100) / 100;
    const bend = rotCurve === "exit" ? Math.pow(t, 1.3) : 1 - Math.pow(1 - t, 1.3);
    const rot = Math.round((rotStart + (rotEnd - rotStart) * bend) * 100) / 100;
    const frame: Keyframe = {
      transform: `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg)`,
      offset: t,
    };
    if (fade === "out") {
      frame.opacity = Math.round(Math.pow(1 - t, 1.35) * 1000) / 1000;
    } else if (fade === "in") {
      frame.opacity = Math.round(Math.pow(t, 0.85) * 1000) / 1000;
    } else if (rotCurve === "enter") {
      frame.opacity = 1;
    }
    return frame;
  });
}

// Tangent banking in screen space (Y down):
//   top-left climb  -> positive clockwise (\)
//   top-right climb -> negative counter-clockwise (/)
export const LEFT_OUT_FRAMES = sampleArcFrames(
  { x: 0, y: 0 },
  { x: -112, y: -4 },
  { x: -156, y: -54 },
  0,
  18,
  "exit",
);
export const RIGHT_OUT_FRAMES = sampleArcFrames(
  { x: 0, y: 0 },
  { x: 112, y: -4 },
  { x: 156, y: -54 },
  0,
  -18,
  "exit",
);
export const LEFT_IN_FRAMES = sampleArcFrames(
  { x: -156, y: 54 },
  { x: -112, y: 4 },
  { x: 0, y: 0 },
  -18,
  0,
  "enter",
);
export const RIGHT_IN_FRAMES = sampleArcFrames(
  { x: 156, y: 54 },
  { x: 112, y: 4 },
  { x: 0, y: 0 },
  18,
  0,
  "enter",
);

export const SINGLE_OUT_FRAMES = sampleArcFrames(
  { x: 0, y: 0 },
  { x: 128, y: -4 },
  { x: 184, y: -54 },
  0,
  -18,
  "exit",
);
export const SINGLE_IN_FRAMES = sampleArcFrames(
  { x: -184, y: 54 },
  { x: -128, y: 4 },
  { x: 0, y: 0 },
  -18,
  0,
  "enter",
);

export const ICON_OUT_FRAMES = sampleArcFrames(
  { x: 0, y: 0 },
  { x: 38, y: -4 },
  { x: 52, y: -52 },
  0,
  -18,
  "exit",
);
export const ICON_IN_FRAMES = sampleArcFrames(
  { x: -52, y: 52 },
  { x: -38, y: 4 },
  { x: 0, y: 0 },
  -18,
  0,
  "enter",
);

// Calibrated sweet-spot arc (~280ms total) with silk opacity crossfade for footer links
export const SOFT_LEFT_OUT_FRAMES = sampleArcFrames(
  { x: 0, y: 0 },
  { x: -12, y: -4 },
  { x: -18, y: -13 },
  0,
  5.5,
  "exit",
  "out",
);
export const SOFT_RIGHT_OUT_FRAMES = sampleArcFrames(
  { x: 0, y: 0 },
  { x: 12, y: -4 },
  { x: 18, y: -13 },
  0,
  -5.5,
  "exit",
  "out",
);
export const SOFT_LEFT_IN_FRAMES = sampleArcFrames(
  { x: -18, y: 13 },
  { x: -12, y: 4 },
  { x: 0, y: 0 },
  -5.5,
  0,
  "enter",
  "in",
);
export const SOFT_RIGHT_IN_FRAMES = sampleArcFrames(
  { x: 18, y: 13 },
  { x: 12, y: 4 },
  { x: 0, y: 0 },
  5.5,
  0,
  "enter",
  "in",
);

export const SOFT_SINGLE_OUT_FRAMES = sampleArcFrames(
  { x: 0, y: 0 },
  { x: 14, y: -4 },
  { x: 20, y: -13 },
  0,
  -5.5,
  "exit",
  "out",
);
export const SOFT_SINGLE_IN_FRAMES = sampleArcFrames(
  { x: -20, y: 13 },
  { x: -14, y: 4 },
  { x: 0, y: 0 },
  -5.5,
  0,
  "enter",
  "in",
);

let lastPointerX = -1;
let lastPointerY = -1;
let lastPointerMoveAt = 0;
let hasPointerMoved = false;
let activeListeners = 0;

function handleGlobalPointerMove(event: PointerEvent) {
  if (event.clientX === lastPointerX && event.clientY === lastPointerY) return;
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
  lastPointerMoveAt = performance.now();
  hasPointerMoved = true;
}

export function useTrackPointerMovement(): void {
  useEffect(() => {
    if (activeListeners === 0) {
      window.addEventListener("pointermove", handleGlobalPointerMove, { passive: true });
    }
    activeListeners += 1;

    return () => {
      activeListeners = Math.max(0, activeListeners - 1);
      if (activeListeners === 0) {
        window.removeEventListener("pointermove", handleGlobalPointerMove);
      }
    };
  }, []);
}

export function hadRecentPointerMovement(): boolean {
  if (typeof performance === "undefined") return false;
  return performance.now() - lastPointerMoveAt < 120;
}

export function hasInteractedWithPointer(): boolean {
  return hasPointerMoved;
}

function canAnimateHover(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function runOneShotArc(
  inFlightRef: React.MutableRefObject<boolean>,
  steps: ArcStep[],
  timing?: ArcTiming,
): void {
  if (!canAnimateHover() || inFlightRef.current) return;
  if (steps.some((step) => !step.el)) return;

  const easing = timing?.easing ?? TENSION_EASING;
  inFlightRef.current = true;
  const outOpts: KeyframeAnimationOptions = {
    duration: timing?.outDuration ?? OUT_DURATION,
    easing,
    fill: "forwards",
  };
  const inOpts: KeyframeAnimationOptions = {
    duration: timing?.inDuration ?? IN_DURATION,
    delay: timing?.inDelay ?? IN_DELAY,
    easing,
    fill: "forwards",
  };

  const anims = steps.map(({ el, frames, role }) =>
    el!.animate(frames, role === "out" ? outOpts : inOpts),
  );

  Promise.all(anims.map((a) => a.finished))
    .then(() => {
      anims.forEach((a) => a.cancel());
      inFlightRef.current = false;
    })
    .catch(() => {
      inFlightRef.current = false;
    });
}
