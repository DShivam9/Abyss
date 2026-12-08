import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "70",
  slug: "cursor-fall",
  name: "CursorFall",
  label: "Cursor Fall",
  subtitle: "3D cursor trail spawning tumbling image and shape cards",
  intro:
    "Moving your pointer across the screen launches 3D photo and vector cards into depth. Cursor speed sets each card's throw angle and spin before gravity pulls it down into the background.",

  category: "interaction",
  interactions: ["cursor", "scroll"],
  type: "cursor",
  sizing: "global",
  touch: "Falls back gracefully on touch devices where no hover cursor is present.",
  tags: ["Three.js", "WebGL", "Cursor", "3D", "Physics"],
  previewType: "gallery",
  filename: "components/cursor-fall/hero.webp",

  goodFor: [
    "Creative portfolio heroes where pointer movement scatters project cards",
    "Studio splash screens showing quick visual snapshots on cursor flick",
    "Landing pages layering playful 3D media behind minimal typography",
  ],
  notFor: [
    "Dense reading pages where falling visuals distract from copy",
    "Touch-only mobile pages without a hovering pointer",
  ],

  goodToKnow: [
    'Switch between photos and colored vector marks using spawnFilter="images-only" or "shapes-only".',
    "The animation loop sleeps automatically when no cards are active, keeping idle CPU usage near zero.",
    "Mouse wheel input subtly shifts camera depth while pointer movement drives subtle orbit parallax.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Disables card spawning and camera sway when reduced motion is enabled.",
    keyboard: "Decorative cursor trail; no keyboard focus traps.",
    screenReader: "Decorative cursor trail marked aria-hidden so screen readers skip it.",
  },

  howItWorks: [
    "Three.js maintains a fixed pool of plane meshes with cached WebP and SVG textures.",
    "When pointer movement exceeds spawnDistance and spawnInterval, a card launches along the cursor's perpendicular velocity vector with gravity and tumble spin, fading out after its lifespan while the loop sleeps when the pool empties.",
  ],

  peerDependencies: { three: "^0.168.0" },
  dependencyNotes: {
    three: "Renders the 3D WebGL card pool, perspective camera parallax, and depth fog.",
  },
  files: ["index.tsx", "config.ts", "scene.ts", "styles.module.css"],

  added: "2026-08-09",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine imports." },
    {
      date: "2026-11-29",
      note: "Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.",
    },
  ],

  controls: [
    {
      type: "select",
      key: "spawnFilter",
      label: "Spawn Type",
      default: "images-only",
      options: [
        { label: "Images", value: "images-only" },
        { label: "Shapes", value: "shapes-only" },
      ],
    },
    {
      type: "slider",
      key: "spawnDistance",
      label: "Spawn Distance",
      default: 50,
      min: 15,
      max: 180,
      step: 5,
      unit: "px",
    },
    {
      type: "slider",
      key: "spawnInterval",
      label: "Spawn Cooldown",
      default: 110,
      min: 30,
      max: 400,
      step: 10,
      unit: "ms",
    },
    {
      type: "slider",
      key: "imageSize",
      label: "3D Image Size",
      default: 2.4,
      min: 0.5,
      max: 4.5,
      step: 0.1,
    },
    {
      type: "slider",
      key: "lifespan",
      label: "Card Lifespan",
      default: 3.0,
      min: 1.0,
      max: 6.0,
      step: 0.2,
      unit: "s",
    },
    {
      type: "slider",
      key: "fallSpeed",
      label: "Void Fall Speed",
      default: 2.4,
      min: 0.5,
      max: 8.0,
      step: 0.5,
    },
    {
      type: "slider",
      key: "cameraParallax",
      label: "3D Camera Parallax",
      default: 2.8,
      min: 0.5,
      max: 6.0,
      step: 0.2,
    },
  ],
};
