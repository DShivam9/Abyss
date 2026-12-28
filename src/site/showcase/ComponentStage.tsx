"use client";

import React from "react";

import { getComponentBg, getLayoutType } from "@/lib/registry/layout-utils";
import type { ComponentDetail } from "@/lib/registry/types";

import { GalleryShowcaseLayout } from "./layouts/GalleryShowcaseLayout";
import { ScrollShowcaseLayout } from "./layouts/ScrollShowcaseLayout";
import { ShaderShowcaseLayout } from "./layouts/ShaderShowcaseLayout";
import { TransitionShowcaseLayout } from "./layouts/TransitionShowcaseLayout";

import { ComponentErrorBoundary } from "./ComponentErrorBoundary";

export type ControlValues = Record<string, string | number | boolean>;

interface ComponentStageProps {
  slug: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Component: React.ComponentType<any>;
  meta: ComponentDetail;
  controlValues: ControlValues;
  onControlChange: (key: string, value: string | number | boolean) => void;
}

// Legacy slugs that still read the injected scrollProgress prop prior to standalone migration
const NEEDS_SCROLL_PROGRESS = new Set(["counter-reel", "parallax-bleed"]);

export function getInitialControlValues(meta: ComponentDetail | null | undefined): ControlValues {
  const init: ControlValues = {};
  meta?.controls?.forEach((ctrl) => {
    init[ctrl.key] = ctrl.default;
  });
  return init;
}

export function ComponentStage({
  slug,
  Component,
  meta,
  controlValues,
  onControlChange,
}: ComponentStageProps) {
  const defaultImageSrc = meta.filename
    ? meta.filename.startsWith("http") || meta.filename.startsWith("/")
      ? meta.filename
      : `/${meta.filename}`
    : "";

  const { isSelfContainedScroll, isFullBleed, isText, isScroll, isGallery, isTransition } =
    getLayoutType(meta, slug);
  const bgColor = getComponentBg(slug, meta);

  // Scroll Expand manages per-variant curated photography unless a caller supplies a custom image
  const stageImageProps = slug === "scroll-expand" ? {} : { imageSrc: defaultImageSrc };

  const element = (
    <Component {...stageImageProps} {...controlValues} onControlChange={onControlChange} />
  );

  let layout: React.ReactNode;
  if (slug === "scroll-expand") {
    layout = (
      <div className="relative w-full h-full min-h-screen" style={{ backgroundColor: bgColor }}>
        {element}
      </div>
    );
  } else if (isSelfContainedScroll) {
    layout = (
      <div
        className="relative w-full min-h-screen h-screen overflow-hidden"
        style={{ backgroundColor: bgColor }}
      >
        {element}
      </div>
    );
  } else if (isText) {
    layout = (
      <div
        className="relative w-full h-screen overflow-y-auto overflow-x-hidden"
        style={{ backgroundColor: bgColor }}
      >
        {element}
      </div>
    );
  } else if (isScroll) {
    layout = (
      <ScrollShowcaseLayout
        accentColor="#dfb15b"
        injectScrollProgress={NEEDS_SCROLL_PROGRESS.has(slug)}
      >
        {element}
      </ScrollShowcaseLayout>
    );
  } else if (isGallery) {
    layout = <GalleryShowcaseLayout>{element}</GalleryShowcaseLayout>;
  } else if (isTransition) {
    layout = (
      <TransitionShowcaseLayout injectScrollProgress={NEEDS_SCROLL_PROGRESS.has(slug)}>
        {element}
      </TransitionShowcaseLayout>
    );
  } else {
    layout = <ShaderShowcaseLayout fullBleed={isFullBleed}>{element}</ShaderShowcaseLayout>;
  }

  return (
    <ComponentErrorBoundary fallbackSlug={slug}>
      <div className="w-full h-full">{layout}</div>
    </ComponentErrorBoundary>
  );
}
