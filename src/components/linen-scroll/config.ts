import type React from "react";

export type MediaKind = "image" | "video";

export interface LinenSpread {
  id: string;
  number: string;
  title: string;
  caption: string;
  src: string;
  type: MediaKind;
  alt: string;
  aspectRatio: number;
  /** Scroll glide axis: 1 = bottom-right to top-left, -1 = bottom-left to top-right, 0 = vertical */
  driftDirection?: -1 | 0 | 1;
}

export interface LinenScrollProps {
  /** Strength of the tabletop cloth folds and velvety idle swells across each plate.
   * @default 1.0
   */
  clothIntensity?: number;
  /** Scroll momentum linen belly and weighted exhale settle strength.
   * @default 0.26
   */
  momentumFlex?: number;
  /** Vertical scroll parallax depth travel as plates glide through the stage.
   * @default 0.55
   */
  depthParallax?: number;
  /** Directional cylindrical linen curve strength as plates enter and exit.
   * @default 0.4
   */
  curvature?: number;
  /** Ordered solo editorial plates rendered along the centered exhibition stage.
   * @content
   */
  spreads?: LinenSpread[];
  /** Maximum device pixel ratio for the WebGL canvas, capped at 1.75.
   * @default 1.75
   */
  dpr?: number;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: React.CSSProperties;
}

// Curated default feel knobs — tuned by eye, do not normalize
export const DEFAULT_CLOTH_INTENSITY = 1.0; // tuned by eye, do not normalize
export const DEFAULT_MOMENTUM_FLEX = 0.26; // tuned by eye, do not normalize
export const DEFAULT_DEPTH_PARALLAX = 0.55; // tuned by eye, do not normalize
export const DEFAULT_CURVATURE = 0.4; // tuned by eye, do not normalize

// Physical motion & WebGL constants
export const CAMERA_DISTANCE = 960;
export const PLANE_SEGMENTS = 56;
export const BASE_PARALLAX_TRAVEL_PX = 90;
export const DIAGONAL_DRIFT_RATIO = 0.24;
export const DIAGONAL_DRIFT_MAX_PX = 340;
export const MAX_DPR = 1.75;
export const SCROLL_GLIDE_TAU = 0.095; // tuned by eye, do not normalize
export const VELOCITY_SMOOTHING_TAU = 0.14; // tuned by eye, do not normalize
export const VELOCITY_EXHALE_TAU = 0.32; // tuned by eye, do not normalize
export const IDLE_FADE_OUT_TAU = 0.22; // tuned by eye, do not normalize
export const IDLE_FADE_IN_TAU = 0.65; // tuned by eye, do not normalize
export const LOAD_UNFURL_DURATION = 1.65; // tuned by eye, do not normalize
export const VELOCITY_SETTLE_EPSILON = 0.012;
export const SCROLL_SETTLE_EPSILON_PX = 0.15;
export const RESIZE_COMMIT_DELAY_MS = 120;

// Tabletop horizontal push/pull -> compression-buckling cloth constants (tuned by eye, do not normalize)
export const CLOTH_GRID_SIZE = 36;
export const CLOTH_DRAG_DIFFUSION = 22.0; // tuned by eye, do not normalize
export const CLOTH_DRAG_SETTLE = 3.2; // tuned by eye, do not normalize
export const CLOTH_DRAG_DAMPING = 9.2; // tuned by eye, do not normalize
export const CLOTH_BUCKLE_TAU = 0.075; // tuned by eye, do not normalize
export const CLOTH_BRUSH_RADIUS = 0.22; // tuned by eye, do not normalize
export const CLOTH_HIT_MARGIN_PX = 18;
export const CLOTH_SETTLE_EPSILON = 0.0004;

const MEDIA_BASE_PATH = "/components/linen-scroll";

export const DEFAULT_SPREADS: LinenSpread[] = [
  {
    id: "spread-01",
    number: "01",
    title: "Pitlane Velocity",
    caption: "Dusk motion across carbon.",
    src: `${MEDIA_BASE_PATH}/image-01.webp`,
    type: "image",
    alt: "Silver supercar captured in dusk motion blur along a lit pitlane",
    aspectRatio: 0.803,
    driftDirection: 1,
  },
  {
    id: "spread-02",
    number: "02",
    title: "Point-Cloud Study",
    caption: "Volumetric monochrome scan.",
    src: `${MEDIA_BASE_PATH}/video-01.mp4`,
    type: "video",
    alt: "Monochrome point-cloud portrait rotating inside a dark wireframe volume",
    aspectRatio: 0.563,
    driftDirection: -1,
  },
  {
    id: "spread-03",
    number: "03",
    title: "Alpine Spire",
    caption: "Granite wall above the ridge.",
    src: `${MEDIA_BASE_PATH}/image-02.webp`,
    type: "image",
    alt: "Towering snow-dusted alpine granite peak above three tiny skiers",
    aspectRatio: 0.803,
    driftDirection: 0,
  },
  {
    id: "spread-04",
    number: "04",
    title: "Anatomical Chorus",
    caption: "Overexposed figurative motion.",
    src: `${MEDIA_BASE_PATH}/video-02.mp4`,
    type: "video",
    alt: "Luminous overexposed anatomical figures turning in bright light",
    aspectRatio: 2.0,
    driftDirection: 1,
  },
  {
    id: "spread-05",
    number: "05",
    title: "Nocturne Ocelot",
    caption: "Stippled ink on obsidian.",
    src: `${MEDIA_BASE_PATH}/image-03.webp`,
    type: "image",
    alt: "Stippled ink illustration of an ocelot facing a moth on a black field",
    aspectRatio: 0.741,
    driftDirection: -1,
  },
  {
    id: "spread-06",
    number: "06",
    title: "Cobalt Iris",
    caption: "Optical aperture in dark type.",
    src: `${MEDIA_BASE_PATH}/video-03.mp4`,
    type: "video",
    alt: "Luminous blue iris suspended over a dark kinetic text texture",
    aspectRatio: 0.563,
    driftDirection: 1,
  },
  {
    id: "spread-07",
    number: "07",
    title: "Chromatic Silhouette",
    caption: "Spectral dispersion study.",
    src: `${MEDIA_BASE_PATH}/image-04.webp`,
    type: "image",
    alt: "Black cat silhouette dispersing into blue and coral chromatic light",
    aspectRatio: 1.0,
    driftDirection: 0,
  },
];
