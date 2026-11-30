import type { CSSProperties } from "react";

export interface TrackItem {
  id: string;
  title: string;
  artist: string;
  album?: string;
  duration?: string;
  year?: string;
  imageSrc: string;
  audioSrc?: string;
}

export interface ExtendedTrackItem extends TrackItem {
  accentBg: string;
  titleColor: string;
  audioStartTime?: number;
}

export interface TracklistGalleryProps {
  className?: string;
  style?: CSSProperties;
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /**
   * List of audio tracks to showcase in gallery.
   */
  tracks?: TrackItem[];
  /**
   * Scroll scrub smoothness in seconds.
   * @default 0.8
   */
  scrubSmoothness?: number;
  /**
   * Active title font size in pixels.
   * @default 72
   */
  titleSize?: number;
  /**
   * Crossfade duration between album artworks in seconds.
   * @default 0.5
   */
  artworkCrossfade?: number;
  /**
   * Total scroll height in pixels per track item.
   * @default 400
   */
  itemScrollDistance?: number;
}
