"use client";

import React, { useMemo, useState } from "react";
import { notFound } from "next/navigation";

import { PerformanceProvider } from "@/lib/engine/PerformanceProvider";
import { getComponent } from "@/lib/registry/get-component";
import { getComponentBg } from "@/lib/registry/layout-utils";
import {
  ComponentStage,
  getInitialControlValues,
  type ControlValues,
} from "@/site/showcase/ComponentStage";
import { ControlsDrawer } from "@/site/showcase/ControlsDrawer";
import { ShowcaseChrome } from "@/site/showcase/ShowcaseChrome";

import "@/site/showcase/showcase.css";

export default function ShowcasePageClient({ slug }: { slug: string }) {
  const { Component, meta } = getComponent(slug);
  const [controlsOpen, setControlsOpen] = useState(false);

  const componentControls = useMemo(() => meta?.controls || [], [meta]);
  const initialValues = useMemo(() => getInitialControlValues(meta), [meta]);
  const [controlValues, setControlValues] = useState<ControlValues>(initialValues);

  const handleControlChange = (key: string, value: number | boolean | string) => {
    setControlValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setControlValues(initialValues);
  };

  if (!meta || !Component) {
    notFound();
  }

  const bgColor = getComponentBg(slug, meta);

  return (
    <PerformanceProvider>
      <ShowcaseChrome
        component={meta}
        bgColor={bgColor}
        controlValues={controlValues}
        onToggleControls={() => setControlsOpen((prev) => !prev)}
        controlsOpen={controlsOpen}
      >
        <ComponentStage
          slug={slug}
          Component={Component}
          meta={meta}
          controlValues={controlValues}
          onControlChange={handleControlChange}
        />

        <div className="showcase-chrome-layer">
          <ControlsDrawer
            controls={componentControls}
            values={controlValues}
            onChange={handleControlChange}
            onReset={handleReset}
            isOpen={controlsOpen}
            onClose={() => setControlsOpen(false)}
          />
        </div>
      </ShowcaseChrome>
    </PerformanceProvider>
  );
}
