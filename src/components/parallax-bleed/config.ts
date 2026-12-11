import type { CSSProperties } from "react";

export interface BleedSection {
  id: string;
  title: string;
  subtitle: string;
  alignClass: string;
  image: string;
}

export type BleedBlurVariant = "pure" | "refractive" | "liquid" | "crt" | "thermal";
export type BleedLifecycleState = "idle" | "discovery" | "buildUp" | "peak" | "recovery";

export interface ParallaxBleedProps {
  /** Ordered full-bleed sections with title, subtitle, alignment class, and image URL.
   * @content
   */
  sections?: BleedSection[];
  /** Internal image parallax travel percentage (10 to 150).
   * @default 100
   */
  parallaxIntensity?: number;
  /** Pixel height of the progressive edge blur between sections.
   * @default 280
   */
  blurDepth?: number;
  /** Visual filter style used for the edge transition overlay.
   * @default "pure"
   */
  blurVariant?: BleedBlurVariant;
  /** Visual style for the side scroll progress indicator.
   * @default "dots"
   */
  indicatorStyle?: "dashes" | "dots" | "hidden";
  /** Brightness percentage applied to background photos to keep text legible.
   * @default 90
   */
  imageBrightness?: number;
  /** External normalized scroll progress from 0 to 1.
   * @default 0
   */
  scrollProgress?: number;
  onLifecycleChange?: (state: BleedLifecycleState) => void;
  /** Unused device pixel ratio prop kept for studio compatibility.
   * @internal
   */
  dpr?: number;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
}

export const DEFAULT_BLEED_SECTIONS: BleedSection[] = [
  {
    id: "01",
    title: "HORIZON",
    subtitle: "A vast expanse frozen in atmospheric silence.",
    alignClass:
      "inset-y-0 left-0 w-full md:w-3/5 flex flex-col justify-center items-start text-left px-8 md:px-20",
    image: "/components/parallax-bleed/section-01.webp",
  },
  {
    id: "02",
    title: "VOID",
    subtitle: "Surrendering all sound to the weight of shadow.",
    alignClass:
      "inset-y-0 right-0 w-full md:w-3/5 flex flex-col justify-center items-end text-right px-8 md:px-20",
    image: "/components/parallax-bleed/section-02.webp",
  },
  {
    id: "03",
    title: "MONOLITH",
    subtitle: "Standing static through centuries of shifting storm.",
    alignClass:
      "inset-y-0 left-0 w-full md:w-3/5 flex flex-col justify-center items-start text-left px-8 md:px-20",
    image: "/components/parallax-bleed/section-03.webp",
  },
  {
    id: "04",
    title: "ECHO",
    subtitle: "Ripples of light drifting across empty space.",
    alignClass:
      "inset-y-0 right-0 w-full md:w-3/5 flex flex-col justify-center items-end text-right px-8 md:px-20",
    image: "/components/parallax-bleed/section-04.webp",
  },
];

export const BAKED_SCROLL_SPEED = 1.0;
export const BAKED_INERTIAL_DAMPING = 6.0;
export const BAKED_MOUSE_DRIFT = 4;

export const WHEEL_DELTA_SCALE = 0.00045;
export const TOUCH_DELTA_SCALE = 0.001;
export const MAX_DELTA_TIME = 0.05;
export const DEFAULT_FRAME_DELTA = 1 / 60;
export const VELOCITY_DAMPING = 8.0;
export const SETTLE_PROGRESS_EPSILON = 0.0005;
export const SETTLE_VELOCITY_EPSILON = 0.001;
export const TEXT_PARALLAX_PERCENT = 38;
