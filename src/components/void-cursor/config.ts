import type { CSSProperties } from "react";
import type * as THREE from "three";

export interface VoidCursorProps {
  /** Photo URLs rendered on spawned 3D prints.
   * @content
   */
  images?: string[];
  /** Centered display title shown transparently behind the prints.
   * @content
   * @default "Void Cursor"
   */
  title?: string;
  /** Quiet guidance line beneath the centered title.
   * @content
   * @default "Move slowly · Let the frames fall"
   */
  subtitle?: string;
  /** Stage background theme (dark void or architectural white).
   * @default "dark"
   */
  theme?: "dark" | "light";
  /** Distance in pixels between consecutive prints along the cursor path.
   * @default 52
   */
  spawnDistance?: number;
  /** World-space scale of each spawned print.
   * @default 1.85
   */
  cardSize?: number;
  /** Speed at which prints plunge downward and into the 3D void.
   * @default 2.4
   */
  fallSpeed?: number;
  /** Seconds each print remains visible while plunging into depth.
   * @default 2.3
   */
  lifespan?: number;
  /** Maximum device pixel ratio for the WebGL canvas, capped at 2.
   * @default 2
   */
  dpr?: number;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
  /** Optional lifecycle callback for studio showcase integration. */
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
}

export interface SpawnedCard {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  isActive: boolean;
  state: "poised" | "falling";
  spawnOrder: number;
  spawnTimeSeconds: number;
  fallElapsedSeconds: number;
  x: number;
  y: number;
  z: number;
  velocityX: number;
  velocityY: number;
  leanZRad: number;
  aspectRatio: number;
}

export const DEFAULT_IMAGES: string[] = [
  "/components/void-cursor/card-01.webp",
  "/components/void-cursor/card-02.webp",
  "/components/void-cursor/card-03.webp",
  "/components/void-cursor/card-04.webp",
  "/components/void-cursor/card-05.webp",
  "/components/void-cursor/card-06.webp",
  "/components/void-cursor/card-07.webp",
  "/components/void-cursor/card-08.webp",
  "/components/void-cursor/card-09.webp",
  "/components/void-cursor/card-10.webp",
];

export const DEFAULT_TITLE = "Void Cursor";
export const DEFAULT_SUBTITLE = "Move slowly · Let the frames fall";

// Scene & pool constants
export const POOL_CAPACITY = 96;
export const CAMERA_FOV_DEG = 46;
export const CAMERA_Z = 16;
export const DEFAULT_CARD_ASPECT_RATIO = 0.78;

// Spawn & motion feel constants — tuned by eye, do not normalize
export const DEFAULT_SPAWN_DISTANCE_PX = 52;
export const MAX_SPAWNS_PER_MOVE_EVENT = 6;
export const DEFAULT_CARD_SIZE = 1.85;
export const DEFAULT_FALL_SPEED = 2.4;
export const DEFAULT_LIFESPAN_SECONDS = 2.3;

export const ARRIVE_DURATION_SECONDS = 0.18;
export const FADE_IN_DURATION_SECONDS = 0.035;
export const POISE_DURATION_SECONDS = 0.34;
export const TAIL_CASCADE_STEP_SECONDS = 0.068;
export const MIN_TAIL_CASCADE_STEP_SECONDS = 0.03;
export const FALL_RAMP_DURATION_SECONDS = 0.38;
export const VOID_DIM_START_RATIO = 0.28;
export const FADE_OUT_TAIL_RATIO = 0.34;

export const GLIDE_DAMPING_TAU_SECONDS = 0.18;
export const LEAN_SETTLE_TAU_SECONDS = 0.28;
export const SPAWN_START_SCALE = 0.9;
export const MAX_GLIDE_SPEED = 2.8;
export const MAX_LEAN_RAD = 0.13;
export const MAX_BACKWARD_TILT_RAD = 0.56;
export const DEPTH_PLUNGE_MULTIPLIER = 4.6;
export const DOWNWARD_DRIFT_RATIO = 0.72;

// Loop & resize safety constants
export const RESIZE_DEBOUNCE_MS = 120;
export const MAX_DELTA_SECONDS = 0.05;
export const DEFAULT_DELTA_SECONDS = 1 / 60;
