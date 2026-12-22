import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "79",
  slug: "dark-mirror-aisle",
  name: "DarkMirrorAisle",
  label: "Dark Mirror Aisle",
  subtitle: "3D flooded video corridor",
  category: "scroll",
  interactions: ["scroll", "hover", "click"],
  type: "section",
  added: "2026-09-03",

  intro:
    "A flooded 3D screening hall lined with curved video walls over a living obsidian liquid floor. Scroll to glide through the panoramic funnel, sweep or click the dark water to send wakes and luminous ripples across reflections, or click any film to bring it to center stage.",

  goodFor: [
    "Fashion or luxury brand sites streaming campaign reels",
    "Film studios showcasing trailers and director cuts",
    "Digital exhibitions featuring looping video installations",
  ],

  peerDependencies: {
    three: "^0.168.0",
  },
  dependencyNotes: {
    three:
      "Renders the curved video corridor, planar FBO mirror reflections, and GPU shallow-water simulation",
  },

  sizing: "fullscreen",
  touch:
    "Scroll with wheel to glide through the corridor; tap any clip to inspect on the water rail",
  performance: {
    pausesOffscreen: true,
    phoneLoad: "heavy",
  },
  accessibility: {
    reducedMotion: "Skips buoyant load rise, pauses auto-drift, and calms water motion",
    keyboard: "ArrowLeft and ArrowRight step clips in Select Mode; Escape exits back to the aisle",
    screenReader: "Canvas visuals are decorative; provide captions or links alongside if needed",
  },

  goodToKnow: [
    "Wrap it in a full-height container (like 100vh), or the 3D canvas will not appear.",
    "Use short muted MP4 clips under 2 MB each so playback stays smooth.",
  ],

  howItWorks: [
    "Renders shared-geometry curved video walls with cover-UV aspect lock and contrast-adaptive micro-sharpening.",
    "Projects a live planar reflection FBO onto a 2-layer obsidian water shader driven by a 192x192 GPU ping-pong wave simulation.",
    "Clicking a clip runs a 3-beat theater blackout into a horizontal click-to-center rail, exiting via a staggered domino-leaf submergence.",
    "Automatically gates off-screen video decoders and pauses WebGL rendering when scrolled out of view or tab-hidden.",
  ],

  files: ["index.tsx", "config.ts", "use-dark-mirror-aisle.ts", "scene.ts", "styles.module.css"],
  filename: "components/dark-mirror-aisle/hero.webp",
  previewType: "gallery",
  tags: ["3d", "video", "corridor", "scroll", "water", "reflections", "threejs"],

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
      date: "2026-12-22",
      note: "Upgraded to true planar FBO liquid water with GPU shallow-water wakes, corridor-wide luminous click ripples, buoyant waterline load, click-to-center hero rail, domino-leaf exit, and H.264 decoder gating.",
    },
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
