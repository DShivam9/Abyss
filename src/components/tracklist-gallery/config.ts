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
  accentBg?: string;
  titleColor?: string;
  audioStartTime?: number;
}

export interface TracklistGalleryProps {
  /** Track items with title, artist, cover image URL, and optional audio file URL.
   * @content
   */
  tracks?: TrackItem[];
  /** Dial damping time constant in seconds (higher feels heavier and silkier).
   * @default 0.18
   */
  scrubWeight?: number;
  /** Duration in seconds for the overlapping audio crossfade between tracks.
   * @default 2.4
   */
  crossfadeDuration?: number;
  /** Play the full song instead of auto-advancing after previewDuration.
   * @default false
   */
  fullTrack?: boolean;
  /** Preview snippet length in seconds before auto-transitioning to the next track (10-25s).
   * @default 15
   */
  previewDuration?: number;
  /** Enables the synthesized mechanical detent click when crossing track boundaries.
   * @default true
   */
  hapticTick?: boolean;
  /** Called whenever the active playing track changes. */
  onTrackChange?: (track: TrackItem, index: number) => void;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
}

// Physical & motion constants (starting values — tune in Stage 3.5)
export const MAX_DELTA_SECONDS = 0.05;
export const DEFAULT_DELTA_SECONDS = 1 / 60;
export const SETTLE_EPSILON_INDEX = 0.0015;
export const SPRING_SETTLE_EPSILON = 0.001;
export const WHEEL_DELTA_CAP_PX = 90;
export const WHEEL_INDEX_SENSITIVITY = 0.0062;
export const DRAG_CLICK_THRESHOLD_PX = 6;
export const DRAG_FLICK_INERTIA = 0.22;
export const SNAP_IDLE_DELAY_MS = 220;
export const TRACK_SETTLE_DELAY_MS = 160;
export const SELECT_GLIDE_MIN_TAU_SECONDS = 0.24;
export const MIN_RING_SLOTS = 16;

// Bottom hemisphere geometry & critically-damped hover fan expansion
export const HEMISPHERE_RADIUS_RATIO = 0.5;
export const HEMISPHERE_MIN_RADIUS_PX = 380;
export const HEMISPHERE_MAX_RADIUS_PX = 700;
export const HEMISPHERE_STEP_DESKTOP_DEG = 9.0;
export const HEMISPHERE_STEP_COMPACT_DEG = 11.2;
export const HEMISPHERE_COMPACT_BREAKPOINT_PX = 720;
export const HEMISPHERE_HORIZON_CUTOFF_DEG = 48;
export const HEMISPHERE_HORIZON_FADE_START_DEG = 28;

// Critically-damped spring for whole-arc hover breathing (calm, unhurried rise)
export const FAN_SPRING_OMEGA = 5.2;
export const FAN_RADIUS_EXPAND_RATIO = 0.1;
export const FAN_STEP_EXPAND_DEG = 1.2;
export const FAN_APEX_LIFT_PX = 24;
export const FAN_BASE_SCALE_BOOST = 0.07;

// Alive, calm polar focus across spokes (zero bounce, zero sideways parting)
export const POINTER_ANGLE_TAU_SECONDS = 0.095;
export const WAVE_SIGMA_DEG = 8.8;
export const WAVE_MAX_RADIAL_LIFT_PX = 16;
export const WAVE_MAX_PARTING_DEG = 0;
export const WAVE_SCALE_BLOOM = 0.11;
export const ACTIVE_REST_LIFT_PX = 10;
export const SPOKE_REST_OPACITY = 0.36;
export const SPOKE_DIM_OPACITY = 0.22;

export const ARTWORK_DISSOLVE_SCALE = 1.035;
export const ARTWORK_OUTGOING_SCALE = 0.985;

export const DEFAULT_SCRUB_WEIGHT = 0.18;
export const DEFAULT_CROSSFADE_DURATION = 2.4;
export const DEFAULT_PREVIEW_DURATION = 15;
export const DEFAULT_FULL_TRACK = false;
export const ENTRANCE_READY_TIMEOUT_MS = 900;
export const ENTRANCE_ARTWORK_DELAY_SECONDS = 0.06;
export const ENTRANCE_ARTWORK_DURATION_SECONDS = 1.45;
export const ENTRANCE_IMAGE_SCALE_DURATION_SECONDS = 1.65;
export const ENTRANCE_ARC_DELAY_SECONDS = 0.24;
export const ENTRANCE_ARC_DURATION_SECONDS = 1.75;
export const ENTRANCE_DOME_DELAY_SECONDS = 0.72;
export const ENTRANCE_DOME_DURATION_SECONDS = 1.15;
export const IDLE_SANCTUARY_TIMEOUT_MS = 15000;
export const IDLE_TRANSITION_SECONDS = 1.05;

