import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "74",
  slug: "reel-carousel",
  name: "ReelCarousel",
  label: "Reel Carousel",
  subtitle: "Curved 3D video carousel with selectable optical edge filters and screening focus",
  intro:
    "A curved horizontal WebGL video showcase on warm alabaster with infinite auto-drift, mouse-driven 3D camera parallax, four selectable optical edge filters (Defocus, Prism, Frost, Grain), and a staged screening view on click.",

  category: "gallery",
  interactions: ["scroll", "hover", "click"],
  type: "section",
  sizing: "contained",
  touch: "Tap any video frame on touch screens to open its centered screening view.",
  tags: ["Gallery", "Carousel", "Video", "WebGL", "Three.js", "Shader", "Audio"],
  previewType: "gallery",
  filename: "components/reel-carousel/hero.webp",

  goodFor: [
    "Design studio and agency portfolios showcasing client film reels in a curved horizontal strip",
    "Editorial showcase sections where video work needs clean focus without card chrome",
    "Interactive showreel galleries with customizable optical edge treatments",
  ],

  goodToKnow: [
    "Choose from four optical edge filters via edgeFilter: anamorphic (Defocus), spectral (Prism), silk (Frost), or mist (Grain).",
    'Set title="" to hide the curved 3D heading above the centered video.',
    "Set enableAudio={false} to mute the subtle Web Audio click when opening or closing a reel.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Disables entrance wave, auto-drift, and hover motion.",
    keyboard: "Press Escape to close an open video.",
    screenReader: "Stage renders as a labeled region with accessible controls.",
  },

  howItWorks: [
    "Renders an infinite-wrapping strip of 16:9 video planes in Three.js with a symmetric concave center curve and flaring outer wings.",
    "Runs a multi-pass separable Gaussian post-processing pipeline that shifts focus with 3D camera parallax and applies the selected optical edge filter.",
    "On click, glides the chosen reel to center, crawls the active filter across neighboring clips, sweeps them cleanly out along the curve, and opens a centered screening view with a live progress rail.",
  ],

  peerDependencies: { three: "^0.168.0" },
  dependencyNotes: {
    three:
      "Renders the curved WebGL video carousel, 3D wordmark, and multi-pass optical edge filters.",
  },
  files: ["index.tsx", "use-reel-carousel.ts", "config.ts", "audio.ts", "styles.module.css"],

  added: "2026-08-20",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-29",
      note: "Responsive scaling, scoped input, lifecycle gating, and laptop spacing fixes.",
    },
    {
      date: "2026-12-29",
      note: "Rebuilt as Reel Carousel with curved 3D WebGL filmstrip, four selectable edge filters, and staged click screening.",
    },
  ],

  bgColor: "#f1f0ee",
  controls: [
    {
      type: "select",
      key: "edgeFilter",
      label: "Edge Filter",
      default: "anamorphic",
      options: [
        { label: "Defocus", value: "anamorphic" },
        { label: "Prism", value: "spectral" },
        { label: "Frost", value: "silk" },
        { label: "Grain", value: "mist" },
      ],
    },
    {
      type: "slider",
      key: "driftSpeed",
      label: "Drift Speed",
      default: 0.22,
      min: 0,
      max: 0.6,
      step: 0.02,
    },
    {
      type: "slider",
      key: "curveDepth",
      label: "Curve Depth",
      default: 0.78,
      min: 0.2,
      max: 1.3,
      step: 0.05,
    },
    {
      type: "slider",
      key: "edgeFlare",
      label: "Edge Flare",
      default: 0.64,
      min: 0.15,
      max: 1.1,
      step: 0.05,
    },
    {
      type: "slider",
      key: "filterStrength",
      label: "Filter Strength",
      default: 1,
      min: 0,
      max: 1.6,
      step: 0.05,
    },
    {
      type: "toggle",
      key: "enableAudio",
      label: "Audio Click",
      default: true,
    },
  ],
};
