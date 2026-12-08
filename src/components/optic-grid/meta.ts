import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "81",
  slug: "optic-grid",
  name: "OpticGrid",
  label: "Optic Grid",
  subtitle: "Photo grid with FLIP layout morphing and optical filters",
  intro:
    "A 30-photo grid that morphs smoothly between six layouts using GSAP Flip. Includes a scale stepper and optional mid-transition optical filter effects like bloom, halide, and cyanotype.",

  category: "gallery",
  interactions: ["hover", "click"],
  type: "section",
  sizing: "contained",
  touch: "Tap any grid tile on touch screens to toggle the magnified focus view.",
  tags: ["GSAP", "FLIP Layout", "Photo Grid", "Filters", "Scale"],
  previewType: "gallery",
  filename: "components/optic-grid/image-07.webp",

  goodFor: [
    "Photo archives switching between dense contact sheets and editorial grids",
    "Asset libraries where visitors adjust thumbnail density on the fly",
    "Visual portfolios showcasing many pieces without page reloads",
  ],
  notFor: [
    "Layouts where each card needs long text captions or forms",
    "Very small mobile widgets where a 6-mode toolbar feels crowded",
  ],

  goodToKnow: [
    "Hide the built-in top toolbar with showControls={false} if you want to drive layout and scale from your own UI.",
    "Runs zero background animation loop; GSAP only animates when the visitor switches mode or scale.",
    "Optical filter presets only apply during movement and return cleanly to neutral at rest.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Switches grid modes and scale immediately without FLIP flight or filter blur.",
    keyboard: "Tab between grid tiles and press Enter or Space to toggle focus.",
    screenReader: "Grid cells preserve image alt attributes and interactive button roles.",
  },

  howItWorks: [
    "Before changing layout class or scale, GSAP Flip records every image's screen rectangle.",
    "React updates the CSS grid topology, and Flip animates each photo from its old slot to its new slot along staggered Z-depth arcs while optionally blending a CSS filter preset mid-flight.",
  ],

  peerDependencies: { gsap: "^3.12.5" },
  dependencyNotes: {
    gsap: "Powers Flip layout recording, easing curves, and mid-flight optical filter transitions.",
  },
  files: ["index.tsx", "use-optic-grid.ts", "config.ts", "styles.module.css"],

  added: "2026-09-24",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine imports." },
    {
      date: "2026-11-29",
      note: "Responsive scaling, scoped input, lifecycle gating, and laptop spacing fixes.",
    },
  ],

  controls: [],
};
