import { ComponentDetail } from "../../types/meta";

export const meta: ComponentDetail = {
  id: "39",
  label: "Counter Reel",
  filename: "components/parallax-column/hero.webp",
  desc: "Two opposing image columns glide at split speeds with paper-roll edges, cursor repulsion, and full-height click inspection.",
  slug: "parallax-column",
  category: "scroll",
  subtype: "transition",
  tags: ["Split Scroll", "Dual Runway", "Window Parallax", "Infinite Loop"],
  previewType: "scroll",
  overview: "Two opposing columns glide in reverse at different speeds on pure black. Prints roll into depth at the top and bottom edges, push away from the cursor, and expand to a half-screen spread when clicked.",
  techStack: ["React", "TypeScript", "CSS Modules"],
  useCases: [
    "Editorial portfolios showcasing poster series across two counter-scrolling columns.",
    "Visual archives where visitors browse rapidly and open any print into a full-height view.",
    "Case studies pairing contrasting visual studies in motion."
  ],
  engineeringNotes: [
    "All card motion runs through GPU-composited transforms and cached layout metrics with zero DOM reads inside the animation loop.",
    "Swept-segment pointer collision pushes columns and cards away from fast mouse flicks without tunneling or following.",
    "Clicking a print pauses the runway loop completely, fades surrounding cards out sequentially, glides the print across at exact pixel scale, and expands it via clip-path."
  ],
  controls: [
    {
      type: "slider",
      key: "columnGap",
      label: "Column Gap",
      default: 16,
      min: 8,
      max: 40,
      step: 2,
      unit: "px",
      description: "Horizontal space between the two columns."
    },
    {
      type: "slider",
      key: "imageGap",
      label: "Row Gap",
      default: 20,
      min: 12,
      max: 40,
      step: 2,
      unit: "px",
      description: "Vertical space between prints."
    },
    {
      type: "slider",
      key: "parallaxIntensity",
      label: "Parallax",
      default: 1,
      min: 0,
      max: 1.6,
      step: 0.1,
      unit: "x",
      description: "Strength of inner image parallax."
    },
    {
      type: "slider",
      key: "rollIntensity",
      label: "Edge Roll",
      default: 1,
      min: 0,
      max: 1.5,
      step: 0.1,
      unit: "x",
      description: "Depth of the top and bottom paper-roll curl."
    }
  ]
};
