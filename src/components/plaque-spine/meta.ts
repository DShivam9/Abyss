import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "38",
  slug: "plaque-spine",
  name: "PlaqueSpine",
  label: "Plaque Spine",
  subtitle:
    "Full-screen vertical-spine accordion with concave 4-corner plaque cutout and silky hover glide",
  intro:
    "Full-viewport editorial spine shelf where hovering glides bold vertical titles apart to reveal an inset photograph sculpted with four concave circular corner scoops.",

  category: "gallery",
  interactions: ["hover", "click"],
  type: "section",
  sizing: "contained",
  touch: "Tap any spine to expand its concave-cut plaque. Converts to a vertical list below 620px.",
  tags: ["Accordion", "Editorial", "Minimal", "Gallery", "ClipPath"],
  previewType: "transition",
  filename: "components/plaque-spine/plate-01.webp",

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
  files: ["index.tsx", "config.ts", "use-plaque-shelf.ts", "styles.module.css"],

  added: "2026-07-14",
  updates: [
    {
      date: "2026-11-27",
      note: "Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.",
    },
    {
      date: "2026-12-14",
      note: "Rebuilt as Plaque Spine: full-screen vertical-spine shelf with concave 4-corner circular scoop cutout, silky power3.out hover glide, and clean vertical mobile layout.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "panelCount",
      label: "Spines",
      default: 15,
      min: 6,
      max: 15,
      step: 1,
    },
    {
      type: "slider",
      key: "speed",
      label: "Glide Speed",
      default: 0.94,
      min: 0.45,
      max: 1.6,
      step: 0.05,
      unit: "s",
    },
  ],
};
