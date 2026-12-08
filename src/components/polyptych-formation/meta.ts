import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "82",
  slug: "polyptych-formation",
  name: "PolyptychFormation",
  label: "Polyptych Formation",
  subtitle: "Pinned scroll reveal compressing multi-panel photos",
  intro:
    "Opens with a center shutter and stacked title lines, then pins while you scroll to pull surrounding photo panels inward into a balanced multi-frame grid.",

  category: "scroll",
  interactions: ["scroll"],
  type: "section",
  sizing: "contained",
  touch: "Swipe vertically to scroll through the multi-panel split formation.",
  tags: ["GSAP", "ScrollTrigger", "Lenis", "Photo Grid", "Pinned Scroll"],
  previewType: "gallery",
  bgColor: "#060608",
  filename: "components/polyptych-formation/rubenimages-p-1Lj8CknZA-unsplash.webp",

  goodFor: [
    "Product breakdowns pairing one hero shot with flanking detail views",
    "Long-form editorial stories with a dramatic visual chapter break",
    "Case studies revealing supporting work around a finished centerpiece",
  ],
  notFor: [
    "Short pages without enough vertical room for a pinned scroll track",
    "Interactive galleries where visitors need to click individual images",
  ],

  goodToKnow: [
    "Uses a 2800px pinned scroll distance so give the section room inside a scrollable container or page.",
    "Pass exactly 7 items with matching role keys (hero, midLeft, midRight, topLeft, topRight, bottomLeft, bottomRight).",
    "Opposing inner image offsets keep each photo framed cleanly while its panel resizes.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion:
      "Skips the opening shutter and shows the compressed panel layout without scrubbing.",
    keyboard: "Standard page scrolling with Page Up, Page Down, and Arrow keys.",
    screenReader: "Headings and panel labels stay in standard semantic HTML.",
  },

  howItWorks: [
    "On mount, a GSAP timeline closes a vertical shutter and reveals the intro title lines.",
    "As you scroll, Lenis feeds smooth progress into a pinned ScrollTrigger that narrows the center panel from full width to 50% while pulling side, top, and bottom panels inward with counter-parallax offsets.",
  ],

  peerDependencies: { gsap: "^3.12.5", lenis: "^1.1.13" },
  dependencyNotes: {
    gsap: "Runs the intro shutter timeline and pinned ScrollTrigger panel compression.",
    lenis: "Smooths vertical wheel and touch scrolling across the pinned section.",
  },
  files: ["index.tsx", "use-polyptych-scroll.ts", "config.ts", "styles.module.css"],

  added: "2026-09-26",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine imports." },
    {
      date: "2026-11-29",
      note: "Extract scroll hook, container units, reduced motion, and lenis peer dep.",
    },
  ],

  controls: [],
};
