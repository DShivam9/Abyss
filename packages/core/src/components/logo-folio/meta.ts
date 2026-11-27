import { ComponentDetail } from "../../types/meta";

export const meta: ComponentDetail = {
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
