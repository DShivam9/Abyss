"use client";

import React, { useCallback, useEffect, useRef } from "react";
import {
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from "framer-motion";

// Subtle liquid spring: pulls smoothly into target with a gentle organic settle
const GLIDE_SPRING = { stiffness: 230, damping: 25, mass: 0.92 };
const OPACITY_SPRING = { stiffness: 280, damping: 30 };
const GOOEY_SPRING = { stiffness: 320, damping: 24, mass: 0.55 };

const MAX_VELOCITY_PX = 1400;
const STRETCH_FACTOR = 0.09;
const PINCH_FACTOR = 0.05;

export interface UseGlidingHoverPillOptions {
  axis?: "x" | "y";
}

export function useGlidingHoverPill<T extends HTMLElement = HTMLDivElement>({
  axis = "y",
}: UseGlidingHoverPillOptions = {}) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<T>(null);
  const hasHoveredRef = useRef(false);

  const pos = useSpring(0, GLIDE_SPRING);
  const size = useSpring(0, GLIDE_SPRING);
  const opacity = useSpring(0, OPACITY_SPRING);

  // Mark container so global CSS syncs hovered text glow to the spring pill's arrival
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.setAttribute("data-gliding-pill", "true");
    return () => {
      container.removeAttribute("data-gliding-pill");
    };
  }, []);

  const moveToElement = useCallback(
    (el: HTMLElement) => {
      const container = containerRef.current;
      if (!container) return;
      const containerRect = container.getBoundingClientRect();
      const itemRect = el.getBoundingClientRect();

      const nextPos =
        axis === "x" ? itemRect.left - containerRect.left : itemRect.top - containerRect.top;
      const nextSize = axis === "x" ? itemRect.width : itemRect.height;

      if (!hasHoveredRef.current || prefersReduced) {
        hasHoveredRef.current = true;
        pos.jump(nextPos);
        size.jump(nextSize);
      } else {
        pos.set(nextPos);
        size.set(nextSize);
      }
      opacity.set(1);
    },
    [axis, opacity, pos, prefersReduced, size],
  );

  const hide = useCallback(() => {
    opacity.set(0);
    hasHoveredRef.current = false;
  }, [opacity]);

  const pillProps = {
    axis,
    pos,
    size,
    opacity,
  };

  return { containerRef, moveToElement, hide, pillProps };
}

interface GlidingHoverPillProps {
  axis: "x" | "y";
  pos: MotionValue<number>;
  size: MotionValue<number>;
  opacity: MotionValue<number>;
  className?: string;
}

export function GlidingHoverPill({
  axis,
  pos,
  size,
  opacity,
  className = "",
}: GlidingHoverPillProps) {
  const prefersReduced = useReducedMotion();
  const velocity = useVelocity(pos);

  const rawStretch = useTransform(velocity, (v) =>
    prefersReduced ? 0 : Math.min(Math.abs(v) / MAX_VELOCITY_PX, 1),
  );
  const gooey = useSpring(rawStretch, GOOEY_SPRING);
  const presence = useTransform(opacity, [0, 1], prefersReduced ? [1, 1] : [0.94, 1]);

  // Volume-preserving squash & stretch along motion axis for a subtle gooey pull
  const travelScale = useTransform([gooey, presence], ([g, p]: number[]) =>
    prefersReduced ? 1 : p * (1 + g * STRETCH_FACTOR),
  );
  const crossScale = useTransform([gooey, presence], ([g, p]: number[]) =>
    prefersReduced ? 1 : p * (1 - g * PINCH_FACTOR),
  );

  const style =
    axis === "x"
      ? {
          x: pos,
          width: size,
          opacity,
          scaleX: travelScale,
          scaleY: crossScale,
          transformOrigin: "center center",
        }
      : {
          y: pos,
          height: size,
          opacity,
          scaleX: crossScale,
          scaleY: travelScale,
          transformOrigin: "center center",
        };

  return <motion.span aria-hidden="true" className={className} style={style} />;
}
