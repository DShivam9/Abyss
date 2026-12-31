import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "83",
  slug: "silk-carousel",
  name: "SilkCarousel",
  label: "Silk Carousel",
  subtitle:
    "A diagonal cloth gallery where images ripple like silk and open with color-matched cards",
  intro:
    "Images glide diagonally across the screen with soft cloth motion as you scroll, drag, or hover. Click any image to bring it forward beside a matching detail card you can scroll through, with smooth waves on every move.",

  category: "scroll",
  interactions: ["scroll", "hover", "click"],
  type: "section",
  sizing: "contained",
  touch: "Scroll or drag to move through images, or click any image to view its details.",
  tags: ["Three.js", "WebGL", "Cloth", "Editorial", "Gallery", "Shaders"],
  previewType: "gallery",
  bgColor: "#eae5dc",
  filename: "components/silk-carousel/image-03.webp",

  goodFor: [
    "Lookbooks, portfolios, and image galleries that need soft fabric motion",
    "Visual stories where each image opens with its own color-matched card",
    "Full-height gallery sections that feel alive under scroll and cursor movement",
  ],

  goodToKnow: [
    "Give the container an explicit height such as h-screen.",
    "Fits any image aspect ratio cleanly without stretching.",
    "Pauses automatically when scrolled out of view or when the tab is hidden.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Turns off cloth waves and intro motion for instant flat placement.",
    keyboard: "Arrow keys move between images; Escape closes the open card.",
    screenReader: "Reads the gallery title and the open image details.",
  },

  howItWorks: [
    "Each image behaves like a soft cloth sheet that bends smoothly with scroll momentum and cursor movement, then rests flat when idle.",
    "Clicking an image brings it forward while nearby images gently ripple aside, opening a matching scrollable card tinted to the image's main color.",
  ],

  peerDependencies: { three: "^0.168.0" },
  dependencyNotes: {
    three: "Renders the cloth gallery images, waving title tags, and focus cards.",
  },
  files: ["index.tsx", "use-silk-carousel.ts", "config.ts", "shaders.ts", "styles.module.css"],

  credit: {
    name: "Jesper Landberg · Codrops",
    url: "https://tympanus.net/Demos/ClothCarousel/",
    note: "Inspired by the Codrops Cloth Carousel study, reimagined with a diagonal layout, waving silk title tags, and color-matched detail cards.",
  },

  added: "2026-09-30",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-29",
      note: "Added automatic off-screen pause, tab visibility handling, and reduced-motion support.",
    },
    {
      date: "2026-12-31",
      note: "Rebuilt and renamed as Silk Carousel with a stepped page-load reveal, waving silk title tags, and color-matched detail cards.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "scrollSpeed",
      label: "Scroll Speed",
      default: 1.0,
      min: 0.5,
      max: 2.0,
      step: 0.05,
    },
    {
      type: "slider",
      key: "clothWave",
      label: "Cloth Wave",
      default: 1.0,
      min: 0.0,
      max: 2.0,
      step: 0.05,
    },
    {
      type: "slider",
      key: "bannerWind",
      label: "Banner Wind",
      default: 1.0,
      min: 0.0,
      max: 2.0,
      step: 0.05,
    },
    {
      type: "slider",
      key: "imageGap",
      label: "Image Gap",
      default: 20,
      min: 0,
      max: 80,
      step: 2,
      unit: "px",
    },
  ],
};
