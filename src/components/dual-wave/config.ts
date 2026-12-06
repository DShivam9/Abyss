import type { CSSProperties } from "react";

export interface DualWaveItem {
  id: string;
  name: string;
  imageSrc: string;
}

export interface DualWaveProps {
  items?: DualWaveItem[];
  imageSrc?: string;
  scrollProgress?: number;
  isFullscreen?: boolean;
  fontFamily?: string;
  amplitude?: number;
  spacing?: number;
  maxBlur?: number;
  maxRotation?: number;
  scrollDamping?: number;
  wavePattern?: "barrel" | "horizon";
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  dpr?: number;
  className?: string;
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
