import type { CSSProperties } from "react";

export interface StreamMediaItem {
  id: string;
  title: string;
  mediaType: "video" | "image";
  src: string;
  poster?: string;
  palette?: string[];
  coloredSegments?: { text: string; color: string }[];
}

export interface HoverMediaStreamProps {
  items?: StreamMediaItem[];
  backdropBlur?: number;
  ambientBrightness?: number;
  lineDuration?: number;
  fontSize?: number;
  enableAudio?: boolean;
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  className?: string;
  style?: CSSProperties;
}
