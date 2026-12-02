export type DocPageId =
  | "introduction"
  | "quick-start"
  | "installation"
  | "ai-agents"
  | "customization"
  | "motion"
  | "stack"
  | "usage";

export interface DocPageDef {
  id: DocPageId;
  group: string;
  title: string;
  subtitle: string;
  toc: { id: string; label: string }[];
}

export const DOC_PAGES: DocPageDef[] = [
  {
    id: "introduction",
    group: "Get Started",
    title: "Introduction",
    subtitle:
      "What Abyss is, how components are structured, and how people and coding agents use them.",
    toc: [
      { id: "overview", label: "Overview" },
      { id: "code-ownership", label: "Code Ownership" },
      { id: "ai-agents", label: "AI Agents" },
      { id: "license", label: "License" },
    ],
  },
  {
    id: "quick-start",
    group: "Get Started",
    title: "Quick Start",
    subtitle: "Add your first Abyss component and render it in under a minute.",
    toc: [
      { id: "pick-a-component", label: "Pick a component" },
      { id: "add-to-project", label: "Add it to your project" },
      { id: "use-on-page", label: "Use it on a page" },
    ],
  },
  {
    id: "installation",
    group: "Get Started",
    title: "Installation",
    subtitle:
      "Add components individually via CLI or copy them straight from any component's Code tab.",
    toc: [
      { id: "how-it-works", label: "How installation works" },
      { id: "cli", label: "CLI" },
      { id: "manual", label: "Manual" },
      { id: "framework-support", label: "Framework support" },
    ],
  },
  {
    id: "ai-agents",
    group: "Get Started",
    title: "AI Agents",
    subtitle: "Let your coding agent fetch, install, and customize Abyss components directly.",
    toc: [
      { id: "how-agents-access", label: "How agents access Abyss" },
      { id: "why-effortless", label: "Why it feels effortless" },
      { id: "whats-available", label: "What's available now" },
    ],
  },
  {
    id: "customization",
    group: "Architecture",
    title: "Customization",
    subtitle:
      "Every component lives in your codebase, so you can tune props, swap media, and edit styles directly.",
    toc: [
      { id: "props", label: "Props" },
      { id: "media-and-content", label: "Media & content" },
      { id: "styles", label: "Styles" },
      { id: "going-deeper", label: "Going deeper" },
    ],
  },
  {
    id: "motion",
    group: "Architecture",
    title: "Motion & Performance",
    subtitle:
      "How Abyss keeps animations consistent across refresh rates and quiet when off-screen.",
    toc: [
      { id: "adaptive-frame-rate", label: "Adaptive frame rate" },
      { id: "off-screen-sleep", label: "Off-screen sleep" },
      { id: "reduced-motion", label: "Reduced motion" },
    ],
  },
  {
    id: "stack",
    group: "Architecture",
    title: "Stack & Styling",
    subtitle:
      "Six focused technologies power the library. Install only what your chosen component needs.",
    toc: [
      { id: "tech-stack", label: "Technology stack" },
      { id: "css-modules", label: "Scoped styling" },
    ],
  },
  {
    id: "usage",
    group: "Project",
    title: "Contributing",
    subtitle:
      "How components are organized, the standards every piece follows, and how contributing will work.",
    toc: [
      { id: "how-components-are-organized", label: "How components are organized" },
      { id: "standards", label: "Standards" },
      { id: "contributing", label: "Contributing" },
    ],
  },
];

export const DOC_NAV_GROUPS = [
  {
    label: "Get Started",
    ids: ["introduction", "quick-start", "installation", "ai-agents"] as DocPageId[],
  },
  { label: "Architecture", ids: ["customization", "motion", "stack"] as DocPageId[] },
  { label: "Project", ids: ["usage"] as DocPageId[] },
] as const;

export interface DisciplineDef {
  key: string;
  label: string;
  blurb: string;
  approach: string;
}

export const DISCIPLINES: DisciplineDef[] = [
  {
    key: "3d",
    label: "3D",
    blurb: "Spatial scenes, obsidian chambers, and perspective rigs that respond to pointer and scroll.",
    approach: "Built with Three.js and custom shaders only when flat DOM cannot hold the depth.",
  },
  {
    key: "gallery",
    label: "Gallery",
    blurb: "Editorial image reels, diagonal conveyors, and architectural media walls with tactile weight.",
    approach: "Images lead the layout directly, with zero template card chrome around them.",
  },
  {
    key: "interaction",
    label: "Interaction",
    blurb: "Physics toggles, spring-tossed fans, and cursor instruments with real mechanical feedback.",
    approach: "Every pointer state is designed: rest, hover, drag, release, and keyboard focus.",
  },
  {
    key: "scroll",
    label: "Scroll",
    blurb: "Scroll-linked erosion, parallax bleeds, and pinned choreography tied to wheel momentum.",
    approach: "Driven by scrubbed timelines and delta-time smoothing rather than sudden scroll triggers.",
  },
  {
    key: "text",
    label: "Text",
    blurb: "Kinetic typography, ripple scrambles, and typographic masks where letters act as interactive material.",
    approach: "Accessible DOM text first, layered with split-character or SVG mask motion.",
  },
];

export interface StackLayerDef {
  id: "react" | "gsap" | "threejs" | "webgl" | "html-css" | "framer-motion";
  label: string;
  role: string;
  icon: string;
  iconLight?: string;
}

export const STACK_LAYERS: StackLayerDef[] = [
  {
    id: "react",
    label: "React",
    role: "Component structure, isolated hooks, and ref-driven updates.",
    icon: "/icons/tech/react.svg",
  },
  {
    id: "gsap",
    label: "GSAP",
    role: "Timelines, ScrollTrigger scrubbing, and split-text motion.",
    icon: "/icons/tech/gsap.svg",
  },
  {
    id: "threejs",
    label: "Three.js",
    role: "3D scenes, camera rigs, and interactive spatial galleries.",
    icon: "/icons/tech/threejs.svg",
    iconLight: "/icons/tech/threejs-black.svg",
  },
  {
    id: "webgl",
    label: "WebGL",
    role: "Custom GLSL shaders for distortion, masks, and surface grain.",
    icon: "/icons/tech/webgl.svg",
    iconLight: "/icons/tech/webgl-black.svg",
  },
  {
    id: "html-css",
    label: "HTML / CSS",
    role: "Scoped CSS Modules, GPU transforms, and SVG filters.",
    icon: "/icons/tech/html5.svg",
  },
  {
    id: "framer-motion",
    label: "Framer Motion",
    role: "Interruptible springs, drag momentum, and layout transitions.",
    icon: "/icons/tech/framer-motion.svg",
  },
];
