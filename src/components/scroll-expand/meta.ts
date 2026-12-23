import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "82",
  slug: "scroll-expand",
  name: "ScrollExpand",
  label: "Scroll Expand",
  subtitle: "Split photo formations expanding smoothly into one full-bleed frame",
  intro:
    "Opens with a per-word display reveal and inline formation switcher (Center, Pinwheel, Cascade, Arch), scrolls a single photograph smoothly into view with subtle window parallax, then expands into full-bleed with a word-by-word closing beat.",

  category: "scroll",
  interactions: ["scroll"],
  type: "section",
  sizing: "contained",
  touch: "Swipe vertically to glide through the formation split and full-bleed expansion.",
  tags: ["GSAP", "SVG Mask", "Virtual Scroll", "Photo Grid", "Cinema Reveal"],
  previewType: "gallery",
  bgColor: "#060608",
  filename: "components/scroll-expand/center.webp",

  goodFor: [
    "Editorial story chapters expanding a divided hero photograph into full-bleed",
    "Campaign reveals pairing a clean typographic opening with scroll-driven parallax",
    "Case studies framing a centerpiece image with live gutter, span, and parallax controls",
  ],

  goodToKnow: [
    "Includes four switchable formations (Center, Pinwheel, Cascade, and Arch), each paired with its own curated WebP photograph and closing line.",
    "Two-stage damped virtual scroll delivers identical velvet glide on 60Hz, 120Hz, and 240Hz displays.",
    "Supports mouse wheel, trackpad, touch swipe, and keyboard Arrow, Page, Home, and End navigation.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Shows the active formation immediately.",
    keyboard: "Arrow, Page, Space, Home, and End keys.",
    screenReader: "Titles, switcher, and alt text in DOM.",
  },

  howItWorks: [
    "A single full-stage photograph sits beneath a dynamic SVG aperture mask that renders each formation cleanly with uniform raw brightness and zero layout reflow.",
    "A two-stage critically-damped virtual scroll loop drives 1:1 section travel, internal photo parallax, per-variant formation expansion, and word-by-word closing typography.",
  ],

  peerDependencies: { gsap: "^3.12.5" },
  dependencyNotes: {
    gsap: "Runs the opening per-word masked display reveal.",
  },
  files: ["index.tsx", "use-scroll-expand.ts", "formations.ts", "config.ts", "styles.module.css"],

  added: "2026-09-26",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine imports." },
    {
      date: "2026-11-29",
      note: "Extract scroll hook, container units, reduced motion, and peer dependencies.",
    },
    {
      date: "2026-12-23",
      note: "Renamed Polyptych Formation to Scroll Expand with four switchable formations (Center, Pinwheel, Cascade, Arch), two-stage damped scroll, per-word reveals, and live controls.",
    },
  ],

  controls: [
    {
      type: "select",
      key: "variant",
      label: "Formation",
      default: "center",
      options: [
        { label: "1 · Center", value: "center" },
        { label: "2 · Pinwheel", value: "pinwheel" },
        { label: "3 · Cascade", value: "cascade" },
        { label: "4 · Arch", value: "arch" },
      ],
    },
    {
      type: "slider",
      key: "panelGap",
      label: "Panel Gap",
      default: 14,
      min: 6,
      max: 28,
      step: 2,
      unit: "px",
    },
    {
      type: "slider",
      key: "heroSpan",
      label: "Hero Span",
      default: 50,
      min: 38,
      max: 60,
      step: 2,
      unit: "%",
    },
    {
      type: "slider",
      key: "parallaxDepth",
      label: "Parallax Depth",
      default: 1.0,
      min: 0,
      max: 1.8,
      step: 0.1,
      unit: "x",
    },
  ],
};
