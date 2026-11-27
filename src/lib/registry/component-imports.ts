import dynamic from "next/dynamic";
import React from "react";
import type { AbyssComponentProps } from "@/lib/engine/types";

// Dynamic imports mapping slug to component inside packages/core
export const COMPONENT_IMPORTS: Record<string, React.ComponentType<AbyssComponentProps>> = {
  "accordion-wall": dynamic(
    () => import("@/components/accordion-wall"),
    { ssr: false },
  ),
  "parallax-column": dynamic(
    () => import("@/components/parallax-column"),
    { ssr: false },
  ),
  "erosion-map": dynamic(() => import("@/components/erosion-map"), {
    ssr: false,
  }),
  "dual-wave": dynamic(() => import("@/components/dual-wave"), {
    ssr: false,
  }),
  "parallax-bleed": dynamic(
    () => import("@/components/parallax-bleed"),
    { ssr: false },
  ),
  "gravity-cursor": dynamic(
    () => import("@/components/gravity-cursor"),
    { ssr: false },
  ),
  "3d-shatter-sphere": dynamic(
    () => import("@/components/3d-shatter-sphere"),
    { ssr: false },
  ),
  "ripple-scramble": dynamic(
    () => import("@/components/ripple-scramble"),
    { ssr: false },
  ),
  "abyss-cursor-fall": dynamic(
    () => import("@/components/abyss-cursor-fall"),
    { ssr: false },
  ),
  "tracklist-gallery": dynamic(
    () => import("@/components/tracklist-gallery"),
    { ssr: false },
  ),
  "hover-media-stream": dynamic(
    () => import("@/components/hover-media-stream"),
    { ssr: false },
  ),
  "gimbal-stream": dynamic(
    () => import("@/components/gimbal-stream"),
    { ssr: false },
  ),
  "cascade-gallery": dynamic(
    () => import("@/components/cascade-gallery"),
    { ssr: false },
  ),
  "theme-toggle-redesign": dynamic(
    () => import("@/components/theme-toggle-redesign"),
    { ssr: false },
  ),
  "mosaic-loader": dynamic(
    () => import("@/components/mosaic-loader"),
    { ssr: false },
  ),
  "cinema-aisle": dynamic(
    () => import("@/components/cinema-aisle"),
    { ssr: false },
  ),
  "cyclorama-matrix": dynamic(
    () => import("@/components/cyclorama-matrix"),
    { ssr: false },
  ),
  "optic-grid": dynamic(() => import("@/components/optic-grid"), {
    ssr: false,
  }),
  "polyptych-formation": dynamic(
    () => import("@/components/polyptych-formation"),
    { ssr: false },
  ),
  "paper-curve": dynamic(() => import("@/components/paper-curve"), {
    ssr: false,
  }),
  "gooey-loop": dynamic(() => import("@/components/gooey-loop"), {
    ssr: false,
  }),
  "scroll-animation-1": dynamic(
    () => import("@/components/scroll-animation-1"),
    { ssr: false },
  ),
  "logo-folio": dynamic(() => import("@/components/logo-folio"), {
    ssr: false,
  }),
};
