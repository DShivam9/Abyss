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
  /**
   * Array of bleed sections.
   */
  sections?: BleedSection[];
  /**
   * Parallax movement intensity (0% - 150%).
   * @default 100
   */
  parallaxIntensity?: number;
  /**
   * Blur depth spread in pixels.
   * @default 280
   */
  blurDepth?: number;
  /**
   * Optical edge vignette variant.
   * @default "pure"
   */
  blurVariant?: BleedBlurVariant;
  /**
   * Scroll indicator visual style.
   * @default "dots"
   */
  indicatorStyle?: "dashes" | "dots" | "hidden";
  /**
   * Image brightness percentage (0 - 100).
   * @default 90
   */
  imageBrightness?: number;
  /**
   * External scroll progress (0 to 1).
   * @default 0
   */
  scrollProgress?: number;
  /**
   * Optional lifecycle state callback during scroll progression.
   */
  onLifecycleChange?: (state: BleedLifecycleState) => void;
  /**
   * Optional device pixel ratio override.
   */
  dpr?: number;
  /**
   * Optional CSS class name applied to the container.
   */
  className?: string;
  /**
   * Optional inline styles applied to the container.
   */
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
