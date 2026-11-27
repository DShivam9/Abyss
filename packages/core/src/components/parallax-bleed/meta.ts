export const meta = {
  // Standardized registry metadata (Section 4.1)
  name: "ParallaxBleed",
  slug: "parallax-bleed",
  description:
    "Four full-bleed image sections stacked with internal parallax displacement, inertial scroll momentum, and edge blur vignettes.",
  type: "effect" as const,
  sizing: "any" as const,
  peerDependencies: {
    gsap: "^3.12.5",
  },
  files: [
    "index.tsx",
    "types.ts",
    "constants.ts",
    "use-parallax-bleed.ts",
    "blur-overlay.tsx",
    "styles.module.css",
  ],
  added: "2025-06-15",
  updates: [
    {
      date: "2026-11-27",
      note: "Made standalone with wake/sleep loop, visibilitychange pause, reduced-motion handling, and tightened dt clamp.",
    },
  ],
  tags: ["GSAP", "ScrollTrigger", "Parallax", "Full Bleed", "Cinematic", "Physics"],

  // Existing site fields kept until Phase 2 deletes component-details.ts
  id: "60",
  label: "Parallax Bleed",
  filename: "components/parallax-bleed/hero.webp",
  desc: "4 full-bleed image sections stacked sequentially with deep internal parallax bounds, virtual camera momentum, and weighted layer micro-latency.",
  category: "scroll",
  subtype: "full-bleed",
  previewType: "scroll" as const,
  overview:
    "Sequential full-bleed editorial sections that glide with internal parallax displacement, weighted layer inertia, and progressive depth-of-field edge vignettes.",
  techStack: ["React", "GSAP", "Tailwind CSS"],
  useCases: [
    "Immersive narrative storytelling sections for agency portfolios and design studio showcases.",
    "High-impact editorial features introducing flagship hardware or physical design collections.",
    "Chapter-based product manifestos and campaign journeys structured across full-bleed viewports.",
  ],
  engineeringNotes: [
    "Decouples scroll input from visual transforms using an inertial momentum accumulator loop.",
    "Executes sub-pixel parallax translation directly on isolated GPU compositing layers.",
    "Calculates dynamic optical edge falloff using configurable progressive backdrop filters.",
  ],
  controls: [
    {
      type: "slider" as const,
      key: "parallaxIntensity",
      label: "Internal Parallax",
      default: 100,
      min: 10,
      max: 150,
      step: 5,
      unit: "%",
      description:
        "Controls the maximum percentage of internal image shift relative to scroll movement.",
    },
    {
      type: "slider" as const,
      key: "blurDepth",
      label: "Progressive Blur",
      default: 280,
      min: 120,
      max: 400,
      step: 20,
      unit: "px",
      description:
        "Adjusts the pixel spread of the progressive optical edge blur between sections.",
    },
    {
      type: "slider" as const,
      key: "imageBrightness",
      label: "Image Brightness",
      default: 90,
      min: 50,
      max: 120,
      step: 5,
      unit: "%",
      description:
        "Sets the baseline image brightness to balance visual contrast against white typography.",
    },
    {
      type: "select" as const,
      key: "blurVariant",
      label: "Edge Falloff",
      default: "pure",
      description:
        "Switches the edge transition filter between pure blur, refractive glass, liquid caustic, CRT scanlines, and thermal haze.",
      options: [
        { label: "Pure Blur", value: "pure" },
        { label: "Refractive Glass", value: "refractive" },
        { label: "Liquid Caustic", value: "liquid" },
        { label: "Line Glass (CRT)", value: "crt" },
        { label: "Thermal Haze", value: "thermal" },
      ],
    },
  ],
};
