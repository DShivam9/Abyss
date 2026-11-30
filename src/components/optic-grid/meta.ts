export const meta = {
  name: "OpticGrid",
  description:
    "Photographic lattice with in-flight optical processing, dynamic glass scale gauges, and seamless GSAP Flip morphing.",
  type: "effect" as const,
  sizing: "any" as const,
  peerDependencies: { gsap: "^3.12.5" },
  files: ["index.tsx", "use-optic-grid.ts", "types.ts", "constants.ts", "styles.module.css"],
  added: "2025-06-15",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine imports." },
    {
      date: "2026-11-29",
      note: "Extracted GSAP Flip hook with gsap.context cleanup, added reduced-motion support, scoped dropdown click listener, and removed broken font-face and meta re-export.",
    },
  ],
  id: "81",
  label: "Optic Grid",
  filename: "components/optic-grid/image-07.webp",
  desc: "Photographic lattice with in-flight optical processing, dynamic glass scale gauges, and seamless GSAP Flip morphing.",
  slug: "optic-grid",
  category: "interaction",
  subtype: "galleries",
  tags: ["FLIP Layout", "Optical Filters", "Scale Stepper", "Photo Matrix", "Liquid Silk"],
  previewType: "gallery",
  overview:
    "A 30-piece photographic matrix that morphs smoothly between six distinct grid topologies (Contact, Cadence, Editorial, Panorama, Drift, Keystone). In-flight optical filters apply real-time chromatic, halide, or bloom distortions mid-flight, while a tactile glass gauge controls overall scale.",
  techStack: ["React", "GSAP", "Flip"],
  useCases: [
    "Digital asset managers & media libraries: Seamlessly morphing between dense contact sheets, panoramic views, and inspection grids with fluid FLIP transitions.",
    "Project archives & creative portfolios: Letting visitors toggle between broad mosaic overviews and focused editorial layouts without jarring page reloads.",
    "Interactive photo & texture catalogs: Providing in-flight optical filter presets and scale stepping for dense visual asset exploration.",
  ],
  engineeringNotes: [
    "Uses GSAP Flip with a custom liquidSilk cubic-bezier curve ('0.68, 0, 0.25, 1') for hydraulic deceleration.",
    "Optical filters interpolate in-flight from neutral CSS filter definitions to eliminate missing-property glitches.",
    "Alternating images travel along parabolic Z-depth trajectories (+6px foreground, -6px background) during re-layout.",
    "Static will-change hints removed; compositor layers promoted dynamically only during active transitions.",
  ],
  controls: [],
};
