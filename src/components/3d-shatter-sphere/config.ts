import type { CSSProperties } from "react";
import * as THREE from "three";

export interface AtlasItem {
  src: string;
  title: string;
}

export type OrbitalAtlasVariant = "atlas" | "emoji";

export interface ShatterSphereProps {
  /** Visual mode: curved photography atlas with armillary outlines, or pure clustered emoji globe.
   * @default "atlas"
   */
  variant?: OrbitalAtlasVariant;
  /** Custom list of image URLs (or `{ src, title }` items) rendered on the globe. */
  images?: (string | AtlasItem)[];
  /** Default display title shown when no photograph is selected.
   * @default "Orbital Atlas"
   */
  headline?: string;
  /** Radius of the 3D photo sphere in world units.
   * @default 520
   */
  domeRadius?: number;
  /** Gentle continuous tilted-axis rotation speed (radians/sec, 0 disables).
   * @default 0.05
   */
  autoRotateSpeed?: number;
  /** Multiplier for pointer drag sensitivity.
   * @default 1
   */
  dragSensitivity?: number;
  /** Visibility of the inner armillary outlines in Photo Atlas mode (0 hides).
   * @default 0.55
   */
  outlineOpacity?: number;
  /** Size multiplier for the Apple smiley sprites in Emoji Cluster mode.
   * @default 1
   */
  emojiScale?: number;
  /** Maximum device pixel ratio for the WebGL canvas, capped at 2.
   * @default 2
   */
  dpr?: number;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
  /** Callback fired when a visitor selects or deselects a photograph on the globe. */
  onSelectIndex?: (index: number | null) => void;
}

/** @deprecated Use `ShatterSphereProps` */
export type ThreeDShatterSphereProps = ShatterSphereProps;

export interface SphereTile {
  index: number;
  imageSrc: string;
  title: string;
  mesh: THREE.Object3D;
  material: THREE.MeshBasicMaterial | THREE.SpriteMaterial;
  localDirection: THREE.Vector3;
  localUp: THREE.Vector3;
  baseYaw: number;
  baseScale: number;
  introOrder: number;
  hoverPop: number;
}

export const MOTION_CONFIG = {
  // Exponential smoothing time constants (seconds)
  DRAG_RESPONSE_TAU: 0.075,
  COAST_DAMPING_TAU: 0.24,
  SELECT_DIM_TAU: 0.34,

  // Timed ease-in-out quaternion glide duration on select (zero frame-1 jump)
  SELECT_GLIDE_DURATION_SECONDS: 1.05,

  // 3-beat Orbital Calibration entrance choreography
  INTRO_DURATION_SECONDS: 1.95,
  INTRO_CAMERA_PULLBACK_MULT: 1.24,
  INTRO_START_FOV_DEGREES: 44,
  INTRO_INITIAL_SPIN_BOOST: 0.52,
  INTRO_SPIRAL_RADIUS_OFFSET: 0.42,
  INTRO_SPIRAL_TWIST_RAD: 0.38,

  // Full unclipped asymmetric poster framing (sphere anchored at origin)
  FOV_DEGREES: 38,
  CAMERA_DISTANCE_RATIO: 3.7,
  MOBILE_CAMERA_DISTANCE_RATIO: 4.4,
  DESKTOP_OFFSET_X_RATIO: -0.38,

  // Unbroken in-place architectural highlight on globe
  SELECT_DIMMED_TILE_OPACITY: 0.32,

  // Inner architectural armillary cage + outer reference ring
  ARMILLARY_RADIUS_RATIO: 0.955,
  OUTER_RING_RADIUS_RATIO: 1.065,

  // Calibrated pointer drag input
  DRAG_PIXEL_TO_RADIAN: 0.0014,
  CLICK_MAX_DISTANCE_PX: 6,
  CLICK_MAX_DURATION_MS: 350,
  MAX_DELTA_PIXELS: 70,
  RESIZE_DEBOUNCE_MS: 120,
} as const;

// 12 meridians (30° apart) + 8 latitude rails (±14°, ±38°, ±62°, ±78°) define the armillary cells
export const MERIDIAN_COUNT = 12;
export const LATITUDE_RAILS_RAD = [
  -1.361, -1.082, -0.663, -0.244, 0.244, 0.663, 1.082, 1.361,
] as const;

// Exact spherical-patch bands matching every cell between rails
export const SPHERE_BANDS = [
  { pitchMin: 1.082, pitchMax: 1.361, count: 6, cellSpan: 2 },
  { pitchMin: 0.663, pitchMax: 1.082, count: 12, cellSpan: 1 },
  { pitchMin: 0.244, pitchMax: 0.663, count: 12, cellSpan: 1 },
  { pitchMin: -0.244, pitchMax: 0.244, count: 12, cellSpan: 1 },
  { pitchMin: -0.663, pitchMax: -0.244, count: 12, cellSpan: 1 },
  { pitchMin: -1.082, pitchMax: -0.663, count: 12, cellSpan: 1 },
  { pitchMin: -1.361, pitchMax: -1.082, count: 6, cellSpan: 2 },
] as const;

const DEFAULT_TITLES: readonly string[] = [
  "Arctic Gaze",
  "Cobalt Visor",
  "Nocturne Owl",
  "Chrome Mask",
  "Pacific Crest",
  "Tailored Shadow",
  "Distant Peak",
  "Azure Ritual",
  "Golden Drift",
  "Silent Crossing",
  "Cyan Embrace",
  "Obsidian Shard",
  "Hollow Shell",
  "Moor Monoliths",
  "Twin Blades",
  "Matte Cowl",
  "Rodeo Figure",
  "Court Blur",
  "Noir Duo",
  "Deep Orca",
  "Sonic Prism",
  "Amber Haze",
];

export const GALLERY_ITEMS: AtlasItem[] = DEFAULT_TITLES.map((title, i) => ({
  src: `/components/3d-shatter-sphere/image-${String(i + 1).padStart(2, "0")}.webp`,
  title,
}));

export const GALLERY_IMAGES: string[] = GALLERY_ITEMS.map((item) => item.src);

const EMOJI_TITLES: readonly string[] = [
  "Wide Grin",
  "Bright Smile",
  "Tears Joy",
  "Rolling Laugh",
  "Playful Wink",
  "Warm Blush",
  "Halo Smile",
  "Heart Glow",
  "Heart Eyes",
  "Star Struck",
  "Blow Kiss",
  "Sweet Taste",
  "Cheeky Wink",
  "Wild Grin",
  "Mint Eyes",
  "Warm Hug",
  "Quiet Giggle",
  "Deep Thought",
  "Sly Smirk",
  "Calm Peace",
  "Night Sleep",
  "Solar Heat",
  "Arctic Chill",
  "Mind Blown",
  "Party Mood",
  "Cool Shades",
  "Monocle Gaze",
  "Violet Imp",
];

export const EMOJI_ITEMS: readonly AtlasItem[] = EMOJI_TITLES.map((title, i) => ({
  src: `/components/3d-shatter-sphere/emoji-${String(i + 1).padStart(2, "0")}.png`,
  title,
}));
