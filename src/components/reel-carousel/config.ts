import type { CSSProperties } from "react";

export type EdgeFilterMode = "anamorphic" | "spectral" | "silk" | "mist";

export interface ReelCarouselItem {
  id: string;
  title: string;
  mediaType: "video" | "image";
  src: string;
  poster?: string;
  palette?: string[];
}

export interface ReelCarouselProps {
  /** Video or image reels displayed in the horizontal WebGL filmstrip.
   * @content
   */
  items?: ReelCarouselItem[];
  /** Minimal gallery title floating in the upper negative space. Pass an empty string to hide.
   * @content
   * @default "Reel Carousel"
   */
  title?: string;
  /** Optical edge filter applied to the outer curved wings of the filmstrip.
   * @default "anamorphic"
   */
  edgeFilter?: EdgeFilterMode;
  /** Ambient horizontal auto-drift speed (set to 0 for manual wheel scroll only).
   * @default 0.22
   */
  driftSpeed?: number;
  /** Concave 3D recession depth of the curved center bowl.
   * @default 0.78
   */
  curveDepth?: number;
  /** Vertical V-mouth flare strength at the outer left and right edges.
   * @default 0.64
   */
  edgeFlare?: number;
  /** Intensity multiplier for the active outer edge filter (0 disables the filter).
   * @default 1
   */
  filterStrength?: number;
  /** Play a subtle tactile click sound when focusing or closing a video.
   * @default true
   */
  enableAudio?: boolean;
  /** Optional device pixel ratio cap passed by the showcase host.
   * @internal
   */
  dpr?: number;
  /** Called when a visitor clicks a video into center focus. */
  onSelectItem?: (item: ReelCarouselItem, index: number) => void;
  /** Extra CSS class applied to the outer container. */
  className?: string;
  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
}

export const DEFAULT_ITEMS: ReelCarouselItem[] = [
  {
    id: "item-0",
    title: "Tribunes of Copenhagen",
    mediaType: "video",
    src: "/components/reel-carousel/cosmos_1039988699.mp4",
  },
  {
    id: "item-1",
    title: "Hangar Nocturne",
    mediaType: "video",
    src: "/components/reel-carousel/cosmos_1880828127.mp4",
  },
  {
    id: "item-2",
    title: "It Takes Time",
    mediaType: "video",
    src: "/components/reel-carousel/cosmos_1982547553.mp4",
  },
  {
    id: "item-3",
    title: "Midnight Commute",
    mediaType: "video",
    src: "/components/reel-carousel/cosmos_282803736.mp4",
  },
  {
    id: "item-4",
    title: "Apex Velocity",
    mediaType: "video",
    src: "/components/reel-carousel/cosmos_517993684.mp4",
  },
  {
    id: "item-5",
    title: "Glacial Fracture",
    mediaType: "video",
    src: "/components/reel-carousel/cosmos_616389415.mp4",
  },
];

export const FILMSTRIP_MOTION = {
  CAMERA_FOV_DEG: 44,
  CAMERA_Z: 5.55,
  CONCAVE_DEPTH: 0.78,
  EDGE_FLARE_STRENGTH: 0.64,
  MIN_RIBBON_SLOTS: 12,
  CARD_ASPECT: 16 / 9,
  DESKTOP_CARD_WIDTH_RATIO: 0.265,
  MOBILE_CARD_WIDTH_RATIO: 0.72,
  GAP_RATIO: 0.032,
  HOVER_CLIP_INSET_X: 0.03,
  HOVER_CLIP_INSET_Y: 0.056,
  FOCUS_Z: 1.25,
  FOCUS_WIDTH_RATIO: 0.56,
  MESH_SEGMENTS_X: 36,
  MESH_SEGMENTS_Y: 22,
  WHEEL_GAIN: 0.0042,
  AUTO_DRIFT_SPEED: 0.22,
  DRIFT_PAUSE_TAU_SECONDS: 0.78,
  DRIFT_RESUME_TAU_SECONDS: 1.15,
  SCROLL_STAGE_ONE_TAU_SECONDS: 0.14,
  SCROLL_STAGE_TWO_TAU_SECONDS: 0.21,
  SCROLL_VEL_TAU_SECONDS: 0.22,
  HOVER_WEIGHT_TAU_SECONDS: 0.22,
  HOVER_VEL_STAGE_ONE_TAU_SECONDS: 0.18,
  HOVER_VEL_STAGE_TWO_TAU_SECONDS: 0.44,
  FOCUS_TAU_SECONDS: 0.28,
  MAX_POINTER_IMPULSE: 0.75,
  MAX_SCROLL_VEL: 4.0,
  MAX_DELTA_SECONDS: 0.05,
  DEFAULT_DELTA_SECONDS: 1 / 60,
  RESIZE_DEBOUNCE_MS: 120,
} as const;
