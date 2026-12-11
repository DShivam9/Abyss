import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "83",
  slug: "paper-curve",
  name: "PaperCurve",
  label: "Paper Curve",
  subtitle: "Curved WebGL scroll feed for photos and videos",
  intro:
    "Photos and videos roll up from the bottom, flatten across the screen, and curl away at the top like paper on a press. Adjacent items glide past each other with smooth depth as you scroll.",

  category: "scroll",
  interactions: ["scroll"],
  type: "section",
  sizing: "contained",
  touch: "Swipe vertically to drive the curved 3D paper gallery along its scroll path.",
  tags: ["Three.js", "WebGL", "Lenis", "Gallery", "Video"],
  previewType: "gallery",
  bgColor: "#eae7e1",
  filename: "components/paper-curve/hero.webp",

  goodFor: [
    "Mixed-aspect photo and video portfolios without rigid grids",
    "Editorial stories with large visual spreads",
    "Product showcases combining stills and short looping clips",
  ],
  notFor: [
    "Interactive HTML forms or clickable UI cards inside the stream",
    "Pages that cannot spare a WebGL post-processing pass",
  ],

  goodToKnow: [
    "Renders inside its own scrollable container, so give the wrapper a defined height such as h-screen.",
    "Keeps every image and video at its natural aspect ratio without cropping or stretching.",
    "Automatically pauses video textures when they scroll out of view to save memory and battery.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Flattens the curved shader warp and turns off smooth wheel inertia.",
    keyboard: "Standard page scrolling with Page Up, Page Down, and Arrow keys.",
    screenReader: "Decorative WebGL image gallery; place descriptive captions or headings nearby.",
  },

  howItWorks: [
    "DOM layout blocks define where each photo or video sits in the scroll flow, and Three.js mirrors their exact pixel bounds onto WebGL planes.",
    "The scene renders into an off-screen texture, then a post-processing fragment shader bends the frame based on vertical position and Lenis scroll speed.",
  ],

  peerDependencies: { three: "^0.168.0", lenis: "^1.1.13" },
  dependencyNotes: {
    three: "Renders the media planes and the curved paper post-processing shader.",
    lenis: "Provides smooth scroll inertia and velocity values that drive the curve bend.",
  },
  files: ["index.tsx", "use-paper-curve.ts", "config.ts", "shaders.ts", "styles.module.css"],

  added: "2026-09-30",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-29",
      note: "Extract webgl hook, scoped canvas, visibilitychange, loseContext, reduced motion.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "curvature",
      label: "Curvature",
      default: 0.65,
      min: 0.0,
      max: 1.2,
      step: 0.02,
    },
    {
      type: "slider",
      key: "momentumFlex",
      label: "Momentum Flex",
      default: 0.12,
      min: 0.0,
      max: 0.3,
      step: 0.01,
    },
    {
      type: "slider",
      key: "depthParallax",
      label: "Depth Parallax",
      default: 0.5,
      min: 0.0,
      max: 1.0,
      step: 0.05,
    },
    {
      type: "slider",
      key: "exitCurl",
      label: "Top Exit Curl",
      default: 0.35,
      min: 0.0,
      max: 0.8,
      step: 0.05,
    },
  ],
};
