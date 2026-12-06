import type { CSSProperties } from "react";
import * as THREE from "three";

export interface ShatterSphereProps {
  className?: string;
  style?: CSSProperties;
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /**
   * 3D Sphere/Cuboid radius (200 - 650).
   * @default 420
   */
  sphereRadius?: number;
  /**
   * Radial explosion magnitude (0.5 - 3.5).
   * @default 1.8
   */
  shatterForce?: number;
  /**
   * Tile scale multiplier (0.5 - 2.0).
   * @default 1.05
   */
  cardScale?: number;
  /**
   * Idle 3D spin speed (0 - 2.5).
   * @default 0.18
   */
  autoRotateSpeed?: number;
  /**
   * Number of cards on 3D sphere (20 - 60).
   * @default 42
   */
  itemCount?: number;
  /**
   * 3D Geometry variant.
   * @default "sphere"
   */
  shapeMode?: "sphere" | "cuboid" | "cuboid-grid";
  /**
   * Control visibility of center text overlay.
   * @default true
   */
  showCenterText?: boolean;
  /**
   * Delay in ms to automatically shatter on mount.
   * @default 0
   */
  autoShatterDelay?: number;
  /**
   * Prevent clicking from re-assembling once shattered.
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
