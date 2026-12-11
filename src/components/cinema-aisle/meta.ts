import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "79",
  slug: "cinema-aisle",
  name: "CinemaAisle",
  label: "Cinema Aisle",
  subtitle: "3D curved video corridor",
  category: "scroll",
  interactions: ["scroll", "drag", "hover"],
  type: "section",
  added: "2026-09-03",

  intro:
    "An endless 3D hall lined with curved video walls and dark floor reflections. Visitors glide forward automatically or scroll to travel faster through the clips.",

  goodFor: [
    "Fashion or luxury brand sites streaming campaign reels",
    "Film studios showcasing trailers and director cuts",
    "Digital exhibitions featuring looping video installations",
  ],
  notFor: [
    "Static text pages or low-bandwidth mobile landing pages",
    "Projects without short, compressed looping video clips",
  ],

  peerDependencies: {
    three: "^0.168.0",
  },
  dependencyNotes: {
    three: "Renders the 3D curved video walls and dark glass floor reflections",
  },

  sizing: "fullscreen",
  touch: "Swipe vertically to glide faster or reverse through the corridor",
  performance: {
    pausesOffscreen: true,
    phoneLoad: "heavy",
  },
  accessibility: {
    reducedMotion: "Stops automatic cruising while keeping manual scroll control",
    keyboard: "Not supported yet",
    screenReader: "Canvas visuals are decorative; provide captions or links alongside if needed",
  },

  goodToKnow: [
    "Wrap it in a full-height container (like 100vh), or the 3D canvas will not appear.",
    "Use short muted MP4 clips under 2 MB each so playback stays smooth.",
  ],

  howItWorks: [
    "Arranges curved video panels along parabolic side walls with instanced geometry.",
    "Renders inverted planar floor reflections with distance fog falloff.",
    "Pauses all video textures and WebGL rendering when scrolled off screen or tab-hidden.",
  ],

  files: ["index.tsx", "config.ts", "use-cinema-aisle.ts", "scene.ts", "styles.module.css"],
  filename: "components/cinema-aisle/hero.png",
  previewType: "gallery",
  tags: ["3d", "video", "corridor", "scroll", "reflections", "threejs"],

  controls: [
    {
      type: "slider",
      key: "curveFlare",
      label: "Wall Flare",
      default: 6.2,
      min: 0.0,
      max: 10.0,
      step: 0.2,
    },
    {
      type: "slider",
      key: "scrollSpeed",
      label: "Scroll Velocity",
      default: 1.0,
      min: 0.5,
      max: 2.0,
      step: 0.1,
      unit: "x",
    },
    {
      type: "slider",
      key: "reflectionSheen",
      label: "Floor Reflection",
      default: 0.88,
      min: 0.0,
      max: 1.0,
      step: 0.05,
    },
    {
      type: "slider",
      key: "corridorWidth",
      label: "Corridor Width",
      default: 3.5,
      min: 2.4,
      max: 5.2,
      step: 0.1,
      unit: "m",
    },
    {
      type: "slider",
      key: "driftSpeed",
      label: "Auto Drift",
      default: 2.0,
      min: 0.0,
      max: 4.0,
      step: 0.1,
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
