import type { CSSProperties } from "react";

export interface ErosionMapProps {
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
  /** Maximum device pixel ratio for the 2D canvas, capped at 2.
   * @default 2
   */
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Ordered image URLs dissolved sequentially as you scroll.
   * @content
   */
  images?: string[];
  /** Optional external normalized scroll progress from 0 to 1. */
  scrollProgress?: number;
  /** Smoothing factor controlling how fluidly scroll velocity eases into erosion.
   * @default 1.0
   */
  erosionDamper?: number;
  /** Size scale of the procedural noise cells eating through each photo.
   * @default 0.005
   */
  noiseScale?: number;
  /** Brightness and width multiplier for the glowing dissolve boundary edge.
   * @default 1.5
   */
  edgeGlow?: number;
  /** Number of layered noise octaves for finer edge texture (1 to 6).
   * @default 3
   */
  octaves?: number;
  /** Wind field flow shape distorting the erosion pattern.
   * @default "linear"
   */
  windPattern?: "linear" | "vortex" | "wave" | "turbulent";
  /** Primary wind sweep direction in degrees (0 to 360).
   * @default 180
   */
  windAngle?: number;
  /** Stretch factor elongating noise streaks along the wind axis.
   * @default 2.5
   */
  windStretch?: number;
  /** Easing exponent shaping the dissolve curve from linear to exponential.
   * @default 1.0
   */
  curvePower?: number;
}

export const DEFAULT_IMAGES: string[] = [
  "/components/erosion-map/layer-01.webp",
  "/components/erosion-map/layer-02.webp",
  "/components/erosion-map/layer-03.webp",
  "/components/erosion-map/layer-04.webp",
  "/components/erosion-map/layer-05.webp",
  "/components/erosion-map/layer-06.webp",
  "/components/erosion-map/layer-07.webp",
  "/components/erosion-map/layer-08.webp",
];
