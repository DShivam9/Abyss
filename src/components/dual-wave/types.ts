import type { CSSProperties } from "react";

export interface DualWaveItem {
  id: string;
  name: string;
  imageSrc: string;
}

export interface DualWaveProps {
  /**
   * List of items with names and images.
   */
  items?: DualWaveItem[];

  /**
   * Fallback image source when an item has no imageSrc.
   */
  imageSrc?: string;

  /**
   * Normalized scroll progress (0 to 1).
   * @default 0
   */
  scrollProgress?: number;

  /**
   * Is full screen mode.
   * @default false
   */
  isFullscreen?: boolean;

  /**
   * Font family for text rendering.
   */
  fontFamily?: string;

  /**
   * Wave amplitude in pixels.
   */
  amplitude?: number;

  /**
   * Spacing between wave elements.
   */
  spacing?: number;

  /**
   * Maximum blur for off-focus items.
   */
  maxBlur?: number;

  /**
   * Maximum card rotation angle.
   */
  maxRotation?: number;

  /**
   * Scroll inertia damping.
   */
  scrollDamping?: number;

  /**
   * Wave path pattern algorithm.
   * @default "barrel"
   */
  wavePattern?: "barrel" | "horizon";

  /**
   * Optional lifecycle state callback during scroll interaction.
   */
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;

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
