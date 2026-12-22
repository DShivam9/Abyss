// AUTO-GENERATED. Do not edit. Run `node scripts/generate-source-map.mjs` to regenerate.
"use client";

import React from "react";
import dynamic from "next/dynamic";

import type { ShowcaseComponentProps } from "@/lib/engine/types";
import { StageLoadingFallback } from "@/site/showcase/StageLoadingFallback";

const COMPONENT_LOADERS: Record<string, () => Promise<unknown>> = {
  "logo-folio": () => import("@/components/logo-folio"),
  "gooey-loop": () => import("@/components/gooey-loop"),
  "linen-scroll": () => import("@/components/linen-scroll"),
  "polyptych-formation": () => import("@/components/polyptych-formation"),
  "morph-grid": () => import("@/components/morph-grid"),
  "cyclorama-matrix": () => import("@/components/cyclorama-matrix"),
  "dark-mirror-aisle": () => import("@/components/dark-mirror-aisle"),
  "mosaic-loader": () => import("@/components/mosaic-loader"),
  "theme-toggle-redesign": () => import("@/components/theme-toggle-redesign"),
  "cascade-gallery": () => import("@/components/cascade-gallery"),
  "gimbal-stream": () => import("@/components/gimbal-stream"),
  "hover-media-stream": () => import("@/components/hover-media-stream"),
  "tracklist-gallery": () => import("@/components/tracklist-gallery"),
  "cursor-fall": () => import("@/components/cursor-fall"),
  "ripple-scramble": () => import("@/components/ripple-scramble"),
  "sphere-gallery": () => import("@/components/sphere-gallery"),
  "gravity-cursor": () => import("@/components/gravity-cursor"),
  "parallax-bleed": () => import("@/components/parallax-bleed"),
  "dual-wave": () => import("@/components/dual-wave"),
  "erosion-map": () => import("@/components/erosion-map"),
  "counter-reel": () => import("@/components/counter-reel"),
  "hover-shelf": () => import("@/components/hover-shelf"),
};

const PREFETCHED_SLUGS = new Set<string>();

/** Warm a component's dynamic JS chunk on hover/focus before route navigation lands. */
export function prefetchComponent(slug: string): void {
  if (PREFETCHED_SLUGS.has(slug)) return;
  const loader = COMPONENT_LOADERS[slug];
  if (!loader) return;
  PREFETCHED_SLUGS.add(slug);
  void loader().catch(() => {
    PREFETCHED_SLUGS.delete(slug);
  });
}

export const COMPONENT_IMPORTS: Record<string, React.ComponentType<ShowcaseComponentProps>> = {
  "logo-folio": dynamic(() => import("@/components/logo-folio"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "gooey-loop": dynamic(() => import("@/components/gooey-loop"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "linen-scroll": dynamic(() => import("@/components/linen-scroll"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "polyptych-formation": dynamic(() => import("@/components/polyptych-formation"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "morph-grid": dynamic(() => import("@/components/morph-grid"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "cyclorama-matrix": dynamic(() => import("@/components/cyclorama-matrix"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "dark-mirror-aisle": dynamic(() => import("@/components/dark-mirror-aisle"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "mosaic-loader": dynamic(() => import("@/components/mosaic-loader"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "theme-toggle-redesign": dynamic(() => import("@/components/theme-toggle-redesign"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "cascade-gallery": dynamic(() => import("@/components/cascade-gallery"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "gimbal-stream": dynamic(() => import("@/components/gimbal-stream"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "hover-media-stream": dynamic(() => import("@/components/hover-media-stream"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "tracklist-gallery": dynamic(() => import("@/components/tracklist-gallery"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "cursor-fall": dynamic(() => import("@/components/cursor-fall"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "ripple-scramble": dynamic(() => import("@/components/ripple-scramble"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "sphere-gallery": dynamic(() => import("@/components/sphere-gallery"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "gravity-cursor": dynamic(() => import("@/components/gravity-cursor"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "parallax-bleed": dynamic(() => import("@/components/parallax-bleed"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "dual-wave": dynamic(() => import("@/components/dual-wave"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "erosion-map": dynamic(() => import("@/components/erosion-map"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "counter-reel": dynamic(() => import("@/components/counter-reel"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
  "hover-shelf": dynamic(() => import("@/components/hover-shelf"), {
    ssr: false,
    loading: StageLoadingFallback,
  }),
};
