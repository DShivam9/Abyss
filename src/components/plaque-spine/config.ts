import type { CSSProperties } from "react";

export interface PlaqueSpineItem {
  id?: string;
  title: string;
  image: string;
}

export interface PlaqueSpineProps {
  /** Curated editorial plates rendered along the full-screen spine shelf.
   * @content
   */
  items?: PlaqueSpineItem[];

  /** Initial active spine index on mount.
   * @default 0
   */
  defaultActiveIndex?: number;

  /** Number of vertical spines across the full viewport (6 to 15).
   * @default 15
   */
  panelCount?: number;

  /** Base glide duration in seconds when sweeping across spines.
   * @default 0.94
   */
  speed?: number;

  /** Callback fired whenever the active spine changes. */
  onSelect?: (index: number) => void;

  /** Extra CSS class applied to the outer container. */
  className?: string;

  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
}

export const DEFAULT_PLAQUE_ITEMS: PlaqueSpineItem[] = [
  {
    id: "01",
    title: "50 Cent",
    image: "/components/plaque-spine/plate-01.webp",
  },
  {
    id: "02",
    title: "Shadow Portrait",
    image: "/components/plaque-spine/plate-02.webp",
  },
  {
    id: "03",
    title: "Lotus Canopy",
    image: "/components/plaque-spine/plate-03.webp",
  },
  {
    id: "04",
    title: "Summer Drift",
    image: "/components/plaque-spine/plate-04.webp",
  },
  {
    id: "05",
    title: "Porsche 911 Turbo",
    image: "/components/plaque-spine/plate-05.webp",
  },
  {
    id: "06",
    title: "Enrico Pucci",
    image: "/components/plaque-spine/plate-06.webp",
  },
  {
    id: "07",
    title: "Ippo Makunouchi",
    image: "/components/plaque-spine/plate-07.webp",
  },
  {
    id: "08",
    title: "Contour Gaze",
    image: "/components/plaque-spine/plate-08.webp",
  },
  {
    id: "09",
    title: "Don Toliver",
    image: "/components/plaque-spine/plate-09.webp",
  },
  {
    id: "10",
    title: "Ichigo Kurosaki",
    image: "/components/plaque-spine/plate-10.webp",
  },
  {
    id: "11",
    title: "Spider-Man 2099",
    image: "/components/plaque-spine/plate-11.webp",
  },
  {
    id: "12",
    title: "Sentry",
    image: "/components/plaque-spine/plate-12.webp",
  },
  {
    id: "13",
    title: "Glacier Pass",
    image: "/components/plaque-spine/plate-13.webp",
  },
  {
    id: "14",
    title: "Ronaldinho",
    image: "/components/plaque-spine/plate-14.webp",
  },
  {
    id: "15",
    title: "King of Hearts",
    image: "/components/plaque-spine/plate-15.webp",
  },
];

export const DEFAULT_SPEED = 0.94;
export const DEFAULT_PANEL_COUNT = 15;
export const MIN_PANEL_COUNT = 6;
export const MAX_PANEL_COUNT = 15;

// Layout bounds measured once per container resize
export const PLAQUE_LAYOUT = {
  MOBILE_BREAKPOINT_PX: 620,
  PLATE_WIDTH_RATIO: 0.27,
  PLATE_MIN_PX: 270,
  PLATE_MAX_PX: 430,
  SPINE_MIN_PX: 46,
  SCOOP_MIN_PX: 22,
  SCOOP_MAX_PX: 34,
  SCOOP_RATIO: 0.08,
  MOBILE_ROW_HEIGHT_PX: 56,
  MOBILE_OPEN_HEIGHT_PX: 300,
} as const;

// Starting physics constants for one-directional spine glide and smooth dissolve
export const PLAQUE_MOTION = {
  // Identical open/close tau keeps total shelf width mathematically constant (zero two-sided push)
  SLOT_TAU_SECONDS: 0.17,
  CLOSE_FADE_TAU_SECONDS: 0.15,
  OPEN_FADE_TAU_SECONDS: 0.16,
  SETTLE_EPSILON: 0.0005,
} as const;
