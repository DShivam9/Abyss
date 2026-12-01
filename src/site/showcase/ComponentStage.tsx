"use client";

import React, { useEffect, useState } from "react";
import type { ComponentDetail } from "@/lib/registry/types";
import { getLayoutType, getComponentBg } from "@/lib/registry/layout-utils";
import { ShaderShowcaseLayout } from "./layouts/ShaderShowcaseLayout";
import { ScrollShowcaseLayout } from "./layouts/ScrollShowcaseLayout";
import { GalleryShowcaseLayout } from "./layouts/GalleryShowcaseLayout";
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
  const [isStageReady, setIsStageReady] = useState(false);

  useEffect(() => {
    setIsStageReady(false);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIsStageReady(true);
      return;
    }

    let rafInner = 0;
    const rafOuter = requestAnimationFrame(() => {
      rafInner = requestAnimationFrame(() => {
        setIsStageReady(true);
      });
    });

    return () => {
      cancelAnimationFrame(rafOuter);
      if (rafInner) cancelAnimationFrame(rafInner);
    };
  }, [slug]);

  const defaultImageSrc = meta.filename
    ? meta.filename.startsWith("http") || meta.filename.startsWith("/")
      ? meta.filename
      : `/${meta.filename}`
    : "";

  const { isSelfContainedScroll, isFullBleed, isText, isScroll, isGallery, isTransition } =
    getLayoutType(meta, slug);
  const bgColor = getComponentBg(slug, meta);

  const element = (
    <Component imageSrc={defaultImageSrc} {...controlValues} onControlChange={onControlChange} />
  );

  let layout: React.ReactNode;
  if (slug === "polyptych-formation") {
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
      <div
        className={`w-full h-full transition-opacity duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          isStageReady ? "opacity-100" : "opacity-0"
        }`}
      >
        {layout}
      </div>
    </ComponentErrorBoundary>
  );
}
