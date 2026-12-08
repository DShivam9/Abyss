import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "74",
  slug: "hover-media-stream",
  name: "HoverMediaStream",
  label: "Hover Media Stream",
  subtitle: "Typography list that reveals video clips on hover",
  intro:
    "A bold editorial list where hovering any title opens a video or image frame, expands a striped baseline underneath, and tints the background with the clip's colors.",

  category: "text",
  interactions: ["hover"],
  type: "section",
  sizing: "contained",
  touch: "Tap any headline row on touch screens to reveal its floating media preview.",
  tags: ["Typography", "Hover", "Video", "GSAP", "Audio"],
  previewType: "text",
  filename: "components/hover-media-stream/hero.webp",

  goodFor: [
    "Agency index pages previewing short film or case study clips on hover",
    "Portfolio project lists pairing large titles with live video reels",
    "Production studio rosters showing motion teasers without leaving the page",
  ],
  notFor: [
    "Touch-only mobile pages where hover gestures are not available",
    "Long lists with dozens of heavy unoptimized video files",
  ],

  goodToKnow: [
    "Set enableAudio={false} to mute the short Web Audio click on row hover.",
    "Browser audio unlocks after the visitor's first click or keypress on the page.",
    "Give the container an explicit height so the blurred ambient backdrop stays neatly framed.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion:
      "Reveals hovered media and text colors directly without clip-path or line animations.",
    keyboard: "Headline links stay Tab-focusable; hover previews are decorative.",
    screenReader: "Headlines render as standard accessible text rows.",
  },

  howItWorks: [
    "Each row wires mouseenter and mouseleave listeners inside a single GSAP context.",
    "Hovering unrolls the media box via CSS clip-path, animates a multi-strand baseline under the text, crossfades a blurred ambient video layer behind the list, and triggers a subtle Web Audio tick.",
  ],

  peerDependencies: { gsap: "^3.12.5" },
  dependencyNotes: {
    gsap: "Animates clip-path media reveals, baseline strands, and ambient backdrop fades.",
  },
  files: ["index.tsx", "use-hover-media-stream.ts", "config.ts", "audio.ts", "styles.module.css"],

  added: "2026-08-20",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-29",
      note: "Responsive scaling, scoped input, lifecycle gating, and laptop spacing fixes.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "backdropBlur",
      label: "Backdrop Blur",
      default: 80,
      min: 20,
      max: 150,
      step: 5,
      unit: "px",
    },
    {
      type: "slider",
      key: "ambientBrightness",
      label: "Ambient Brightness",
      default: 0.4,
      min: 0.05,
      max: 0.8,
      step: 0.01,
    },
    {
      type: "slider",
      key: "lineDuration",
      label: "Line Speed",
      default: 1.25,
      min: 0.4,
      max: 2.5,
      step: 0.05,
      unit: "s",
    },
    {
      type: "slider",
      key: "fontSize",
      label: "Font Size",
      default: 62,
      min: 28,
      max: 96,
      step: 2,
      unit: "px",
    },
  ],
};
