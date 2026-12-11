import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "39",
  slug: "counter-reel",
  name: "CounterReel",
  label: "Counter Reel",
  subtitle: "Opposing image columns with edge curl and click view",
  intro:
    "Two image columns glide in opposite directions at different speeds. Prints curl into depth at the top and bottom edges, nudge away from your cursor, and expand to a half-screen view when clicked.",

  category: "scroll",
  interactions: ["scroll", "cursor", "click"],
  type: "section",
  sizing: "contained",
  touch: "Swipe vertically to advance items and tap thumbnails or navigation controls to jump.",
  tags: ["Split Scroll", "Dual Column", "Parallax", "Infinite Loop"],
  previewType: "scroll",
  filename: "components/counter-reel/hero.webp",

  goodFor: [
    "Poster and print archives with two contrasting streams",
    "Portfolio galleries where visitors open any piece full-height",
    "Visual case studies pairing two sets of work side by side",
  ],
  notFor: [
    "Data tables or card grids that require reading order",
    "Tiny embeds where half-screen print inspection feels cramped",
  ],

  goodToKnow: [
    "Set captureScroll={false} when placing inside a regular scrolling page and drive motion with scrollProgress.",
    "Pass objects with title and description in leftImages or rightImages to customize the expanded print copy.",
    "Zero third-party dependencies; runs on plain React, CSS transforms, and requestAnimationFrame.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Pauses idle drift and simplifies the click-to-expand transition.",
    keyboard: "Press Escape to close an expanded print view.",
    screenReader:
      "Displays item titles, numbers, and descriptions in readable text alongside the reel.",
  },

  howItWorks: [
    "A single requestAnimationFrame loop advances both columns in opposite directions using cached card heights so there is no layout thrashing.",
    "Near the top and bottom edges, each card rotates along X and recedes in Z for a curved roll look.",
    "Moving the pointer applies spring repulsion, and clicking pauses the loop to open the selected print in a full-height overlay.",
  ],

  peerDependencies: {},
  dependencyNotes: {},
  files: ["index.tsx", "config.ts", "motion.ts", "InspectSpread.tsx", "styles.module.css"],

  added: "2026-07-14",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine imports." },
    {
      date: "2026-11-29",
      note: "Rename from parallax-column, fix reduced-motion loop and container sizing.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "columnGap",
      label: "Column Gap",
      default: 16,
      min: 8,
      max: 40,
      step: 2,
      unit: "px",
    },
    {
      type: "slider",
      key: "imageGap",
      label: "Row Gap",
      default: 20,
      min: 12,
      max: 40,
      step: 2,
      unit: "px",
    },
    {
      type: "slider",
      key: "parallaxIntensity",
      label: "Parallax",
      default: 1,
      min: 0,
      max: 1.6,
      step: 0.1,
      unit: "x",
    },
    {
      type: "slider",
      key: "rollIntensity",
      label: "Edge Roll",
      default: 1,
      min: 0,
      max: 1.5,
      step: 0.1,
      unit: "x",
    },
  ],
};
