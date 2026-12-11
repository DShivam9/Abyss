import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "75",
  slug: "gimbal-stream",
  name: "GimbalStream",
  label: "Gimbal Stream",
  subtitle: "3D orbital card carousel",
  category: "3d",
  interactions: ["scroll", "drag", "hover"],
  type: "section",
  added: "2026-08-22",

  intro:
    "Cards circle a glossy center sphere in tilted rings, like planets. Visitors scroll or swipe to spin the rings and hover any card to read its title.",

  goodFor: [
    "Agency home pages highlighting 10 to 24 featured projects",
    "Festival or event lineups visitors can spin through",
    "Product showcases grouping items around one core theme",
  ],
  notFor: [
    "Text-heavy articles where visitors need to read paragraphs",
    "Lists with tiny mobile cards or dense copy",
  ],

  peerDependencies: {
    three: "^0.168.0",
  },
  dependencyNotes: {
    three: "Draws and animates the 3D rings and curved cards",
  },

  sizing: "fullscreen",
  touch: "Swipe vertically to spin the rings and glide through cards",
  performance: {
    pausesOffscreen: true,
    phoneLoad: "heavy",
  },
  accessibility: {
    reducedMotion: "Stops idle ring drift while keeping scroll control active",
    keyboard: "Not supported yet",
    screenReader: "Announces section labels; 3D canvas visuals are decorative",
  },

  goodToKnow: [
    "Place it inside a box with an explicit height (like 100vh), or nothing will appear.",
    "Keep card images compressed (.webp under 200 KB) so spinning stays smooth on phones.",
  ],

  howItWorks: [
    "Bends flat card meshes along each ring radius inside a lightweight vertex shader.",
    "Applies exponential frame-rate-independent damping to wheel and touch drag velocity.",
    "Pauses the WebGL render loop automatically when scrolled away or when the tab is hidden.",
  ],

  files: ["index.tsx", "config.ts", "use-gimbal-stream.ts", "scene.ts", "styles.module.css"],
  filename: "components/gimbal-stream/hero.webp",
  previewType: "gallery",
  tags: ["3d", "carousel", "orbit", "cards", "threejs", "gallery"],

  controls: [
    {
      type: "select",
      key: "gridVariant",
      label: "Background Pattern",
      default: "plus",
      options: [
        { label: "Swiss Plus (+)", value: "plus" },
        { label: "Ghost Grid", value: "ghost" },
        { label: "Hex Honeycomb", value: "hex" },
      ],
    },
    {
      type: "slider",
      key: "autoRotateSpeed",
      label: "Auto Drift Speed",
      default: 0.1,
      min: 0.0,
      max: 0.5,
      step: 0.01,
    },
    {
      type: "slider",
      key: "scrollSpeed",
      label: "Scroll Orbit Speed",
      default: 0.0045,
      min: 0.001,
      max: 0.02,
      step: 0.0005,
    },
    {
      type: "slider",
      key: "cardBendMultiplier",
      label: "Card Curvature Bend",
      default: 6.5,
      min: 0.0,
      max: 15.0,
      step: 0.5,
    },
    {
      type: "slider",
      key: "glowIntensity",
      label: "Core Glow Energy",
      default: 3.2,
      min: 0.5,
      max: 6.0,
      step: 0.1,
    },
    {
      type: "slider",
      key: "waveBrightness",
      label: "Wave Brightness",
      default: 1.0,
      min: 0.3,
      max: 2.5,
      step: 0.05,
    },
    {
      type: "slider",
      key: "waveSpeed",
      label: "Wave Speed",
      default: 1.0,
      min: 0.2,
      max: 3.5,
      step: 0.1,
    },
  ],

  updates: [
    {
      date: "2026-11-30",
      note: "Paused background animation when switching browser tabs and smoothed container resizing.",
    },
    {
      date: "2026-11-27",
      note: "Removed shared site helpers so the component copies cleanly into any React app.",
    },
  ],
};
