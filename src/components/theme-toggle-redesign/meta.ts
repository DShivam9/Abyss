import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "77",
  slug: "theme-toggle-redesign",
  name: "ThemeToggleRedesign",
  label: "Theme Toggle Redesign",
  subtitle: "Physical push dial and hanging lamp cord theme switch",
  intro:
    "Two tactile light and dark mode switches in one component: a 3D push dial that expands a circular wave across the stage, and a hanging lamp cord simulated with 28-bead Verlet physics and optional click audio.",

  category: "interaction",
  interactions: ["click", "drag"],
  type: "element",
  sizing: "contained",
  touch: "Tap or drag the toggle knob on touch screens to switch between light and dark themes.",
  tags: ["Theme Toggle", "Verlet Physics", "Canvas 2D", "Audio"],
  previewType: "transition",
  filename: "components/theme-toggle-redesign/hero.webp",

  goodFor: [
    "Creative portfolios wanting a memorable light and dark mode switch",
    "Interactive hero or footer micro-moments with physical feedback",
    "Design showcases demonstrating Canvas physics and Web Audio clicks",
  ],
  notFor: [
    "Compact navigation bars that only fit a 24px icon button",
    "Silent enterprise dashboards where playful sound effects are unwanted",
  ],

  goodToKnow: [
    'Switch between the push button and hanging pull chain with variant="dial" or variant="lamp".',
    "Set enableAudio={false} to mute the synthesized mechanical click sound.",
    "The lamp cord loop automatically sleeps once the chain settles, so idle CPU usage drops to zero.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Disables the expanding circular wave and dampens lamp cord swing.",
    keyboard: "Tab to the toggle button and press Enter or Space to switch themes.",
    screenReader:
      "Uses a semantic switch button with aria-checked state and clear accessible label.",
  },

  howItWorks: [
    "In dial mode, clicking triggers a CSS clip-path circle expanding from the button's exact coordinates.",
    "In lamp mode, a 2D Canvas runs a 28-bead Verlet chain with gravity and relaxation constraints; pulling past the trigger threshold flips the theme and plays a short Web Audio click transient.",
  ],

  peerDependencies: {},
  dependencyNotes: {},
  files: ["index.tsx", "config.ts", "use-lamp-cord.ts", "audio.ts", "styles.module.css"],

  added: "2026-08-26",
  updates: [
    {
      date: "2026-11-27",
      note: "Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.",
    },
  ],

  controls: [
    {
      type: "select",
      key: "variant",
      label: "Variant",
      default: "dial",
      options: [
        { label: "3D Dial", value: "dial" },
        { label: "Lamp Cord", value: "lamp" },
      ],
    },
    {
      type: "toggle",
      key: "enableAudio",
      label: "Acoustic SFX",
      default: true,
    },
  ],
};
