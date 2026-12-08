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
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
  /** Unused device pixel ratio prop kept for studio compatibility.
   * @internal
   */
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  /** Track items with title, artist, cover image URL, and optional audio file URL.
   * @content
   */
  tracks?: TrackItem[];
  /** Scroll inertia smoothing duration in seconds.
   * @default 0.8
   */
  scrubSmoothness?: number;
  /** Font size in pixels for the active track title.
   * @default 72
   */
  titleSize?: number;
  /** Crossfade duration in seconds between album covers.
   * @default 0.5
   */
  artworkCrossfade?: number;
  /** Virtual scroll distance in pixels required to advance one track.
   * @default 400
   */
  itemScrollDistance?: number;
}

export const DEFAULT_TRACKS: ExtendedTrackItem[] = [
  {
    id: "t1",
    title: "Horizon",
    artist: "C418",
    album: "MINECRAFT",
    duration: "04:12",
    year: "2025",
    imageSrc: "/components/tracklist-gallery/aria-math.webp",
    audioSrc: "/components/tracklist-gallery/aria-math.mp3",
    accentBg: "#172314",
    titleColor: "#DCE8CD",
    audioStartTime: 13.5,
  },
  {
    id: "t2",
    title: "Sunken Echo",
    artist: "TITE KUBO",
    album: "BLEACH",
    duration: "03:48",
    year: "2024",
    imageSrc: "/components/tracklist-gallery/clavar-la-espada.webp",
    audioSrc: "/components/tracklist-gallery/clavar-la-espada.mp3",
    accentBg: "#2C1411",
    titleColor: "#F4C9BE",
  },
  {
    id: "t3",
    title: "Afterglow",
    artist: "DORIAN CONCEPT",
    album: "HIDE CS01",
    duration: "05:04",
    year: "2025",
    imageSrc: "/components/tracklist-gallery/hide.webp",
    audioSrc: "/components/tracklist-gallery/hide.mp3",
    accentBg: "#0E1E28",
    titleColor: "#BFE6FA",
  },
  {
    id: "t4",
    title: "Paper Cranes",
    artist: "GIBRAN ALCOCER",
    album: "IDEA 10",
    duration: "04:30",
    year: "2024",
    imageSrc: "/components/tracklist-gallery/idea-10.webp",
    audioSrc: "/components/tracklist-gallery/idea-10.mp3",
    accentBg: "#1C1E24",
    titleColor: "#E5E7EB",
  },
  {
    id: "t5",
    title: "Dust & Gold",
    artist: "HANS ZIMMER",
    album: "INTERSTELLAR",
    duration: "06:15",
    year: "2025",
    imageSrc: "/components/tracklist-gallery/cornfield-chase.webp",
    audioSrc: "/components/tracklist-gallery/cornfield-chase.mp3",
    accentBg: "#251B12",
    titleColor: "#FCE8C9",
    audioStartTime: 4.0,
  },
  {
    id: "t6",
    title: "Solitude",
    artist: "JAMIE DUFFY",
    album: "SOLAS",
    duration: "03:55",
    year: "2024",
    imageSrc: "/components/tracklist-gallery/solas.webp",
    audioSrc: "/components/tracklist-gallery/solas.mp3",
    accentBg: "#1F1713",
    titleColor: "#EBD3BF",
  },
  {
    id: "t7",
    title: "Before The Rain",
    artist: "LUDOVICO EINAUDI",
    album: "EXPERIENCE",
    duration: "04:45",
    year: "2025",
    imageSrc: "/components/tracklist-gallery/experience.webp",
    audioSrc: "/components/tracklist-gallery/experience.mp3",
    accentBg: "#0F2218",
    titleColor: "#C3E8D2",
    audioStartTime: 3.5,
  },
  {
    id: "t8",
    title: "Nocturne",
    artist: "STRUCT",
    album: "SLOWED",
    duration: "05:22",
    year: "2024",
    imageSrc: "/components/tracklist-gallery/struct.webp",
    audioSrc: "/components/tracklist-gallery/struct.mp3",
    accentBg: "#111217",
    titleColor: "#DCE4F5",
  },
];
