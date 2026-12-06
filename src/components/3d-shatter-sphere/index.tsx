"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";

import { ShatterSphereProps } from "./config";
import { useShatterSphere } from "./use-shatter-sphere";

import styles from "./styles.module.css";

export function ShatterSphere({
  sphereRadius = 420,
  shatterForce = 1.8,
  cardScale = 1.05,
  autoRotateSpeed = 0.18,
  itemCount = 42,
  shapeMode = "sphere",
  showCenterText = true,
  autoShatterDelay = 0,
  disableRebuildOnClick = false,
  dpr,
  className = "",
  style = {},
  onLifecycleChange,
}: ShatterSphereProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const isShatteredRef = useRef<boolean>(false);
  const shatterProgressRef = useRef<number>(0);
  const updateTextRef = useRef<(() => void) | null>(null);

  const isDraggingPosRef = useRef<boolean>(false);
  const isRotatingRef = useRef<boolean>(false);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const mouseNDCRef = useRef<{ x: number; y: number }>({ x: 9999, y: 9999 });
  const posRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const posVelRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const rotAngleRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const rotVelRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const momentumTiltRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const pointerStartRef = useRef<{ x: number; y: number; time: number }>({ x: 0, y: 0, time: 0 });

  const interaction = useMemo(
    () => ({
      isDraggingPosRef,
      isRotatingRef,
      mouseNDCRef,
      posRef,
      posVelRef,
      rotAngleRef,
      rotVelRef,
      momentumTiltRef,
      isShatteredRef,
      shatterProgressRef,
      updateTextRef,
    }),
    [],
  );

  const triggerShatter = useCallback(() => {
    const nextState = !isShatteredRef.current;
    isShatteredRef.current = nextState;
    updateTextRef.current?.();
    onLifecycleChange?.(nextState ? "peak" : "idle");
  }, [onLifecycleChange]);

  useEffect(() => {
    if (autoShatterDelay > 0) {
      const timer = setTimeout(() => {
        if (!isShatteredRef.current) triggerShatter();
      }, autoShatterDelay);
      return () => clearTimeout(timer);
    }
  }, [autoShatterDelay, triggerShatter]);

  // Dual interaction handlers: left-drag (translate), right-drag (rotate), click (shatter)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleContextMenu = (e: MouseEvent) => e.preventDefault();

    const handlePointerDown = (e: PointerEvent) => {
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      if (e.button === 2) {
        isRotatingRef.current = true;
        rotVelRef.current = { x: 0, y: 0 };
      } else if (e.button === 0) {
        isDraggingPosRef.current = true;
        posVelRef.current = { x: 0, y: 0 };
        pointerStartRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };

      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        mouseNDCRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouseNDCRef.current.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      }

      if (isRotatingRef.current) {
        rotVelRef.current.y = -dx * 0.005;
        rotVelRef.current.x = dy * 0.005;
      }

      if (isDraggingPosRef.current) {
        const moveX = dx * 2.2;
        const moveY = -dy * 2.2;
        posRef.current.x += moveX;
        posRef.current.y += moveY;
        posVelRef.current.x = moveX;
        posVelRef.current.y = moveY;
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.button === 2) {
        isRotatingRef.current = false;
      }
      if (e.button === 0 && isDraggingPosRef.current) {
        isDraggingPosRef.current = false;
        const dx = e.clientX - pointerStartRef.current.x;
        const dy = e.clientY - pointerStartRef.current.y;
        const dist = Math.hypot(dx, dy);
        const duration = performance.now() - pointerStartRef.current.time;

        if (dist < 6 && duration < 350 && (!disableRebuildOnClick || !isShatteredRef.current)) {
          triggerShatter();
        }
      }
    };

    const handlePointerLeave = () => {
      mouseNDCRef.current.x = 9999;
      mouseNDCRef.current.y = 9999;
    };

    container.addEventListener("contextmenu", handleContextMenu);
    container.addEventListener("pointerdown", handlePointerDown);
    container.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      container.removeEventListener("contextmenu", handleContextMenu);
      container.removeEventListener("pointerdown", handlePointerDown);
      container.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [disableRebuildOnClick, triggerShatter]);

  useShatterSphere({
    containerRef,
    interaction,
    sphereRadius,
    shatterForce,
    cardScale,
    autoRotateSpeed,
    itemCount,
    shapeMode,
    showCenterText,
    autoShatterDelay,
    dpr,
  });

  return <div ref={containerRef} className={`${styles.wrapper} ${className}`} style={style} />;
}

export const ThreeDShatterSphere = ShatterSphere;
export type { ShatterSphereProps };
export default ShatterSphere;
