import { ComponentDetail } from "./types";

import { meta as logoFolio } from "@/components/logo-folio/meta";
import { meta as scrollAnimation1 } from "@/components/scroll-animation-1/meta";
import { meta as gooeyLoop } from "@/components/gooey-loop/meta";
import { meta as paperCurve } from "@/components/paper-curve/meta";
import { meta as polyptychFormation } from "@/components/polyptych-formation/meta";
import { meta as opticGrid } from "@/components/optic-grid/meta";
import { meta as cycloramaMatrix } from "@/components/cyclorama-matrix/meta";
import { meta as cinemaAisle } from "@/components/cinema-aisle/meta";
import { meta as mosaicLoader } from "@/components/mosaic-loader/meta";
import { meta as cascadeGallery } from "@/components/cascade-gallery/meta";
import { meta as themeToggleRedesign } from "@/components/theme-toggle-redesign/meta";
import { meta as gimbalStream } from "@/components/gimbal-stream/meta";
import { meta as abyssCursorFall } from "@/components/abyss-cursor-fall/meta";
import { meta as hoverMediaStream } from "@/components/hover-media-stream/meta";
import { meta as tracklistGallery } from "@/components/tracklist-gallery/meta";
import { meta as parallaxColumn } from "@/components/parallax-column/meta";
import { meta as _3dShatterSphere } from "@/components/3d-shatter-sphere/meta";
import { meta as rippleScramble } from "@/components/ripple-scramble/meta";
import { meta as dualWave } from "@/components/dual-wave/meta";
import { meta as accordionWall } from "@/components/accordion-wall/meta";
import { meta as erosionMap } from "@/components/erosion-map/meta";
import { meta as parallaxBleed } from "@/components/parallax-bleed/meta";
import { meta as gravityCursor } from "@/components/gravity-cursor/meta";

// Ordered by release date descending (newest at top)
const ORDERED_DETAILS = [
  logoFolio,
  scrollAnimation1,
  gooeyLoop,
  paperCurve,
  polyptychFormation,
  opticGrid,
  cycloramaMatrix,
  cinemaAisle,
  mosaicLoader,
  cascadeGallery,
  themeToggleRedesign,
  gimbalStream,
  abyssCursorFall,
  hoverMediaStream,
  tracklistGallery,
  parallaxColumn,
  _3dShatterSphere,
  rippleScramble,
  dualWave,
  accordionWall,
  erosionMap,
  parallaxBleed,
  gravityCursor,
] as ComponentDetail[];

export const COMPONENT_DETAILS: Record<string, ComponentDetail> = Object.fromEntries(
  ORDERED_DETAILS.map((detail) => [detail.slug, detail]),
);
