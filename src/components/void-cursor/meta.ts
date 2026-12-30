import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "70",
  slug: "void-cursor",
  name: "VoidCursor",
  label: "Void Cursor",
  subtitle: "3D depth cursor trail",
  intro:
    "Move your cursor across the screen to reveal images along your path. Each image holds for a moment, then slips backward into dark 3D depth from the back of the line so the newest image always falls last.",

  category: "interaction",
  interactions: ["cursor", "click"],
  type: "cursor",
  sizing: "global",
  touch: "Drag or tap on touch screens to reveal images along your finger.",
  tags: ["Three.js", "WebGL", "Cursor", "3D", "Gallery"],
  previewType: "gallery",
  filename: "components/void-cursor/hero.webp",

  goodFor: [
    "Minimal portfolio heroes where cursor movement reveals work",
    "Studio landing pages pairing clean headlines with subtle 3D motion",
    "Visual archive screens that reward slow pointer exploration",
  ],

  goodToKnow: [
    "Keeps every image in its original aspect ratio with no cropping.",
    "Pauses automatically when idle, off screen, or on hidden tabs.",
    "Supports dark and white backgrounds out of the box.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Disables depth motion; images fade gently.",
    keyboard: "No keyboard traps.",
    screenReader: "Hidden from screen readers.",
  },

  howItWorks: [
    "A fixed Three.js plane pool renders preloaded images behind a locked straight-on camera.",
    "Cursor movement spawns the next image along the path, while the oldest image peels into depth first.",
  ],

  peerDependencies: { three: "^0.168.0" },
  dependencyNotes: {
    three: "Renders the pooled 3D images with smooth perspective depth.",
  },
  files: ["index.tsx", "config.ts", "scene.ts", "styles.module.css"],

  added: "2026-08-09",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine imports." },
    {
      date: "2026-11-29",
      note: "Added reduced motion support and automatic idle cleanup.",
    },
    {
      date: "2026-12-30",
      note: "Rebuilt as Void Cursor with a straight-on camera, tail-first depth fall, and dark or white backgrounds.",
    },
  ],

  controls: [
    {
      type: "select",
      key: "theme",
      label: "Background",
      default: "dark",
      options: [
        { label: "Dark", value: "dark" },
        { label: "White", value: "light" },
      ],
    },
    {
      type: "slider",
      key: "spawnDistance",
      label: "Spacing",
      default: 52,
      min: 20,
      max: 140,
      step: 4,
      unit: "px",
    },
    {
      type: "slider",
      key: "cardSize",
      label: "Image Size",
      default: 1.85,
      min: 0.9,
      max: 3.4,
      step: 0.05,
    },
    {
      type: "slider",
      key: "fallSpeed",
      label: "Fall Speed",
      default: 2.4,
      min: 0.6,
      max: 5.0,
      step: 0.2,
    },
  ],
};
