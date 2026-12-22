import type { CSSProperties } from "react";

export type MorphGridScale = "50" | "75" | "100" | "125" | "150";

export type MorphGridFilter = "pixel-bloom" | "anamorphic" | "none";

export type MorphGridLifecycle = "idle" | "discovery" | "buildUp" | "peak" | "recovery";

export interface MorphGridFilterOption {
  id: MorphGridFilter;
  label: string;
}

export interface GatherScaleProfile {
  heroWidthRatio: number;
  heroMaxWidthPx: number;
  heroHeightRatio: number;
  heroMaxHeightPx: number;
  crowdMinPx: number;
  crowdMaxPx: number;
  crowdWidthRatio: number;
  crowdHeightRatio: number;
  crowdGapPx: number;
}

export interface MorphGridItem {
  src: string;
  alt?: string;
  width: number;
  height: number;
  aspectRatio: string;
}

export interface MorphGridProps {
  /** Collection of editorial plates rendered in the morphing grid. Defaults to 22 curated images. */
  items?: MorphGridItem[];
  /** Starting magnification stop.
   * @default "50"
   */
  defaultScale?: MorphGridScale;
  /** Starting optical transition filter applied during scale and gather morphs.
   * @default "pixel-bloom"
   */
  defaultFilter?: MorphGridFilter;
  /** Show the bottom-right monochrome segmented scale and filter rail.
   * @default true
   */
  showControls?: boolean;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
  /** Optional lifecycle callback for studio showcase integration. */
  onLifecycleChange?: (state: MorphGridLifecycle) => void;
}

export const SCALE_LEVELS: MorphGridScale[] = ["50", "75", "100", "125", "150"];

export const FILTER_OPTIONS: MorphGridFilterOption[] = [
  { id: "pixel-bloom", label: "Pixel Bloom" },
  { id: "anamorphic", label: "Anamorphic" },
  { id: "none", label: "Off" },
];

// Motion constants — tuned by eye, do not normalize
export const MORPH_ARC_X_EASE_NAME = "morphArcX";
export const MORPH_ARC_X_EASE_PATH = "M0,0 C0.58,0 0.22,1 1,1"; // tuned by eye, do not normalize
export const MORPH_ARC_Y_EASE_NAME = "morphArcY";
export const MORPH_ARC_Y_EASE_PATH = "M0,0 C0.62,0 0.26,1 1,1"; // tuned by eye, do not normalize
export const FLIP_X_DURATION_SECONDS = 1.12; // tuned by eye, do not normalize
export const FLIP_Y_DURATION_SECONDS = 1.18; // tuned by eye, do not normalize
export const FLIP_DURATION_MIN_FACTOR = 0.84; // tuned by eye, do not normalize
export const FLIP_DURATION_MAX_FACTOR = 1.16; // tuned by eye, do not normalize
export const FLIP_MASS_VARIANCE_FACTOR = 0.05; // tuned by eye, do not normalize
export const SCALE_STAGGER_OFFSET_SECONDS = 0.08; // tuned by eye, do not normalize
export const PER_IMAGE_STAGGER_SPREAD_SECONDS = 0.26; // tuned by eye, do not normalize
export const MAX_OPTICAL_STRETCH_DELTA = 0.07; // tuned by eye, do not normalize
export const INNER_LAG_MAX_PX = 9; // tuned by eye, do not normalize
export const INNER_LAG_PEAK_SCALE = 1.07; // tuned by eye, do not normalize
export const INNER_LAG_TAIL_SECONDS = 0.18; // tuned by eye, do not normalize
export const INTRO_SHUTTER_DURATION_SECONDS = 0.52; // tuned by eye, do not normalize
export const INTRO_POISE_HOLD_SECONDS = 0.14; // tuned by eye, do not normalize
export const INTRO_DURATION_MIN_SECONDS = 1.05; // tuned by eye, do not normalize
export const INTRO_DURATION_MAX_SECONDS = 1.42; // tuned by eye, do not normalize
export const INTRO_STAGGER_SPREAD_SECONDS = 0.42; // tuned by eye, do not normalize

// Unified scale-coupled gather proportions — same spiral geometry, optical magnification follows active scale
export const GATHER_SCALE_PROFILES: Record<MorphGridScale, GatherScaleProfile> = {
  "50": {
    heroWidthRatio: 0.34,
    heroMaxWidthPx: 420,
    heroHeightRatio: 0.54,
    heroMaxHeightPx: 460,
    crowdMinPx: 74,
    crowdMaxPx: 90,
    crowdWidthRatio: 0.072,
    crowdHeightRatio: 0.116,
    crowdGapPx: 6,
  },
  "75": {
    heroWidthRatio: 0.39,
    heroMaxWidthPx: 480,
    heroHeightRatio: 0.6,
    heroMaxHeightPx: 520,
    crowdMinPx: 82,
    crowdMaxPx: 100,
    crowdWidthRatio: 0.078,
    crowdHeightRatio: 0.126,
    crowdGapPx: 7,
  },
  "100": {
    heroWidthRatio: 0.45,
    heroMaxWidthPx: 560,
    heroHeightRatio: 0.67,
    heroMaxHeightPx: 580,
    crowdMinPx: 90,
    crowdMaxPx: 110,
    crowdWidthRatio: 0.086,
    crowdHeightRatio: 0.138,
    crowdGapPx: 8,
  },
  "125": {
    heroWidthRatio: 0.52,
    heroMaxWidthPx: 640,
    heroHeightRatio: 0.73,
    heroMaxHeightPx: 640,
    crowdMinPx: 96,
    crowdMaxPx: 118,
    crowdWidthRatio: 0.092,
    crowdHeightRatio: 0.148,
    crowdGapPx: 10,
  },
  "150": {
    heroWidthRatio: 0.58,
    heroMaxWidthPx: 720,
    heroHeightRatio: 0.78,
    heroMaxHeightPx: 700,
    crowdMinPx: 100,
    crowdMaxPx: 124,
    crowdWidthRatio: 0.098,
    crowdHeightRatio: 0.156,
    crowdGapPx: 12,
  },
};

