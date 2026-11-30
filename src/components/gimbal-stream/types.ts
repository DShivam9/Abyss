import type { CSSProperties } from "react";

export interface GimbalStreamProps {
  gridVariant?: "plus" | "ghost" | "hex";
  autoRotateSpeed?: number;
  scrollSpeed?: number;
  cardBendMultiplier?: number;
  glowIntensity?: number;
  waveBrightness?: number;
  waveSpeed?: number;
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  className?: string;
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
