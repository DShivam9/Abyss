import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "84",
  slug: "gooey-loop",
  name: "GooeyLoop",
  label: "Gooey Loop",
  subtitle: "Horizontal card reel with melting SVG letter cutouts",
  intro:
    "An endless horizontal reel where photos peek through bold letter cutouts. Scroll or drag to slide through the cards, and hover over a card's title to melt the cutout seam into a liquid lens.",

  category: "gallery",
  interactions: ["scroll", "drag", "hover"],
  type: "section",
  sizing: "contained",
  touch: "Swipe across the strip to glide through cards; metaball hover effects skip on touch.",
  tags: ["SVG Filters", "Lenis", "Carousel", "Typography", "Parallax"],
  previewType: "gallery",
  bgColor: "#faf9f7",
  filename: "components/gooey-loop/image-01.webp",

  goodFor: [
    "Fashion lookbooks pairing bold titles with full-bleed photos",
    "Studio portfolios showing client work in an endless strip",
    "Product teaser strips with oversized typographic masks",
  ],
  notFor: [
    "Pages where users need to read small paragraphs inside cards",
    "Low-power devices if displaying dozens of active SVG filters at once",
  ],

  goodToKnow: [
    "Cards scale automatically to fit the container height down to a minimum ratio of 0.52.",
    "SVG Gaussian blur filters run per card when hovered, then reset to zero blur at rest.",
    "Supports both mouse wheel scrolling via Lenis and click-or-touch horizontal dragging.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Disables automatic drift and skips the opening intro glide.",
    keyboard:
      "Standard page scrolling advances the strip; links inside cards remain Tab-focusable.",
    screenReader: "Card titles and image alt text remain readable in the DOM.",
  },

  howItWorks: [
    "Three copies of the card list sit on a single track wrapped with modulo math so dragging or scrolling never hits a wall.",
    "Each card has an inline SVG mask with feGaussianBlur and feColorMatrix filters; moving the cursor over the text strip activates metaball circles that merge and drip across the cutout.",
  ],

  peerDependencies: { lenis: "^1.1.13" },
  dependencyNotes: {
    lenis: "Smooths mouse wheel and trackpad scrolling along the horizontal reel.",
  },
  files: [
    "index.tsx",
    "card-plate.tsx",
    "config.ts",
    "use-gooey-loop-engine.ts",
    "styles.module.css",
  ],

  added: "2026-10-09",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-29",
      note: "Responsive scaling, scoped input, lifecycle gating, and laptop spacing fixes.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "scrollSpeed",
      label: "Scroll Speed",
      default: 1.0,
      min: 0.5,
      max: 3.0,
      step: 0.1,
      unit: "x",
    },
    {
      type: "slider",
      key: "parallaxIntensity",
      label: "Parallax Intensity",
      default: 120,
      min: 0,
      max: 180,
      step: 5,
      unit: "px",
    },
    {
      type: "toggle",
      key: "autoDrift",
      label: "Auto Drift",
      default: true,
    },
    {
      type: "slider",
      key: "autoDriftSpeed",
      label: "Drift Speed",
      default: 55,
      min: 10,
      max: 150,
      step: 5,
      unit: "px/s",
    },
  ],
};
