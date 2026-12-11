import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "62",
  slug: "3d-shatter-sphere",
  name: "ShatterSphere",
  label: "3d Shatter Sphere",
  subtitle: "Draggable 3D photo sphere that shatters on click",
  intro:
    "Arranges image tiles around a 3D sphere or cube shell. Drag to spin the structure with smooth momentum, hover to nudge nearby tiles, and click to blast the panels outward before they reassemble.",

  category: "3d",
  interactions: ["drag", "cursor"],
  type: "section",
  sizing: "contained",
  touch:
    "Touch and drag across the sphere to shatter and scatter shards; works on phones and tablets.",
  tags: ["Three.js", "WebGL", "3D", "Sphere", "Gallery"],
  previewType: "gallery",
  filename: "components/3d-shatter-sphere/hero.webp",

  goodFor: [
    "Agency hero sections showcasing a globe of client work",
    "Product pages needing an interactive 360-degree exploded view",
    "Creative studio galleries with tactile drag-and-shatter play",
  ],
  notFor: [
    "Catalogs where visitors need to read text labels on every tile",
    "Low-power pages that already run multiple WebGL canvases",
  ],

  goodToKnow: [
    'Switch shell geometry with shapeMode="sphere", "cuboid", or "cuboid-grid".',
    "Set showCenterText={false} to hide the default centered overlay headline.",
    "Short clicks trigger shatter and reassemble, while dragging rotates the 3D shell smoothly.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Stops automatic idle spinning and softens radial shatter displacement.",
    keyboard: "Decorative pointer canvas; no keyboard controls required.",
    screenReader: "Decorative 3D canvas; add an accessible heading or summary beside the stage.",
  },

  howItWorks: [
    "Three.js distributes image planes across a Fibonacci spiral sphere or cube grid.",
    "Pointer drag updates rotational velocity with friction damping, proximity checks push hovered tiles gently outward, and a click applies radial explosion velocities along each tile's surface normal before spring math pulls them back.",
  ],

  peerDependencies: { three: "^0.168.0" },
  dependencyNotes: {
    three: "Renders the 3D WebGL tile shell, perspective camera, and shatter physics.",
  },
  files: ["index.tsx", "use-shatter-sphere.ts", "config.ts", "scene.ts", "styles.module.css"],

  added: "2026-07-29",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-29",
      note: "Extract webgl hook, visibilitychange pause, ResizeObserver, fix mesh leak, loseContext.",
    },
  ],

  controls: [
    {
      type: "select",
      key: "shapeMode",
      label: "3d Geometry Shape",
      default: "sphere",
      options: [
        { label: "3D Sphere Shell", value: "sphere" },
        { label: "3D Cube Monolith (6 Faces)", value: "cuboid" },
        { label: "3D Cuboid Grid (24 Panels)", value: "cuboid-grid" },
      ],
    },
    {
      type: "slider",
      key: "sphereRadius",
      label: "3D Structure Radius",
      default: 420,
      min: 200,
      max: 650,
      step: 10,
      unit: "px",
    },
    {
      type: "slider",
      key: "shatterForce",
      label: "Explosion Shatter Force",
      default: 1.8,
      min: 0.5,
      max: 3.5,
      step: 0.1,
    },
    {
      type: "slider",
      key: "cardScale",
      label: "Tile Card Scale",
      default: 1.05,
      min: 0.5,
      max: 2.0,
      step: 0.05,
    },
    {
      type: "slider",
      key: "itemCount",
      label: "3D Card Sphere Count",
      default: 42,
      min: 20,
      max: 60,
      step: 2,
      dependsOn: { key: "shapeMode", value: "sphere" },
    },
    {
      type: "slider",
      key: "autoRotateSpeed",
      label: "Idle Spin Momentum",
      default: 0.18,
      min: 0,
      max: 2.5,
      step: 0.02,
    },
  ],
};
