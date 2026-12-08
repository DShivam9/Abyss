import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "86",
  slug: "logo-folio",
  name: "LogoFolio",
  label: "Logo Folio",
  subtitle: "Interactive 3D mark fan",
  category: "interaction",
  interactions: ["drag", "click", "hover"],
  type: "section",
  added: "2026-11-27",

  intro:
    "Floating brand marks fan out across the screen with soft spring physics. Visitors toss the row, click any mark to focus it, and drag sideways to spin it in 3D.",

  goodFor: [
    "Design studios presenting brand marks or identity studies",
    "Product pages highlighting 5 to 9 core emblems or badges",
    "Portfolios pairing tactile inspection with a short detail card",
  ],
  notFor: [
    "Large logo walls with more than 12 items",
    "Text-heavy feature tables or dense comparison grids",
  ],

  peerDependencies: {
    "framer-motion": "^11.5.4",
  },
  dependencyNotes: {
    "framer-motion": "Drives the spring toss, focus zoom, and 3D spin physics",
  },

  sizing: "contained",
  touch: "Swipe horizontally to toss marks; tap to focus and drag to spin",
  performance: {
    pausesOffscreen: true,
    phoneLoad: "medium",
  },
  accessibility: {
    reducedMotion: "Disables floating idle drift while keeping tap focus active",
    keyboard: "Supports Tab focus, Enter to inspect, and Escape to close",
    screenReader: "Announces each mark title, summary, and focus state",
  },

  goodToKnow: [
    "Give the parent box at least 480px of height so focused marks and detail cards fit comfortably.",
    "Use crisp SVGs or transparent PNGs for each mark so 3D zoom stays razor sharp.",
  ],

  howItWorks: [
    "Separates entrance, focus, drag, hover, spin, and idle transforms onto isolated layers.",
    "Renders supersampled SVGs so zoomed marks stay sharp without GPU upscaling blur.",
    "Pauses idle motion and plate canvas rendering automatically when the tab is hidden.",
  ],

  files: [
    "index.tsx",
    "config.ts",
    "use-logo-folio.ts",
    "ShowcaseCard.tsx",
    "PlateShaderCanvas.tsx",
    "styles.module.css",
  ],
  filename: "components/logo-folio/hero.webp",
  bgColor: "#000000",
  isNew: true,
  previewType: "gallery",
  tags: ["framer-motion", "drag", "spring", "logos", "showcase", "3d"],

  controls: [],

  updates: [
    {
      date: "2026-11-30",
      note: "Paused background animation on hidden tabs and improved responsive container sizing.",
    },
    {
      date: "2026-11-27",
      note: "Removed shared site helpers so the component copies cleanly into any React app.",
    },
  ],
};
