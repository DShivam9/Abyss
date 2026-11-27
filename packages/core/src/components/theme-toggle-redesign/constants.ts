export const DEFAULT_THEME_TOGGLE_CONFIG = {
  variant: "dial" as const,
  enableAudio: true,
  waveDuration: 1400,
  chainSegments: 28,
  segmentLength: 9,
};

export const MAX_DPR = 2;
export const MAX_DELTA_TIME = 0.05;
export const DEFAULT_FRAME_DELTA = 1 / 60;

export const WAVE_LIGHT_COLOR = "#f4f4f7";
export const WAVE_DARK_COLOR = "#131316";
export const WAVE_EASING = "cubic-bezier(0.16, 1, 0.3, 1)";
export const DIAL_VIBRATE_MS = 14;

export const FALLBACK_CANVAS_WIDTH = 600;
export const FALLBACK_CANVAS_HEIGHT = 480;
export const ANCHOR_MIN_X = 40;
export const ANCHOR_RIGHT_INSET = 60;

export const CORD_HIT_RADIUS = 70;
export const PULL_HORIZONTAL_FACTOR = 0.85;
export const PULL_MAX_STRETCH = 190;
export const PULL_STRETCH_SCALE = 240;
export const PULL_TRIGGER_OFFSET = 45;
export const STAGE_RELEASE_RESET_MS = 220;

export const VERLET_DAMPING_NORMAL = 0.95;
export const VERLET_DAMPING_REDUCED = 0.82;
export const VERLET_GRAVITY = 0.45;
export const VERLET_ITERATIONS = 12;

export const SPARK_DECAY = 0.88;
export const SPARK_MIN_VISIBLE = 0.05;
export const SETTLE_VELOCITY_EPSILON = 0.02;
export const SETTLE_SPARK_EPSILON = 0.01;

export const BEAD_RADIUS = 2.4;
export const FOB_TOP_WIDTH = 4.5;
export const FOB_BASE_WIDTH = 12;
export const FOB_HEIGHT = 38;
