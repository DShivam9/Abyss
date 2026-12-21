"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { BuddyMood } from "./AgentBuddyFace";

export type RGB = [number, number, number];

export interface BuddyPalette {
  stops: [RGB, RGB, RGB, RGB];
  tailRgb: RGB;
  glowRgb: RGB;
}

export const DEFAULT_MOOD_CAPTIONS: Record<BuddyMood, string> = {
  idle: "I handle install, props, and styling for you.",
  sus: "hmm... whatcha plotting over there?",
  susRight: "hello?? still ignoring me?",
  happy: "hehe feels good! ready to code?",
  watery: "wait don't leave me...",
  squish: "boing!!",
  dizzy: "whoa easy — room's spinning...",
  stars: "ready to ship!",
  wink: "got it covered.",
  proud: "leave it to me.",
  curious: "ooh, what's over there?",
  sleepy: "zzz... wake me when you need a component.",
  deepSleep: "zzz... *drool*...",
  caught: "WAIT—I WAS AWAKE!!",
  wipe: "*wipe wipe* nothing to see here...",
  held: "wheee!! careful where you toss me!",
};

export function rgbStr(c: RGB) {
  return `rgb(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])})`;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const ENTRANCE_DURATION_MS = 4000;

// Module-scoped so the travel entrance plays once per session (resets on real page reload)
let hasPlayedBuddyEntrance = false;

function buildEntranceWaypoints(
  homeX: number,
  homeY: number,
  vw: number,
  vh: number,
): { waypoints: Vec3[]; dir: 1 | -1 } {
  const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
  const fromLeft = dir === 1;
  const jx = (Math.random() - 0.5) * 0.06;
  const jy = (Math.random() - 0.5) * 0.06;

  const vp = (nx: number, ny: number, z: number): Vec3 => ({
    x: nx * vw - homeX,
    y: ny * vh - homeY,
    z,
  });

  return {
    dir,
    waypoints: [
      // P0: Far upper viewport corner (tiny, soft bokeh — literally over sidebar/margin)
      vp(fromLeft ? 0.09 : 0.91, 0.14 + jy, 0.28),
      // P1: Glides high across the full width of the page
      vp(fromLeft ? 0.78 + jx : 0.22 + jx, 0.17 - jy, 0.52),
      // P2: Sweeps down across the lower half of the viewport
      vp(fromLeft ? 0.85 : 0.15, 0.72 + jy, 0.88),
      // P3: Hero close-up camera swoop across lower-middle (big & crisp + 360° barrel roll!)
      vp(fromLeft ? 0.22 - jx : 0.78 - jx, 0.65 - jy, 1.28),
      // P4: Joyful climbing arc right above home
      vp(fromLeft ? 0.43 : 0.57, 0.21, 1.07),
      // P5: Exact home landing spot
      { x: 0, y: 0, z: 1.0 },
    ],
  };
}

function catmullRom1D(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function sampleCatmullRom3D(pts: readonly Vec3[], u: number): Vec3 {
  const count = pts.length - 1;
  const scaled = Math.max(0, Math.min(1, u)) * count;
  const seg = Math.min(count - 1, Math.floor(scaled));
  const localT = scaled - seg;
  const p0 = pts[Math.max(0, seg - 1)];
  const p1 = pts[seg];
  const p2 = pts[Math.min(count, seg + 1)];
  const p3 = pts[Math.min(count, seg + 2)];

  return {
    x: catmullRom1D(p0.x, p1.x, p2.x, p3.x, localT),
    y: catmullRom1D(p0.y, p1.y, p2.y, p3.y, localT),
    z: catmullRom1D(p0.z, p1.z, p2.z, p3.z, localT),
  };
}

interface UseAgentBuddyParams {
  stageRef: RefObject<HTMLDivElement | null>;
  arenaRef: RefObject<HTMLDivElement | null>;
  buddyRef: RefObject<HTMLButtonElement | null>;
  tailGroupRef: RefObject<SVGGElement | null>;
  hatGroupRef: RefObject<SVGGElement | null>;
  pomRef: RefObject<SVGCircleElement | null>;
  faceWrapRef: RefObject<HTMLDivElement | null>;
  peekerSvgRef: RefObject<SVGSVGElement | null>;
  pinchBridgeRef: RefObject<SVGPathElement | null>;
  shadowRef: RefObject<HTMLDivElement | null>;
  dropletRefs: readonly RefObject<SVGCircleElement | null>[];
  snowRefs: readonly RefObject<SVGCircleElement | null>[];
  stopRefs: readonly RefObject<SVGStopElement | null>[];
  dropStopRefs: readonly RefObject<SVGStopElement | null>[];
  palette: BuddyPalette;
}

interface TailDroplet {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  baseR: number;
}

/**
 * Autonomous creature brain + spring physics for the Docs AI Agent Buddy:
 * - Idle wandering hops (left / right / center) with anticipation squash + curious glances + sleepy nap
 * - Pick-up, drag, and elastic toss physics
 * - Page-aware cursor tracking, petting, rapid-poke dizzy, scroll inertia, and seamless RGB color morphing
 */
export function useAgentBuddy({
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
  palette,
}: UseAgentBuddyParams) {
  const [mood, setMood] = useState<BuddyMood>("idle");
  const [caption, setCaption] = useState<string>(DEFAULT_MOOD_CAPTIONS.idle);
  const [isBlinking, setIsBlinking] = useState(false);
  const [showPeeker, setShowPeeker] = useState(false);

  const showPeekerRef = useRef(false);
  showPeekerRef.current = showPeeker;
  const wasScrolledPastRef = useRef(false);
  const peekerTimerRef = useRef(0);

  const moodRef = useRef<BuddyMood>("idle");
  moodRef.current = mood;

  const targetPaletteRef = useRef(palette);
  targetPaletteRef.current = palette;

  const moodLockUntilRef = useRef(0);
  const lastActivityRef = useRef(performance.now());
  const idlePhaseRef = useRef(0);
  const idleBlendRef = useRef(0);
  const anchorXRef = useRef(0);

  const pokeTimesRef = useRef<number[]>([]);
  const petStreakRef = useRef(0);
  const lastPetAtRef = useRef(0);
  const lastPetDirRef = useRef(0);
  const hoverStartAtRef = useRef(0);
  const isHoveringBuddyRef = useRef(false);
  const hoverZoneRef = useRef<"none" | "buddy" | "ui">("none");
  const uiHoverStartedAtRef = useRef(0);
  const lastPointerRef = useRef({ x: 0, y: 0, active: false });
  const lastTickleAtRef = useRef(0);
  const sneezeRef = useRef<{ phase: "none" | "windup" | "shake"; startAt: number }>({
    phase: "none",
    startAt: 0,
  });
  const wakeSceneRef = useRef<{ phase: "none" | "caught" | "wipe"; startAt: number }>({
    phase: "none",
    startAt: 0,
  });
  const entranceRef = useRef<{
    active: boolean;
    started: boolean;
    startAt: number;
    dir: 1 | -1;
    waypoints: Vec3[];
    zScale: number;
    opacity: number;
    loopSpinDeg: number;
    flightStretch: number;
    loopSnowFired: boolean;
    lastFlightSnowAt: number;
  }>({
    active: false,
    started: false,
    startAt: 0,
    dir: 1,
    waypoints: [],
    zScale: 1,
    opacity: 1,
    loopSpinDeg: 0,
    flightStretch: 0,
    loopSnowFired: false,
    lastFlightSnowAt: 0,
  });

  // Grab / drag / toss state
  const dragRef = useRef({
    isDown: false,
    isDragging: false,
    downTime: 0,
    startX: 0,
    startY: 0,
    offsetX: 0,
    offsetY: 0,
    lastClientX: 0,
    lastClientY: 0,
    throwVx: 0,
    throwVy: 0,
  });

  const springRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    sx: 1,
    sy: 1,
    vsx: 0,
    vsy: 0,
    rot: 0,
    vrot: 0,
    yaw: -0.92, // -0.92 = tail visible on right by default; +0.92 = tail on left when pacing right
    vYaw: 0,
    targetYaw: -0.92,
    tailWag: 0,
    pomX: 0,
    pomY: 0,
    vPomX: 0,
    vPomY: 0,
    faceX: 0,
    faceY: 0,
    faceRot: 0,
    targetFaceRot: 0,
    faceScaleX: 1,
    targetFaceScaleX: 1,
    targetX: 0,
    targetY: 0,
    targetFaceX: 0,
    targetFaceY: 0,
    targetPupilX: 0,
    targetPupilY: 0,
  });

  const dropletsRef = useRef<TailDroplet[]>(
    Array.from({ length: 6 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      age: 0,
      maxAge: 0.9,
      baseR: 6,
    })),
  );
  const snowFlakesRef = useRef<TailDroplet[]>(
    Array.from({ length: 6 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      age: 0,
      maxAge: 1.1,
      baseR: 3.5,
    })),
  );
  const lastDropletAtRef = useRef(0);

  const spawnSnowPuff = useCallback(
    (originX: number, originY: number, count = 4) => {
      let spawned = 0;
      for (const flake of snowFlakesRef.current) {
        if (flake.active) continue;
        flake.active = true;
        flake.x = originX + (Math.random() - 0.5) * 14;
        flake.y = originY + (Math.random() - 0.5) * 8;
        flake.vx = (Math.random() - 0.5) * 75;
        flake.vy = -38 - Math.random() * 42;
        flake.age = 0;
        flake.maxAge = 0.95 + Math.random() * 0.45;
        flake.baseR = 2.4 + Math.random() * 2.2;
        spawned += 1;
        if (spawned >= count) break;
      }
    },
    [],
  );

  const colorStateRef = useRef({
    stops: palette.stops.map((c) => [...c] as RGB) as [RGB, RGB, RGB, RGB],
    glow: [...palette.glowRgb] as RGB,
  });

  const setMoodWithCaption = useCallback(
    (nextMood: BuddyMood, customCaption?: string, lockMs = 0) => {
      setMood(nextMood);
      setCaption(customCaption ?? DEFAULT_MOOD_CAPTIONS[nextMood]);
      if (lockMs > 0) {
        moodLockUntilRef.current = performance.now() + lockMs;
      }
    },
    [],
  );

  // Natural random blinking
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let blinkTimeout = 0;
    let openTimeout = 0;

    const scheduleBlink = () => {
      const wait = 2400 + Math.random() * 2900;
      blinkTimeout = window.setTimeout(() => {
        if (moodRef.current !== "sleepy" && moodRef.current !== "deepSleep") {
          setIsBlinking(true);
          openTimeout = window.setTimeout(() => {
            setIsBlinking(false);
            scheduleBlink();
          }, 115);
        } else {
          scheduleBlink();
        }
      }, wait);
    };
    scheduleBlink();

    return () => {
      window.clearTimeout(blinkTimeout);
      window.clearTimeout(openTimeout);
    };
  }, []);

  // Main physics + autonomous idle brain + global cursor/scroll listeners
  useEffect(() => {
    const stage = stageRef.current;
    const buddy = buddyRef.current;
    if (!stage || !buddy) return;

    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let isVisible = true;
    let isTabVisible = document.visibilityState === "visible";
    let rafId = 0;
    let lastTs = performance.now();
    let lastScrollY = window.scrollY;
    let cachedArenaW = arenaRef.current?.clientWidth || 440;
    let lastPx = Number.NaN;
    let lastPy = Number.NaN;

    const onResize = () => {
      cachedArenaW = arenaRef.current?.clientWidth || 440;
    };

    // 4-second cinematic full-viewport 3D wandering entrance once per session (skipped for reduced motion)
    if (!reducedMotion && !hasPlayedBuddyEntrance && !entranceRef.current.started) {
      const rect = buddy.getBoundingClientRect();
      const homeX = rect.left + rect.width * 0.5;
      const homeY = rect.top + rect.height * 0.5;
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      const { waypoints, dir } = buildEntranceWaypoints(homeX, homeY, vw, vh);
      const first = waypoints[0];
      const s0 = springRef.current;
      s0.x = first.x;
      s0.y = first.y;
      s0.targetX = first.x;
      s0.targetY = first.y;
      s0.yaw = dir === 1 ? 0.92 : -0.92;
      s0.targetYaw = s0.yaw;
      entranceRef.current = {
        active: true,
        started: true,
        startAt: lastTs,
        dir,
        waypoints,
        zScale: first.z,
        opacity: 0,
        loopSpinDeg: 0,
        flightStretch: 0,
        loopSnowFired: false,
        lastFlightSnowAt: lastTs,
      };
      setMoodWithCaption("curious", "ooh, exploring the whole page...", ENTRANCE_DURATION_MS + 250);
    }

    const lerpRgb = (curr: RGB, target: RGB, factor: number) => {
      curr[0] += (target[0] - curr[0]) * factor;
      curr[1] += (target[1] - curr[1]) * factor;
      curr[2] += (target[2] - curr[2]) * factor;
    };

    const wakeFromSleep = (now: number, s: typeof springRef.current) => {
      if (moodRef.current === "deepSleep") {
        // Caught drooling! 3-beat comedy scene: startled jump -> frantic wipe -> innocent bounce
        wakeSceneRef.current = { phase: "caught", startAt: now };
        s.sx = 0.84;
        s.sy = 1.24;
        s.vy -= 210;
        s.vrot += 95;
        setMoodWithCaption("caught", "WAIT—I WAS AWAKE!!", 2600);
      } else if (moodRef.current === "sleepy") {
        s.vsx += 0.45;
        s.vsy += 0.65;
        s.vy -= 65;
        setMoodWithCaption("curious", "oh! hey, you're back!", 1100);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      // Corner peeker live eye tracking (zero layout reads, zero rAF, zero React re-renders)
      if (showPeekerRef.current && peekerSvgRef.current && !reducedMotion) {
        const px = window.innerWidth - 67;
        const py = window.innerHeight - 24;
        const pdx = event.clientX - px;
        const pdy = event.clientY - py;
        const pdist = Math.hypot(pdx, pdy);
        const pangle = Math.atan2(pdy, pdx);
        const preach = Math.min(pdist / 220, 1);
        peekerSvgRef.current.style.setProperty("--peeker-px", `${(Math.cos(pangle) * preach * 3.2).toFixed(1)}px`);
        peekerSvgRef.current.style.setProperty("--peeker-py", `${(Math.sin(pangle) * preach * 2.5).toFixed(1)}px`);
      }

      if (!isVisible && !dragRef.current.isDown) {
        return;
      }

      const now = performance.now();
      const s = springRef.current;
      const d = dragRef.current;

      // Active drag / pick-up physics
      if (d.isDown) {
        const moved = Math.hypot(event.clientX - d.startX, event.clientY - d.startY);
        if (!d.isDragging && moved > 6) {
          d.isDragging = true;
          sneezeRef.current.phase = "none";
          wakeSceneRef.current.phase = "none";
          setMoodWithCaption("held", "wheee!! careful where you toss me!", 0);
        }
        if (d.isDragging) {
          lastActivityRef.current = now;
          const dvx = (event.clientX - d.lastClientX) * 24;
          const dvy = (event.clientY - d.lastClientY) * 24;
          d.throwVx = d.throwVx * 0.65 + dvx * 0.35;
          d.throwVy = d.throwVy * 0.65 + dvy * 0.35;
          d.lastClientX = event.clientX;
          d.lastClientY = event.clientY;

          const clampedX = Math.max(-145, Math.min(145, event.clientX - d.startX + d.offsetX));
          const clampedY = Math.max(-75, Math.min(65, event.clientY - d.startY + d.offsetY));
          anchorXRef.current = clampedX;
          s.targetX = clampedX;
          s.targetY = clampedY;
          s.x = clampedX;
          s.y = clampedY;
          s.sx = 0.93;
          s.sy = 1.09;
          s.targetFaceX = Math.max(-12, Math.min(12, d.throwVx * 0.02));
          s.targetFaceY = Math.max(-8, Math.min(8, d.throwVy * 0.02));
          s.targetPupilX = Math.max(-4.5, Math.min(4.5, d.throwVx * 0.01));
          s.targetPupilY = Math.max(-3.5, Math.min(3.5, d.throwVy * 0.01));
          return;
        }
      }

      if (entranceRef.current.active && !d.isDown) {
        return;
      }

      lastActivityRef.current = now;
      wakeFromSleep(now, s);

      // Measure relative to current buddy center so moving cursor never causes a sudden jump!
      const rect = buddy.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = event.clientX - cx;
      const dy = event.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const reach = Math.min(dist / 260, 1);

      // Lean smoothly from current wandering anchor; turn tail smoothly ONLY outside +-90px deadzone
      s.targetX = anchorXRef.current + Math.cos(angle) * reach * 18;
      s.targetY = Math.sin(angle) * reach * 11;
      const cursorYaw = Math.max(-0.55, Math.min(0.55, (dx / 240) * 0.55));
      if (dx > 90) {
        s.targetYaw = 0.88;
      } else if (dx < -90) {
        s.targetYaw = -0.88;
      }
      s.targetFaceX = Math.cos(angle) * Math.min(dist / 145, 1) * 16;
      s.targetFaceY = Math.sin(angle) * Math.min(dist / 145, 1) * 11;
      s.targetFaceRot = cursorYaw * 8;
      s.targetFaceScaleX = 1 - Math.abs(cursorYaw) * 0.14;
      s.targetPupilX = Math.cos(angle) * Math.min(dist / 80, 1) * 4.8;
      s.targetPupilY = Math.sin(angle) * Math.min(dist / 80, 1) * 3.8;

      const prev = lastPointerRef.current;
      const moveX = prev.active ? event.clientX - prev.x : 0;
      lastPointerRef.current = { x: event.clientX, y: event.clientY, active: true };

      // Tail tickle hotspot: hovering/wiggling directly over the visible tail tip!
      const tailSide = -s.yaw;
      const tailScreenX = cx + tailSide * 80;
      const tailScreenY = cy + 34;
      const tailDist = Math.hypot(event.clientX - tailScreenX, event.clientY - tailScreenY);
      if (
        tailDist < 34 &&
        Math.abs(tailSide) > 0.45 &&
        Math.abs(moveX) > 1.5 &&
        now - lastTickleAtRef.current > 1100 &&
        sneezeRef.current.phase === "none"
      ) {
        lastTickleAtRef.current = now;
        s.vy -= 145;
        s.sx = 1.18;
        s.sy = 0.84;
        s.vrot -= Math.sign(tailSide) * 125;
        setMoodWithCaption("happy", "hey!! that tickles!!", 1300);
        return;
      }

      // Inside buddy body: blissful petting -> sudden sneeze / dog shake-off after ~11 continuous pats
      if (dist < 88) {
        hoverZoneRef.current = "buddy";
        uiHoverStartedAtRef.current = 0;
        if (!isHoveringBuddyRef.current) {
          isHoveringBuddyRef.current = true;
          hoverStartAtRef.current = now;
        }
        const dir = Math.sign(moveX);
        if (
          dir !== 0 &&
          dir !== lastPetDirRef.current &&
          Math.abs(moveX) > 2 &&
          sneezeRef.current.phase === "none"
        ) {
          lastPetDirRef.current = dir;
          hoverStartAtRef.current = now;
          if (now - lastPetAtRef.current > 2800) {
            petStreakRef.current = 0;
          }
          lastPetAtRef.current = now;
          petStreakRef.current += 1;

          s.vsx += 0.42;
          s.vsy -= 0.36;

          const count = petStreakRef.current;
          if (count >= 11) {
            petStreakRef.current = 0;
            sneezeRef.current = { phase: "windup", startAt: now };
            setMoodWithCaption("squish", "a-a-ah...", 2400);
          } else if (count >= 3 && moodRef.current !== "happy") {
            s.vy -= 105;
            setMoodWithCaption("happy", "hehe feels nice!", 1800);
          } else if (count >= 3) {
            moodLockUntilRef.current = now + 1400;
          }
        }
        return;
      }

      isHoveringBuddyRef.current = false;
      hoverStartAtRef.current = 0;

      if (now - lastPetAtRef.current > 2600) {
        petStreakRef.current = 0;
      }
      if (now <= moodLockUntilRef.current) return;

      const el = event.target instanceof HTMLElement ? event.target : null;
      if (el?.closest(".ui-code-block")) {
        if (hoverZoneRef.current !== "ui") uiHoverStartedAtRef.current = now;
        hoverZoneRef.current = "ui";
        setMoodWithCaption("proud", "Copy that prompt — I'll handle the rest!");
        return;
      }
      if (el?.closest(".docs-agent-dock")) {
        if (hoverZoneRef.current !== "ui") uiHoverStartedAtRef.current = now;
        hoverZoneRef.current = "ui";
        setMoodWithCaption("curious", "Pick your agent — I adapt instantly.");
        return;
      }
      if (el?.closest(".docs-right-rail")) {
        if (hoverZoneRef.current !== "ui") uiHoverStartedAtRef.current = now;
        hoverZoneRef.current = "ui";
        setMoodWithCaption("stars", "Picking a component? I'll install it for you!");
        return;
      }
      if (el?.closest(".docs-sidebar")) {
        if (hoverZoneRef.current !== "ui") uiHoverStartedAtRef.current = now;
        hoverZoneRef.current = "ui";
        setMoodWithCaption("curious", "Checking the docs? I know all of this already.");
        return;
      }

      hoverZoneRef.current = "none";
      uiHoverStartedAtRef.current = 0;

      if (event.clientY < 22) {
        setMoodWithCaption("watery", "wait don't close the tab...");
        return;
      }

      if (moodRef.current !== "idle") {
        setMoodWithCaption("idle");
      }
    };

    const onPointerUp = () => {
      const d = dragRef.current;
      if (!d.isDown) return;
      d.isDown = false;

      if (d.isDragging) {
        d.isDragging = false;
        const s = springRef.current;
        // Release toss impulse -> bounces playfully back to center!
        s.vx = Math.max(-680, Math.min(680, d.throwVx));
        s.vy = Math.max(-520, Math.min(520, d.throwVy));
        s.targetX = 0;
        s.targetY = 0;
        s.sx = 1.24;
        s.sy = 0.78;
        s.vrot += s.vx * 0.35;
        const speed = Math.hypot(s.vx, s.vy);
        if (speed > 340) {
          setMoodWithCaption("dizzy", "woaaah what a throw!!", 1800);
        } else {
          setMoodWithCaption("happy", "haha again!!", 1100);
        }
        d.throwVx = 0;
        d.throwVy = 0;
      }
    };

    const onDocMouseLeave = () => {
      if (dragRef.current.isDragging || entranceRef.current.active) return;
      hoverZoneRef.current = "none";
      isHoveringBuddyRef.current = false;
      uiHoverStartedAtRef.current = 0;
      const s = springRef.current;
      s.targetX = 0;
      s.targetY = -4;
      s.targetFaceX = 0;
      s.targetFaceY = -5;
      s.targetPupilX = 0;
      s.targetPupilY = -2;
      if (performance.now() > moodLockUntilRef.current) {
        setMoodWithCaption("watery", "wait don't leave me...");
      }
    };

    const onScroll = () => {
      const nextY = window.scrollY;
      const delta = nextY - lastScrollY;
      lastScrollY = nextY;
      if (Math.abs(delta) > 2 && !dragRef.current.isDragging && !entranceRef.current.active) {
        const s = springRef.current;
        s.vy += Math.max(-160, Math.min(160, delta * 0.95));
        s.vsy += Math.min(0.6, Math.abs(delta) * 0.008);
      }
    };

    const onStageClick = (event: MouseEvent) => {
      const el = event.target instanceof HTMLElement ? event.target : null;
      if (el?.closest(".ui-copy-btn")) {
        const s = springRef.current;
        s.sx = 0.8;
        s.sy = 1.26;
        s.vy -= 225;
        s.vrot += 210;
        setMoodWithCaption("stars", "Copied! Paste it and let me cook.", 1950);
      }
    };

    const runIdleBrain = (now: number, dt: number, s: typeof springRef.current) => {
      if (
        reducedMotion ||
        entranceRef.current.active ||
        dragRef.current.isDragging ||
        sneezeRef.current.phase !== "none" ||
        wakeSceneRef.current.phase !== "none"
      ) {
        return;
      }

      // While actively hovering UI controls (< 4s since last move), stay attentive without pacing;
      // if cursor sits completely still on a button past 4s, release lock so normal idle pacing/sleep takes over.
      if (hoverZoneRef.current === "ui") {
        if (now - lastActivityRef.current < 4000) {
          idleBlendRef.current += (0 - idleBlendRef.current) * (1 - Math.exp(-2.4 * dt));
          anchorXRef.current += (0 - anchorXRef.current) * (1 - Math.exp(-1.5 * dt));
          idlePhaseRef.current = 0;
          return;
        }
        hoverZoneRef.current = "none";
        uiHoverStartedAtRef.current = 0;
      }

      // Never pace away while cursor is parked directly on buddy
      if (hoverZoneRef.current === "buddy") {
        idleBlendRef.current += (0 - idleBlendRef.current) * (1 - Math.exp(-2.4 * dt));
        anchorXRef.current += (0 - anchorXRef.current) * (1 - Math.exp(-1.5 * dt));
        idlePhaseRef.current = 0;
        return;
      }

      const idleMs = now - lastActivityRef.current;

      if (idleMs < 3200) {
        // Smoothly bleed out idle pacing and guide anchor softly toward center (zero blip)
        idleBlendRef.current += (0 - idleBlendRef.current) * (1 - Math.exp(-2.4 * dt));
        anchorXRef.current += (0 - anchorXRef.current) * (1 - Math.exp(-1.5 * dt));
        idlePhaseRef.current = 0;
        return;
      }

      // Cozy nap at 22s ignored -> deep sleep with drool at 30s!
      if (idleMs > 22000) {
        if (idleMs > 30000) {
          if (moodRef.current !== "deepSleep") {
            setMoodWithCaption("deepSleep", "zzz... *drool*...");
          }
        } else if (moodRef.current !== "sleepy") {
          setMoodWithCaption("sleepy", "fine... taking a nap then. zzz");
        }
        anchorXRef.current += (0 - anchorXRef.current) * (1 - Math.exp(-1.2 * dt));
        s.targetX = anchorXRef.current;
        s.targetY = 6;
        s.targetYaw = -0.92;
        s.targetFaceX = 0;
        s.targetFaceY = 4;
        s.targetFaceRot = 4;
        s.targetFaceScaleX = 1;
        s.targetPupilX = 0;
        s.targetPupilY = 2;
        return;
      }

      // Pacing walk-float: starts center -> turns left -> paces left <-> right, giving annoyed side-eye at turns!
      idleBlendRef.current += (1 - idleBlendRef.current) * (1 - Math.exp(-1.6 * dt));
      idlePhaseRef.current += dt * 0.78;

      const phase = idlePhaseRef.current;
      const paceX = -Math.sin(phase) * 96 * idleBlendRef.current;
      const walkVel = -Math.cos(phase); // negative = walking left, positive = walking right
      const walkSpeed = Math.abs(walkVel);
      // Gentle rhythmic float-step bob while pacing
      const walkBobY = -Math.abs(Math.sin(phase * 5.0)) * 7.5 * walkSpeed * idleBlendRef.current;

      anchorXRef.current = paceX;
      s.targetX = paceX;
      s.targetY = walkBobY;

      // Keep sus expression throughout idle pacing, alternating left brow <-> right brow + subtle alive eye darts
      const browBeat = Math.floor((idleMs - 3200) / 2600) % 2;
      const idleSusMood: BuddyMood = browBeat === 0 ? "sus" : "susRight";
      const eyeScanX = Math.sin(now * 0.0024) * 2.2;
      const eyeScanY = Math.cos(now * 0.0017) * 1.6 - 0.8;

      if (walkSpeed < 0.34) {
        // Paused at left or right edge -> glances back at user with alternating sus eyebrow
        const sideDir = paceX < 0 ? 1 : -1;
        s.targetYaw = sideDir * 0.45;
        s.targetFaceX = sideDir * 10 * idleBlendRef.current;
        s.targetFaceY = -1;
        s.targetFaceRot = sideDir * 4;
        s.targetFaceScaleX = 0.96;
        s.targetPupilX = (sideDir * 4.2 + eyeScanX * 0.45) * idleBlendRef.current;
        s.targetPupilY = eyeScanY * idleBlendRef.current;
      } else {
        // Pacing left <-> right while keeping sus expression & subtle scanning eyes
        const facing = Math.sign(walkVel);
        s.targetYaw = facing * 0.92;
        s.targetFaceX = facing * 30 * idleBlendRef.current;
        s.targetFaceY = -1.5;
        s.targetFaceRot = facing * 7 * idleBlendRef.current;
        s.targetFaceScaleX = 1 - 0.2 * idleBlendRef.current;
        s.targetPupilX = (facing * 3.8 + eyeScanX * 0.65) * idleBlendRef.current;
        s.targetPupilY = eyeScanY * idleBlendRef.current;
      }

      if (moodRef.current !== idleSusMood && now > moodLockUntilRef.current) {
        setMoodWithCaption(
          idleSusMood,
          browBeat === 0 ? "hello?? still ignoring me?" : "fine, i'll just pace over here...",
        );
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      const s = springRef.current;

      if (moodLockUntilRef.current > 0 && now > moodLockUntilRef.current) {
        moodLockUntilRef.current = 0;
        setMoodWithCaption("idle");
      }

      // Hovering still right on top of buddy without poking/petting for ~1s -> unmistakable sus stare!
      if (
        !entranceRef.current.active &&
        isHoveringBuddyRef.current &&
        !dragRef.current.isDragging &&
        hoverStartAtRef.current > 0 &&
        now - hoverStartAtRef.current > 1050 &&
        now > moodLockUntilRef.current &&
        moodRef.current !== "sus"
      ) {
        setMoodWithCaption("sus", "uhh... why are you staring at me?");
      }

      runIdleBrain(now, dt, s);

      const ent = entranceRef.current;
      if (ent.active) {
        const elapsed = now - ent.startAt;
        // Mark played after initial frame so React Strict Mode double-mount still runs entrance once
        if (elapsed > 150) {
          hasPlayedBuddyEntrance = true;
        }
        const rawT = Math.max(0, Math.min(1, elapsed / ENTRANCE_DURATION_MS));
        // Smooth deceleration into landing without ever stalling mid-flight
        const pathU = 1 - Math.pow(1 - rawT, 1.5);
        const pos = sampleCatmullRom3D(ent.waypoints, pathU);
        const safeDt = Math.max(dt, 0.008);
        const vx = (pos.x - s.x) / safeDt;
        const vy = (pos.y - s.y) / safeDt;
        const speed = Math.hypot(vx, vy);

        s.x = pos.x;
        s.y = pos.y;
        s.vx = vx;
        s.vy = vy;
        s.targetX = pos.x;
        s.targetY = pos.y;

        ent.zScale = pos.z;
        ent.opacity = Math.min(1, elapsed / 260);
        ent.flightStretch = Math.min(0.11, speed * 0.00016);

        // Jolly celebratory 360-degree barrel roll right during the close-camera swoop!
        if (rawT >= 0.54 && rawT <= 0.76) {
          const sp = (rawT - 0.54) / 0.22;
          const easedSp = sp * sp * (3 - 2 * sp);
          ent.loopSpinDeg = ent.dir * easedSp * 360;
          if (!ent.loopSnowFired && rawT >= 0.6) {
            ent.loopSnowFired = true;
            const arenaW = arenaRef.current?.clientWidth ?? 440;
            spawnSnowPuff(arenaW * 0.5 + s.x, 95 + s.y, 6);
            setMoodWithCaption("stars", "wheee!! coming in hot!", 1900);
          }
        } else {
          ent.loopSpinDeg = 0;
        }

        // Gentle festive snow sparkle trail during wide roller-coaster flight
        if (rawT > 0.16 && rawT < 0.84 && now - ent.lastFlightSnowAt > 360) {
          ent.lastFlightSnowAt = now;
          const arenaW = arenaRef.current?.clientWidth ?? 440;
          spawnSnowPuff(arenaW * 0.5 + s.x, 86 + s.y, 1);
        }

        if (Math.abs(vx) > 18) {
          s.targetYaw = Math.sign(vx) * 0.92;
        }
        s.targetFaceX = Math.max(-28, Math.min(28, vx * 0.05));
        s.targetFaceY = Math.max(-12, Math.min(12, vy * 0.04));
        s.targetFaceRot = Math.max(-10, Math.min(10, vx * 0.018));
        s.targetFaceScaleX = 1 - Math.min(0.2, Math.abs(vx) * 0.0004);
        s.targetPupilX = Math.max(-4.8, Math.min(4.8, vx * 0.014));
        s.targetPupilY = Math.max(-3.5, Math.min(3.5, vy * 0.012));

        if (rawT >= 1) {
          ent.active = false;
          ent.zScale = 1;
          ent.opacity = 1;
          ent.loopSpinDeg = 0;
          ent.flightStretch = 0;
          anchorXRef.current = 0;
          s.x = 0;
          s.y = 0;
          s.targetX = 0;
          s.targetY = 0;
          s.vx = vx * 0.2;
          s.vy = 52;
          s.sx = 1.22;
          s.sy = 0.78;
          s.vPomX += ent.dir * 165;
          s.vPomY -= 130;
          s.targetYaw = -0.92;
          s.targetFaceX = 0;
          s.targetFaceY = 0;
          s.targetFaceRot = 0;
          s.targetFaceScaleX = 1;
          s.targetPupilX = 0;
          s.targetPupilY = 0;
          lastActivityRef.current = now;
          setMoodWithCaption("happy", "ta-da!! ready to code?", 1800);
        }
      } else if (!dragRef.current.isDragging) {
        // Silky, non-blipy adaptive spring (smooth acceleration + gentle settle)
        s.vx += ((s.targetX - s.x) * 68 - s.vx * 10.5) * dt;
        s.vy += ((s.targetY - s.y) * 68 - s.vy * 10.5) * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }

      s.vsx += ((1 - s.sx) * 255 - s.vsx * 11) * dt;
      s.vsy += ((1 - s.sy) * 255 - s.vsy * 11) * dt;
      s.sx += s.vsx * dt;
      s.sy += s.vsy * dt;

      const targetRot = dragRef.current.isDragging
        ? Math.max(-22, Math.min(22, dragRef.current.throwVx * 0.03))
        : Math.max(-18, Math.min(18, s.vx * 0.075));
      s.vrot += ((targetRot - s.rot) * 145 - s.vrot * 10.5) * dt;
      s.rot += s.vrot * dt;

      const faceLerp = 1 - Math.exp(-11 * dt);
      s.faceX += (s.targetFaceX - s.faceX) * faceLerp;
      s.faceY += (s.targetFaceY - s.faceY) * faceLerp;
      s.faceRot += (s.targetFaceRot - s.faceRot) * faceLerp;
      s.faceScaleX += (s.targetFaceScaleX - s.faceScaleX) * faceLerp;

      // Critically damped 2nd-order yaw spring: accelerates smoothly from 0 and cushions into place (zero jerk!)
      s.vYaw += ((s.targetYaw - s.yaw) * 28 - s.vYaw * 10.5) * dt;
      s.yaw += s.vYaw * dt;

      // Sneeze / dog shake-off 2-beat state machine
      let sneezeRotOffset = 0;
      let sneezeScaleX = 1;
      let sneezeScaleY = 1;
      const sn = sneezeRef.current;
      if (sn.phase === "windup") {
        const elapsedSn = now - sn.startAt;
        const p = Math.min(1, elapsedSn / 420);
        sneezeScaleX = 1 - p * 0.12;
        sneezeScaleY = 1 + p * 0.15;
        sneezeRotOffset = -p * 11;
        if (elapsedSn >= 420) {
          sn.phase = "shake";
          sn.startAt = now;
          s.sx = 1.24;
          s.sy = 0.78;
          setMoodWithCaption("squish", "ACHOO!! *shake shake*", 1900);
          // Puff 3 tiny droplets + festive snow from hat on sneeze!
          const arenaW = arenaRef.current?.clientWidth ?? 440;
          spawnSnowPuff(arenaW * 0.5 + s.x + 36, 26 + s.y, 4);
          s.vPomX += 180;
          s.vPomY -= 160;
          const tailSide = s.yaw <= 0 ? 1 : -1;
          for (let k = 0; k < 3; k++) {
            const slot = dropletsRef.current.find((d) => !d.active);
            if (!slot) break;
            slot.active = true;
            slot.x = arenaW * 0.5 + s.x + tailSide * 74;
            slot.y = 114 + s.y;
            slot.vx = tailSide * (45 + k * 24);
            slot.vy = -22 - k * 14;
            slot.age = 0;
            slot.maxAge = 0.65;
            slot.baseR = 3.8 + k * 0.8;
          }
        }
      } else if (sn.phase === "shake") {
        const elapsedSn = now - sn.startAt;
        const decay = Math.max(0, 1 - elapsedSn / 560);
        sneezeRotOffset = Math.sin(elapsedSn * 0.055) * 18 * decay;
        sneezeScaleX = 1 + Math.cos(elapsedSn * 0.055) * 0.09 * decay;
        sneezeScaleY = 1 - Math.cos(elapsedSn * 0.055) * 0.07 * decay;
        if (elapsedSn >= 560) {
          sn.phase = "none";
          setMoodWithCaption("happy", "excuse me hehe", 1300);
        }
      }

      // Caught-drooling wake-up 3-beat scene (caught -> frantic wipe -> innocent happy act)
      const ws = wakeSceneRef.current;
      if (ws.phase === "caught") {
        const elapsedW = now - ws.startAt;
        if (elapsedW >= 420) {
          ws.phase = "wipe";
          ws.startAt = now;
          setMoodWithCaption("wipe", "*wipe wipe* nothing to see here...", 2100);
          // Fling a tiny drool droplet off chin during wipe!
          const arenaW = arenaRef.current?.clientWidth ?? 440;
          const slot = dropletsRef.current.find((d) => !d.active);
          if (slot) {
            slot.active = true;
            slot.x = arenaW * 0.5 + s.x + 12;
            slot.y = 104 + s.y;
            slot.vx = 95;
            slot.vy = -35;
            slot.age = 0;
            slot.maxAge = 0.55;
            slot.baseR = 4.2;
          }
        }
      } else if (ws.phase === "wipe") {
        const elapsedW = now - ws.startAt;
        const decay = Math.max(0, 1 - elapsedW / 520);
        sneezeRotOffset += Math.sin(elapsedW * 0.045) * 14 * decay;
        sneezeScaleX *= 1 + Math.cos(elapsedW * 0.045) * 0.06 * decay;
        if (elapsedW >= 520) {
          ws.phase = "none";
          s.vy -= 115;
          setMoodWithCaption("happy", "totally wasn't drooling, ready to code!!", 1500);
        }
      }

      // Smooth RGB gradient morph — only writes SVG stop attributes while actively converging
      const cFactor = reducedMotion ? 1 : 1 - Math.exp(-5.0 * dt);
      const targetPal = targetPaletteRef.current;
      const cs = colorStateRef.current;
      let colorDirty = false;
      for (let i = 0; i < 4; i++) {
        for (let ch = 0; ch < 3; ch++) {
          if (Math.abs(targetPal.stops[i][ch] - cs.stops[i][ch]) > 0.25) {
            colorDirty = true;
            break;
          }
        }
        if (colorDirty) break;
      }
      if (colorDirty) {
        for (let i = 0; i < 4; i++) {
          lerpRgb(cs.stops[i], targetPal.stops[i], cFactor);
          stopRefs[i]?.current?.setAttribute("stop-color", rgbStr(cs.stops[i]));
        }
        lerpRgb(cs.glow, targetPal.glowRgb, cFactor);
        dropStopRefs[0]?.current?.setAttribute("stop-color", rgbStr(cs.stops[1]));
        dropStopRefs[1]?.current?.setAttribute("stop-color", rgbStr(cs.stops[3]));
      }

      const m = moodRef.current;
      const isAsleep = m === "sleepy" || m === "deepSleep";
      const breathSpeed = isAsleep ? 0.0017 : 0.003;
      const idleBob = reducedMotion || dragRef.current.isDragging ? 0 : Math.sin(now * breathSpeed) * 5;
      const idleBreath = reducedMotion ? 1 : 1 + Math.sin(now * breathSpeed + 0.6) * (isAsleep ? 0.032 : 0.02);

      // Exact rotated + scaled tail-tip position from SVG (188, 122) relative to pivot (106, 69) -> arena (arenaW/2, 95)
      const arenaW = cachedArenaW;
      const tailDir = -s.yaw;
      const totalRotDeg = s.rot + sneezeRotOffset + ent.loopSpinDeg;
      const rad = (totalRotDeg * Math.PI) / 180;
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      const localTipX = 80 * tailDir * s.sx;
      const localTipY = 53 * s.sy;
      const tipX = arenaW * 0.5 + s.x + (localTipX * cosR - localTipY * sinR) * ent.zScale;
      const tipY = 95 + s.y + idleBob + (localTipX * sinR + localTipY * cosR) * ent.zScale;

      const horizSpeed = Math.abs(s.vx);
      const isEntranceTrailing = ent.active && ent.zScale > 0.4 && Math.hypot(s.vx, s.vy) > 55;
      if (
        !reducedMotion &&
        ((idleBlendRef.current > 0.35 && Math.abs(tailDir) > 0.45 && horizSpeed > 14) ||
          isEntranceTrailing) &&
        now - lastDropletAtRef.current > (isEntranceTrailing ? 165 : 270)
      ) {
        const slot = dropletsRef.current.find((drop) => !drop.active);
        if (slot) {
          lastDropletAtRef.current = now;
          slot.active = true;
          // Spawn directly inside the tail tip so the droplet stretches & pinches off cleanly!
          slot.x = tipX;
          slot.y = tipY;
          slot.vx = Math.sign(tailDir || 1) * (24 + Math.random() * 12);
          slot.vy = -4 - Math.random() * 6;
          slot.age = 0;
          slot.maxAge = 0.9 + Math.random() * 0.25;
          slot.baseR = (5.6 + Math.random() * 1.6) * ent.zScale;
        }
      }

      // Update active droplets + track nearest separating droplet for real liquid pinch-off bridge
      let bridgeDrop: TailDroplet | null = null;
      let bridgeDist = Infinity;
      let bridgeR = 0;
      const maxBridgeDist = 28 * ent.zScale;

      for (let i = 0; i < dropletsRef.current.length; i++) {
        const drop = dropletsRef.current[i];
        if (!drop.active) continue;
        const circleEl = dropletRefs[i]?.current;
        if (!circleEl) continue;
        drop.age += dt;
        if (drop.age >= drop.maxAge) {
          drop.active = false;
          circleEl.setAttribute("opacity", "0");
          continue;
        }
        drop.x += drop.vx * dt;
        drop.y += drop.vy * dt;
        drop.vx *= 1 - 1.5 * dt;
        const progress = drop.age / drop.maxAge;
        const r = Math.max(0.8, drop.baseR * (1 - progress * 0.8));
        const op = Math.sin(Math.min(1, progress * 5) * Math.PI * 0.5) * (1 - progress) * 0.95;
        circleEl.setAttribute("cx", drop.x.toFixed(1));
        circleEl.setAttribute("cy", drop.y.toFixed(1));
        circleEl.setAttribute("r", r.toFixed(2));
        circleEl.setAttribute("opacity", op.toFixed(3));

        const dTip = Math.hypot(drop.x - tipX, drop.y - tipY);
        if (dTip > 1.5 && dTip < maxBridgeDist && dTip < bridgeDist) {
          bridgeDist = dTip;
          bridgeDrop = drop;
          bridgeR = r;
        }
      }

      // Concave vector metaball liquid neck connecting tail tip <-> pinching droplet
      if (pinchBridgeRef.current) {
        if (bridgeDrop) {
          const ux = (bridgeDrop.x - tipX) / bridgeDist;
          const uy = (bridgeDrop.y - tipY) / bridgeDist;
          const nx = -uy;
          const ny = ux;
          const tNeck = 1 - bridgeDist / maxBridgeDist;
          const r1 = 6.8 * ent.zScale * (0.55 + tNeck * 0.45);
          const r2 = bridgeR * (0.7 + tNeck * 0.28);
          const midX = (tipX + bridgeDrop.x) * 0.5;
          const midY = (tipY + bridgeDrop.y) * 0.5;
          // Pinch waist thins smoothly to a pinpoint right before snapping off!
          const waist = Math.max(0.35, Math.min(r1, r2) * tNeck * 0.65);

          const p1x = tipX + nx * r1;
          const p1y = tipY + ny * r1;
          const p2x = bridgeDrop.x + nx * r2;
          const p2y = bridgeDrop.y + ny * r2;
          const p3x = bridgeDrop.x - nx * r2;
          const p3y = bridgeDrop.y - ny * r2;
          const p4x = tipX - nx * r1;
          const p4y = tipY - ny * r1;

          const cTopX = midX + nx * waist;
          const cTopY = midY + ny * waist;
          const cBotX = midX - nx * waist;
          const cBotY = midY - ny * waist;

          pinchBridgeRef.current.setAttribute(
            "d",
            `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${cTopX.toFixed(1)} ${cTopY.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)} L ${p3x.toFixed(1)} ${p3y.toFixed(1)} Q ${cBotX.toFixed(1)} ${cBotY.toFixed(1)} ${p4x.toFixed(1)} ${p4y.toFixed(1)} Z`,
          );
          pinchBridgeRef.current.setAttribute("opacity", Math.min(0.95, tNeck * 1.4).toFixed(3));
        } else if (pinchBridgeRef.current.getAttribute("opacity") !== "0") {
          pinchBridgeRef.current.setAttribute("opacity", "0");
        }
      }

      if (buddyRef.current) {
        const stretchX = 1 + ent.flightStretch;
        const stretchY = 1 - ent.flightStretch * 0.65;
        const finalScaleX = s.sx * idleBreath * sneezeScaleX * ent.zScale * stretchX;
        const finalScaleY = (s.sy / idleBreath) * sneezeScaleY * ent.zScale * stretchY;
        const totalRot = s.rot + sneezeRotOffset + ent.loopSpinDeg;
        // Pure GPU-composited transform + opacity only (zero per-frame CSS filter rasterization!)
        buddyRef.current.style.transform = `translate3d(${s.x.toFixed(2)}px, ${(s.y + idleBob).toFixed(2)}px, 0) rotate(${totalRot.toFixed(2)}deg) scale(${finalScaleX.toFixed(3)}, ${finalScaleY.toFixed(3)})`;
        const depthOpacity = ent.active
          ? Math.min(1, (0.52 + ent.zScale * 0.6) * ent.opacity)
          : 1;
        buddyRef.current.style.opacity = ent.active ? depthOpacity.toFixed(3) : "";
      }

      if (faceWrapRef.current) {
        faceWrapRef.current.style.transform = `translate3d(${s.faceX.toFixed(2)}px, ${s.faceY.toFixed(2)}px, 0) rotate(${s.faceRot.toFixed(2)}deg) scaleX(${s.faceScaleX.toFixed(3)})`;
      }

      // Direct GPU CSS-var pupil sync (zero React setState re-renders!)
      const nextPx = Math.round(s.targetPupilX * 10) / 10;
      const nextPy = Math.round(s.targetPupilY * 10) / 10;
      if (nextPx !== lastPx || nextPy !== lastPy) {
        lastPx = nextPx;
        lastPy = nextPy;
        const pxStr = `${nextPx}px`;
        const pyStr = `${nextPy}px`;
        if (faceWrapRef.current) {
          faceWrapRef.current.style.setProperty("--px", pxStr);
          faceWrapRef.current.style.setProperty("--py", pyStr);
        }
        if (peekerSvgRef.current) {
          peekerSvgRef.current.style.setProperty("--px", pxStr);
          peekerSvgRef.current.style.setProperty("--py", pyStr);
        }
      }

      if (tailGroupRef.current) {
        // Tail orbits 180deg opposite the face behind the solid circle + gentle wag rotation
        const wagFreq = m === "happy" || m === "stars" ? 0.016 : 0.0065;
        const wagAmp = m === "happy" || m === "stars" ? 11 : m === "watery" ? 2 : 5;
        s.tailWag = Math.sin(now * wagFreq) * wagAmp;
        const tailScale = -s.yaw;
        tailGroupRef.current.setAttribute(
          "transform",
          `translate(106 0) scale(${tailScale.toFixed(3)} 1) translate(-106 0) rotate(${s.tailWag.toFixed(1)} 106 112)`,
        );
      }

      // Santa hat tilt + secondary spring lag on dangling pom-pom
      if (hatGroupRef.current) {
        const hatTilt = s.yaw * 5 + s.rot * 0.22;
        hatGroupRef.current.setAttribute(
          "transform",
          `rotate(${hatTilt.toFixed(2)} 106 24)`,
        );
      }
      const targetPomX = Math.max(-14, Math.min(14, -s.vx * 0.045 - sneezeRotOffset * 0.45));
      const targetPomY = Math.max(-12, Math.min(12, -s.vy * 0.04));
      s.vPomX += ((targetPomX - s.pomX) * 165 - s.vPomX * 8.5) * dt;
      s.vPomY += ((targetPomY - s.pomY) * 165 - s.vPomY * 8.5) * dt;
      s.pomX += s.vPomX * dt;
      s.pomY += s.vPomY * dt;
      if (pomRef.current) {
        pomRef.current.setAttribute("cx", (162 + s.pomX).toFixed(1));
        pomRef.current.setAttribute("cy", (8 + s.pomY).toFixed(1));
      }

      // Update active falling snowflakes only (zero DOM writes for idle slots)
      for (let i = 0; i < snowFlakesRef.current.length; i++) {
        const flake = snowFlakesRef.current[i];
        if (!flake.active) continue;
        const el = snowRefs[i]?.current;
        if (!el) continue;
        flake.age += dt;
        if (flake.age >= flake.maxAge) {
          flake.active = false;
          el.setAttribute("opacity", "0");
          continue;
        }
        flake.vy += 65 * dt; // soft snow gravity
        flake.vx *= 1 - 1.8 * dt;
        flake.x += (flake.vx + Math.sin(now * 0.008 + i) * 16) * dt;
        flake.y += flake.vy * dt;
        const p = flake.age / flake.maxAge;
        const op = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * (1 - p) * 0.9;
        el.setAttribute("cx", flake.x.toFixed(1));
        el.setAttribute("cy", flake.y.toFixed(1));
        el.setAttribute("r", (flake.baseR * (1 - p * 0.35)).toFixed(2));
        el.setAttribute("opacity", op.toFixed(3));
      }

      if (shadowRef.current) {
        const lift = Math.max(0.55, 1 - (idleBob - s.y) * 0.012) * ent.zScale;
        shadowRef.current.style.transform = `translate3d(${(s.x * 0.85).toFixed(2)}px, 0, 0) scale(${(lift * s.sx).toFixed(3)}, ${Math.max(0.45, ent.zScale).toFixed(3)})`;
        shadowRef.current.style.opacity = ent.active
          ? (Math.max(0.18, ent.zScale * 0.85) * ent.opacity).toFixed(3)
          : "";
      }

      if (!reducedMotion && (isVisible || ent.active) && isTabVisible) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (rafId || reducedMotion || !isVisible || !isTabVisible) return;
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = Boolean(entry?.isIntersecting);
        const scrolledAbove = Boolean(entry && !entry.isIntersecting && entry.boundingClientRect.bottom < 40);

        if (scrolledAbove) {
          wasScrolledPastRef.current = true;
          window.clearTimeout(peekerTimerRef.current);
          peekerTimerRef.current = window.setTimeout(() => {
            setShowPeeker(true);
          }, 420);
        } else {
          window.clearTimeout(peekerTimerRef.current);
          setShowPeeker(false);
          if (isVisible && wasScrolledPastRef.current) {
            wasScrolledPastRef.current = false;
            const s = springRef.current;
            s.sx = 0.86;
            s.sy = 1.18;
            s.vy -= 145;
            s.vPomY -= 150;
            setMoodWithCaption("happy", "you came back!!", 1600);
          }
        }

        if (isVisible || entranceRef.current.active) startLoop();
        else stopLoop();
      },
      { threshold: 0.05 },
    );
    observer.observe(arenaRef.current ?? stage);

    const onVisibility = () => {
      isTabVisible = document.visibilityState === "visible";
      if (isTabVisible) startLoop();
      else stopLoop();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("mouseleave", onDocMouseLeave);
    document.addEventListener("visibilitychange", onVisibility);
    stage.addEventListener("click", onStageClick);

    startLoop();

    return () => {
      stopLoop();
      window.clearTimeout(peekerTimerRef.current);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("mouseleave", onDocMouseLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      stage.removeEventListener("click", onStageClick);
    };
  }, [arenaRef, buddyRef, dropStopRefs, dropletRefs, faceWrapRef, hatGroupRef, peekerSvgRef, pinchBridgeRef, pomRef, setMoodWithCaption, shadowRef, snowRefs, spawnSnowPuff, stageRef, stopRefs, tailGroupRef]);

  const handleBuddyPointerDown = useCallback((event: React.PointerEvent<HTMLButtonElement>) => {
    const now = performance.now();
    lastActivityRef.current = now;
    const s = springRef.current;
    if (entranceRef.current.active) {
      hasPlayedBuddyEntrance = true;
      entranceRef.current.active = false;
      entranceRef.current.zScale = 1;
      entranceRef.current.opacity = 1;
      entranceRef.current.loopSpinDeg = 0;
      entranceRef.current.flightStretch = 0;
      anchorXRef.current = s.x;
      setMoodWithCaption("happy", "whoa, caught me!", 1300);
    }
    dragRef.current = {
      isDown: true,
      isDragging: false,
      downTime: now,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: s.x,
      offsetY: s.y,
      lastClientX: event.clientX,
      lastClientY: event.clientY,
      throwVx: 0,
      throwVy: 0,
    };
  }, [setMoodWithCaption]);

  const handleBuddyClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      const now = performance.now();
      // Ignore click event fired right after a drag-toss
      if (now - dragRef.current.downTime > 260) return;

      lastActivityRef.current = now;
      const s = springRef.current;

      // Easter egg: clicking/bopping the Santa hat puffs crisp snow from the pom-pom!
      const rect = event.currentTarget.getBoundingClientRect();
      const relY = event.clientY - rect.top;
      if (relY < 48) {
        const arenaW = arenaRef.current?.clientWidth ?? 440;
        spawnSnowPuff(arenaW * 0.5 + s.x + 42, 24 + s.y, 5);
        s.vPomX += 220;
        s.vPomY -= 200;
        s.vy -= 130;
        s.sx = 0.9;
        s.sy = 1.14;
        setMoodWithCaption("stars", "ho ho — shipped it!", 1500);
        return;
      }

      pokeTimesRef.current = [...pokeTimesRef.current.filter((t) => now - t < 1500), now];

      s.sx = 1.32;
      s.sy = 0.7;
      s.vsx = 0.95;
      s.vsy = -1.4;
      s.vy -= 185;
      s.vrot += (Math.random() > 0.5 ? 1 : -1) * 155;
      s.vPomY -= 180;

      if (pokeTimesRef.current.length >= 3) {
        pokeTimesRef.current = [];
        setMoodWithCaption("dizzy", "whoa easy — room's spinning...", 2200);
      } else {
        setMoodWithCaption("squish", "boing!!", 700);
      }
    },
    [arenaRef, setMoodWithCaption, spawnSnowPuff],
  );

  const celebrateToolSwitch = useCallback(
    (nextMood: BuddyMood, nextCaption: string, spinImpulse: number) => {
      const now = performance.now();
      if (entranceRef.current.active) {
        hasPlayedBuddyEntrance = true;
        entranceRef.current.active = false;
        entranceRef.current.zScale = 1;
        entranceRef.current.opacity = 1;
        entranceRef.current.loopSpinDeg = 0;
        entranceRef.current.flightStretch = 0;
      }
      lastActivityRef.current = now;
      sneezeRef.current.phase = "none";
      wakeSceneRef.current.phase = "none";
      idleBlendRef.current = 0;
      anchorXRef.current *= 0.4;
      const s = springRef.current;
      s.targetX = anchorXRef.current;
      s.targetY = 0;
      s.vsx -= 0.7;
      s.vsy += 1.1;
      s.vy -= 130;
      s.vrot += spinImpulse;
      setMoodWithCaption(nextMood, nextCaption, 1850);
    },
    [setMoodWithCaption],
  );

  return {
    mood,
    caption,
    isBlinking,
    showPeeker,
    handleBuddyPointerDown,
    handleBuddyClick,
    celebrateToolSwitch,
  };
}
