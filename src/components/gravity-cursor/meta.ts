import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "61",
  slug: "gravity-cursor",
  name: "GravityCursor",
  label: "Gravity Cursor",
  subtitle: "Click-and-drag cursor spawner with floor bounce physics",
  intro:
    "Clicking or holding and dragging drops image cards from your pointer. Each card falls with gravity, bounces elastically off the bottom edge, and fades away cleanly, or floats freely in zero-gravity mode.",

  category: "interaction",
  interactions: ["click", "drag", "cursor"],
  type: "cursor",
  sizing: "global",
  touch: "Tap or drag on touch screens to pull nearby stickers; hover-only cursor stays hidden.",
  tags: ["Cursor", "Gravity", "Physics", "Bounce", "Gallery"],
  previewType: "gallery",
  filename: "components/gravity-cursor/hero.webp",

  goodFor: [
    "Portfolio heroes and contact sections with playful sticker drops",
    "Product launch pages letting visitors toss visual cards across the stage",
    "Interactive brand playgrounds with zero external library overhead",
  ],
  notFor: [
    "Forms or dense UI panels where click-dragging selects text or buttons",
    "Static editorial articles where falling images cover reading copy",
  ],

  goodToKnow: [
    "Switch between hold-and-drag spawning and passive hover trails via interactionMode.",
    "Caps active items at 7 pooled cards so the screen never gets cluttered.",
    "Zero external dependencies; the physics loop wakes on spawn and sleeps automatically at rest.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Disables gravity spawns when reduced motion is enabled.",
    keyboard: "Decorative cursor layer; does not intercept Tab or keyboard navigation.",
    screenReader: "Decorative cursor physics layer ignored by assistive technology.",
  },

  howItWorks: [
    "A fixed 7-slot DOM pool tracks each card's position, velocity, and spin.",
    "Clicking or dragging spawns the next card with cursor momentum; a wake/sleep requestAnimationFrame loop integrates gravity, floor bounce damping, and fade-out via translate3d without allocating new DOM nodes.",
  ],

  peerDependencies: {},
  dependencyNotes: {},
  files: ["index.tsx", "config.ts", "physics.ts"],

  added: "2026-07-29",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-29",
      note: "Wake/sleep physics loop, visibilitychange, ResizeObserver, wire gravity prop.",
    },
  ],

  controls: [
    {
      type: "select",
      key: "gravityMode",
      label: "Gravity Mode",
      default: "normal",
      options: [
        { label: "Normal", value: "normal" },
        { label: "Zero-G", value: "zero-gravity" },
      ],
    },
    {
      type: "slider",
      key: "imageSize",
      label: "Image Size",
      default: 220,
      min: 120,
      max: 520,
      step: 10,
      unit: "px",
    },
    {
      type: "slider",
      key: "gravity",
      label: "Gravity Acceleration",
      default: 0.28,
      min: 0.1,
      max: 1.5,
      step: 0.02,
      dependsOn: { key: "gravityMode", value: "normal" },
    },
  ],
};
