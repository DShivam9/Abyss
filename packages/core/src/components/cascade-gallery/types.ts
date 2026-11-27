import type { CSSProperties } from "react";

export interface CascadeGalleryProps {
  images?: string[];
  ambientDriftSpeed?: number;
  scrollSensitivity?: number;
  stepDist?: number;
  hoverLiftMultiplier?: number;
  dominoLean?: number;
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  className?: string;
  style?: CSSProperties;
}

export interface PhotoCaption {
  left: string;
  right: string;
}
