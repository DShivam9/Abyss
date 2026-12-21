import type { CSSProperties } from "react";

export interface SphereGalleryItem {
  src: string;
  title: string;
}

export interface SphereGalleryProps {
  /** Image URLs or `{ src, title }` items shown on the sphere. @content */
  images?: (string | SphereGalleryItem)[];
  /** Centered title shown inside the sphere (empty string hides it). @content @default "Sphere Gallery" */
  headline?: string;
  /** Strength of the curved edge lens blur (0 disables). @default 0.85 */
  lensBlur?: number;
  /** Pointer drag sensitivity multiplier. @default 1 */
  dragSensitivity?: number;
  /** Pointer hover parallax strength multiplier. @default 1 */
  parallaxStrength?: number;
  /** Gentle idle spin speed in radians per second (0 disables). @default 0.016 */
  autoRotateSpeed?: number;
  /** Maximum canvas pixel ratio, capped at 2. @default 2 */
  dpr?: number;
  /** Extra CSS class applied to the outer wrapper. */
  className?: string;
  /** Inline styles applied to the outer wrapper. */
  style?: CSSProperties;
  /** Called when a photo is selected or closed. */
  onSelectIndex?: (index: number | null) => void;
  /** Called once WebGL shaders and textures are ready. */
  onReady?: () => void;
}

export const MOTION_CONFIG = {
  // Always obsidian dark-room stage outside, inside, and in plate view
  STAGE_BG_HEX: 0x060608,
  SPHERE_RADIUS: 960,

  // 5-second unbroken choreography: fast distant spin -> continuous wind-down -> curved-glass plunge
  INTRO_DURATION_SECONDS: 5.0, // tuned by eye, do not normalize
  INTRO_START_SCALE: 0.28,
  INTRO_START_CAM_X: -480,
  INTRO_START_CAM_Y: -220,
  INTRO_START_ROT_X: 0.62,
  INTRO_START_ROT_Y: 6.4, // tuned by eye, do not normalize
  INTRO_START_ROT_Z: -0.24,
  INTRO_START_Z: 3800,
  INTRO_START_FOV: 48,
  INTERIOR_CAMERA_Z: 310, // tuned by eye, do not normalize
  INTERIOR_FOV: 74, // tuned by eye, do not normalize

  // Smooth horizontal + clamped vertical weighted drag (XYZ order, zero horizon roll)
  DRAG_PIXEL_TO_RADIAN: 0.0022, // tuned by eye, do not normalize
  DRAG_RESPONSE_TAU: 0.075, // tuned by eye, do not normalize
  COAST_DAMPING_TAU: 0.28, // tuned by eye, do not normalize
  MAX_PITCH_RAD: 0.48,
  MAX_DELTA_PIXELS: 60,
  CLICK_MAX_DISTANCE_PX: 6,
  CLICK_MAX_DURATION_MS: 350,

  // Pure mat-illumination hover (zero lift/zoom) + snappy, responsive pointer parallax
  HOVER_TAU: 0.12,
  PARALLAX_YAW_RAD: 0.13, // tuned by eye, do not normalize
  PARALLAX_PITCH_RAD: 0.088, // tuned by eye, do not normalize
  PARALLAX_TAU: 0.11, // tuned by eye, do not normalize
  PARAM_SMOOTH_TAU: 0.14,

  // 2-beat ceremonial select (orbital lock + spiral shader iris crawl -> straight-forward Z unbend)
  FOCUS_LOCK_DELAY_SECONDS: 0.34, // tuned by eye, do not normalize
  FOCUS_OPEN_DURATION_SECONDS: 1.05, // tuned by eye, do not normalize
  FOCUS_CLOSE_DURATION_SECONDS: 1.32, // tuned by eye, do not normalize
  FOCUS_ORBIT_TAU: 0.19,
  FOCUS_INWARD_LIFT_PX: 420,
  FOCUS_SCALE_MULT: 1.62,
  DOME_DISMISS_DURATION_SECONDS: 1.15, // tuned by eye, do not normalize
  DOME_RETURN_DURATION_SECONDS: 1.45, // tuned by eye, do not normalize
  DOME_DISMISS_SCALE_DROP: 0.05,
  DOME_DISMISS_FOV_PULL: 6,

  RESIZE_DEBOUNCE_MS: 120,
  PREWARM_TIMEOUT_MS: 900,
  SETTLE_EPSILON: 0.00012,
} as const;

// 5 main bands (12 meridians) + 2 polar crowns (6 wide plates each) = 72 plates closing top & bottom cleanly
export const MERIDIAN_COUNT = 12;

export const SPHERE_BANDS = [
  { pitchMin: -1.44, pitchMax: -1.04, count: 6 },
  { pitchMin: -1.04, pitchMax: -0.63, count: 12 },
  { pitchMin: -0.63, pitchMax: -0.21, count: 12 },
  { pitchMin: -0.21, pitchMax: 0.21, count: 12 },
  { pitchMin: 0.21, pitchMax: 0.63, count: 12 },
  { pitchMin: 0.63, pitchMax: 1.04, count: 12 },
  { pitchMin: 1.04, pitchMax: 1.44, count: 6 },
] as const;

const DEFAULT_TITLES: readonly string[] = [
  "Dragon Study",
  "Editorial Portrait",
  "Cobalt Flame",
  "Gaze Study",
  "Airborne Coupe",
  "Chrome Visor",
  "Helmet Silhouette",
  "Hooded Figure",
  "Iridescent Blade",
  "Meadow Leap",
  "Velvet Kitten",
  "Neon Gaze",
  "Solar Horizon",
  "Pixel Bear",
  "Violet Portrait",
  "Crimson Study",
  "Pacific Crest",
  "Azure Ritual",
  "Sonic Prism",
];

export const GALLERY_ITEMS: SphereGalleryItem[] = DEFAULT_TITLES.map((title, i) => ({
  src: `/components/sphere-gallery/image-${String(i + 1).padStart(2, "0")}.webp`,
  title,
}));

export const GALLERY_IMAGES: string[] = GALLERY_ITEMS.map((item) => item.src);
