import type { CSSProperties } from "react";
import * as THREE from "three";

export interface CursorFallProps {
  className?: string;
  style?: CSSProperties;
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /**
   * Array of image URLs (WebP photos & SVGs) to texture onto 3D cards.
   */
  images?: string[];
  /**
   * Distance threshold in screen pixels to trigger a new 3D image spawn.
   * @default 65
   */
  spawnDistance?: number;
  /**
   * Minimum time interval in milliseconds between card spawns to prevent flooding.
   * @default 140
   */
  spawnInterval?: number;
  /**
   * 3D size scale of each spawned image card.
   * @default 2.4
   */
  imageSize?: number;
  /**
   * Lifespan of each spawned 3D card in seconds before fully disappearing into void.
   * @default 3.2
   */
  lifespan?: number;
  /**
   * Gravity speed pulling spawned cards down into the deep 3D void.
   * @default 2.2
   */
  fallSpeed?: number;
  /**
   * Dynamic 3D Camera Orbit & Parallax intensity.
   * @default 2.8
   */
  cameraParallax?: number;
  /**
   * 3D tumble spin velocity of floating cards.
   * @default 0.8
   */
  spinSpeed?: number;
  /**
   * Filter spawned cards to only photos or only vector shapes.
   * @default "images-only"
   */
  spawnFilter?: "images-only" | "shapes-only";
}

export interface SpawnedCard {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  active: boolean;
  spawnTime: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  vRotX: number;
  vRotY: number;
  vRotZ: number;
  baseScale: number;
  initialColor: THREE.Color;
  isSvg: boolean;
  speedMag: number;
  perpX: number;
  perpY: number;
  cutAngle: number;
}

export const DEFAULT_IMAGES: string[] = [
  "/components/cursor-fall/card-01.webp",
  "/components/cursor-fall/shapes/shape-01.svg",
  "/components/cursor-fall/card-02.webp",
  "/components/cursor-fall/shapes/shape-02.svg",
  "/components/cursor-fall/card-03.webp",
  "/components/cursor-fall/shapes/shape-03.svg",
  "/components/cursor-fall/card-04.webp",
  "/components/cursor-fall/shapes/shape-04.svg",
  "/components/cursor-fall/card-05.webp",
  "/components/cursor-fall/shapes/shape-05.svg",
  "/components/cursor-fall/card-06.webp",
  "/components/cursor-fall/shapes/shape-06.svg",
  "/components/cursor-fall/card-07.webp",
  "/components/cursor-fall/shapes/shape-07.svg",
  "/components/cursor-fall/card-08.webp",
  "/components/cursor-fall/shapes/shape-08.svg",
  "/components/cursor-fall/card-09.webp",
  "/components/cursor-fall/shapes/shape-09.svg",
  "/components/cursor-fall/card-10.webp",
  "/components/cursor-fall/shapes/shape-10.svg",
];

// Rich, vivid palette for vector SVGs (Blue, Red, Green, Lime, Purple, Violet, Cyan, Magenta)
export const STARK_SVG_PALETTE: number[] = [
  0x0088ff, // Electric Blue
  0xff1133, // Stark Crimson Red
  0x00e640, // Bright Emerald Green
  0x76ff03, // Vivid Electric Lime
  0x9c27b0, // Deep Neon Purple
  0x7c4dff, // Bright Electric Violet
  0x00e5ff, // Stark Cyan
  0xff007f, // Stark Magenta
];

export const DESATURATED_SVG_GREY = new THREE.Color(0.28, 0.28, 0.32);
export const DESATURATED_PHOTO_GREY = new THREE.Color(0.22, 0.22, 0.25);
export const PURE_WHITE = new THREE.Color(1.0, 1.0, 1.0);

export const DEPTH_LAYERS: number[] = [1.2, 0.0, -1.8];
