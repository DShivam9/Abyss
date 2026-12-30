import type { CSSProperties } from "react";

export interface DeckCursorProps {
  /** Photo URLs dealt along the pointer path.
   * @content
   */
  images?: string[];
  /** Centered display title shown on the stage.
   * @content
   * @default "Deck Cursor"
   */
  title?: string;
  /** Quiet guidance line beneath the centered title.
   * @content
   * @default "Sweep across · Watch the deck square"
   */
  subtitle?: string;
  /** Stage background theme (architectural white or deep dark).
   * @default "light"
   */
  theme?: "light" | "dark";
  /** Minimum pointer travel in pixels before dealing the next print.
   * @default 76
   */
  spawnDistance?: number;
  /** Base size in pixels of each dealt print.
   * @default 205
   */
  cardSize?: number;
  /** Seconds each print holds on the table before telescoping forward into the deck.
   * @default 0.42
   */
  dwellDuration?: number;
  /** Multiplier for how briskly trailing prints reel back into the deck.
   * @default 1.0
   */
  recallSpeed?: number;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
  /** Optional lifecycle callback for studio showcase integration. */
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
}

export interface DeckCard {
  isActive: boolean;
  state: "dealt" | "recalling" | "squaring" | "absorbing";
  spawnOrder: number;
  src: string;
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  rotationDeg: number;
  restRotationDeg: number;
  bumpScale: number;
  bumpVelocity: number;
  widthPx: number;
  heightPx: number;
  lastOpacity: number;
  ageSeconds: number;
  phaseElapsedSeconds: number;
  recallStartX: number;
  recallStartY: number;
  recallStartRotationDeg: number;
  lastTargetX: number;
  lastTargetY: number;
  lastTargetRotationDeg: number;
  targetSlotIdx: number;
  zIndex: number;
}

export const DEFAULT_IMAGES: string[] = [
  "/components/deck-cursor/card-1.webp",
  "/components/deck-cursor/card-2.webp",
  "/components/deck-cursor/card-3.webp",
  "/components/deck-cursor/card-4.webp",
  "/components/deck-cursor/card-5.webp",
  "/components/deck-cursor/card-6.webp",
  "/components/deck-cursor/card-7.webp",
  "/components/deck-cursor/card-8.webp",
  "/components/deck-cursor/card-9.webp",
  "/components/deck-cursor/card-10.webp",
];

export const DEFAULT_TITLE = "Deck Cursor";
export const DEFAULT_SUBTITLE = "Sweep across · Watch the deck square";

// Pool & spawn constants
export const POOL_CAPACITY = 32;
export const MAX_SPAWNS_PER_MOVE_EVENT = 4;
export const DEFAULT_ASPECT_RATIO = 0.8;

// Motion feel constants — tuned by eye, do not normalize
export const DEFAULT_SPAWN_DISTANCE_PX = 76;
export const DEFAULT_CARD_SIZE_PX = 205;
export const DEFAULT_DWELL_DURATION_SECONDS = 0.42;
export const DEFAULT_RECALL_SPEED = 1.0;

export const DEAL_BLOOM_DURATION_SECONDS = 0.18;
export const DEAL_FADE_IN_SECONDS = 0.04;
export const DEAL_START_SCALE = 0.86;
export const DEAL_GLIDE_TAU_SECONDS = 0.2;
export const DEAL_TILT_SETTLE_TAU_SECONDS = 0.28;
export const MAX_DEAL_GLIDE_PX_PER_SEC = 165;
export const MAX_DEAL_TILT_DEG = 9.5;
export const MAX_REST_TILT_DEG = 3.2;

export const BASE_RECALL_DURATION_SECONDS = 0.28;
export const BASE_RECALL_STEP_SECONDS = 0.058;
export const MIN_RECALL_STEP_SECONDS = 0.022;
export const RECEPTION_BUMP_VELOCITY = 0.42;
export const BUMP_SPRING_STIFFNESS = 260;
export const BUMP_SPRING_DAMPING = 24;
export const HEAD_SQUARE_HOLD_SECONDS = 0.08;
export const HEAD_ABSORB_DURATION_SECONDS = 0.28;

// Loop safety constants
export const MAX_DELTA_SECONDS = 0.05;
export const DEFAULT_DELTA_SECONDS = 1 / 60;
