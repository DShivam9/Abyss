import type { CSSProperties } from "react";

export interface CounterReelRichItem {
  src: string;
  title?: string;
  description?: string;
}

export type CounterReelItem = string | CounterReelRichItem;

export interface RelativeRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SelectedPrintState {
  colIndex: number;
  imgIndex: number;
  src: string;
  title: string;
  description: string;
  originRect: RelativeRect;
  originImgTransform: string;
  stageWidth: number;
  stageHeight: number;
  targetSide: "left" | "right";
}

export interface CounterReelProps {
  /** Extra CSS class applied to the outer stage. */
  className?: string;
  /** Inline styles applied to the outer stage. */
  style?: CSSProperties;
  /** Unused device pixel ratio prop kept for studio compatibility.
   * @internal
   */
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Images or rich print objects shown in the left column.
   * @content
   */
  leftImages?: CounterReelItem[];

  /** Images or rich print objects shown in the right column.
   * @content
   */
  rightImages?: CounterReelItem[];

  /** External normalized scroll progress from 0 to 1.
   * @default 0
   */
  scrollProgress?: number;

  /** Corner rounding on each print card in pixels.
   * @default 0
   */
  borderRadius?: number;

  /** Horizontal gap between the left and right columns in pixels.
   * @default 16
   */
  columnGap?: number;

  /** Vertical gap between prints inside each column in pixels.
   * @default 20
   */
  imageGap?: number;

  /** Strength of inner image parallax shift inside each card.
   * @default 1
   */
  parallaxIntensity?: number;

  /** Depth of the 3D curl at the top and bottom edges.
   * @default 1
   */
  rollIntensity?: number;

  /** Capture wheel events on the stage to drive the columns directly.
   * @default true
   */
  captureScroll?: boolean;
}

export const DEFAULT_LEFT_IMAGES: string[] = [
  "/components/counter-reel/left-01.webp",
  "/components/counter-reel/left-02.webp",
  "/components/counter-reel/left-03.webp",
  "/components/counter-reel/left-04.webp",
  "/components/counter-reel/left-05.webp",
  "/components/counter-reel/left-06.webp",
  "/components/counter-reel/left-07.webp",
];

export const DEFAULT_RIGHT_IMAGES: string[] = [
  "/components/counter-reel/right-01.webp",
  "/components/counter-reel/right-02.webp",
  "/components/counter-reel/right-03.webp",
  "/components/counter-reel/right-04.webp",
  "/components/counter-reel/right-05.webp",
  "/components/counter-reel/right-06.webp",
];

export const DEFAULT_PRINT_COPY: Record<string, { title: string; description: string }> = {
  "/components/counter-reel/left-01.webp": {
    title: "Solar Halftone",
    description: "Warm amber dot matrix dissolving a human profile into quiet light.",
  },
  "/components/counter-reel/left-02.webp": {
    title: "Marble Dither",
    description: "Classical stone form reduced to crisp monochrome grain and deep shadow.",
  },
  "/components/counter-reel/left-03.webp": {
    title: "Cobalt Craft",
    description: "Ink-blue print study pairing fine illustration with raw pixel texture.",
  },
  "/components/counter-reel/left-04.webp": {
    title: "Stippled Form",
    description: "Minimalist graphite stippling shaped with soft tonal falloff.",
  },
  "/components/counter-reel/left-05.webp": {
    title: "Night Drift",
    description: "Low-slung silhouette crossing a dark road beneath crimson motion.",
  },
  "/components/counter-reel/left-06.webp": {
    title: "Deep Current",
    description: "Submerged ocean study traced with fine luminous fragments.",
  },
  "/components/counter-reel/left-07.webp": {
    title: "Blue Horizon",
    description: "Saturated cobalt sky breaking across a quiet field of dithered foliage.",
  },
  "/components/counter-reel/right-01.webp": {
    title: "Kinetic Wave",
    description: "High-contrast parallel line study anchored by a single vivid accent.",
  },
  "/components/counter-reel/right-02.webp": {
    title: "Iron Sentinel",
    description: "Weathered metallic portrait lit by a lone red focal point.",
  },
  "/components/counter-reel/right-03.webp": {
    title: "Signal Flight",
    description: "Luminous bird mid-glide breaking apart into fine character lines.",
  },
  "/components/counter-reel/right-04.webp": {
    title: "Cobalt Echo",
    description: "Double-exposed monochrome figure set against a flat ultramarine field.",
  },
  "/components/counter-reel/right-05.webp": {
    title: "Acid Crown",
    description: "Sharp editorial inkwork layered over fractured lime geometry.",
  },
  "/components/counter-reel/right-06.webp": {
    title: "Abyssal Glow",
    description: "Bioluminescent silhouette emerging through coarse pixel water.",
  },
};

export interface ColumnConfig {
  direction: 1 | -1;
  speedMultiplier: number;
  initialOffsetRatio: number;
  scrollDamping: number;
}

// Foreground/background parallax split: heavier left (0.80x) vs faster right (1.22x)
export const COLUMN_CONFIGS: ColumnConfig[] = [
  {
    direction: 1,
    speedMultiplier: 0.8,
    initialOffsetRatio: 0.1,
    scrollDamping: 0.052,
  },
  {
    direction: -1,
    speedMultiplier: 1.22,
    initialOffsetRatio: 0.46,
    scrollDamping: 0.074,
  },
];

// Refined silk parallax tuning (60Hz baseline, delta-time corrected in rAF)
export const IDLE_DRIFT_PX_PER_SEC = 26;
export const VELOCITY_SMOOTH_DAMPING = 0.065;
export const ZOOM_BREATH_DAMPING = 0.045;
export const VIEWFINDER_BASE_SCALE = 1.32;
export const VIEWFINDER_ZOOM_BREATH = 0.08;
export const VIEWFINDER_PARALLAX_Y_PX = 42;
export const VIEWFINDER_PARALLAX_X_PX = 14;
export const VIEWFINDER_VEL_BOOST_PX = 10;
export const HORIZON_LINGER_PX = 7;
export const SEAM_BREATH_MAX_PX = 12;

// IMAX Paper Roll (deeper 3D edge hinge + Lambertian roll shadow at top & bottom edges)
export const DRUM_PERSPECTIVE_PX = 820;
export const DRUM_EDGE_START = 0.48;
export const DRUM_EDGE_END = 1.12;
export const DRUM_MAX_ROTATE_X_DEG = 52;
export const DRUM_MAX_RECEDE_Z_PX = 64;

// Two-tier away-from-cursor repulsion push (silky soft-clamped springs)
export const COLUMN_PUSH_STIFFNESS = 42;
export const COLUMN_PUSH_DAMPING = 12.2;
export const COLUMN_PUSH_MAX_X = 11;
export const COLUMN_PUSH_MAX_Y = 3;
export const COLUMN_PROXIMITY_RADIUS_PX = 210;
export const COLUMN_PROXIMITY_FORCE_PX = 5;

export const CARD_PUSH_STIFFNESS = 52;
export const CARD_PUSH_DAMPING = 11.8;
export const CARD_PUSH_MAX_X = 26;
export const CARD_PUSH_MAX_Y = 6;
export const CARD_PUSH_RADIUS_PX = 210;
export const CARD_PROXIMITY_FORCE_PX = 9;
export const CARD_IMAGE_CURSOR_SHIFT_PX = 14;
