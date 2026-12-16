import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "83",
  slug: "linen-scroll",
  name: "LinenScroll",
  label: "Linen Scroll",
  subtitle: "Curved linen exhibition scroll feed with velvety idle swells and tabletop cloth folds",
  intro:
    "Centered editorial photo and video plates glide along varied diagonal axes with axis-matched cylindrical curvature, weighted scroll exhale, smooth velvety idle waves, and compression-buckled tabletop cloth folds under the pointer.",

  category: "scroll",
  interactions: ["scroll", "hover"],
  type: "section",
  sizing: "contained",
  touch: "Swipe vertically to glide the curved linen plates along the exhibition feed.",
  tags: ["Three.js", "WebGL", "Lenis", "Editorial", "Gallery", "Video"],
  previewType: "gallery",
  bgColor: "#ebe7df",
  filename: "components/linen-scroll/hero.webp",

  goodFor: [
    "Art-directed photo and video lookbooks with numbered editorial spreads",
    "Architecture, fashion, and studio monographs combining stills and ambient clips",
    "Long-form visual essays that need tactile depth without heavy page chrome",
  ],
  notFor: [
    "Interactive HTML forms or clickable UI buttons rendered directly over plates",
    "Pages that cannot spare a WebGL canvas context",
  ],

  goodToKnow: [
    "Renders inside its own scrollable container, so give the wrapper a defined height such as h-screen.",
    "Preserves every image and video at its natural aspect ratio without cropping or stretching.",
    "Pauses off-screen videos and sleeps its animation loop completely when scrolling settles.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Flattens the 3D paper curve, disables hover lift, and uses native scroll.",
    keyboard: "Standard container scrolling with Page Up, Page Down, and Arrow keys.",
    screenReader: "Editorial spreads expose headings, captions, and plate alt text.",
  },

  howItWorks: [
    "Centered natural-aspect plates glide through a warm exhibition stage along curated diagonal and vertical paths paired with a minimal baseline-aligned museum footer.",
    "A lazy 36x36 floating-point tabletop cloth solver (hard z >= 0 floor, upward speedbreaker folds) combines with slow velvety idle swells on a 56x56 WebGL mesh shaded by dual studio lights and velvet grazing luster.",
  ],

  peerDependencies: { three: "^0.168.0", lenis: "^1.1.13" },
  dependencyNotes: {
    three: "Renders the subdivided 3D paper sheets and raking light shaders.",
    lenis: "Provides smooth scroll inertia and velocity that drive paper flex.",
  },
  files: ["index.tsx", "use-linen-scroll.ts", "config.ts", "shaders.ts", "styles.module.css"],

  added: "2026-09-30",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-29",
      note: "Extract webgl hook, scoped canvas, visibilitychange, loseContext, reduced motion.",
    },
    {
      date: "2026-12-16",
      note: "Reworked Paper Curve into Linen Scroll with centered exhibition plates, diagonal cylindrical curvature, velvety idle swells, compression-buckled tabletop cloth folds, and curved glide-in entry.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "clothIntensity",
      label: "Cloth Folds",
      default: 1.0,
      min: 0.0,
      max: 1.8,
      step: 0.05,
    },
    {
      type: "slider",
      key: "depthParallax",
      label: "Scroll Parallax",
      default: 0.55,
      min: 0.0,
      max: 1.0,
      step: 0.05,
    },
    {
      type: "slider",
      key: "momentumFlex",
      label: "Momentum Flex",
      default: 0.26,
      min: 0.0,
      max: 0.6,
      step: 0.02,
    },
    {
      type: "slider",
      key: "curvature",
      label: "Scroll Curve",
      default: 0.4,
      min: 0.0,
      max: 1.0,
      step: 0.02,
    },
  ],
};
