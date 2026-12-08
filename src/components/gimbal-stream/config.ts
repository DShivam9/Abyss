import type { CSSProperties } from "react";

export interface GimbalStreamProps {
  /** Background grid pattern drawn behind the rings. @default "plus" */
  gridVariant?: "plus" | "ghost" | "hex";
  /** How fast the rings drift on their own when idle. @default 0.1 */
  autoRotateSpeed?: number;
  /** How quickly scrolling spins the card rings. @default 0.0045 */
  scrollSpeed?: number;
  /** How strongly cards bend along each circular ring. @default 6.5 */
  cardBendMultiplier?: number;
  /** Brightness of the central chrome sphere glow. @default 3.2 */
  glowIntensity?: number;
  /** Brightness of the subtle background wave lighting. @default 1.0 */
  waveBrightness?: number;
  /** Speed of the background wave motion. @default 1.0 */
  waveSpeed?: number;
  /** Pixel density cap for canvas rendering (1 to 2). @default 2 */
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Extra CSS class added to the outer wrapper. */
  className?: string;
  /** Inline styles added to the outer wrapper. */
  style?: CSSProperties;
}

export interface TierConfig {
  startY: number;
  baseY: number;
  speedMultiplier: number;
  tiltX: number;
  tiltZ: number;
  direction: number;
  phaseOffset: number;
}

export const IMAGE_LIST: string[] = [
  "/components/gimbal-stream/1.webp",
  "/components/gimbal-stream/2.webp",
  "/components/gimbal-stream/3.webp",
  "/components/gimbal-stream/4.webp",
  "/components/gimbal-stream/5.webp",
  "/components/gimbal-stream/6.webp",
  "/components/gimbal-stream/7.webp",
  "/components/gimbal-stream/8.webp",
  "/components/gimbal-stream/9.webp",
  "/components/gimbal-stream/10.webp",
  "/components/gimbal-stream/11.webp",
  "/components/gimbal-stream/12.webp",
  "/components/gimbal-stream/13.webp",
  "/components/gimbal-stream/14.webp",
  "/components/gimbal-stream/15.webp",
  "/components/gimbal-stream/16.webp",
  "/components/gimbal-stream/17.webp",
  "/components/gimbal-stream/18.webp",
  "/components/gimbal-stream/19.webp",
  "/components/gimbal-stream/20.webp",
  "/components/gimbal-stream/21.webp",
  "/components/gimbal-stream/22.webp",
  "/components/gimbal-stream/23.webp",
  "/components/gimbal-stream/24.webp",
];

export const CARD_TITLES: string[] = [
  "CHRONICLE",
  "ICHIGO",
  "VINTAGE BMW",
  "ZANGETSU",
  "NIGHT COSMOS",
  "HOLLOW",
  "FLAME FIST",
  "WHITE BLOOM",
  "FUTURE POSTER",
  "GREGO BUST",
  "GRIMMJOW",
  "HORSE RIDER",
  "WILD HORSES",
  "SUMMER BLONDE",
  "MONOCHROME DUSK",
  "DARK KNIGHT",
  "MERRIGONG THEATRE",
  "NIGHT SHADOW",
  "OIL PAINTING",
  "EDITORIAL POSTER",
  "CINEMATIC PORTRAIT",
  "ROMAN BUST",
  "VINTAGE STAMP",
  "RENJI ABARAI",
];

export const TIER_IMAGE_INDICES: number[][] = [
  [0, 7, 14, 21, 4, 11, 18, 1, 8, 15, 22, 5],
  [12, 19, 2, 9, 16, 23, 6, 13, 20, 3, 10, 17],
  [10, 1, 23, 15, 7, 2, 18, 11, 4, 20, 12, 17],
  [22, 13, 5, 16, 8, 0, 17, 9, 3, 19, 14, 6],
  [3, 18, 9, 23, 12, 1, 15, 6, 21, 10, 2, 13],
];

export const TIER_CONFIGS: TierConfig[] = [
  {
    startY: -66.88,
    baseY: -308.0,
    speedMultiplier: 1.0,
    tiltX: 0.44,
    tiltZ: 0.19,
    direction: 1,
    phaseOffset: 0.0,
  },
  {
    startY: -33.44,
    baseY: -154.0,
    speedMultiplier: -1.0,
    tiltX: -0.39,
    tiltZ: -0.24,
    direction: -1,
    phaseOffset: 1.256,
  },
  {
    startY: 0.0,
    baseY: 0.0,
    speedMultiplier: 1.0,
    tiltX: 0.24,
    tiltZ: 0.34,
    direction: 1,
    phaseOffset: 2.513,
  },
  {
    startY: 33.44,
    baseY: 154.0,
    speedMultiplier: -1.0,
    tiltX: -0.44,
    tiltZ: 0.19,
    direction: -1,
    phaseOffset: 3.769,
  },
  {
    startY: 66.88,
    baseY: 308.0,
    speedMultiplier: 1.0,
    tiltX: 0.39,
    tiltZ: -0.29,
    direction: 1,
    phaseOffset: 5.026,
  },
];

export const GIMBAL_LAYOUT = {
  tierSpacingY: 154.0,
  uniformCards: 12,
  cardWidth: 24.64,
  cardHeight: 33.44,
  closedRadius: 47.6,
  openRadius: 118.8,
  cylinderRadius: 1050,
  cylinderHeight: 3000,
  explodeThreshold: 280.0,
};

// Orbital damping, intro expansion, and pointer tracking constants
export const READY_FALLBACK_MS = 350;
export const USER_IDLE_THRESHOLD_MS = 1200;
export const AUTO_DRIFT_SCROLL_RATE = 14.0;
export const SCROLL_DAMPING_RATE = 1.65;
export const ENERGY_DAMPING_RATE = 3.2;
export const MOUSE_DAMPING_RATE = 3.2;
export const PILL_DAMPING_RATE = 12.0;
export const HOVER_SCALE_DAMPING_RATE = 8.0;
export const HOVER_TARGET_SCALE = 1.08;
export const VOYAGE_Z_CLOSED = -310.0;
export const VOYAGE_Z_OPEN = -180.0;
export const CORE_SCALE_CLOSED = 8.0;
export const CORE_SCALE_OPEN = 22.0;
