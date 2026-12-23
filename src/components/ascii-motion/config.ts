import type { CSSProperties } from "react";

export type AsciiMediaType = "video" | "image";

export interface AsciiMotionProps {
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
  /** Switch between the default looping eye video and photograph source.
   * @default "video"
   */
  mediaType?: AsciiMediaType;
  /** Pixel-styled display title overlaid at the bottom of the stage. Pass "" to hide.
   * @default "ASCII MOTION"
   * @content
   */
  title?: string;
  /** Looping video URL rendered when mediaType is "video".
   * @default "/components/ascii-motion/eye-loop.mp4"
   * @content
   */
  videoSrc?: string;
  /** Photograph URL rendered when mediaType is "image".
   * @default "/components/ascii-motion/hero.webp"
   * @content
   */
  imageSrc?: string;
  /** Accessible description of the ASCII scene.
   * @default "Macro human eye opening and closing rendered in real-time WebGL ASCII"
   * @content
   */
  imageAlt?: string;
  /** Maximum device pixel ratio for WebGL rendering, capped at 2.
   * @default 2
   */
  dpr?: number;
  /** Size of each ASCII character cell in CSS pixels.
   * @default 10
   */
  cellSize?: number;
  /** Radius in pixels of the fluid pointer wake.
   * @default 200
   */
  hoverRadius?: number;
  /** Strength of the GPU fluid wake glyph response.
   * @default 1.0
   */
  wakeIntensity?: number;
  /** Scales the ASCII grid, wake radius, and title together like browser zoom.
   * @default 1.0
   */
  zoom?: number;
}

export const DEFAULT_MEDIA_TYPE: AsciiMediaType = "video";
export const DEFAULT_TITLE = "ASCII MOTION";
export const DEFAULT_VIDEO_SRC = "/components/ascii-motion/eye-loop.mp4";
export const DEFAULT_IMAGE_SRC = "/components/ascii-motion/hero.webp";
export const DEFAULT_IMAGE_ALT =
  "Macro human eye opening and closing rendered in real-time WebGL ASCII";

export const DEFAULT_CELL_SIZE_PX = 10;
export const DEFAULT_HOVER_RADIUS_PX = 190;
export const DEFAULT_WAKE_INTENSITY = 1.0;
export const DEFAULT_ZOOM = 1.0;

// Page-load almond-aperture reveal duration synced directly to the eye-opening cycle
export const REVEAL_DURATION_SECONDS = 2.7;

// GPU Navier-Stokes fluid FBO simulation parameters (soft watercolor silk flow)
export const FLUID_SIM_RES = 128;
export const FLUID_DYE_RES = 256;
export const FLUID_PRESSURE_ITERATIONS = 10;
export const FLUID_VELOCITY_DISSIPATION = 0.97;
export const FLUID_DYE_DISSIPATION = 0.962;
export const FLUID_CURL_STRENGTH = 15.0;
export const FLUID_SETTLE_SECONDS = 3.2;
export const RESIZE_DEBOUNCE_MS = 120;

// 32-character pure-symbol ASCII luminance ramp (sparse -> dense, zero alphabets)
export const ASCII_GLYPH_RAMP = " .,:;`'^~-_!|\\/()[]{}<>+=?*#%&$@";
export const ATLAS_COLS = 32;
export const ATLAS_CELL_PX = 64;
