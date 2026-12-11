import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "65",
  slug: "ripple-scramble",
  name: "RippleScramble",
  label: "Ripple Scramble",
  subtitle: "Canvas text field with click shockwave glyph scramble",
  intro:
    "A dense wall of typography rendered on HTML5 Canvas. Clicking anywhere sends a circular wave outward that scrambles letters into symbols and lifts them slightly before resolving back into crisp text.",

  category: "text",
  interactions: ["click", "cursor"],
  type: "element",
  sizing: "contained",
  touch: "Tap any word or headline on touch devices to trigger the character scramble ripple.",
  tags: ["Typography", "Canvas 2D", "Glyphs", "Ripple", "Click"],
  previewType: "text",
  filename: "components/ripple-scramble/hero.webp",

  goodFor: [
    "Brand manifesto pages and about sections with interactive text backgrounds",
    "Developer tool or security product hero backdrops",
    "Playful 404 screens that react to every click and pointer pass",
  ],
  notFor: [
    "Selectable or copyable article text (rendered onto a Canvas element)",
    "Content that screen readers must read word-for-word",
  ],

  goodToKnow: [
    "Choose from four visual presets via variant: classic, editorial, matrix, or nebula.",
    "The canvas loop sleeps completely at rest and wakes only while a wave or cursor wake is active.",
    "Zero external dependencies; runs purely on React and HTML5 Canvas 2D.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion:
      "Renders the static typography field cleanly without wave motion or glyph scrambling.",
    keyboard: "Interactive triggers remain Tab-focusable and activate with Enter or Space.",
    screenReader:
      "Maintains the full original text in an accessible label while visual letters scramble.",
  },

  howItWorks: [
    "On mount and resize, the hook lays out every character's exact pixel coordinates into a flat array on a high-DPI 2D Canvas.",
    "Clicking adds an expanding circle to the active wave list; characters inside the wave ring swap temporarily to preset glyphs and lift vertically, then decode back as the ring passes.",
  ],

  peerDependencies: {},
  dependencyNotes: {},
  files: ["index.tsx", "config.ts", "helpers.ts", "use-ripple-canvas.ts", "styles.module.css"],

  added: "2026-08-07",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine imports." },
    {
      date: "2026-11-29",
      note: "Wake/sleep canvas loop, visibilitychange, ResizeObserver, dpr prop.",
    },
  ],

  controls: [
    {
      type: "select",
      key: "variant",
      label: "Acoustic Variant",
      default: "classic",
      options: [
        { label: "Classic", value: "classic" },
        { label: "Editorial", value: "editorial" },
        { label: "Matrix", value: "matrix" },
        { label: "Nebula", value: "nebula" },
      ],
    },
    {
      type: "slider",
      key: "fontSize",
      label: "Font Size",
      default: 24,
      min: 24,
      max: 28,
      step: 1,
      unit: "px",
    },
    {
      type: "slider",
      key: "staticOpacity",
      label: "Resting Opacity",
      default: 0.32,
      min: 0.1,
      max: 0.8,
      step: 0.02,
    },
    {
      type: "slider",
      key: "waveSpeed",
      label: "Wave Speed",
      default: 950,
      min: 400,
      max: 2000,
      step: 50,
      unit: "px/s",
    },
    {
      type: "slider",
      key: "scrambleDuration",
      label: "Decode Duration",
      default: 340,
      min: 80,
      max: 800,
      step: 20,
      unit: "ms",
    },
    {
      type: "slider",
      key: "lineHeightScale",
      label: "Line Rhythm",
      default: 1.65,
      min: 1.3,
      max: 2.2,
      step: 0.05,
      unit: "x",
    },
  ],
};
