"use client";

import React, { useEffect, useRef, useMemo } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ErosionMapProps } from "./types";
import { DEFAULT_IMAGES } from "./constants";
import { createErosionScene, ErosionSceneHandle } from "./scene";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const EDGE_COLOR = { r: 223, g: 177, b: 91 };

export const ErosionMap: React.FC<ErosionMapProps> = ({
  images: propImages,
  imageSrc,
  noiseScale,
  edgeGlow,
  octaves = 3,
  windPattern = "linear",
  windAngle = 180,
  windStretch = 2.5,
  curvePower = 1.0,
  erosionDamper = 1.0,
  dpr,
  className = "",
  style,
  onLifecycleChange,
  scrollProgress: propScrollProgress,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const visibleCanvasRef = useRef<HTMLCanvasElement>(null);
  const sceneHandleRef = useRef<ErosionSceneHandle | null>(null);
  const localScrollProgressRef = useRef(0);
  const onLifecycleChangeRef = useRef(onLifecycleChange);
  onLifecycleChangeRef.current = onLifecycleChange;

  const resolvedDpr =
    typeof window !== "undefined" ? Math.min(dpr ?? window.devicePixelRatio ?? 1, 2) : 1;
  const reducedMotion =
    typeof window !== "undefined"
      ? (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
      : false;

  const grainScale = noiseScale !== undefined ? noiseScale : 0.005;
  const edgeWidth = edgeGlow !== undefined ? edgeGlow * 0.03 : 0.04;

  const displayImages = useMemo(() => {
    if (propImages && propImages.length > 1) return propImages;
    const base = imageSrc ? [imageSrc] : [];
    const combined = [...base];
    for (const img of DEFAULT_IMAGES) {
      if (combined.length >= 8) break;
      if (!combined.includes(img)) combined.push(img);
    }
    return combined;
  }, [propImages, imageSrc]);

  useEffect(() => {
    onLifecycleChangeRef.current?.("discovery");
    const timer = setTimeout(() => onLifecycleChangeRef.current?.("idle"), 1000);
    return () => clearTimeout(timer);
  }, []);

  // GSAP pinned timeline (updates canvas ref directly, zero React re-renders)
  useGSAP(
    () => {
      if (propScrollProgress !== undefined) return;
      const el = containerRef.current;
      if (!el) return;

      const trigger = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "+=6000%",
        pin: true,
        scrub: 1.5,
        onUpdate: (self) => {
          localScrollProgressRef.current = self.progress;
          sceneHandleRef.current?.updateConfig({ scrollProgress: self.progress });
          onLifecycleChangeRef.current?.(
            self.progress > 0 && self.progress < 1 ? "buildUp" : "idle",
          );
        },
      });

      return () => {
        trigger.kill();
      };
    },
    { scope: containerRef, dependencies: [propScrollProgress] },
  );

  // Fallback wheel scroll listener (ref-driven, zero React re-renders)
  useEffect(() => {
    if (propScrollProgress !== undefined) return;
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const next = Math.max(0, Math.min(1, localScrollProgressRef.current + e.deltaY * 0.00015));
      localScrollProgressRef.current = next;
      sceneHandleRef.current?.updateConfig({ scrollProgress: next });
      onLifecycleChangeRef.current?.(next > 0 && next < 1 ? "buildUp" : "idle");
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [propScrollProgress]);

  // Mount Canvas 2D erosion scene
  useEffect(() => {
    const canvas = visibleCanvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const handle = createErosionScene(
      canvas,
      container,
      {
        grainScale,
        octaves,
        windPattern,
        windAngle,
        windStretch,
        edgeWidth,
        edgeColor: EDGE_COLOR,
        curvePower,
        erosionDamper,
        scrollProgress:
          propScrollProgress !== undefined ? propScrollProgress : localScrollProgressRef.current,
        dpr: resolvedDpr,
        reducedMotion,
      },
      [],
    );
    sceneHandleRef.current = handle;

    const loadedImages = displayImages.map((src) => {
      const img = new Image();
      img.onload = () => handle.wakeUp();
      img.src = src;
      return img;
    });
    handle.setImages(loadedImages);

    return () => {
      loadedImages.forEach((img) => {
        img.onload = null;
      });
      handle.dispose();
      sceneHandleRef.current = null;
    };
    // Dynamic config updates are pushed by the effect below without rebuilding the scene
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayImages]);

  useEffect(() => {
    sceneHandleRef.current?.updateConfig({
      grainScale,
      octaves,
      windPattern,
      windAngle,
      windStretch,
      edgeWidth,
      edgeColor: EDGE_COLOR,
      curvePower,
      erosionDamper,
      scrollProgress:
        propScrollProgress !== undefined ? propScrollProgress : localScrollProgressRef.current,
      dpr: resolvedDpr,
      reducedMotion,
    });
  }, [
    grainScale,
    octaves,
    windPattern,
    windAngle,
    windStretch,
    edgeWidth,
    curvePower,
    erosionDamper,
    propScrollProgress,
    resolvedDpr,
    reducedMotion,
  ]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full min-h-[480px] overflow-hidden bg-[#070708] ${className}`.trim()}
      style={style}
    >
      <div className="absolute inset-0 bg-noise opacity-[0.03] pointer-events-none mix-blend-overlay z-10" />
      <canvas ref={visibleCanvasRef} className="w-full h-full object-cover block" />
    </div>
  );
};

export default ErosionMap;
