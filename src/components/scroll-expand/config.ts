import type { CSSProperties } from "react";

export type ScrollExpandVariant = "center" | "pinwheel" | "cascade" | "arch";

export type ScrollExpandRole =
  "hero" | "midLeft" | "midRight" | "topLeft" | "topRight" | "bottomLeft" | "bottomRight";

export interface ScrollExpandItem {
  id: string;
  src: string;
  alt?: string;
  role: ScrollExpandRole;
}

export interface ScrollExpandProps {
  /** Unused device pixel ratio prop kept for studio compatibility.
   * @internal
   */
  dpr?: number;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Unified image sliced across all seven panels for optical symmetry.
   * @content
   */
  imageSrc?: string;
  /** Accessible description for the unified composition image.
   * @content
   */
  imageAlt?: string;
  /** Optional item override when supplying a hero photograph via array.
   * @content
   */
  items?: ScrollExpandItem[];
  /** Opening title displayed before scrolling begins.
   * @content
   */
  headline?: string;
  /** Scroll instruction displayed beneath the opening title.
   * @content
   */
  scrollPrompt?: string;
  /** Closing editorial phrase revealed word by word as you scroll past full-bleed.
   * @content
   */
  outroHeadline?: string;
  /** Starting formation layout: Center (1), Pinwheel (2), Cascade (3), or Arch (4).
   * @default "center"
   */
  variant?: ScrollExpandVariant;
  /** Dark gutter spacing between split panels in pixels.
   * @default 14
   */
  panelGap?: number;
  /** Starting width of the center hero panel as a percentage of container width.
   * @default 50
   */
  heroSpan?: number;
  /** Vertical parallax intensity across the split frames and full-bleed photo.
   * @default 1.0
   */
  parallaxDepth?: number;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
}

export interface VariantPreset {
  id: ScrollExpandVariant;
  numeral: string;
  label: string;
  src: string;
  alt: string;
  outroHeadline: string;
}

export const DEFAULT_SCROLL_EXPAND_IMAGE = "/components/scroll-expand/center.webp";

export const DEFAULT_SCROLL_EXPAND_ALT = "Futuristic skier beneath blue skies";

export const DEFAULT_HEADLINE = "Scroll Expand";

export const DEFAULT_SCROLL_PROMPT = "Scroll down";

export const DEFAULT_OUTRO_HEADLINE = "Seven divided frames resolved into one";

export const DEFAULT_VARIANT: ScrollExpandVariant = "center";
export const DEFAULT_PANEL_GAP_PX = 14;
export const DEFAULT_HERO_SPAN_PERCENT = 50;
export const DEFAULT_PARALLAX_DEPTH = 1.0;

export const VARIANT_PRESETS: Record<ScrollExpandVariant, VariantPreset> = {
  center: {
    id: "center",
    numeral: "1",
    label: "Seven-frame center formation",
    src: "/components/scroll-expand/center.webp",
    alt: "Futuristic skier beneath blue skies",
    outroHeadline: "Seven divided frames resolved into one",
  },
  pinwheel: {
    id: "pinwheel",
    numeral: "2",
    label: "Five-pane rotational pinwheel formation",
    src: "/components/scroll-expand/pinwheel.webp",
    alt: "Icy blue Ferraris parked beside a sunlit marina",
    outroHeadline: "Four interlocking seams unwound to full frame",
  },
  cascade: {
    id: "cascade",
    numeral: "3",
    label: "Five-column diagonal cascade formation",
    src: "/components/scroll-expand/cascade.webp",
    alt: "Oil painting of a painter and a cloaked skeletal violinist",
    outroHeadline: "Five stepped columns fused into one horizon",
  },
  arch: {
    id: "arch",
    numeral: "4",
    label: "Architectural museum arch formation",
    src: "/components/scroll-expand/arch.webp",
    alt: "Running robed figure beneath a snow-capped mountain",
    outroHeadline: "One quiet arch opened to full frame",
  },
};

export const FORMATION_OPTIONS: VariantPreset[] = [
  VARIANT_PRESETS.center,
  VARIANT_PRESETS.pinwheel,
  VARIANT_PRESETS.cascade,
  VARIANT_PRESETS.arch,
];

export const SCROLL_EXPAND_MOTION = {
  INTRO_DELAY_SECONDS: 0.06,
  INTRO_HEADLINE_DURATION_SECONDS: 0.95,
  INTRO_CTA_DURATION_SECONDS: 0.78,
  INTRO_STAGGER_SECONDS: 0.16,

  // Lenis-weight 2-stage damped virtual scroll (silky ~1.1s velvet settle across 60–240Hz)
  TOTAL_SCROLL_DISTANCE_PX: 3400,
  WHEEL_GAIN: 0.82,
  INTRO_PHASE_END: 0.24,
  EXPAND_PHASE_END: 0.66,
  HOLD_PHASE_END: 0.75,
  SCROLL_STAGE1_TAU_SECONDS: 0.185, // tuned by eye, do not normalize
  SCROLL_STAGE2_TAU_SECONDS: 0.245, // tuned by eye, do not normalize
  TOUCH_SCROLL_MULTIPLIER: 1.55,
  KEY_STEP_PROGRESS: 0.09,
  SETTLE_EPSILON: 0.00003,

  // Seven-panel starting geometry, crisp-rounded corner radius, and cohesive scroll parallax
  ROW_MID_START_HEIGHT_RATIO: 0.58,
  CORNER_RADIUS_PX: 4, // tuned by eye, do not normalize
  ENTRY_GAP_BREATH_PX: 10,

  // Full-bleed continuous upward parallax (photo height adapts to parallaxDepth with minimal zoom)
  PHOTO_ENTRY_SHIFT_PERCENT: 4.5,
  PHOTO_MAX_UPWARD_SHIFT_PERCENT: 6.0,
  PHOTO_HEIGHT_SAFETY_PERCENT: 1.0,
  CLOSING_DIM_OPACITY: 0.38, // tuned by eye, do not normalize
  WORD_TRAVEL_PX: 22,
} as const;
