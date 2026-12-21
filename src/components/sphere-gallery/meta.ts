import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "62",
  slug: "sphere-gallery",
  name: "SphereGallery",
  label: "Sphere Gallery",
  subtitle: "3D interior photo sphere",
  intro:
    "An interactive dark 3D sphere of curved photos that visitors drag to orbit and explore from the inside. Hover cards to highlight them, click any photo to bring it forward in full focus, and step through neighbors with the arrows.",

  category: "3d",
  interactions: ["drag", "click", "hover"],
  type: "section",
  sizing: "contained",
  touch: "Drag to spin the sphere. Tap any photo to open it, or tap outside to close.",
  tags: ["Three.js", "WebGL", "Shader", "3D", "Sphere", "Gallery"],
  previewType: "gallery",
  bgColor: "#060608",
  filename: "components/sphere-gallery/image-12.webp",

  goodFor: [
    "Portfolio or studio heroes showcasing 12 to 24 visual works",
    "Photography archives where every image keeps its original shape",
    "Full-height gallery sections with interactive drag and focus",
  ],
  notFor: [
    "Text-heavy catalogs, product cards, or comparison tables",
    "Pages already running several WebGL canvases at once",
  ],

  goodToKnow: [
    "Give the parent container an explicit height such as 100vh.",
    "Photos render in their native aspect ratio without cropping.",
    "Pauses rendering automatically when scrolled off screen or on hidden tabs.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Skips entry motion and opens photos immediately.",
    keyboard: "Arrow keys step through photos; Escape closes.",
    screenReader: "Announces the title and labels arrow buttons.",
  },

  howItWorks: [
    "Places 72 curved cards around a Three.js sphere and fits each image to its natural aspect ratio inside the shader.",
    "Renders the sphere through a spiral edge-blur pass that pulls inward on click while the selected plate unbends flat.",
  ],

  peerDependencies: { three: "^0.168.0" },
  dependencyNotes: {
    three: "Renders the 3D photo sphere and edge lens effect.",
  },
  files: ["index.tsx", "use-sphere-gallery.ts", "config.ts", "scene.ts", "styles.module.css"],

  added: "2026-07-29",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-29",
      note: "Paused off-screen rendering, added smooth resize handling, and cleaned up GPU memory.",
    },
    {
      date: "2026-12-21",
      note: "Renamed to Sphere Gallery with native-aspect cards, spiral edge optics, in-sphere focus, and four live sliders.",
    },
  ],

  controls: [
    {
      type: "slider",
      key: "lensBlur",
      label: "Edge Optics",
      default: 0.85,
      min: 0,
      max: 1.25,
      step: 0.05,
    },
    {
      type: "slider",
      key: "dragSensitivity",
      label: "Drag Weight",
      default: 1,
      min: 0.4,
      max: 1.8,
      step: 0.1,
    },
    {
      type: "slider",
      key: "parallaxStrength",
      label: "Pointer Parallax",
      default: 1,
      min: 0,
      max: 1.8,
      step: 0.1,
    },
    {
      type: "slider",
      key: "autoRotateSpeed",
      label: "Idle Drift",
      default: 0.016,
      min: 0,
      max: 0.08,
      step: 0.004,
    },
  ],
};
