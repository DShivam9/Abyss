import type { CSSProperties } from "react";

export interface HoverShelfItem {
  id?: string;
  title: string;
  image: string;
}

export interface HoverShelfProps {
  /** Curated editorial plates rendered along the full-screen shelf.
   * @content
   */
  items?: HoverShelfItem[];

  /** Initial active strip index on mount.
   * @default 0
   */
  defaultActiveIndex?: number;

  /** Target portrait width in pixels for the open image frame (240 to 560).
   * @default 380
   */
  imageWidth?: number;

  /** Concave 4-corner scoop radius in pixels (0 for sharp rectangle, up to 48).
   * @default 28
   */
  cornerCut?: number;

  /** Subtle ambient pointer parallax travel in pixels on the active image (0 to 18).
   * @default 8
   */
  parallax?: number;

  /** Base glide duration in seconds when sweeping across strips.
   * @default 0.94
   */
  speed?: number;

  /** Callback fired whenever the active strip changes. */
  onSelect?: (index: number) => void;

  /** Extra CSS class applied to the outer container. */
  className?: string;

  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
}

export const DEFAULT_SHELF_ITEMS: HoverShelfItem[] = [
  {
    id: "01",
    title: "50 Cent",
    image: "/components/hover-shelf/plate-01.webp",
  },
  {
    id: "02",
    title: "Shadow Portrait",
    image: "/components/hover-shelf/plate-02.webp",
  },
  {
    id: "03",
    title: "Lotus Canopy",
    image: "/components/hover-shelf/plate-03.webp",
  },
  {
    id: "04",
    title: "Summer Drift",
    image: "/components/hover-shelf/plate-04.webp",
  },
  {
    id: "05",
    title: "Porsche 911 Turbo",
    image: "/components/hover-shelf/plate-05.webp",
  },
  {
    id: "06",
    title: "Enrico Pucci",
    image: "/components/hover-shelf/plate-06.webp",
  },
  {
    id: "07",
    title: "Ippo Makunouchi",
    image: "/components/hover-shelf/plate-07.webp",
  },
  {
    id: "08",
    title: "Contour Gaze",
    image: "/components/hover-shelf/plate-08.webp",
  },
  {
    id: "09",
    title: "Don Toliver",
    image: "/components/hover-shelf/plate-09.webp",
  },
  {
    id: "10",
    title: "Ichigo Kurosaki",
    image: "/components/hover-shelf/plate-10.webp",
  },
  {
    id: "11",
    title: "Spider-Man 2099",
    image: "/components/hover-shelf/plate-11.webp",
  },
  {
    id: "12",
    title: "Sentry",
    image: "/components/hover-shelf/plate-12.webp",
  },
  {
    id: "13",
    title: "Glacier Pass",
    image: "/components/hover-shelf/plate-13.webp",
  },
  {
    id: "14",
    title: "Ronaldinho",
    image: "/components/hover-shelf/plate-14.webp",
  },
  {
    id: "15",
    title: "King of Hearts",
    image: "/components/hover-shelf/plate-15.webp",
  },
];

export const DEFAULT_SPEED = 0.94;
export const DEFAULT_IMAGE_WIDTH = 380;
export const DEFAULT_CORNER_CUT = 28;
export const DEFAULT_PARALLAX = 8;

// Layout bounds measured once per container resize
export const PLAQUE_LAYOUT = {
  MOBILE_BREAKPOINT_PX: 520,
  PLATE_MIN_PX: 220,
  PLATE_MAX_PX: 560,
  PLATE_MAX_VIEWPORT_RATIO: 0.46,
  PLATE_NARROW_FLOOR_PX: 260,
  SPINE_MIN_PX: 54,
  MOBILE_ROW_HEIGHT_PX: 56,
  MOBILE_OPEN_HEIGHT_PX: 300,
} as const;

// Starting physics constants for critically-damped spring glide, dissolve, and 3-beat entrance
export const SHELF_MOTION = {
  // Identical spring omega across all slots keeps total shelf width mathematically constant
  // Critically damped (zeta = 1): smooth acceleration from v=0, lush mid-glide, zero overshoot
  SPRING_OMEGA: 6.2,
  FADE_OMEGA: 7.0,
  // Whisper-quiet ambient pointer parallax lag (seconds)
  PARALLAX_TAU_SECONDS: 0.28,
  PARALLAX_Y_RATIO: 0.75,
  // Spring-synced typography wave lift + luminance
  TITLE_LIFT_PX: 28,
  TITLE_REST_OPACITY: 0.28,
  // Beat 3: unhurried easeInOutQuart unfold starts from zero velocity (no frame-1 slide blip)
  ENTRANCE_UNFOLD_DELAY_MS: 780,
  ENTRANCE_UNFOLD_DURATION_SECONDS: 1.15,
  SETTLE_POS_EPSILON: 0.0005,
  SETTLE_VEL_EPSILON: 0.002,
  PARALLAX_EPSILON_PX: 0.04,
} as const;
