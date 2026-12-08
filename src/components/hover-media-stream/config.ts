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
  /** Rows with titles, video or image sources, and optional highlight palettes.
   * @content
   */
  items?: StreamMediaItem[];
  /** Blur radius in pixels applied to the ambient background video layer.
   * @default 80
   */
  backdropBlur?: number;
  /** Maximum opacity of the blurred ambient background layer.
   * @default 0.4
   */
  ambientBrightness?: number;
  /** Duration in seconds for the expanding baseline strands on hover.
   * @default 1.25
   */
  lineDuration?: number;
  /** Base font size in pixels for the list titles.
   * @default 62
   */
  fontSize?: number;
  /** Play a short synthesized click sound when hovering rows.
   * @default true
   */
  enableAudio?: boolean;
  /** Unused device pixel ratio prop kept for studio compatibility.
   * @internal
   */
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
}

export const DEFAULT_ITEMS: StreamMediaItem[] = [
  {
    id: "item-0",
    title: "Tribunes of Copenhagen",
    mediaType: "video",
    src: "/components/hover-media-stream/cosmos_1039988699.mp4",
    palette: ["#1d4ed8", "#ffffff", "#1d4ed8", "#ffffff"],
  },
  {
    id: "item-1",
    title: "Hangar Nocturne",
    mediaType: "video",
    src: "/components/hover-media-stream/cosmos_1880828127.mp4",
    palette: ["#ec4899", "#8b5cf6", "#ec4899", "#8b5cf6"],
  },
  {
    id: "item-2",
    title: "It Takes Time",
    mediaType: "video",
    src: "/components/hover-media-stream/cosmos_1982547553.mp4",
    palette: ["#ea580c", "#ffffff", "#ea580c", "#ffffff"],
  },
  {
    id: "item-3",
    title: "Midnight Commute",
    mediaType: "video",
    src: "/components/hover-media-stream/cosmos_282803736.mp4",
    palette: ["#f59e0b", "#ffffff", "#f59e0b", "#ffffff"],
  },
  {
    id: "item-4",
    title: "Apex Velocity",
    mediaType: "image",
    src: "/components/hover-media-stream/cosmos_517993684.gif",
    palette: ["#ef4444", "#eab308", "#ef4444", "#eab308"],
  },
  {
    id: "item-5",
    title: "Glacial Fracture",
    mediaType: "video",
    src: "/components/hover-media-stream/cosmos_616389415.mp4",
    palette: ["#9333ea", "#ffffff", "#9333ea", "#ffffff"],
  },
];

export const IDLE_TEXT_COLOR = "rgba(255, 255, 255, 0.35)";
export const STAGE_CLIP_HIDDEN = "inset(100% 0% 0% 0%)";
export const STAGE_CLIP_VISIBLE = "inset(0% 0% 0% 0%)";

export const STREAM_MOTION = {
  EASE_PRIMARY: "expo.out",
  EASE_DISMISS: "power3.out",
  EASE_SOFT: "power2.out",
  EASE_WEAVE: "back.out(1.4)",
  EXIT_DEBOUNCE_MS: 40,
  IDLE_LETTER_SPACING: "-0.025em",
  ACTIVE_LETTER_SPACING: "0.015em",
  MEDIA_IDLE_SCALE: 1.12,
  MEDIA_ENTER_SCALE: 1.14,
  BACKDROP_IDLE_SCALE: 1.1,
  BACKDROP_ACTIVE_SCALE: 1.18,
} as const;
