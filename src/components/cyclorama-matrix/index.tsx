"use client";

import { useRef, useEffect } from "react";
import { CycloramaMatrixProps } from "./types";
import {
  DEFAULT_RADIUS_X,
  DEFAULT_RADIUS_Y,
  DEFAULT_BASE_CAM_Z,
  DEFAULT_ZOOM_OUT_CAM_Z,
  DEFAULT_FRICTION_PER_SEC,
  DEFAULT_MEDIA_DEF,
  DEFAULT_ASSET_META,
} from "./constants";
import { createCycloramaMatrixScene, CycloramaMatrixSceneHandle } from "./scene";
import styles from "./styles.module.css";

export type { CycloramaMatrixProps };

export default function CycloramaMatrix({
  media = DEFAULT_MEDIA_DEF,
  metadata = DEFAULT_ASSET_META,
  radiusX = DEFAULT_RADIUS_X,
  radiusY = DEFAULT_RADIUS_Y,
  baseCamZ = DEFAULT_BASE_CAM_Z,
  zoomCamZ = DEFAULT_ZOOM_OUT_CAM_Z,
  friction = DEFAULT_FRICTION_PER_SEC,
  dpr,
  className = "",
  style,
  onCardClick,
}: CycloramaMatrixProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fogVeilRef = useRef<HTMLDivElement>(null);
  const sceneHandleRef = useRef<CycloramaMatrixSceneHandle | null>(null);

  const resolvedDpr =
    typeof window !== "undefined" ? Math.min(dpr ?? window.devicePixelRatio ?? 1, 2) : 1;
  const reducedMotion =
    typeof window !== "undefined"
      ? (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
      : false;
  const initialOptionsRef = useRef({
    radiusX,
    radiusY,
    baseCamZ,
    zoomCamZ,
    friction,
    dpr: resolvedDpr,
    reducedMotion,
    tier: "high" as const,
  });
  initialOptionsRef.current = {
    radiusX,
    radiusY,
    baseCamZ,
    zoomCamZ,
    friction,
    dpr: resolvedDpr,
    reducedMotion,
    tier: "high" as const,
  };
  const onCardClickRef = useRef(onCardClick);
  onCardClickRef.current = onCardClick;

  useEffect(() => {
    if (sceneHandleRef.current) {
      sceneHandleRef.current.updateDpr(resolvedDpr);
    }
  }, [resolvedDpr]);

  useEffect(() => {
    if (sceneHandleRef.current) {
      sceneHandleRef.current.updateProps({
        radiusX,
        radiusY,
        baseCamZ,
        zoomCamZ,
        friction,
        onCardClick: (index, meta) => onCardClickRef.current?.(index, meta),
        reducedMotion,
      });
    }
  }, [radiusX, radiusY, baseCamZ, zoomCamZ, friction, reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    if (fogVeilRef.current && container.contains(fogVeilRef.current)) {
      container.insertBefore(canvas, fogVeilRef.current);
    } else {
      container.appendChild(canvas);
    }

    const opts = initialOptionsRef.current;
    const handle = createCycloramaMatrixScene({
      canvas,
      container,
      fogVeil: fogVeilRef.current,
      media,
      metadata,
      radiusX: opts.radiusX,
      radiusY: opts.radiusY,
      baseCamZ: opts.baseCamZ,
      zoomCamZ: opts.zoomCamZ,
      friction: opts.friction,
      onCardClick: (index, meta) => onCardClickRef.current?.(index, meta),
      tier: opts.tier,
      dpr: opts.dpr,
      reducedMotion: opts.reducedMotion,
    });

    sceneHandleRef.current = handle;

    return () => {
      handle.dispose();
      sceneHandleRef.current = null;
    };
  }, [media, metadata]);

  return (
    <div ref={containerRef} className={`${styles.container} ${className}`.trim()} style={style}>
      <div ref={fogVeilRef} className={styles.fogVeil} />
    </div>
  );
}
