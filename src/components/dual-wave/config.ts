import type { CSSProperties } from "react";

export interface DualWaveItem {
  id: string;
  name: string;
  imageSrc: string;
}

export interface DualWaveProps {
  /** Directory entries with id, display name, and preview image URL.
   * @content
   */
  items?: DualWaveItem[];
  imageSrc?: string;
  /** External normalized scroll progress from 0 to 1.
   * @default 0
   */
  scrollProgress?: number;
  /** Expand layout spacing for fullscreen viewport display.
   * @default false
   */
  isFullscreen?: boolean;
  /** CSS font-family string used for the curved column names. */
  fontFamily?: string;
  /** Horizontal wave push distance in pixels.
   * @default 55
   */
  amplitude?: number;
  /** Vertical gap in pixels between consecutive names.
   * @default 72
   */
  spacing?: number;
  /** Maximum edge blur in pixels near the top and bottom of the column.
   * @default 2.5
   */
  maxBlur?: number;
  /** Maximum tilt angle in degrees as names travel along the wave.
   * @default 7.0
   */
  maxRotation?: number;
  /** Smoothing factor controlling how quickly scroll glides to rest.
   * @default 0.08
   */
  scrollDamping?: number;
  /** Curve geometry preset for the flanking name columns.
   * @default "barrel"
   */
  wavePattern?: "barrel" | "horizon";
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  /** Unused device pixel ratio prop kept for studio compatibility.
   * @internal
   */
  dpr?: number;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
}

const TITLES = [
  "TESFAYE",
  "BRUCE LEE",
  "CARRERA",
  "ICHIGO",
  "TRAVIS",
  "COSMOS",
  "SHADOW",
  "DRIFT",
  "ARCHIVE",
  "NOIR",
  "CYBERPUNK",
  "CHRONO",
  "ECLIPSE",
  "RONIN",
  "MONOLITH",
  "SPECTRUM",
  "VANGUARD",
  "RESONANCE",
  "KINETIC",
  "APERTURE",
  "SOPHIE",
  "PARALLAX",
  "MIRAGE",
  "INFINITY",
];

export const DEFAULT_ITEMS: DualWaveItem[] = TITLES.map((name, index) => ({
  id: String(index + 1).padStart(2, "0"),
  name,
  imageSrc: `/components/dual-wave/image-${String((index % 21) + 1).padStart(2, "0")}.webp`,
}));

// Baked defaults for wave path geometry
export const BAKED_HORIZON_CURVATURE = 0.6;
export const BAKED_CORNER_ALIGNMENT = 1.0;
export const BAKED_COLUMN_LAG = 0.4;
export const BAKED_VELOCITY_SQUEEZE = 0.85;

export const ITEM_HEIGHT = 36;
export const DEFAULT_CONTAINER_WIDTH = 800;
export const DEFAULT_CONTAINER_HEIGHT = 600;
export const DEFAULT_WAVE_RANGE = 125;
export const DEFAULT_SPACING = 72;
export const MIN_SPACING = 35;
export const DEFAULT_SCROLL_DAMPING = 0.08;
export const DEFAULT_MAX_BLUR = 2.5;
export const DEFAULT_MAX_ROTATION = 6.5;
export const DEFAULT_FONT_FAMILY = "'Hatton', 'Larken', serif";

export const MAX_DELTA_TIME = 0.05;
export const DEFAULT_FRAME_DELTA = 1 / 60;
export const VELOCITY_DECAY_RATE = 2.2;
export const VELOCITY_STOP_THRESHOLD = 3;
export const OFFSET_SETTLE_EPSILON = 0.05;
// Equivalent to 0.05 per-frame lerp at 60fps: -1/60 / Math.log(1 - 0.05) ~= 0.325s
export const MOUSE_SMOOTHING_TIME_CONSTANT = 0.325;
export const MOUSE_PARALLAX_PX = 10;

export const ENTRANCE_DURATION_MS = 1500;
export const RIGHT_COLUMN_DELAY_MS = 60;
export const SPIN_DISTANCE = 2400;
export const ENTRANCE_EASE_POWER = 3.4;

export const WHEEL_DELTA_SCALE = 0.22;
export const WHEEL_VELOCITY_CAP = 1400;
export const WHEEL_IDLE_TIMEOUT_MS = 100;
export const TOUCH_DELTA_SCALE = 0.85;
export const TOUCH_VELOCITY_CAP = 1600;

export const JUMP_EASE_POWER = 3.8;
export const JUMP_MIN_DURATION_MS = 550;
export const JUMP_MAX_DURATION_MS = 880;

export const OFFSCREEN_CULL_MARGIN = 140;
export const HOVER_RADIUS_PX = 120;
export const HOVER_Z_LIFT = 16;
