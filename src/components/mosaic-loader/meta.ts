import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "78",
  slug: "mosaic-loader",
  name: "MosaicLoader",
  label: "Mosaic Loader",
  subtitle: "Fullscreen photo preloader with odometer counter",
  intro:
    "A fullscreen intro loader that shuffles 18 scattered photo cards around a rolling digit counter. When progress hits 100%, the cards pull into the center and lift away to reveal your page.",

  category: "interaction",
  interactions: ["cursor", "click"],
  type: "section",
  sizing: "fullscreen",
  touch: "Tap the screen to trigger or replay the mosaic reveal on phones and tablets.",
  tags: ["Preloader", "Odometer", "Photo Cards", "Parallax"],
  previewType: "transition",
  bgColor: "#fafaf9",
  filename: "components/mosaic-loader/hero.webp",

  goodFor: [
    "Brand launches and campaign homepages needing a bold opening beat",
    "Creative studio portfolios introducing visual work before the hero",
    "Exhibition sites where a short timed prelude sets the mood",
  ],
  notFor: [
    "Repeat-visit web apps or dashboards where preloaders slow users down",
    "Small inline cards or narrow sidebar containers",
  ],

  goodToKnow: [
    "Use onComplete to unmount the loader or trigger your page entrance once the curtain finishes.",
    "Set showReplay={false} in production so visitors do not see the demo replay button.",
    "Zero external dependencies; runs on plain React, CSS transforms, and requestAnimationFrame.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Skips shuffling and implosion to finish cleanly in the revealed state.",
    keyboard: "Overlay does not trap keyboard focus once dismissed.",
    screenReader:
      "Visual intro loader; provide a skip or reduced-motion fallback for screen readers.",
  },

  howItWorks: [
    "Eighteen positioned card slots spawn on a staggered schedule and cycle through your image list while a requestAnimationFrame loop eases progress from 0 to 100 and translates vertical odometer digit strips.",
    "Moving the pointer adds smooth depth parallax; at completion, cards collapse to center and trigger onComplete.",
  ],

  peerDependencies: {},
  dependencyNotes: {},
  files: [
    "index.tsx",
    "config.ts",
    "use-mosaic-sequence.ts",
    "mosaic-helpers.ts",
    "mosaic-loader.css",
  ],

  added: "2026-09-01",
  updates: [
    {
      date: "2026-11-27",
      note: "Refactored for standalone use, reduced motion support, and clean lifecycle cleanup.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "duration",
      label: "Sequence Duration",
      default: 6200,
      min: 3000,
      max: 10000,
      step: 200,
      unit: "ms",
    },
    {
      type: "slider",
      key: "startDelay",
      label: "Initial Delay",
      default: 800,
      min: 200,
      max: 2000,
      step: 100,
      unit: "ms",
    },
  ],
};
