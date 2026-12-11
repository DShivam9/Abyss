import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "43",
  slug: "erosion-map",
  name: "ErosionMap",
  label: "Erosion Map",
  subtitle: "Scroll-driven procedural noise dissolve between photos",
  intro:
    "Full-bleed photos dissolve into one another as you scroll using procedural wind-swept noise and a glowing edge contour. Choose between linear sweep, spiral vortex, wave, or turbulent shear patterns.",

  category: "scroll",
  interactions: ["scroll"],
  type: "background",
  sizing: "contained",
  touch: "Swipe vertically to drive the WebGL erosion transition between scenes.",
  tags: ["Canvas 2D", "Perlin Noise", "GSAP", "Scroll", "Dissolve"],
  previewType: "scroll",
  filename: "components/erosion-map/hero.webp",

  goodFor: [
    "Before-and-after redesign reveals driven by scroll progress",
    "Full-bleed visual storytelling sections transitioning across photo chapters",
    "Product feature walkthroughs layering visual states in one frame",
  ],
  notFor: [
    "Interactive HTML elements or clickable buttons inside the dissolving layers",
    "Very small thumbnails where fine noise contours lose detail",
  ],

  goodToKnow: [
    "Pass your own ordered array of same-orientation photos via images for the cleanest dissolve.",
    "Adjust windPattern and windAngle to change the direction and shape of the dissolving edge.",
    "Renders pixel thresholding on a 2D Canvas with zero React state re-renders during scroll.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Softens erosion turbulence and transitions cleanly between layers.",
    keyboard: "Standard page scrolling with Page Up, Page Down, and Arrow keys.",
    screenReader: "Decorative full-bleed WebGL backdrop; pair with accessible foreground copy.",
  },

  howItWorks: [
    "Pre-computes multi-octave procedural noise warped by the chosen wind pattern into an offscreen height map.",
    "As wheel or ScrollTrigger progress advances, a 2D Canvas thresholds the height map via a Uint32Array buffer to dissolve the current photo, light up the active boundary contour, and reveal the next layer beneath.",
  ],

  peerDependencies: { gsap: "^3.12.5", "@gsap/react": "^2.1.1" },
  dependencyNotes: {
    gsap: "Drives pinned ScrollTrigger progress and smooth scroll velocity damping.",
    "@gsap/react": "Scopes GSAP ScrollTrigger setup and automatic teardown to the React lifecycle.",
  },
  files: ["index.tsx", "config.ts", "scene.ts"],

  added: "2026-07-15",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-29",
      note: "Ref-driven scroll, visibilitychange, ResizeObserver, responsive canvas font.",
    },
  ],

  controls: [
    {
      type: "select",
      key: "windPattern",
      label: "Wind Pattern",
      default: "linear",
      options: [
        { label: "Linear Sweep", value: "linear" },
        { label: "Spiral Vortex", value: "vortex" },
        { label: "Sinusoidal Wave", value: "wave" },
        { label: "Turbulent Shear", value: "turbulent" },
      ],
    },
    {
      type: "slider",
      key: "windAngle",
      label: "Wind Angle",
      default: 180,
      min: 0,
      max: 360,
      step: 5,
      unit: "°",
    },
    {
      type: "slider",
      key: "windStretch",
      label: "Wind Stretch",
      default: 2.5,
      min: 0.5,
      max: 5.0,
      step: 0.1,
    },
    {
      type: "slider",
      key: "erosionDamper",
      label: "Fluid Damping",
      default: 1.0,
      min: 0.1,
      max: 10.0,
      step: 0.1,
    },
    {
      type: "slider",
      key: "noiseScale",
      label: "Erosion Scale",
      default: 0.005,
      min: 0.001,
      max: 0.02,
      step: 0.001,
    },
    {
      type: "slider",
      key: "edgeGlow",
      label: "Edge Brightness",
      default: 1.5,
      min: 0,
      max: 3,
      step: 0.1,
    },
    {
      type: "slider",
      key: "octaves",
      label: "Noise Octaves",
      default: 3,
      min: 1,
      max: 6,
      step: 1,
    },
    {
      type: "slider",
      key: "curvePower",
      label: "Curve Easing",
      default: 1.0,
      min: 0.5,
      max: 4.0,
      step: 0.1,
    },
  ],
};
