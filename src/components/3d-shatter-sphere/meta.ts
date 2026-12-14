import type { ComponentMeta } from "@/types/meta";

export const meta: ComponentMeta = {
  id: "62",
  slug: "3d-shatter-sphere",
  name: "ShatterSphere",
  label: "Orbital Atlas",
  subtitle: "Asymmetric 3D photo globe with depth-faded armillary outlines and orbital select",
  intro:
    "Pairs a full unclipped 3D photo globe supported by razor-thin interior latitude and meridian outlines with an asymmetric editorial hero rail. Rotates smoothly along a tilted axis and responds to gimbal-lock-free trackball drag.",

  category: "3d",
  interactions: ["drag"],
  type: "section",
  sizing: "contained",
  touch: "Drag in any direction to spin the 3D photo globe smoothly.",
  tags: ["Three.js", "WebGL", "3D", "Sphere", "Gallery"],
  previewType: "gallery",
  filename: "components/3d-shatter-sphere/hero.webp",

  goodFor: [
    "Agency and studio hero sections pairing editorial copy with a 3D archive",
    "Photography portfolios showcasing a large body of work in one interactive globe",
    "Editorial landing pages needing a clean asymmetric 3D centerpiece",
  ],
  notFor: [
    "Catalogs where visitors need to read text labels on every individual tile",
    "Pages already running several concurrent WebGL scenes",
  ],

  goodToKnow: [
    "Customize the left editorial title with the headline prop, or pass an empty string to render the globe alone.",
    "Images render in untouched SRGB without color filters, frames, or borders.",
    "Drag in any direction for smooth quaternion trackball inertia with zero gimbal lock.",
  ],

  performance: {
    phoneLoad: "medium",
    pausesOffscreen: true,
  },
  accessibility: {
    reducedMotion: "Stops automatic tilted-axis rotation while keeping direct drag responsive.",
    keyboard: "Decorative 3D hero canvas; pair with semantic navigation links on the page.",
    screenReader: "Includes semantic heading on the editorial rail.",
  },

  howItWorks: [
    "Shared per-band spherical patch geometries distribute 72 curved photographs across seven latitude bands with uniform margins, supported by a single-draw-call LineSegments armillary wireframe.",
    "World-space quaternion slerp drives both the tilted-axis idle spin and damped trackball drag inside a dormant requestAnimationFrame loop.",
  ],

  peerDependencies: { three: "^0.168.0" },
  dependencyNotes: {
    three: "Renders the 3D spherical photo shell, inner armillary outlines, and trackball orbit.",
  },
  files: ["index.tsx", "use-shatter-sphere.ts", "config.ts", "scene.ts", "styles.module.css"],

  added: "2026-07-29",
  updates: [
    { date: "2026-11-27", note: "Made standalone by removing shared engine and hook imports." },
    {
      date: "2026-11-29",
      note: "Extract webgl hook, visibilitychange pause, ResizeObserver, fix mesh leak, loseContext.",
    },
    {
      date: "2026-12-14",
      note: "Reworked into an asymmetric editorial hero with full unclipped 76-tile sphere, inner armillary outlines, and tilted quaternion trackball drag.",
    },
  ],

  controls: [
    {
      type: "select",
      key: "variant",
      label: "Variant",
      default: "atlas",
      options: [
        { label: "Photo Atlas", value: "atlas" },
        { label: "Emoji Earth", value: "emoji" },
      ],
    },
    {
      type: "slider",
      key: "domeRadius",
      label: "Globe Size",
      default: 520,
      min: 380,
      max: 640,
      step: 10,
      unit: "px",
    },
    {
      type: "slider",
      key: "autoRotateSpeed",
      label: "Orbit Speed",
      default: 0.05,
      min: 0,
      max: 0.25,
      step: 0.01,
    },
    {
      type: "slider",
      key: "dragSensitivity",
      label: "Drag Weight",
      default: 1,
      min: 0.4,
      max: 1.6,
      step: 0.1,
    },
    {
      type: "slider",
      key: "outlineOpacity",
      label: "Armillary Lines",
      default: 0.55,
      min: 0,
      max: 1,
      step: 0.05,
      dependsOn: { key: "variant", value: "atlas" },
    },
    {
      type: "slider",
      key: "emojiScale",
      label: "Emoji Size",
      default: 1,
      min: 0.6,
      max: 1.5,
      step: 0.05,
      dependsOn: { key: "variant", value: "emoji" },
    },
  ],
};
