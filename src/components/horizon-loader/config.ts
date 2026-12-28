import type { CSSProperties, ReactNode } from "react";

export type HorizonLoaderVariant = "silk" | "velvet" | "loom";

export interface HorizonMilestone {
  percent: number;
  triggerRatio: number;
}

export interface HorizonVariantOption {
  id: HorizonLoaderVariant;
  numeral: string;
  label: string;
}

export interface HorizonLoaderProps {
  /** Primary full-bleed hero photograph unveiled at 100.
   * @content
   */
  imageSrc?: string;
  /** Optional fallback image list; uses the first image when imageSrc is omitted.
   * @content
   */
  images?: string[];
  /** Centered display heading shown once the hero photograph is unveiled.
   * @content
   */
  title?: string;
  /** Five staged center phrases displayed at 00, 25, 50, 75, and 100 during the load sequence.
   * @content
   */
  phrases?: readonly string[];
  /** Optional custom hero content replacing the default centered title and replay control.
   * @content
   */
  children?: ReactNode;
  /** Reveal style at 100: Arc ("silk"), Split ("velvet"), or Strips ("loom").
   * @default "silk"
   */
  variant?: HorizonLoaderVariant;
  /** Optional external loading progress from 0 to 100. Omit to run the staged sequence. */
  progress?: number;
  /** Total length of the staged loading sequence in milliseconds before the reveal.
   * @default 6400
   */
  duration?: number;
  /** Duration of each odometer roll and horizontal glide step in milliseconds.
   * @default 1080
   */
  rollDuration?: number;
  /** Duration of the final hero reveal transition at 100 in milliseconds.
   * @default 1200
   */
  revealDuration?: number;
  /** Show the hairline progress line extending with the front edge of the counter.
   * @default true
   */
  showProgressLine?: boolean;
  /** Delay in milliseconds before the first counter jump begins.
   * @default 580
   */
  startDelay?: number;
  /** Callback fired once the counter reaches 100 and the reveal begins. */
  onComplete?: () => void;
  /** Callback fired when the visitor switches variant from the inline selector. */
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Show the replay button and variant selector on the revealed hero.
   * @default true
   */
  showReplay?: boolean;
  /** Unused device pixel ratio prop kept for studio compatibility.
   * @internal
   */
  dpr?: number;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
}

export const DEFAULT_TITLE = "Horizon Loader";
export const DEFAULT_PHRASES: readonly string[] = [
  "Horizon Loader",
  "A fullscreen preloader",
  "Built for hero reveals",
  "Clean hero handoff",
  "Welcome",
] as const;
export const DEFAULT_IMAGE = "/components/horizon-loader/hero.webp";
export const DEFAULT_VARIANT: HorizonLoaderVariant = "silk";
export const DEFAULT_DURATION_MS = 6400;
export const DEFAULT_START_DELAY_MS = 580;

export const LOOM_RIBBON_COUNT = 9;

export const VARIANT_IMAGES: Record<HorizonLoaderVariant, string> = {
  silk: "/components/horizon-loader/hero.webp",
  velvet: "/components/horizon-loader/velvet.webp",
  loom: "/components/horizon-loader/loom.webp",
};

export const VARIANT_OPTIONS: readonly HorizonVariantOption[] = [
  { id: "silk", numeral: "1", label: "Arc" },
  { id: "velvet", numeral: "2", label: "Split" },
  { id: "loom", numeral: "3", label: "Strips" },
] as const;

// 4 clean quarter checkpoints (00 -> 25 -> 50 -> 75 -> 100) with generous reading grace
export const HORIZON_MILESTONES: readonly HorizonMilestone[] = [
  { percent: 25, triggerRatio: 0.18 },
  { percent: 50, triggerRatio: 0.42 },
  { percent: 75, triggerRatio: 0.66 },
  { percent: 100, triggerRatio: 0.9 },
] as const;

export const ROLL_DURATION_MS = 1080;
export const DEFAULT_REVEAL_DURATION_MS = 1200;
export const LOOM_PEEL_SECONDS = 1.42;
export const LOOM_STAGGER_SECONDS = 0.06;
export const REPLAY_UI_FADE_MS = 220;

// 11-slot strip (0..9 + trailing 0) lets tens and ones roll monotonically with zero wrap reverse
export const ODOMETER_DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as const;

export const DEFAULT_IMAGES: string[] = [
  VARIANT_IMAGES.silk,
  VARIANT_IMAGES.velvet,
  VARIANT_IMAGES.loom,
];
