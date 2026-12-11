import type { CSSProperties } from "react";
import * as THREE from "three";

export interface ShatterSphereProps {
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
  /** Maximum device pixel ratio for the WebGL canvas, capped at 2.
   * @default 2
   */
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Base radius of the 3D shell in pixels.
   * @default 420
   */
  sphereRadius?: number;
  /** Outward impulse strength when clicking to shatter the shell.
   * @default 1.8
   */
  shatterForce?: number;
  /** Size multiplier for each individual image tile.
   * @default 1.05
   */
  cardScale?: number;
  /** Continuous idle spin velocity of the 3D shell.
   * @default 0.18
   */
  autoRotateSpeed?: number;
  /** Total number of image tiles placed on the sphere shell.
   * @default 42
   */
  itemCount?: number;
  /** 3D shell arrangement preset.
   * @default "sphere"
   */
  shapeMode?: "sphere" | "cuboid" | "cuboid-grid";
  /** Show the default centered headline overlay inside the stage.
   * @default true
   */
  showCenterText?: boolean;
  /** Optional delay in milliseconds to auto-shatter once after mount (0 disables).
   * @default 0
   */
  autoShatterDelay?: number;
  /** Keep tiles shattered after clicking instead of toggling reassembly.
   * @default false
   */
  disableRebuildOnClick?: boolean;
}

/** @deprecated Use `ShatterSphereProps` */
export type ThreeDShatterSphereProps = ShatterSphereProps;

export interface MeshData {
  mesh: THREE.Mesh;
  unitPos: THREE.Vector3; // Position normalized at unit radius 1.0
  baseRot: THREE.Euler;
  material: THREE.MeshBasicMaterial;
  currentProx?: number;
}

// Expanded Dedicated Image Pool (22 Unique High-Res Assets)
export const GALLERY_IMAGES: string[] = Array.from(
  { length: 22 },
  (_, i) => `/components/3d-shatter-sphere/image-${String(i + 1).padStart(2, "0")}.webp`,
);
