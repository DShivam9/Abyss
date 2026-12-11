import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "80",
  slug: "cyclorama-matrix",
  name: "CycloramaMatrix",
  label: "Cyclorama Matrix",
  subtitle: "3D curved pan grid",
  category: "3d",
  interactions: ["drag", "hover", "click"],
  type: "section",
  added: "2026-09-16",

  intro:
    "A curved 3D wall of photo and video cards that wraps around the screen. Visitors drag in any direction to pan smoothly and click any card to open it.",

  goodFor: [
    "Studio archives displaying dozens of client projects at once",
    "Film or photography catalogs visitors can pan freely",
    "Music releases combining album art and short looping clips",
  ],
  notFor: [
    "Long-form reading layouts or text-first landing pages",
    "Small inline widgets without full-screen breathing room",
  ],

  peerDependencies: {
    three: "^0.168.0",
  },
  dependencyNotes: {
    three: "Draws the curved 3D card wall and handles smooth camera zoom",
  },

  sizing: "fullscreen",
  touch: "Drag in any direction with one finger; tap a card to select it",
  performance: {
    pausesOffscreen: true,
    phoneLoad: "heavy",
  },
  accessibility: {
    reducedMotion: "Reduces camera pullback and keeps card motion gentle",
    keyboard: "Not supported yet",
    screenReader: "Canvas visuals are decorative; pass onCardClick for accessible modals",
  },

  goodToKnow: [
    "Place it inside a full-height box (like 100vh), or the canvas will stay invisible.",
    "Keep video clips muted and compressed so dragging stays smooth on phones.",
  ],

  howItWorks: [
    "Curves 32x32 card plane meshes along dual X and Y radii inside a vertex shader.",
    "Wraps cards infinitely in both axes using modulo coordinates so the grid never ends.",
    "Pulls the camera back with spring damping during drag and settles smoothly on release.",
  ],

  files: ["index.tsx", "config.ts", "scene.ts", "shaders.ts", "styles.module.css"],
  filename: "components/cyclorama-matrix/img-01.webp",
  previewType: "shader",
  tags: ["3d", "curved", "gallery", "pan", "grid", "threejs"],

  controls: [
    {
      type: "slider",
      key: "radiusX",
      label: "Curvature X",
      default: 14.0,
      min: 8.0,
      max: 24.0,
      step: 0.5,
    },
    {
      type: "slider",
      key: "radiusY",
      label: "Curvature Y",
      default: 7.0,
      min: 4.0,
      max: 14.0,
      step: 0.5,
    },
    {
      type: "slider",
      key: "friction",
      label: "Pan Friction",
      default: 4.8,
      min: 1.0,
      max: 10.0,
      step: 0.2,
    },
  ],

  updates: [
    {
      date: "2026-11-29",
      note: "Paused videos and rendering on hidden tabs and improved container resize handling.",
    },
    {
      date: "2026-11-27",
      note: "Removed shared site helpers so the component copies cleanly into any React app.",
    },
  ],
};
