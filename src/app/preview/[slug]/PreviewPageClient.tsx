"use client";

import React, { useState, useMemo } from "react";
import { getComponent } from "@/lib/registry/get-component";
import { getLayoutType, getComponentBg } from "@/lib/registry/layout-utils";
import {
  ComponentStage,
  getInitialControlValues,
  type ControlValues,
} from "@/site/showcase/ComponentStage";
import { PerformanceProvider } from "@/lib/engine/PerformanceProvider";

interface PreviewPageClientProps {
  slug: string;
}

export default function PreviewPageClient({ slug }: PreviewPageClientProps) {
  const { Component, meta } = getComponent(slug);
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
