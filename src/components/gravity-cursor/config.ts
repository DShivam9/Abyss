import type { CSSProperties } from "react";

export interface GravityCursorProps {
  className?: string;
  style?: CSSProperties;
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /**
   * Gravitational acceleration magnitude (px/frame^2).
   * @default 0.55
   */
  gravity?: number;
  /**
   * Elasticity coefficient (0.1 - 0.95).
   * @default 0.62
   */
  bounceDamping?: number;
  /**
   * Image box width in px (120 - 520).
   * @default 220
   */
  imageSize?: number;
  /**
   * Zero-gravity mode flag.
   * @default false
   */
  zeroGravity?: boolean;
  /**
   * Gravity physics variant.
   * @default "normal"
   */
  gravityMode?: "normal" | "zero-gravity";
  /**
   * Mouse interaction mode.
   * @default "hold-drag"
   */
  interactionMode?: "hold-drag" | "cursor-trail";
  /**
   * Optional custom image URLs to drop instead of default shapes.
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
