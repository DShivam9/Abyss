import type { CSSProperties } from "react";

export interface GravityCursorProps {
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
  /** Unused device pixel ratio prop kept for studio compatibility.
   * @internal
   */
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Downward gravity acceleration per frame in normal mode.
   * @default 0.28
   */
  gravity?: number;
  /** Floor bounce elasticity from 0.1 to 0.95.
   * @default 0.62
   */
  bounceDamping?: number;
  /** Width in pixels of each spawned image card.
   * @default 220
   */
  imageSize?: number;
  /** Legacy boolean flag for zero-gravity mode.
   * @deprecated Use gravityMode="zero-gravity" instead.
   */
  zeroGravity?: boolean;
  /** Switch between downward floor-bounce gravity and floating zero-gravity drift.
   * @default "normal"
   */
  gravityMode?: "normal" | "zero-gravity";
  /** Spawn cards by clicking and dragging or automatically on cursor movement.
   * @default "hold-drag"
   */
  interactionMode?: "hold-drag" | "cursor-trail";
  /** Custom image URLs dropped by the cursor instead of the built-in cards.
   * @content
   */
  images?: string[];
}

export interface PhysicsBody {
  active: boolean;
  id: number;
  src: string;
  color?: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vSpin: number;
  targetRotation: number;
  bounces?: number;
  opacity: number;
  scale: number;
  squash?: number;
  zIndex: number;
  settled?: boolean;
  settledAge?: number;
  age: number;
  maxAge?: number;
  enterProgress: number;
  dropDelay: number;
  state: "sliding" | "resting" | "dropping";
}

// 10 Chromatic Panther Specimen Cards
export const GRAVITY_IMAGES: string[] = [
  "/components/gravity-cursor/card-1.webp",
  "/components/gravity-cursor/card-2.webp",
  "/components/gravity-cursor/card-3.webp",
  "/components/gravity-cursor/card-4.webp",
  "/components/gravity-cursor/card-5.webp",
  "/components/gravity-cursor/card-6.webp",
  "/components/gravity-cursor/card-7.webp",
  "/components/gravity-cursor/card-8.webp",
  "/components/gravity-cursor/card-9.webp",
  "/components/gravity-cursor/card-10.webp",
];

export const SHAPE_SVGS = GRAVITY_IMAGES;

// Bright & Hard High-Contrast Colors
export const VIBRANT_PALETTE: string[] = [
  "#FF0033", // Hard Neon Red
  "#00FF66", // Hard Electric Lime
  "#00E5FF", // Hard Laser Cyan
  "#FF00FF", // Hard Pure Magenta
  "#FFE600", // Hard Solar Yellow
  "#FF5500", // Hard Blaze Orange
  "#9900FF", // Hard Ultra Purple
  "#0066FF", // Hard Electric Blue
  "#FF0080", // Hard Hot Pink
  "#00FFCC", // Hard Bright Turquoise
];

// Baked constants for high-performance physics engine
export const BAKED_SPAWN_INTERVAL = 40; // ms between stream spawns
export const BAKED_FRICTION = 0.94; // space friction / slide damping
export const BAKED_MAX_ITEMS = 7; // strict 7-item cap to prevent clutter
