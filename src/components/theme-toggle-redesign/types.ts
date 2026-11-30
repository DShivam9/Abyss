import type { CSSProperties } from "react";

export interface ThemeToggleRedesignProps {
  /**
   * Visual toggle variant: machined 3D plunge dial or physical hanging lamp cord.
   * @default "dial"
   */
  variant?: "dial" | "lamp";

  /**
   * Whether acoustic sound effects play on toggle engage and release.
   * @default true
   */
  enableAudio?: boolean;

  /**
   * Optional device pixel ratio cap override for the lamp cord canvas.
   * Defaults to Math.min(window.devicePixelRatio || 1, 2).
   */
  dpr?: number;

  /**
   * Optional CSS class name applied to the container element.
   */
  className?: string;

  /**
   * Optional inline styles applied to the container element.
   */
  style?: CSSProperties;
}
