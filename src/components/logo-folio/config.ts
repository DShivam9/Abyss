import type { CSSProperties } from "react";
import type { Transition } from "framer-motion";

export interface ShowcaseItemMetadata {
  label: string;
  value: string;
}

export interface ShowcaseItem {
  id: string;
  title: string;
  imageSrc: string;
  imageAlt: string;
  accentColor: string;
  summary: string;
  note?: string;
  metadata?: ShowcaseItemMetadata[];
  href?: string;
}

export interface LogoFolioProps {
  /** Marks displayed in the fan (title, image, accent color, summary). @content */
  items?: ShowcaseItem[];
  /** Plays subtle click and spin audio feedback when true. @default true */
  sound?: boolean;
  /** Callback fired when a mark is focused or closed. */
  onSelectItem?: (item: ShowcaseItem | null) => void;
  /** Extra CSS class added to the outer wrapper. */
  className?: string;
  /** Inline styles added to the outer wrapper. */
  style?: CSSProperties;
  /** Pixel density cap for the card plate canvas (1 to 2). @default 2 */
  dpr?: number;
  imageSrc?: string;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
}

// Pointer travel above this distance counts as a drag rather than a click
export const DRAG_CLICK_THRESHOLD_PX = 6;

// Wide outward spread in focused mode so +/-1 neighbors frame the active mark symmetrically
export const FOCUS_SPREAD_PX = 340;
export const SETTLE_DURATION_MS = 450;

export const FOCAL_SCALE = 1.95;
export const RECESSED_SCALE = 0.78;
export const RECESSED_OPACITY = 0.22;

// Critically damped real-physics spring: smooth glide and monotonic settle to rest
export const FOCUS_SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 175,
  damping: 27,
  mass: 1,
};

// Responsive focal scale spring: fast takeoff on click with subtle physical settle
export const FOCAL_SCALE_TRANSITION: Transition = {
  type: "spring",
  stiffness: 190,
  damping: 20,
  mass: 1,
};

export const SPIN_SPRING = { stiffness: 260, damping: 28, mass: 0.85 } as const;
export const SPIN_COAST_SPRING = { type: "spring" as const, stiffness: 48, damping: 18, mass: 1.5 };
export const THROW_RETURN_SPRING = { type: "spring" as const, stiffness: 260, damping: 18 };

// Smooth exponential ease-out for dimming neighbors as they yield the stage
export const YIELD_OPACITY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const DEFAULT_SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: "sparkle",
    title: "Sparkle",
    imageSrc: "/components/logo-folio/sparkle.svg",
    imageAlt: "Sparkle mark",
    accentColor: "#b873ff",
    summary:
      "A four-point star with rounded lavender edges and a tight inner cut. It holds steady in focus with a slow, quiet pulse.",
    note: "Placeholder mark for anything that needs a crisp focal point. Swap in your own SVG or PNG and the stage centers it automatically.",
  },
  {
    id: "antler",
    title: "Antler",
    imageSrc: "/components/logo-folio/antler.svg",
    imageAlt: "Antler mark",
    accentColor: "#2f7d44",
    summary:
      "Twin forest-green antlers carved around a clean white crest. Broad outer curves give it a grounded silhouette along the arch.",
    note: "Every mark keeps its own natural aspect ratio while the deck aligns its real visual center over the detail plate.",
  },
  {
    id: "flame",
    title: "Flame",
    imageSrc: "/components/logo-folio/flame.svg",
    imageAlt: "Flame mark",
    accentColor: "#ff5c63",
    summary:
      "A twin-crest flame outlined in warm coral. It rises gently on a slow thermal breath instead of sitting flat on the canvas.",
    note: "Each item carries its own accent color for text selection and its own matte shader palette inside the card below.",
  },
  {
    id: "column",
    title: "Column",
    imageSrc: "/components/logo-folio/column.svg",
    imageAlt: "Column mark",
    accentColor: "#f2b705",
    summary:
      "A golden Ionic capital framed by twin scrolls and fluted lines. It sits anchored at the center of the deck with quiet architectural weight.",
    note: "Click any recessed mark along the curved wings to swing it directly into focus without closing the panel.",
  },
  {
    id: "frost",
    title: "Frost",
    imageSrc: "/components/logo-folio/snowflake.svg",
    imageAlt: "Frost mark",
    accentColor: "#53c8ff",
    summary:
      "A six-arm snowflake wrapped in pale ice blue. It hangs light in place with a slow glacial tilt and soft drift.",
    note: "Grab the mark and drag in any direction to spin it in 3D. Release with momentum and it coasts back upright on its own.",
  },
  {
    id: "helmet",
    title: "Helmet",
    imageSrc: "/components/logo-folio/helmet.svg",
    imageAlt: "Helmet mark",
    accentColor: "#a6633c",
    summary:
      "A crested Spartan helm outlined in warm bronze. Bold dark contours cut cleanly against the black stage at any scale.",
    note: "Press Escape or click anywhere on the dark backdrop to tuck the plate away and return to the full seven-mark fan.",
  },
  {
    id: "orbit",
    title: "Orbit",
    imageSrc: "/components/logo-folio/planet.svg",
    imageAlt: "Orbit mark",
    accentColor: "#f9ae62",
    summary:
      "A ringed planet tilted inside a warm peach outline. It drifts along a slow oval path, banking slightly into each turn.",
    note: "Use the left and right arrow keys to step across the deck, or drag any mark at rest to toss it and watch it spring home.",
  },
];
