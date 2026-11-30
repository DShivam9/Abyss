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
