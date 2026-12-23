import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "65",
  slug: "ascii-motion",
  name: "AsciiMotion",
  label: "ASCII Motion",
  subtitle: "Fluid ASCII video and photo stage",
  intro:
    "Turns a looping video or photograph into living ASCII characters. Opens with a slow center-out bloom and pixel title, while moving your pointer leaves a smooth fluid trail across the letters.",

  category: "text",
  interactions: ["cursor"],
  type: "section",
  sizing: "contained",
  touch: "Plays the full ASCII video or photo cleanly on touch screens.",
  tags: ["ASCII", "Three.js", "Shaders", "Fluid", "Video"],
  previewType: "text",
  bgColor: "#050607",
  filename: "components/ascii-motion/hero.webp",
  videoSrc: "components/ascii-motion/eye-loop.mp4",

  goodFor: [
    "Editorial hero sections rendering looping video in live ASCII",
    "Full-bleed photography backdrops with a calm fluid pointer trail",
    "Interactive studio landing pages with instant video or image switching",
  ],

  goodToKnow: [
    "Uses 32 pure ASCII symbols (no letters) so bright highlights and shadows stay crisp.",
    "Pointer motion shifts character density smoothly along a fluid wake without warping the image.",
    "Pauses automatically when scrolled off screen or when the browser tab is hidden.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Shows static ASCII frame",
    keyboard: "Non-blocking visual stage",
    screenReader: "Image role with scene label",
  },

  howItWorks: [
    "Pointer velocity feeds a multi-pass WebGL fluid simulation that smoothly shifts character density and lean without distorting media UVs.",
    "A two-pass WebGL2 MRT pipeline evaluates each ASCII cell once at grid resolution, then composites crisp glyphs at full device pixel ratio.",
  ],

  peerDependencies: { three: "^0.168.0" },
  dependencyNotes: {
    three: "Renders the WebGL fluid simulation and fullscreen ASCII shader.",
  },
  credit: {
    name: "Unseen Studio (2025)",
    url: "https://2025.unseen.co/",
    note: "ASCII video hero and fluid pointer wake.",
  },
  files: ["index.tsx", "config.ts", "helpers.ts", "use-ascii-canvas.ts", "styles.module.css"],

  added: "2026-08-07",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine imports." },
    {
      date: "2026-11-29",
      note: "Paused background animation when off screen or switching tabs.",
    },
    {
      date: "2026-12-23",
      note: "Rebuilt as ASCII Motion with looping eye video, center-out load reveal, pixel title, and fluid pointer wake.",
    },
  ],

  controls: [
    {
      type: "select",
      key: "mediaType",
      label: "Source",
      default: "video",
      options: [
        { label: "Video", value: "video" },
        { label: "Image", value: "image" },
      ],
    },
    {
      type: "slider",
      key: "zoom",
      label: "Zoom",
      default: 1.0,
      min: 0.6,
      max: 2.0,
      step: 0.05,
      unit: "x",
    },
    {
      type: "slider",
      key: "cellSize",
      label: "Cell Size",
      default: 10,
      min: 8,
      max: 18,
      step: 1,
      unit: "px",
    },
    {
      type: "slider",
      key: "hoverRadius",
      label: "Fluid Radius",
      default: 190,
      min: 100,
      max: 320,
      step: 10,
      unit: "px",
    },
    {
      type: "slider",
      key: "wakeIntensity",
      label: "Fluid Intensity",
      default: 1.0,
      min: 0.4,
      max: 2.2,
      step: 0.1,
      unit: "x",
    },
  ],
};
