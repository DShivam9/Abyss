import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "38",
  slug: "hover-shelf",
  name: "HoverShelf",
  label: "Hover Shelf",
  subtitle: "Full-screen vertical hover shelf with concave 4-corner portrait reveal",
  intro:
    "Full-viewport vertical hover shelf where sweeping across bold titles glides strips apart to reveal a sculpted 4-corner portrait cutout with zero layout reflow.",

  category: "gallery",
  interactions: ["hover", "click"],
  type: "section",
  sizing: "contained",
  touch: "Tap any spine to expand its concave-cut plaque. Converts to a vertical list below 620px.",
  tags: ["Accordion", "Editorial", "Minimal", "Gallery", "ClipPath"],
  previewType: "transition",
  filename: "components/hover-shelf/plate-01.webp",

  goodFor: [
    "Full-viewport creative portfolios and exhibition archives showcasing 6 to 15 signature works",
    "Editorial lookbooks pairing oversized vertical spine titles with sculpted concave-corner plates",
    "Interactive hero shelves requiring silky, unhurried hover sweeps and clean mobile fallback",
  ],
  notFor: [
    "Catalogs with more than 15 items in one horizontal shelf",
    "Layouts requiring multi-paragraph descriptions inside each expanded slot",
  ],

  goodToKnow: [
    "Uses four radial-gradient corner masks so every concave scoop stays a crisp circular arc at any aspect ratio.",
    "Driven by a dormant frame-rate-independent exponential decay loop so rapid hover sweeps stay silky with zero tween restarts or collisions.",
    "Fills 100% of the container width cleanly with zero right-side dead void and zero external animation dependencies.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Snaps active slot width and plaque image scale cleanly without travel.",
    keyboard: "Focus any spine with Tab, activate with Enter or Space, and step with Arrow keys.",
    screenReader: "Each spine exposes aria-expanded state while inactive plaques stay aria-hidden.",
  },

  howItWorks: [
    "A ResizeObserver measures the shelf once to lock each stacked slot to a shared fixed width and static concave scoop radius.",
    "A dormant rAF loop glides slots strictly on GPU translate3d with unified exponential decay while fading inactive plaques via compositor opacity and hiding settled off-plates.",
  ],

  peerDependencies: {},
  dependencyNotes: {},
  files: ["index.tsx", "config.ts", "use-hover-shelf.ts", "styles.module.css"],

  added: "2026-07-14",
  updates: [
    {
      date: "2026-11-27",
      note: "Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.",
    },
    {
      date: "2026-12-15",
      note: "Rebuilt as Hover Shelf: GPU-composited vertical hover shelf with 4-corner concave portrait cutout, 3-beat page-load choreography, and Plate Width, Corner Scoop, and Shelf Side controls.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "imageWidth",
      label: "Plate Width",
      default: 380,
      min: 240,
      max: 560,
      step: 10,
      unit: "px",
    },
    {
      type: "slider",
      key: "cornerCut",
      label: "Corner Scoop",
      default: 28,
      min: 0,
      max: 48,
      step: 2,
      unit: "px",
    },
    {
      type: "slider",
      key: "parallax",
      label: "Parallax",
      default: 8,
      min: 0,
      max: 18,
      step: 2,
      unit: "px",
    },
  ],
};
