"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { notFound } from "next/navigation";

import { PerformanceProvider } from "@/lib/engine/PerformanceProvider";
import { getComponent } from "@/lib/registry/get-component";
import { getComponentBg } from "@/lib/registry/layout-utils";
import {
  ComponentStage,
  getInitialControlValues,
  type ControlValues,
} from "@/site/showcase/ComponentStage";
import { ShowcaseChrome } from "@/site/showcase/ShowcaseChrome";

import "@/site/showcase/showcase.css";

const RESET_ANIMATION_DURATION_MS = 460;

export default function ShowcasePageClient({ slug }: { slug: string }) {
  const { Component, meta } = useMemo(() => getComponent(slug), [slug]);

  const componentControls = useMemo(() => meta?.controls || [], [meta]);
  const initialValues = useMemo(() => getInitialControlValues(meta), [meta]);
  const [controlValues, setControlValues] = useState<ControlValues>(initialValues);

  const latestValuesRef = useRef<ControlValues>(controlValues);
  latestValuesRef.current = controlValues;
  const resetRafRef = useRef<number>(0);

  const cancelResetAnimation = useCallback(() => {
    if (resetRafRef.current) {
      window.cancelAnimationFrame(resetRafRef.current);
      resetRafRef.current = 0;
    }
  }, []);

  // Reset controls only when navigating to a different component slug
  const prevSlugRef = useRef(slug);
  useEffect(() => {
    if (prevSlugRef.current !== slug) {
      prevSlugRef.current = slug;
      cancelResetAnimation();
      setControlValues({ ...initialValues });
    }
  }, [slug, initialValues, cancelResetAnimation]);

  // Ensure any active reset animation cleans up on unmount
  useEffect(() => cancelResetAnimation, [cancelResetAnimation]);

  const handleControlChange = useCallback(
    (key: string, value: number | boolean | string) => {
      cancelResetAnimation();
      setControlValues((prev) => ({ ...prev, [key]: value }));
    },
    [cancelResetAnimation],
  );

  // Smoothly interpolate all numeric controls back to defaults so components never blip on reset
  const handleReset = useCallback(() => {
    cancelResetAnimation();

    const reducedMotion =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

    if (reducedMotion) {
      setControlValues({ ...initialValues });
      return;
    }

    const startValues: ControlValues = { ...latestValuesRef.current };
    const numericKeys: Array<{ key: string; from: number; to: number; decimals: number }> = [];

    for (const ctrl of componentControls) {
      const targetVal = initialValues[ctrl.key];
      const currentVal = startValues[ctrl.key] ?? targetVal;
      if (typeof targetVal === "number" && typeof currentVal === "number") {
        if (Math.abs(currentVal - targetVal) > 0.0001) {
          const step = ctrl.step ?? (ctrl.max && ctrl.max <= 2 ? 0.01 : 1);
          const decimals = step < 1 ? Math.min(4, String(step).split(".")[1]?.length ?? 2) : 0;
          numericKeys.push({ key: ctrl.key, from: currentVal, to: targetVal, decimals });
        }
      }
    }

    // Apply non-numeric defaults immediately (toggles, selects)
    if (numericKeys.length === 0) {
      setControlValues({ ...initialValues });
      return;
    }

    const startTime = performance.now();

    const tick = (now: number) => {
      const rawT = Math.min(1, Math.max(0, (now - startTime) / RESET_ANIMATION_DURATION_MS));
      // Smooth easeOutCubic glide back to default values
      const ease = 1 - Math.pow(1 - rawT, 3);

      const nextValues: ControlValues = { ...initialValues };
      for (let i = 0; i < numericKeys.length; i++) {
        const entry = numericKeys[i];
        const interpolated = entry.from + (entry.to - entry.from) * ease;
        nextValues[entry.key] = rawT >= 1 ? entry.to : Number(interpolated.toFixed(entry.decimals));
      }

      setControlValues(nextValues);

      if (rawT < 1) {
        resetRafRef.current = window.requestAnimationFrame(tick);
      } else {
        resetRafRef.current = 0;
      }
    };

    resetRafRef.current = window.requestAnimationFrame(tick);
  }, [cancelResetAnimation, componentControls, initialValues]);

  if (!meta || !Component) {
    notFound();
  }

  const bgColor = getComponentBg(slug, meta);

  return (
    <PerformanceProvider>
      <ShowcaseChrome
        component={meta}
        bgColor={bgColor}
        controls={componentControls}
        controlValues={controlValues}
        onControlChange={handleControlChange}
        onResetControls={handleReset}
      >
        <ComponentStage
          slug={slug}
          Component={Component}
          meta={meta}
          controlValues={controlValues}
          onControlChange={handleControlChange}
        />
      </ShowcaseChrome>
    </PerformanceProvider>
  );
}
