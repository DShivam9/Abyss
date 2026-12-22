"use client";

import React, { useMemo, useState } from "react";

import { PerformanceProvider } from "@/lib/engine/PerformanceProvider";
import { getComponent } from "@/lib/registry/get-component";
import { getComponentBg, getLayoutType } from "@/lib/registry/layout-utils";
import {
  ComponentStage,
  getInitialControlValues,
  type ControlValues,
} from "@/site/showcase/ComponentStage";

interface PreviewPageClientProps {
  slug: string;
}

export default function PreviewPageClient({ slug }: PreviewPageClientProps) {
  const { Component, meta } = useMemo(() => getComponent(slug), [slug]);
  const initialValues = useMemo(() => getInitialControlValues(meta), [meta]);
  const [controlValues, setControlValues] = useState<ControlValues>(initialValues);

  const handleControlChange = (key: string, value: string | number | boolean) => {
    setControlValues((prev) => ({ ...prev, [key]: value }));
  };

  if (!Component || !meta) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#070708] text-neutral-400">
        Component not found.
      </div>
    );
  }

  const { isScroll } = getLayoutType(meta, slug);
  const bgColor = getComponentBg(slug, meta);

  return (
    <PerformanceProvider>
      <main
        className={`w-full min-h-screen ${isScroll ? "" : "h-screen overflow-hidden"}`}
        style={{ backgroundColor: bgColor }}
      >
        <ComponentStage
          slug={slug}
          Component={Component}
          meta={meta}
          controlValues={controlValues}
          onControlChange={handleControlChange}
        />
      </main>
    </PerformanceProvider>
  );
}
