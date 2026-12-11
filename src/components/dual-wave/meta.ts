import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "44",
  slug: "dual-wave",
  name: "DualWave",
  label: "Twin Wave",
  subtitle: "Two curved name columns flanking a live center photo",
  intro:
    "Two counter-scrolling columns of names glide along a smooth wave around a centered photo. Scrolling, hovering, or clicking any name snaps it to center and updates the photo immediately.",

  category: "scroll",
  interactions: ["scroll", "click", "hover"],
  type: "section",
  sizing: "contained",
  touch: "Swipe vertically to scroll the mirrored wave columns and tap any title to jump.",
  tags: ["Scroll Wave", "Typography", "Index", "Framer Motion"],
  previewType: "scroll",
  filename: "components/dual-wave/hero.webp",

  goodFor: [
    "Team rosters and studio directories with instant portrait previews",
    "Film credits or festival lineups pairing names with photography",
    "Editorial project indexes where visitors scrub or click to preview",
  ],
  notFor: [
    "Long multi-sentence descriptions that do not fit on a single short line",
    "Very narrow mobile widgets where three columns cannot sit side by side",
  ],

  goodToKnow: [
    "Switch between cylindrical barrel and perspective horizon curves via wavePattern.",
    "Clicking any name in either column smoothly scrolls it into the center focus line.",
    "Uses modulo wrapping so the list loops infinitely without duplicating DOM nodes.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Skips the opening spin and settles scroll jumps quickly.",
    keyboard: "Standard page scrolling with Page Up, Page Down, and Arrow keys.",
    screenReader: "All list items and image labels stay in standard DOM markup for screen readers.",
  },

  howItWorks: [
    "Wheel and touch events drive a damped virtual scroll offset shared across two opposing columns.",
    "A wake/sleep loop computes each item's horizontal curve, tilt, and edge blur from its vertical distance to center, while Framer Motion crossfades the center photo whenever the centered item changes.",
  ],

  peerDependencies: {
    "framer-motion": "^11.0.0",
  },
  dependencyNotes: {
    "framer-motion":
      "Crossfades and animates the active center photo when the focused item changes.",
  },
  files: ["index.tsx", "config.ts", "use-dual-wave.ts", "wave-math.ts", "styles.module.css"],

  added: "2026-07-16",
  updates: [
    {
      date: "2026-11-27",
      note: "Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.",
    },
  ],

  controls: [
    {
      type: "select",
      key: "wavePattern",
      label: "Wave Pattern",
      default: "barrel",
      options: [
        { label: "Barrel", value: "barrel" },
        { label: "Horizon", value: "horizon" },
      ],
    },
    {
      type: "slider",
      key: "scrollDamping",
      label: "Scroll Damping",
      default: 0.08,
      min: 0.01,
      max: 0.3,
      step: 0.005,
    },
    {
      type: "slider",
      key: "spacing",
      label: "Text Spacing",
      default: 72,
      min: 35,
      max: 150,
      step: 1,
      unit: "px",
    },
    {
      type: "slider",
      key: "maxBlur",
      label: "Progressive Blur",
      default: 2.5,
      min: 0,
      max: 10,
      step: 0.1,
      unit: "px",
    },
    {
      type: "slider",
      key: "amplitude",
      label: "Wave Amplitude",
      default: 55,
      min: 10,
      max: 200,
      step: 1,
      unit: "px",
    },
    {
      type: "slider",
      key: "maxRotation",
      label: "Tilt Angle",
      default: 7.0,
      min: 0,
      max: 30,
      step: 0.1,
      unit: "°",
    },
  ],
};
