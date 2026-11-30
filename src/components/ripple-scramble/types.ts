import type { CSSProperties } from "react";

export type RippleScrambleVariant = "classic" | "editorial" | "matrix" | "nebula";

export interface RippleScrambleProps {
  className?: string;
  style?: CSSProperties;
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  variant?: RippleScrambleVariant;
  /**
   * Radial expansion speed in px/s.
   * @default 950
   */
  waveSpeed?: number;
  /**
   * Scramble hold duration in ms.
   * @default 340
   */
  scrambleDuration?: number;
  /**
   * Base typographic font size in px.
   * @default 24
   */
  fontSize?: number;
  /**
   * Line height scale multiplier.
   * @default 1.65
   */
  lineHeightScale?: number;
  /**
   * Resting text field opacity.
   * @default 0.32
   */
  staticOpacity?: number;
}

export interface WaveInstance {
  cx: number;
  cy: number;
  radius: number;
  startTime: number;
}

export interface CharNode {
  char: string;
  x: number;
  y: number;
  scrambleUntil: number;
}
