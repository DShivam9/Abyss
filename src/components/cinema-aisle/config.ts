import type { CSSProperties } from "react";

export interface CinemaAisleProps {
  className?: string;
  style?: CSSProperties;
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  videos?: string[];
  curveFlare?: number;
  scrollSpeed?: number;
  reflectionSheen?: number;
  corridorWidth?: number;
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
