import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "76",
  slug: "cascade-gallery",
  name: "CascadeGallery",
  label: "Cascade Gallery",
  subtitle: "3D diagonal card rack with click-to-expand view",
  intro:
    "Streams image cards along an angled 3D rail. Scrolling tilts the stack like dominoes, hovering pulls a card upward like an index tab, and clicking brings it forward to inspect.",

  category: "3d",
  interactions: ["scroll", "hover", "click"],
  type: "section",
  sizing: "fullscreen",
  touch: "Swipe vertically to move the 3D card rack and tap any card to bring it forward.",
  tags: ["Three.js", "WebGL", "GSAP", "Gallery", "3D"],
  previewType: "gallery",
  bgColor: "#f4f1ea",
  filename: "components/cascade-gallery/hero.webp",

  goodFor: [
    "Product archives and industrial design showcases",
    "Studio portfolios with many project stills to scan",
    "Photo series where visitors click into a single frame",
  ],
  notFor: [
    "Text-heavy case studies or long reading layouts",
    "Compact sidebars or narrow multi-column grids",
  ],

  goodToKnow: [
    "Give the wrapper an explicit height such as h-screen so the WebGL canvas fills it.",
    "Scroll events over the canvas move the rack instead of scrolling the page.",
    "Clicking a card opens it in the center; click again or press Escape to close.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Stops automatic rack drift and snaps hero transitions.",
    keyboard: "Press Escape to close an expanded card.",
    screenReader:
      "Canvas gallery with an overlay heading and close button when a card is expanded.",
  },

  howItWorks: [
    "Three.js draws 120 plane meshes along a diagonal 3D path using modulo wrapping so the loop never ends.",
    "Pointer raycasting detects hovered cards to lift them upward, while a GSAP timeline pulls the clicked card forward and spreads neighboring cards apart.",
    "An IntersectionObserver and visibilitychange listener pause rendering when hidden.",
  ],

  peerDependencies: { three: "^0.168.0", gsap: "^3.12.5" },
  dependencyNotes: {
    three: "Renders the 3D WebGL card rack, lighting shaders, and pointer raycasting.",
    gsap: "Animates the staged lift and center zoom when a card is clicked.",
  },
  files: ["index.tsx", "config.ts", "use-cascade-gallery.ts", "scene.ts", "styles.module.css"],

  added: "2026-08-26",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-29",
      note: "Extract webgl hook, visibilitychange, container HUD, ResizeObserver, loseContext.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "stepDist",
      label: "Rack Card Density",
      default: 0.22,
      min: 0.2,
      max: 0.28,
      step: 0.01,
    },
    {
      type: "slider",
      key: "hoverLiftMultiplier",
      label: "Hover Tab Pull",
      default: 1.75,
      min: 0.8,
      max: 3.0,
      step: 0.1,
    },
    {
      type: "slider",
      key: "dominoLean",
      label: "Domino Inertia Lean",
      default: 1.0,
      min: 0.5,
      max: 2.5,
      step: 0.1,
    },
    {
      type: "slider",
      key: "ambientDriftSpeed",
      label: "Conveyor Drift Speed",
      default: 0.016,
      min: 0.0,
      max: 0.05,
      step: 0.002,
    },
    {
      type: "slider",
      key: "scrollSensitivity",
      label: "Scroll Sensitivity",
      default: 0.0065,
      min: 0.002,
      max: 0.015,
      step: 0.0005,
      unit: "x",
    },
  ],
};
