import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "61",
  slug: "deck-cursor",
  name: "DeckCursor",
  label: "Deck Cursor",
  subtitle: "2D card-deck cursor trail",
  intro:
    "Move your cursor across the canvas to deal images along your path. Trailing images glide smoothly underneath the card ahead until the spread gathers into one clean stack and pulls back into your pointer.",

  category: "interaction",
  interactions: ["cursor", "click"],
  type: "cursor",
  sizing: "global",
  touch: "Drag or tap on touch screens to deal images along your finger.",
  tags: ["Cursor", "Deck", "Editorial", "Gallery", "Interaction"],
  previewType: "gallery",
  filename: "components/deck-cursor/hero.webp",

  goodFor: [
    "Editorial hero sections on clean white or dark canvases",
    "Portfolio pages needing lightweight cursor motion with zero dependencies",
    "Brand showcases where cards gather back instead of fading out",
  ],

  goodToKnow: [
    "Zero external dependencies; runs on a lightweight pooled DOM layer.",
    "Keeps every image in its original aspect ratio with pre-decoded loading.",
    "Pauses automatically when idle, off screen, or on hidden tabs.",
  ],

  performance: {
    phoneLoad: "light",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Disables motion; images fade gently.",
    keyboard: "No keyboard traps.",
    screenReader: "Hidden from screen readers.",
  },

  howItWorks: [
    "A pooled DOM layer positions each card with GPU transforms and zero node allocation during motion.",
    "Trailing cards glide underneath the card ahead until the final card pulls smoothly back into the cursor.",
  ],

  peerDependencies: {},
  dependencyNotes: {},
  files: ["index.tsx", "config.ts", "physics.ts", "use-deck-cursor.ts", "styles.module.css"],

  added: "2026-07-29",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine imports." },
    {
      date: "2026-11-29",
      note: "Added automatic idle sleep and responsive container sizing.",
    },
    {
      date: "2026-12-30",
      note: "Rebuilt as Deck Cursor with card-deck recall, white or dark backgrounds, and zero dependencies.",
    },
  ],

  controls: [
    {
      type: "select",
      key: "theme",
      label: "Background",
      default: "light",
      options: [
        { label: "White", value: "light" },
        { label: "Dark", value: "dark" },
      ],
    },
    {
      type: "slider",
      key: "spawnDistance",
      label: "Spacing",
      default: 76,
      min: 32,
      max: 160,
      step: 4,
      unit: "px",
    },
    {
      type: "slider",
      key: "cardSize",
      label: "Image Size",
      default: 205,
      min: 120,
      max: 320,
      step: 5,
      unit: "px",
    },
    {
      type: "slider",
      key: "recallSpeed",
      label: "Recall Speed",
      default: 1.0,
      min: 0.5,
      max: 1.8,
      step: 0.1,
    },
  ],
};