export const DEFAULT_MORPH_ITEMS: MorphGridItem[] = [
  {
    src: "/components/morph-grid/flame-crowned-noir-guardian.webp",
    alt: "Flame-Crowned Noir Guardian",
    width: 1014,
    height: 1551,
    aspectRatio: "1014/1551",
  },
  {
    src: "/components/morph-grid/cloud-cube-upscaled.webp",
    alt: "Cloud Cube Study",
    width: 1470,
    height: 980,
    aspectRatio: "1470/980",
  },
  {
    src: "/components/morph-grid/halftone-star-portrait.webp",
    alt: "Halftone Star Portrait",
    width: 1180,
    height: 1333,
    aspectRatio: "1180/1333",
  },
  {
    src: "/components/morph-grid/knight-reaching-through-the-light.webp",
    alt: "Knight Reaching Through the Light",
    width: 941,
    height: 1672,
    aspectRatio: "941/1672",
  },
  {
    src: "/components/morph-grid/watchful-eye-above-the-clouds.webp",
    alt: "Watchful Eye Above the Clouds",
    width: 1555,
    height: 1012,
    aspectRatio: "1555/1012",
  },
  {
    src: "/components/morph-grid/luminous-green-hooded-gradient-form.webp",
    alt: "Luminous Green Hooded Gradient Form",
    width: 1024,
    height: 1535,
    aspectRatio: "1024/1535",
  },
  {
    src: "/components/morph-grid/white-lamborghini-countach-in-a-daisy-field.webp",
    alt: "White Lamborghini Countach in a Daisy Field",
    width: 1025,
    height: 1535,
    aspectRatio: "1025/1535",
  },
  {
    src: "/components/morph-grid/spiky-haired-warrior-s-massive-blade-swing.webp",
    alt: "Spiky-Haired Warrior Blade Swing",
    width: 1695,
    height: 928,
    aspectRatio: "1695/928",
  },
  {
    src: "/components/morph-grid/mischievous-orange-haired-anime-rebel.webp",
    alt: "Orange-Haired Anime Rebel",
    width: 941,
    height: 1672,
    aspectRatio: "941/1672",
  },
  {
    src: "/components/morph-grid/silver-supercar-racing-on-track.webp",
    alt: "Silver Supercar Racing on Track",
    width: 1123,
    height: 1401,
    aspectRatio: "1123/1401",
  },
  {
    src: "/components/morph-grid/snarling-white-tiger-portrait.webp",
    alt: "Snarling White Tiger Portrait",
    width: 941,
    height: 1672,
    aspectRatio: "941/1672",
  },
  {
    src: "/components/morph-grid/tiger-eyes-in-striped-detail.webp",
    alt: "Tiger Eyes in Striped Detail",
    width: 1957,
    height: 804,
    aspectRatio: "1957/804",
  },
  {
    src: "/components/morph-grid/paul-atreides-upscaled.webp",
    alt: "Desert Silhouette Portrait",
    width: 1472,
    height: 1966,
    aspectRatio: "1472/1966",
  },
  {
    src: "/components/morph-grid/unimpressed-cougar-close-up.webp",
    alt: "Cougar Close-Up Portrait",
    width: 1403,
    height: 1121,
    aspectRatio: "1403/1121",
  },
  {
    src: "/components/morph-grid/winking-halftone-tabby-with-red-starburst.webp",
    alt: "Halftone Tabby with Red Starburst",
    width: 1036,
    height: 1519,
    aspectRatio: "1036/1519",
  },
  {
    src: "/components/morph-grid/worn-metal-mask-portrait.webp",
    alt: "Worn Metal Mask Portrait",
    width: 941,
    height: 1672,
    aspectRatio: "941/1672",
  },
  {
    src: "/components/morph-grid/horse-portrait-upscaled.webp",
    alt: "Editorial Horse Portrait",
    width: 1472,
    height: 1954,
    aspectRatio: "1472/1954",
  },
  {
    src: "/components/morph-grid/flower-upscaled.webp",
    alt: "Botanical Light Study",
    width: 1472,
    height: 2626,
    aspectRatio: "1472/2626",
  },
  {
    src: "/components/morph-grid/surreal-art-upscaled.webp",
    alt: "Surreal Editorial Composition",
    width: 1472,
    height: 1952,
    aspectRatio: "1472/1952",
  },
  {
    src: "/components/morph-grid/koi-fish-upscaled.webp",
    alt: "Koi Motion Study",
    width: 1472,
    height: 2616,
    aspectRatio: "1472/2616",
  },
  {
    src: "/components/morph-grid/lamb-upscaled.webp",
    alt: "Pastoral Still Study",
    width: 1350,
    height: 2400,
    aspectRatio: "1350/2400",
  },
  {
    src: "/components/morph-grid/surreal-landscape-upscaled.webp",
    alt: "Surreal Horizon Landscape",
    width: 1472,
    height: 2944,
    aspectRatio: "1472/2944",
  },
];
