import type { CSSProperties } from "react";

export type PolyptychRole =
  "hero" | "midLeft" | "midRight" | "topLeft" | "topRight" | "bottomLeft" | "bottomRight";

export interface PolyptychItem {
  id: string;
  src: string;
  alt?: string;
  role: PolyptychRole;
}

export interface PolyptychFormationProps {
  /** Unused device pixel ratio prop kept for studio compatibility.
   * @internal
   */
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Seven photo panel items mapped by role (hero, midLeft, midRight, topLeft, topRight, bottomLeft, bottomRight).
   * @content
   */
  items?: PolyptychItem[];
  /** Lines displayed on the opening placard before scroll compression begins.
   * @content
   */
  introLines?: string[];
  /** Lines revealed after the panels finish compressing into alignment.
   * @content
   */
  outroLines?: string[];
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
}

export const DEFAULT_POLYPTYCH_ITEMS: PolyptychItem[] = [
  {
    id: "topLeft",
    src: "/components/polyptych-formation/navjot-singh-yGs9a6G5P34-unsplash.webp",
    alt: "Top Left Panel",
    role: "topLeft",
  },
  {
    id: "topRight",
    src: "/components/polyptych-formation/monoswita-palchowdhury-2LLBykb92EM-unsplash.webp",
    alt: "Top Right Panel",
    role: "topRight",
  },
  {
    id: "midLeft",
    src: "/components/polyptych-formation/julia-coimbra-8yTS2n9Ss8Q-unsplash.webp",
    alt: "Left Encroacher Panel",
    role: "midLeft",
  },
  {
    id: "hero",
    src: "/components/polyptych-formation/rubenimages-p-1Lj8CknZA-unsplash.webp",
    alt: "Center Hero Panel",
    role: "hero",
  },
  {
    id: "midRight",
    src: "/components/polyptych-formation/karthik-sreenivas-QxaYSF9Jots-unsplash.webp",
    alt: "Right Encroacher Panel",
    role: "midRight",
  },
  {
    id: "bottomLeft",
    src: "/components/polyptych-formation/monoswita-palchowdhury-2LLBykb92EM-unsplash.webp",
    alt: "Bottom Left Panel",
    role: "bottomLeft",
  },
  {
    id: "bottomRight",
    src: "/components/polyptych-formation/navjot-singh-yGs9a6G5P34-unsplash.webp",
    alt: "Bottom Right Panel",
    role: "bottomRight",
  },
];

export const DEFAULT_INTRO_LINES = ["POLYPTYCH", "A MULTI-PANEL COMPOSITION", "SCROLL DOWN"];

export const DEFAULT_OUTRO_LINES = ["POLYPTYCH", "SYMMETRIC FORMATION"];

export const POLYPTYCH_MOTION = {
  LENIS_LERP: 0.055,
  LENIS_WHEEL_MULTIPLIER: 0.8,
  LENIS_TOUCH_MULTIPLIER: 1.2,

  INTRO_DELAY: 0.04,
  RETICLE_DURATION: 0.7,
  TEXT_STAGGER: 0.1,
  TEXT_DURATION: 0.65,
  STRIP_DURATION: 0.7,
  INK_SOAK_DURATION: 0.35,
  TEXT_LIGHT_COLOR: "#dedcd6",
  TEXT_INK_COLOR: "#060608",

  SCRUB_SCROLL_END: "+=2800",
  COMPRESS_DURATION: 3.0,
  COMPRESS_START: 0.3,
  HERO_COMPRESSED_WIDTH: "50cqw",
  SIDE_EXPANDED_WIDTH: "32cqw",
  ROW_MID_COMPRESSED_HEIGHT: "58cqh",
  OUTRO_FADE_START: 2.4,
  OUTRO_FADE_DURATION: 0.8,
} as const;
