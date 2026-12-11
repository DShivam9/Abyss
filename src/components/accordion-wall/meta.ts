import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "38",
  slug: "accordion-wall",
  name: "AccordionWall",
  label: "Pillar Gallery",
  subtitle: "Rising vertical photo pillars with click-to-expand view",
  intro:
    "A row of tall image pillars that lift smoothly when hovered while neighboring panels peek alongside. Clicking any pillar expands it into a full-height spotlight tinted by its mood color.",

  category: "gallery",
  interactions: ["hover", "click"],
  type: "section",
  sizing: "contained",
  touch: "Tap any panel on touch screens to expand it and view its full artwork and caption.",
  tags: ["GSAP", "Gallery", "Accordion", "Hover", "Flexbox"],
  previewType: "transition",
  filename: "components/accordion-wall/art-01.webp",

  goodFor: [
    "Design portfolios showcasing 4 to 8 featured projects in one row",
    "Architecture and interior studios pairing vertical imagery with spotlight views",
    "Curated photography series with per-image background mood tinting",
  ],
  notFor: [
    "Large catalogs with more than 8 items at once",
    "Narrow mobile viewports where 8 vertical columns become too thin",
  ],

  goodToKnow: [
    "Keep panelCount between 4 and 8 so each vertical pillar stays wide enough to read cleanly.",
    "Click the expanded pillar again, click outside it, or press Escape to collapse back to the row.",
    "Pass moodColor on each item to smoothly tint the background while that pillar is active.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Skips the opening stagger and snaps hover and expand states without sliding.",
    keyboard: "Press Escape to close an expanded pillar.",
    screenReader: "Each panel renders its title and description inside semantic elements.",
  },

  howItWorks: [
    "Flexbox arranges 4 to 8 vertical pillars inside the stage.",
    "Hovering triggers GSAP tweens that raise the hovered pillar and gently lift its immediate neighbors; clicking expands the pillar's height and flex share while dimming siblings and fading the stage background to the item's mood color.",
  ],

  peerDependencies: { gsap: "^3.12.5" },
  dependencyNotes: {
    gsap: "Animates pillar height, flex width, sibling peek offsets, and mood color fades.",
  },
  files: ["index.tsx", "config.ts", "use-accordion-motion.ts", "styles.module.css"],

  added: "2026-07-14",
  updates: [
    {
      date: "2026-11-27",
      note: "Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.",
    },
    {
      date: "2026-11-29",
      note: "Gsap.context cleanup, reduced motion, container sizing, and speed prop.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "panelCount",
      label: "Panels",
      default: 8,
      min: 4,
      max: 8,
      step: 1,
    },
    {
      type: "slider",
      key: "speed",
      label: "Speed",
      default: 1.35,
      min: 0.5,
      max: 2.0,
      step: 0.05,
      unit: "s",
    },
  ],
};
