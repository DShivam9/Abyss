// AUTO-GENERATED. Do not edit. Run `node scripts/generate-source-map.mjs` to regenerate.
import type { ComponentDetail } from "./types";

import { meta as logoFolio } from "@/components/logo-folio/meta";
import { meta as gooeyLoop } from "@/components/gooey-loop/meta";
import { meta as paperCurve } from "@/components/paper-curve/meta";
import { meta as polyptychFormation } from "@/components/polyptych-formation/meta";
import { meta as opticGrid } from "@/components/optic-grid/meta";
import { meta as cycloramaMatrix } from "@/components/cyclorama-matrix/meta";
import { meta as cinemaAisle } from "@/components/cinema-aisle/meta";
import { meta as mosaicLoader } from "@/components/mosaic-loader/meta";
import { meta as themeToggleRedesign } from "@/components/theme-toggle-redesign/meta";
import { meta as cascadeGallery } from "@/components/cascade-gallery/meta";
import { meta as gimbalStream } from "@/components/gimbal-stream/meta";
import { meta as hoverMediaStream } from "@/components/hover-media-stream/meta";
import { meta as tracklistGallery } from "@/components/tracklist-gallery/meta";
import { meta as abyssCursorFall } from "@/components/abyss-cursor-fall/meta";
import { meta as rippleScramble } from "@/components/ripple-scramble/meta";
import { meta as _3dShatterSphere } from "@/components/3d-shatter-sphere/meta";
import { meta as gravityCursor } from "@/components/gravity-cursor/meta";
import { meta as parallaxBleed } from "@/components/parallax-bleed/meta";
import { meta as dualWave } from "@/components/dual-wave/meta";
import { meta as erosionMap } from "@/components/erosion-map/meta";
import { meta as counterReel } from "@/components/counter-reel/meta";
import { meta as accordionWall } from "@/components/accordion-wall/meta";

const ORDERED_DETAILS = [
  { videoSrc: "/components/logo-folio/preview.mp4", ...logoFolio },
  gooeyLoop,
  paperCurve,
  {
    posterSrc: "/components/polyptych-formation/preview-poster.webp",
    videoSrc: "/components/polyptych-formation/preview.mp4",
    ...polyptychFormation,
  },
  opticGrid,
  {
    posterSrc: "/components/cyclorama-matrix/preview-poster.webp",
    videoSrc: "/components/cyclorama-matrix/preview.mp4",
    ...cycloramaMatrix,
  },
  cinemaAisle,
  mosaicLoader,
  {
    posterSrc: "/components/theme-toggle-redesign/preview-poster.webp",
    videoSrc: "/components/theme-toggle-redesign/preview.mp4",
    ...themeToggleRedesign,
  },
  cascadeGallery,
  {
    posterSrc: "/components/gimbal-stream/preview-poster.webp",
    videoSrc: "/components/gimbal-stream/preview.mp4",
    ...gimbalStream,
  },
  hoverMediaStream,
  tracklistGallery,
  abyssCursorFall,
  rippleScramble,
  _3dShatterSphere,
  gravityCursor,
  parallaxBleed,
  dualWave,
  erosionMap,
  counterReel,
  accordionWall,
] as ComponentDetail[];

export const COMPONENT_DETAILS: Record<string, ComponentDetail> = Object.fromEntries(
  ORDERED_DETAILS.map((detail) => [detail.slug, detail]),
);
