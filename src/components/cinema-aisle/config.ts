import type { CSSProperties } from "react";

export interface CinemaAisleProps {
  /** Extra CSS class added to the outer wrapper. */
  className?: string;
  /** Inline styles added to the outer wrapper. */
  style?: CSSProperties;
  /** Pixel density cap for canvas rendering (1 to 2). @default 2 */
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Looping MP4 video URLs displayed along the corridor walls. @content */
  videos?: string[];
  /** How strongly the side walls curve outward. @default 6.2 */
  curveFlare?: number;
  /** Multiplier for wheel and touch scroll speed. @default 1.0 */
  scrollSpeed?: number;
  /** Brightness of the dark glass floor reflections (0 to 1). @default 0.88 */
  reflectionSheen?: number;
  /** Distance between the left and right video walls. @default 3.5 */
  corridorWidth?: number;
  /** Automatic forward cruise speed when idle. @default 2.0 */
  driftSpeed?: number;
}

export const DEFAULT_VIDEOS: string[] = Array.from(
  { length: 16 },
  (_, index) => `/components/cinema-aisle/clip-${String(index + 1).padStart(2, "0")}.mp4`,
);

export const BASE_PROPORTIONS = [
  { w: 2.2, h: 2.9 },
  { w: 2.8, h: 2.1 },
  { w: 2.0, h: 2.7 },
  { w: 2.6, h: 3.3 },
  { w: 2.5, h: 2.5 },
];

export const CORRIDOR_CONFIG = {
  BASE_WALL_X: 3.5,
  TOTAL_COLUMNS: 22,
  Z_STEP: 2.4,
  FRONT_WRAP: 8,
  FLOOR_Y: -2.6,
  FOG_DENSITY: 0.034,
  INTRO_DURATION: 2800,
  SURGE_START_Z: -43.0,
};

// Scroll damping, hover focus, and frustum culling constants
export const SCROLL_DAMPING_RATE = 4.8;
export const VELOCITY_DECAY_RATE = 3.8;
export const AUTO_DRIFT_BASE_STEP = 0.0035;
export const HOVER_DRIFT_MULTIPLIER = 0.3;
export const HOVER_FOCUS_ACTIVE = 1.1;
export const HOVER_FOCUS_DIMMED = 0.94;
export const FRUSTUM_MIN_Z = -44.0;
export const FRUSTUM_MAX_Z = 4.5;
