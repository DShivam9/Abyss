export const meta = {
  name: "LogoFolio",
  subtitle: "Interactive 3D Mark Fan",
  description:
    "Seven marks unfurl into a curved fan, toss with spring momentum, and lift into focus with 3D spin and matte shader cards.",
  type: "section" as const,
  sizing: "any" as const,
  peerDependencies: { "framer-motion": "^11.5.4" },
  files: [
    "index.tsx",
    "config.ts",
    "use-logo-folio.ts",
    "ShowcaseCard.tsx",
    "PlateShaderCanvas.tsx",
    "styles.module.css",
  ],
  added: "2025-06-15",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine imports." },
    {
      date: "2026-11-30",
      note: "Added visibilitychange pause for idle motion and shader canvas, context-loss recovery, guarded WebGL cleanup, and container-relative sizing.",
    },
  ],
  id: "86",
  label: "Logo Folio",
  filename: "components/logo-folio/hero.webp",
  desc: "Seven marks unfurl into a curved fan, toss with spring momentum, and lift into focus with 3D spin and matte shader cards.",
  slug: "logo-folio",
  isNew: true,
  category: "interaction",
  subtype: "galleries",
  bgColor: "#000000",
  tags: ["Framer Motion", "Drag", "Spring", "Showcase"],
  previewType: "gallery",
  overview:
    "An overlapping row of floating marks that drop in with soft buoyancy, toss with pointer momentum, and step into center focus while neighbors step back and blur. Drag any focused mark sideways to spin it in place.",
  techStack: ["React", "TypeScript", "Framer Motion", "CSS Modules"],
  useCases: [
    "Product studios presenting interactive brand marks or visual studies.",
    "Portfolio showcases pairing tactile pointer physics with a clean detail drawer.",
    "Interactive emblem galleries with weighted 360-degree spin inspection.",
  ],
  engineeringNotes: [
    "Isolated transform layers prevent entrance, focus, drag, hover, spin, and idle motion from colliding.",
    "2x supersampled SVG rendering keeps focused marks sharp at 1.85x zoom without GPU upscaling blur.",
  ],
  controls: [],
};
