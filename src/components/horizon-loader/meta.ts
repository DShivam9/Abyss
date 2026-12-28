import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "78",
  slug: "horizon-loader",
  name: "HorizonLoader",
  label: "Horizon Loader",
  subtitle: "Minimal travelling-counter preloader with three hero reveals",
  intro:
    "A restrained fullscreen preloader where a bold travelling counter glides across a pure dark stage (00 to 100), then unveils a full-bleed hero photograph through three switchable 2D reveals: Arc, Split, or Strips.",

  category: "preloaders",
  interactions: [],
  type: "loader",
  sizing: "fullscreen",
  touch: "Tap Replay or switch reveal variants on the hero section to loop.",
  tags: ["Preloader", "Odometer", "Curved Curtain", "Hero Handoff", "GSAP"],
  previewType: "transition",
  bgColor: "#0c0c0e",
  filename: "components/horizon-loader/hero.webp",

  goodFor: [
    "Editorial studio homepages unveiling a full-bleed hero photograph with sculptural 2D motion",
    "Brand launches and campaign reveals pairing real loading progress with minimal typography",
    "Portfolio intros that loop cleanly on replay without a hard reset",
  ],

  goodToKnow: [
    "Switch between Arc, Split, and Strips via the variant prop or inline selector, each paired with its own hero photograph.",
    "Pass imageSrc to supply your own full-bleed hero photograph and phrases, children, or title to customize the copy.",
    "Pass an optional progress number (0 to 100) to drive the counter and reveal from real loading state.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Skips intro and shows hero immediately",
    keyboard: "Replay and variant tabs are keyboard focusable",
    screenReader: "Decorative intro with labeled progress and controls",
  },

  howItWorks: [
    "A bold travelling odometer rolls smoothly across the bottom edge through four quarter checkpoints (25, 50, 75, 100) paired with a leading-edge progress line and word-by-word center typography.",
    "At 100, the active variant unveils the full-bleed hero in one continuous sweep via a feathered sunlit bell-arch lift, an independent dual-layer waisted split, or nine harmonic split-blade columns parting top-up and bottom-down.",
  ],

  peerDependencies: { gsap: "^3.12.5" },
  dependencyNotes: {
    gsap: "Drives the Arc, Split, and Strips reveal timelines plus the odometer and word transitions.",
  },
  files: [
    "index.tsx",
    "config.ts",
    "use-horizon-sequence.ts",
    "horizon-helpers.ts",
    "styles.module.css",
  ],

  added: "2026-09-01",
  updates: [
    {
      date: "2026-11-27",
      note: "Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.",
    },
    {
      date: "2026-12-28",
      note: "Rebuilt as Horizon Loader with a travelling counter, leading progress line, word-by-word intro copy, and three hero reveals (Arc, Split, Strips).",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "duration",
      label: "Duration",
      default: 6400,
      min: 3600,
      max: 10000,
      step: 200,
      unit: "ms",
    },
    {
      type: "slider",
      key: "rollDuration",
      label: "Roll Speed",
      default: 1080,
      min: 500,
      max: 1600,
      step: 40,
      unit: "ms",
    },
    {
      type: "slider",
      key: "revealDuration",
      label: "Reveal Speed",
      default: 1200,
      min: 600,
      max: 1800,
      step: 50,
      unit: "ms",
    },
    {
      type: "toggle",
      key: "showProgressLine",
      label: "Progress Line",
      default: true,
    },
  ],
};
