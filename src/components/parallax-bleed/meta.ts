import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "60",
  slug: "parallax-bleed",
  name: "ParallaxBleed",
  label: "Parallax Bleed",
  subtitle: "Stacked full-bleed photo sections with edge blur falloff",
  intro:
    "Four full-bleed editorial sections stacked in a smooth scroll flow. Each photo glides inside its frame with inertial parallax while customizable optical edge vignettes soften the seams between chapters.",

  category: "scroll",
  interactions: ["scroll"],
  type: "section",
  sizing: "contained",
  touch: "Swipe vertically on touch devices to scroll smoothly through the parallax frames.",
  tags: ["Parallax", "Scroll", "Full Bleed", "Blur", "Editorial"],
  previewType: "scroll",
  filename: "components/parallax-bleed/hero.webp",

  goodFor: [
    "Chapter-based brand stories and campaign landing pages",
    "Hardware or physical product showcases using full-bleed imagery",
    "Editorial case studies transitioning smoothly across four visual beats",
  ],
  notFor: [
    "Dense text articles or multi-column documentation pages",
    "Small inline cards where full-bleed parallax feels cramped",
  ],

  goodToKnow: [
    "Pick from five edge falloff styles via blurVariant: pure, refractive, liquid, crt, or thermal.",
    "Adjust imageBrightness so white overlay titles stay readable on bright photos.",
    "Zero external dependencies; the animation loop sleeps automatically once scroll momentum settles.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Disables inertial momentum and reduces internal parallax travel.",
    keyboard: "Standard page scrolling with Page Up, Page Down, and Arrow keys.",
    screenReader: "Section titles and image alt text remain in normal document order.",
  },

  howItWorks: [
    "Wheel and touch deltas feed a damped virtual scroll target inside a wake/sleep requestAnimationFrame loop.",
    "Each section updates its image and headline via translate3d transforms based on scroll progress, while an optional BlurOverlay renders progressive edge vignettes between frames.",
  ],

  peerDependencies: {},
  dependencyNotes: {},
  files: [
    "index.tsx",
    "config.ts",
    "use-parallax-bleed.ts",
    "blur-overlay.tsx",
    "styles.module.css",
  ],

  added: "2026-07-29",
  updates: [
    {
      date: "2026-11-27",
      note: "Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "parallaxIntensity",
      label: "Internal Parallax",
      default: 100,
      min: 10,
      max: 150,
      step: 5,
      unit: "%",
    },
    {
      type: "slider",
      key: "blurDepth",
      label: "Progressive Blur",
      default: 280,
      min: 120,
      max: 400,
      step: 20,
      unit: "px",
    },
    {
      type: "slider",
      key: "imageBrightness",
      label: "Image Brightness",
      default: 90,
      min: 50,
      max: 120,
      step: 5,
      unit: "%",
    },
    {
      type: "select",
      key: "blurVariant",
      label: "Edge Falloff",
      default: "pure",
      options: [
        { label: "Pure Blur", value: "pure" },
        { label: "Refractive Glass", value: "refractive" },
        { label: "Liquid Caustic", value: "liquid" },
        { label: "Line Glass (CRT)", value: "crt" },
        { label: "Thermal Haze", value: "thermal" },
      ],
    },
  ],
};