// Minimal waveform visualizer scrubber constants
export const WAVEFORM_BAR_COUNT = 36;
export const WAVEFORM_SMOOTH_TAU_SECONDS = 0.065;
export const WAVEFORM_MIN_BAR_SCALE = 0.1;
export const WAVEFORM_SETTLE_EPSILON = 0.004;
export const WAVEFORM_HOVER_BOOST = 0.44;
export const WAVEFORM_PLAYHEAD_BOOST = 0.16;
export const DEFAULT_STAGE_BG = "#0d3354";
export const DEFAULT_TITLE_COLOR = "#e2f4ff";

export const DEFAULT_TRACKS: TrackItem[] = [
  {
    id: "t1",
    title: "Aria Math",
    artist: "C418",
    album: "Minecraft",
    duration: "02:30",
    imageSrc: "/components/tracklist-gallery/aria-math.webp",
    audioSrc: "/components/tracklist-gallery/aria-math.mp3",
    accentBg: "#0d3354",
    titleColor: "#e2f4ff",
    audioStartTime: 22,
  },
  {
    id: "t2",
    title: "I Wonder",
    artist: "Kanye West",
    album: "Graduation",
    duration: "04:04",
    imageSrc: "/components/tracklist-gallery/i-wonder.webp",
    audioSrc: "/components/tracklist-gallery/i-wonder.mp3",
    accentBg: "#5a1e69",
    titleColor: "#fbe8ff",
    audioStartTime: 18,
  },
  {
    id: "t3",
    title: "Glorious",
    artist: "Natalie Holt",
    album: "Loki",
    duration: "03:08",
    imageSrc: "/components/tracklist-gallery/glorious-purpose.webp",
    audioSrc: "/components/tracklist-gallery/glorious-purpose.mp3",
    accentBg: "#134b21",
    titleColor: "#e2fce6",
    audioStartTime: 86,
  },
  {
    id: "t4",
    title: "Dreiton",
    artist: "C418",
    album: "Minecraft",
    duration: "04:16",
    imageSrc: "/components/tracklist-gallery/dreiton.webp",
    audioSrc: "/components/tracklist-gallery/dreiton.mp3",
    accentBg: "#824214",
    titleColor: "#fff2db",
    audioStartTime: 32,
  },
  {
    id: "t5",
    title: "Black Catcher",
    artist: "Vickeblanka",
    album: "Black Clover",
    duration: "01:40",
    imageSrc: "/components/tracklist-gallery/black-catcher.webp",
    audioSrc: "/components/tracklist-gallery/black-catcher.mp3",
    accentBg: "#6b1216",
    titleColor: "#ffe3e0",
    audioStartTime: 52,
  },
  {
    id: "t6",
    title: "Solace",
    artist: "Jamie Duffy",
    album: "Solace",
    duration: "02:21",
    imageSrc: "/components/tracklist-gallery/solace.webp",
    audioSrc: "/components/tracklist-gallery/solace.mp3",
    accentBg: "#16465c",
    titleColor: "#e0f4fc",
    audioStartTime: 28,
  },
  {
    id: "t7",
    title: "Creator",
    artist: "Lena Raine",
    album: "Tricky Trials",
    duration: "03:51",
    imageSrc: "/components/tracklist-gallery/creator.webp",
    audioSrc: "/components/tracklist-gallery/creator.mp3",
    accentBg: "#75391c",
    titleColor: "#fff0de",
    audioStartTime: 98,
  },
  {
    id: "t8",
    title: "Highest",
    artist: "Travis Scott",
    album: "JackBoys",
    duration: "02:57",
    imageSrc: "/components/tracklist-gallery/highest-in-the-room.webp",
    audioSrc: "/components/tracklist-gallery/highest-in-the-room.mp3",
    accentBg: "#1b3d70",
    titleColor: "#e6f0ff",
    audioStartTime: 14,
  },
  {
    id: "t9",
    title: "Golden Brown",
    artist: "The Stranglers",
    album: "La Folie",
    duration: "03:31",
    imageSrc: "/components/tracklist-gallery/golden-brown.webp",
    audioSrc: "/components/tracklist-gallery/golden-brown.mp3",
    accentBg: "#4a3b18",
    titleColor: "#faf1d6",
    audioStartTime: 16,
  },
  {
    id: "t10",
    title: "Sh-Boom",
    artist: "The Chords",
    album: "Cars",
    duration: "02:26",
    imageSrc: "/components/tracklist-gallery/sh-boom.webp",
    audioSrc: "/components/tracklist-gallery/sh-boom.mp3",
    accentBg: "#7d2b1b",
    titleColor: "#ffece3",
    audioStartTime: 14,
  },
  {
    id: "t11",
    title: "Never Meant",
    artist: "Shiro Sagisu",
    album: "Bleach",
    duration: "05:27",
    imageSrc: "/components/tracklist-gallery/never-meant.webp",
    audioSrc: "/components/tracklist-gallery/never-meant.mp3",
    accentBg: "#18191d",
    titleColor: "#f4f5f7",
    audioStartTime: 78,
  },
];
