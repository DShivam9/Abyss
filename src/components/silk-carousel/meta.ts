import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "83",
  slug: "silk-carousel",
  name: "SilkCarousel",
  label: "Silk Carousel",
  subtitle:
    "Diagonal 3D XPBD silk marquee with animated banner tags and vibrant die-cut focus folios",
  intro:
    "Twelve editorial prints glide along a diagonal 3D silk marquee with real XPBD cloth physics, a 4-channel domino page-load reveal, mirror-anchored WebGL banner tags with punched eyelets, and a 2-act click focus view paired with color-matched die-cut specification folios.",

  category: "scroll",
  interactions: ["scroll", "hover", "click"],
  type: "section",
  sizing: "contained",
  touch:
    "Scroll or drag along the diagonal marquee to billow the silk prints, or click any print to inspect alongside its scrollable specification folio.",
  tags: ["Three.js", "WebGL", "Cloth", "Editorial", "Gallery", "Shaders"],
  previewType: "gallery",
  bgColor: "#eae5dc",
  filename: "components/silk-carousel/image-03.webp",

  goodFor: [
    "Art-directed photo lookbooks and studio monographs with physical textile depth",
    "Editorial archives and poster collections that need tactile scroll and click inspection",
    "Showcase stages where every plate reveals color-matched artwork notes on a live cloth sheet",
  ],

  goodToKnow: [
    "Renders inside its own self-contained stage, so give the wrapper a defined height such as h-screen.",
    "Automatically cover-fits any image aspect ratio into each cloth sheet without stretching.",
    "Pauses its WebGL loop automatically when scrolled off-screen or when the browser tab is hidden.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion:
      "Disables cloth billowing, intro choreography, and banner waves with flat instant positioning.",
    keyboard: "Arrow keys and Page Up/Down step through plates; Escape releases a focused print.",
    screenReader:
      "Exposes the Silk Carousel title and live focused artwork notes in accessible regions.",
  },

  howItWorks: [
    "Each plate runs a 21x28 zero-gravity XPBD particle cloth solver with structural, shear, and bend constraints, normal air-drag billowing, pointer air-brush ripples, and automatic flat-iron sleep.",
    "Two 3D WebGL atelier title tags run a dedicated GLSL 3-harmonic silk banner shader with punched alpha-cutout eyelets, pin-catch drop entrance, and staggered per-letter ribbon rolls on scroll.",
    "Clicking any plate freezes the rail, fires an air shockwave into neighboring sheets, lifts the hero along a 3D arc, and glides in a scrollable borderless die-cut folio tinted to the print's signature color.",
  ],

  peerDependencies: { three: "^0.168.0" },
  dependencyNotes: {
    three: "Renders the XPBD silk plates, die-cut focus folio, and GLSL banner title tags.",
  },
  files: ["index.tsx", "use-silk-carousel.ts", "config.ts", "shaders.ts", "styles.module.css"],

  credit: {
    name: "Jesper Landberg / Codrops",
    url: "https://tympanus.net/Demos/ClothCarousel/",
    note: "Inspired by the original Codrops Cloth Carousel study, rebuilt with diagonal XPBD choreography, atelier banner tags, and die-cut folios.",
  },

  added: "2026-09-30",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-29",
      note: "Extracted WebGL hook, scoped canvas, visibility pause, context loss handling, and reduced motion.",
    },
    {
      date: "2026-12-31",
      note: "Rebuilt and renamed as Silk Carousel with a 4-channel domino page load, critically-damped silk scroll, WebGL punched-eyelet banner tags, and vibrant 12-cut focus folios.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "clothSoftness",
      label: "Cloth Softness",
      default: 0.65,
      min: 0.1,
      max: 1.2,
      step: 0.05,
    },
    {
      type: "slider",
      key: "airDrag",
      label: "Air Drag",
      default: 1.0,
      min: 0.0,
      max: 2.0,
      step: 0.05,
    },
    {
      type: "slider",
      key: "weaveSheen",
      label: "Weave Sheen",
      default: 0.4,
      min: 0.0,
      max: 1.0,
      step: 0.05,
    },
    {
      type: "slider",
      key: "scrollFlow",
      label: "Scroll Flow",
      default: 1.0,
      min: 0.4,
      max: 1.6,
      step: 0.05,
    },
  ],
};
