import type { CSSProperties } from "react";

export interface ThemeToggleRedesignProps {
  /**
   * Visual toggle variant: machined 3D plunge dial or physical hanging lamp cord.
   * @default "dial"
   */
  variant?: "dial" | "lamp";

  /**
   * Whether acoustic sound effects play on toggle engage and release.
   * @default true
   */
  enableAudio?: boolean;

  /**
   * Optional device pixel ratio cap override for the lamp cord canvas.
   * Defaults to Math.min(window.devicePixelRatio || 1, 2).
   */
  dpr?: number;

  /**
   * Optional CSS class name applied to the container element.
   */
  className?: string;

  /**
   * Optional inline styles applied to the container element.
   */
  style?: CSSProperties;
}

export const DEFAULT_THEME_TOGGLE_CONFIG = {
  variant: "dial" as const,
  enableAudio: true,
  waveDuration: 1400,
  chainSegments: 28,
  segmentLength: 9,
};

// Frame-loop bounds and dial wave styling
export const MAX_DPR = 2;
export const MAX_DELTA_TIME = 0.05;
export const DEFAULT_FRAME_DELTA = 1 / 60;

export const WAVE_LIGHT_COLOR = "#f4f4f7";
export const WAVE_DARK_COLOR = "#131316";
export const WAVE_EASING = "cubic-bezier(0.16, 1, 0.3, 1)";
export const DIAL_VIBRATE_MS = 14;

// Canvas layout and pull-cord interaction thresholds
export const FALLBACK_CANVAS_WIDTH = 600;
export const FALLBACK_CANVAS_HEIGHT = 480;
export const ANCHOR_MIN_X = 40;
export const ANCHOR_RIGHT_INSET = 60;

export const CORD_HIT_RADIUS = 70;
export const PULL_HORIZONTAL_FACTOR = 0.85;
export const PULL_MAX_STRETCH = 190;
export const PULL_STRETCH_SCALE = 240;
export const PULL_TRIGGER_OFFSET = 45;
export const STAGE_PRIMED_SCALE = 1.14;
export const STAGE_RELEASE_SCALE = 0.9;
export const STAGE_RELEASE_RESET_MS = 220;
export const LAMP_ENGAGE_VIBRATE_MS = 10;
export const LAMP_RELEASE_VIBRATE_PATTERN = [8, 12, 10];

// Verlet chain physics and settle tolerances
export const VERLET_DAMPING_NORMAL = 0.95;
export const VERLET_DAMPING_REDUCED = 0.82;
export const VERLET_GRAVITY = 0.45;
export const VERLET_ITERATIONS = 12;

export const SPARK_DECAY = 0.88;
export const SPARK_MIN_VISIBLE = 0.05;
export const SETTLE_VELOCITY_EPSILON = 0.02;
export const SETTLE_SPARK_EPSILON = 0.01;

// Chain bead and brass bell-fob dimensions
export const BEAD_RADIUS = 2.4;
export const FOB_TOP_WIDTH = 4.5;
export const FOB_BASE_WIDTH = 12;
export const FOB_HEIGHT = 38;
