import type { CSSProperties } from "react";

export interface AccordionWallItem {
  id?: string;
  title: string;
  image: string;
  moodColor?: string;
}

export interface AccordionWallProps {
  /** Pillar items with title, image URL, and optional background mood color.
   * @content
   */
  items?: AccordionWallItem[];

  /** Legacy shorthand array of image URLs.
   * @deprecated Use items instead.
   */
  images?: string[];

  /** Legacy shorthand array of titles.
   * @deprecated Use items instead.
   */
  titles?: string[];

  /** Subtle prompt text shown above the row of pillars.
   * @default "Hover to Unveil • Click to Expand"
   * @content
   */
  watermarkText?: string;

  /** Number of visible image pillars across the row (4 to 8).
   * @default 8
   */
  panelCount?: number;

  /** Transition duration in seconds for hover lifts and click expansions.
   * @default 1.35
   */
  speed?: number;

  /** Callback fired with the expanded pillar index, or null when closed. */
  onExpand?: (index: number | null) => void;

  /** Extra CSS class applied to the outer container. */
  className?: string;

  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;

  /** Unused device pixel ratio prop kept for studio compatibility.
   * @internal
   */
  dpr?: number;

  /** Inline styles applied to the outer container. */
  style?: CSSProperties;
}

export const DEFAULT_ACCORDION_ITEMS: AccordionWallItem[] = [
  {
    id: "01",
    title: "Geigy Graphic",
    image: "/components/accordion-wall/full-01.webp",
    moodColor: "#0f2613",
  },
  {
    id: "02",
    title: "Atelier Cashmere",
    image: "/components/accordion-wall/full-02.webp",
    moodColor: "#1c1711",
  },
  {
    id: "03",
    title: "Vermilion Flora",
    image: "/components/accordion-wall/full-03.webp",
    moodColor: "#1a0d12",
  },
  {
    id: "04",
    title: "Nocturne Feline",
    image: "/components/accordion-wall/full-04.webp",
    moodColor: "#1e1914",
  },
  {
    id: "05",
    title: "Vinyl Studio",
    image: "/components/accordion-wall/full-05.webp",
    moodColor: "#1a1816",
  },
  {
    id: "06",
    title: "Orbital Rings",
    image: "/components/accordion-wall/full-06.webp",
    moodColor: "#1e0d10",
  },
  {
    id: "07",
    title: "Crimson Horizon",
    image: "/components/accordion-wall/full-07.webp",
    moodColor: "#260b0e",
  },
  {
    id: "08",
    title: "Frost Seraph",
    image: "/components/accordion-wall/full-08.webp",
    moodColor: "#0a141a",
  },
];

export const DEFAULT_PANEL_IMAGES: string[] = DEFAULT_ACCORDION_ITEMS.map((item) => item.image);

export const DEFAULT_SPEED = 1.35;

export const ACCORDION_MOTION = {
  EASE_PRIMARY: "power3.out",
  EASE_SECONDARY: "power2.out",
  EASE_ENTRANCE: "expo.out",

  ENTRANCE_DELAY: 0.15,
  ENTRANCE_DURATION: 1.2,
  ENTRANCE_STAGGER: 0.08,

  IDLE_HEIGHT: "220px",
  HOVER_HEIGHT: "280px",
  SIBLING_PEEK_HEIGHT: "245px",
  EXPANDED_HEIGHT: "82%",

  IDLE_SCALE: 1.04,
  HOVER_SCALE: 1.08,
  EXPANDED_SCALE: 1.0,

  IDLE_FLEX: 1,
  HOVER_FLEX: 1.15,
  EXPANDED_FLEX: 2.6,
  SIBLING_HOVER_FLEX: 0.98,
  SIBLING_EXPANDED_FLEX: 0.76,

  SHADOW_IDLE: "0 10px 30px rgba(0, 0, 0, 0.5)",
  SHADOW_HOVER: "0 -12px 40px -6px rgba(0, 0, 0, 0.85)",
  SHADOW_EXPANDED: "0 -28px 70px -10px rgba(0, 0, 0, 0.95)",
} as const;
