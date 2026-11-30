import type { CSSProperties } from "react";

export interface CounterReelRichItem {
  src: string;
  title?: string;
  description?: string;
}

export type CounterReelItem = string | CounterReelRichItem;

export interface RelativeRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SelectedPrintState {
  colIndex: number;
  imgIndex: number;
  src: string;
  title: string;
  description: string;
  originRect: RelativeRect;
  originImgTransform: string;
  stageWidth: number;
  stageHeight: number;
  targetSide: "left" | "right";
}

export interface CounterReelProps {
  className?: string;
  style?: CSSProperties;
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /**
   * List of images (or rich items with title/description) for Left Column.
   */
  leftImages?: CounterReelItem[];

  /**
   * List of images (or rich items with title/description) for Right Column.
   */
  rightImages?: CounterReelItem[];

  /**
   * Normalized scroll progress (0 to 1).
   * @default 0
   */
  scrollProgress?: number;

  /**
   * Corner border radius in pixels.
   * @default 0
   */
  borderRadius?: number;

  /**
   * Column Gap Spacing in pixels.
   * @default 16
   */
  columnGap?: number;

  /**
   * Vertical Image Gap in pixels.
   * @default 20
   */
  imageGap?: number;

  /**
   * Inner viewfinder parallax strength (0 to 1.6).
   * @default 1
   */
  parallaxIntensity?: number;

  /**
   * Top and bottom paper-roll curl strength (0 to 1.5).
   * @default 1
   */
  rollIntensity?: number;

  /**
   * Capture wheel events on the stage for internal runway scrolling.
   * Set false when embedding inside a normally scrolling page.
   * @default true
   */
  captureScroll?: boolean;
}
