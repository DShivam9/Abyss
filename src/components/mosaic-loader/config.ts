import type { CSSProperties } from "react";

export interface MosaicSlotPosition {
  xPct: number;
  yPct: number;
  w: number;
  h: number;
  rot: number;
  depthFactor: number;
  spawnDelay: number;
  initialIdx: number;
}

export interface MosaicLoaderProps {
  /** Image URLs shuffled across the 18 scattered loader cards.
   * @content
   */
  images?: string[];
  /** Total length of the loading sequence in milliseconds before the implosion reveal.
   * @default 6200
   */
  duration?: number;
  /** Delay in milliseconds before the cards and counter start animating.
   * @default 800
   */
  startDelay?: number;
  /** Callback fired once the full loading and reveal sequence finishes. */
  onComplete?: () => void;
  /** Show the replay button after the loader completes.
   * @default true
   */
  showReplay?: boolean;
  /** Unused device pixel ratio prop kept for studio compatibility.
   * @internal
   */
  dpr?: number;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
}

export const DEFAULT_DURATION_MS = 6200;
export const DEFAULT_START_DELAY_MS = 120;

export const MAX_DELTA_TIME = 0.05;
export const DEFAULT_FRAME_DELTA = 1 / 60;
// Equivalent to 0.08 per-frame lerp at 60fps: -1/60 / Math.log(1 - 0.08) ~= 0.20s
export const MOUSE_SMOOTHING_TIME_CONSTANT = 0.2;

export const CARD_PARALLAX_PX = 14;
export const HUD_PARALLAX_PX = 7;

export const PHASE_SPLIT_RATIO = 0.72;
export const PHASE_SPLIT_PERCENT = 80;
export const PHASE_EASE_POWER = 2.8;
export const FINAL_LOCK_PERCENT = 96;

export const IMPLOSION_DELAY_MS = 140;
export const HIDE_PRELOADER_DELAY_MS = 1400;

export const ODOMETER_DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
export const PLACEHOLDER_PIXEL =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export const DEFAULT_IMAGES: string[] = Array.from(
  { length: 24 },
  (_, index) => `/components/mosaic-loader/photo-${String(index + 1).padStart(2, "0")}.webp`,
);

export const POSITIONS: MosaicSlotPosition[] = [
  // Row 0 (Top: 4 cards)
  { xPct: 8.0, yPct: 11, w: 104, h: 152, rot: 0, depthFactor: 0.6, spawnDelay: 0, initialIdx: 0 },
  {
    xPct: 34.0,
    yPct: 11,
    w: 148,
    h: 106,
    rot: 0,
    depthFactor: 1.3,
    spawnDelay: 100,
    initialIdx: 12,
  },
  {
    xPct: 66.0,
    yPct: 11,
    w: 118,
    h: 118,
    rot: 0,
    depthFactor: 1.0,
    spawnDelay: 200,
    initialIdx: 2,
  },
  {
    xPct: 92.0,
    yPct: 11,
    w: 96,
    h: 164,
    rot: 0,
    depthFactor: 1.4,
    spawnDelay: 300,
    initialIdx: 14,
  },

  // Row 1 (Upper-mid: 4 cards)
  {
    xPct: 18.0,
    yPct: 31,
    w: 114,
    h: 144,
    rot: 0,
    depthFactor: 1.5,
    spawnDelay: 420,
    initialIdx: 3,
  },
  {
    xPct: 42.0,
    yPct: 28,
    w: 152,
    h: 104,
    rot: 0,
    depthFactor: 0.8,
    spawnDelay: 520,
    initialIdx: 21,
  },
  {
    xPct: 58.0,
    yPct: 28,
    w: 118,
    h: 118,
    rot: 0,
    depthFactor: 0.8,
    spawnDelay: 620,
    initialIdx: 17,
  },
  {
    xPct: 82.0,
    yPct: 31,
    w: 104,
    h: 152,
    rot: 0,
    depthFactor: 1.4,
    spawnDelay: 720,
    initialIdx: 7,
  },

  // Row 2 (Flanks: 2 cards)
  {
    xPct: 6.5,
    yPct: 50,
    w: 146,
    h: 108,
    rot: 0,
    depthFactor: 0.7,
    spawnDelay: 820,
    initialIdx: 20,
  },
  {
    xPct: 93.5,
    yPct: 50,
    w: 96,
    h: 164,
    rot: 0,
    depthFactor: 0.7,
    spawnDelay: 920,
    initialIdx: 16,
  },

  // Row 3 (Lower-mid: 4 cards)
  {
    xPct: 18.0,
    yPct: 69,
    w: 104,
    h: 152,
    rot: 0,
    depthFactor: 1.2,
    spawnDelay: 1020,
    initialIdx: 9,
  },
  {
    xPct: 42.0,
    yPct: 72,
    w: 118,
    h: 118,
    rot: 0,
    depthFactor: 0.9,
    spawnDelay: 1120,
    initialIdx: 1,
  },
  {
    xPct: 58.0,
    yPct: 72,
    w: 114,
    h: 144,
    rot: 0,
    depthFactor: 0.9,
    spawnDelay: 1220,
    initialIdx: 4,
  },
  {
    xPct: 82.0,
    yPct: 69,
    w: 104,
    h: 152,
    rot: 0,
    depthFactor: 1.3,
    spawnDelay: 1320,
    initialIdx: 19,
  },

  // Row 4 (Bottom: 4 cards)
  {
    xPct: 8.0,
    yPct: 89,
    w: 114,
    h: 144,
    rot: 0,
    depthFactor: 1.3,
    spawnDelay: 1420,
    initialIdx: 8,
  },
  {
    xPct: 34.0,
    yPct: 89,
    w: 118,
    h: 118,
    rot: 0,
    depthFactor: 0.6,
    spawnDelay: 1520,
    initialIdx: 6,
  },
  {
    xPct: 66.0,
    yPct: 89,
    w: 104,
    h: 152,
    rot: 0,
    depthFactor: 1.4,
    spawnDelay: 1620,
    initialIdx: 22,
  },
  {
    xPct: 92.0,
    yPct: 89,
    w: 114,
    h: 144,
    rot: 0,
    depthFactor: 1.0,
    spawnDelay: 1720,
    initialIdx: 11,
  },
];
