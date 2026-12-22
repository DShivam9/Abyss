import type { CSSProperties } from "react";

export interface DarkMirrorAisleProps {
  /** Extra CSS class added to the outer wrapper. */
  className?: string;
  /** Inline styles added to the outer wrapper. */
  style?: CSSProperties;
  /** Pixel density cap for canvas rendering (1 to 1.75). @default 1.75 */
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Looping MP4 video URLs displayed along the corridor walls. @content */
  videos?: string[];
  /** How strongly the front corridor walls curve outward around the lens. @default 6.2 */
  curveFlare?: number;
  /** Multiplier for wheel scroll speed through the corridor. @default 1.0 */
  scrollSpeed?: number;
  /** Reflectivity strength of the dark liquid floor (0 to 1). @default 0.88 */
  reflectionSheen?: number;
  /** Distance between the left and right video walls in world units. @default 3.5 */
  corridorWidth?: number;
  /** Automatic forward cruise speed when idle. @default 2.0 */
  driftSpeed?: number;
}

export const DEFAULT_VIDEOS: string[] = [
  "/components/dark-mirror-aisle/clip-01.mp4",
  "/components/dark-mirror-aisle/clip-02.mp4",
  "/components/dark-mirror-aisle/still-01.webp",
  "/components/dark-mirror-aisle/clip-03.mp4",
  "/components/dark-mirror-aisle/clip-04.mp4",
  "/components/dark-mirror-aisle/clip-05.mp4",
  "/components/dark-mirror-aisle/still-02.webp",
  "/components/dark-mirror-aisle/clip-06.mp4",
  "/components/dark-mirror-aisle/clip-07.mp4",
  "/components/dark-mirror-aisle/clip-08.mp4",
  "/components/dark-mirror-aisle/still-03.webp",
  "/components/dark-mirror-aisle/clip-09.mp4",
  "/components/dark-mirror-aisle/clip-10.mp4",
  "/components/dark-mirror-aisle/clip-11.mp4",
  "/components/dark-mirror-aisle/still-04.webp",
  "/components/dark-mirror-aisle/clip-12.mp4",
  "/components/dark-mirror-aisle/clip-13.mp4",
  "/components/dark-mirror-aisle/clip-14.mp4",
  "/components/dark-mirror-aisle/still-05.webp",
  "/components/dark-mirror-aisle/clip-15.mp4",
  "/components/dark-mirror-aisle/clip-16.mp4",
  "/components/dark-mirror-aisle/clip-17.mp4",
  "/components/dark-mirror-aisle/still-06.webp",
  "/components/dark-mirror-aisle/clip-18.mp4",
  "/components/dark-mirror-aisle/clip-19.mp4",
];

// Stage color, planar reflection FBO scale, and HD video micro-sharpening
export const STAGE_BG_HEX = 0x000000;
export const REFLECTION_RESOLUTION_SCALE = 0.65;
export const VIDEO_MICRO_SHARPEN = 0.3; // tuned by eye, do not normalize

// GPU shallow-water ping-pong simulation bounds and wave physics
export const WATER_SIM_RESOLUTION = 192;
export const WATER_SIM_HALF_WIDTH = 11.0;
export const WATER_SIM_MIN_Z = -32.0;
export const WATER_SIM_MAX_Z = 4.5;
export const WATER_SIM_WAVE_SPEED = 0.19; // tuned by eye, do not normalize
export const WATER_SIM_DAMPING = 0.985; // tuned by eye, do not normalize
export const WATER_SIM_STEP_SECONDS = 1 / 60;
export const MAX_CLICK_WAVES = 4;

// Low-waterline cinema camera framing and inertial look sway
export const CAMERA_CONFIG = {
  FOV_DEG: 54,
  FOV_SURGE_MAX_DEG: 3.6,
  BASE_Y: -1.05,
  BASE_Z: 4.6,
  LOOK_Y: -0.35,
  LOOK_Z: -14.0,
  LOOK_SWAY_X: 0.55,
  LOOK_SWAY_Y: 0.32,
  ROLL_MAX_RAD: 0.009,
};

// Curated architectural film aspect ratios alternating along the corridor
export const BASE_PROPORTIONS = [
  { width: 3.4, height: 1.95 },
  { width: 2.35, height: 2.95 },
  { width: 3.2, height: 2.15 },
  { width: 2.65, height: 3.3 },
  { width: 3.7, height: 1.75 },
];

// Corridor geometry, waterline clearance, and buoyant page-load timings
export const CORRIDOR_CONFIG = {
  BASE_WALL_X: 3.5,
  TOTAL_COLUMNS: 22,
  Z_STEP: 2.6,
  FRONT_WRAP: 8,
  FLOOR_Y: -2.6,
  WATERLINE_CLEARANCE_MIN: 0.24,
  WATERLINE_CLEARANCE_MAX: 0.72,
  FOG_DENSITY: 0.032,
  INTRO_DURATION_MS: 4300, // tuned by eye, do not normalize
  INTRO_BREACH_MAX_COLUMN: 16,
  INTRO_COLUMN_STAGGER_SECONDS: 0.11,
  INTRO_SIDE_STAGGER_SECONDS: 0.055,
  INTRO_RISE_DURATION_SECONDS: 1.95,
  INTRO_REFL_DELAY_SECONDS: 0.85,
  INTRO_REFL_FADE_SECONDS: 0.95,
};

// Center-stage horizontal water rail and 3-beat select / 4-beat domino exit timings
export const SELECT_RAIL_CONFIG = {
  SLOT_COUNT: 7,
  HERO_WIDTH: 4.35,
  HERO_HEIGHT: 2.55,
  RAIL_X_SPACING: 4.85,
  WATERLINE_CLEARANCE: 0.48,
  HERO_Z: -3.8,
  CLICK_STEP_DURATION_SECONDS: 0.96, // tuned by eye, do not normalize
  CLICK_DRAG_THRESHOLD_PX: 6,
  BLACKOUT_STAGGER_SECONDS: 0.024,
  BLACKOUT_MAX_DELAY_SECONDS: 0.4,
  BLACKOUT_FADE_SECONDS: 0.32,
  GLIDE_START_SECONDS: 0.0,
  GLIDE_DURATION_SECONDS: 1.05,
  REFL_BLOOM_START_SECONDS: 0.88,
  REFL_BLOOM_DURATION_SECONDS: 0.72,
  EXIT_SUBMERGE_DURATION_SECONDS: 1.42,
  EXIT_SLOT_STAGGER_SECONDS: 0.11,
  EXIT_DURATION_SECONDS: 2.15,
};

// Scroll damping, hover lift, and frustum culling bounds
export const SCROLL_DAMPING_RATE = 4.8;
export const VELOCITY_DECAY_RATE = 3.8;
export const AUTO_DRIFT_BASE_STEP = 0.0035;
export const HOVER_DRIFT_MULTIPLIER = 0.38;
export const HOVER_FOCUS_ACTIVE = 1.04;
export const HOVER_FOCUS_DIMMED = 1.0;
export const FRUSTUM_MIN_Z = -49.5;
export const FRUSTUM_MAX_Z = 5.5;
