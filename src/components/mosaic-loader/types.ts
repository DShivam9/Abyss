import type { CSSProperties } from "react";

export interface MosaicSlotPosition {
  xPct: number;
  yPct: number;
  w: number;
  h: number;
  rot: number;
  depthFactor: number;
  spawnDelay: number;
  initialIdx: number;
}

export interface MosaicLoaderProps {
  images?: string[];
  duration?: number;
  startDelay?: number;
  onComplete?: () => void;
  showReplay?: boolean;
  dpr?: number;
  className?: string;
  style?: CSSProperties;
}
