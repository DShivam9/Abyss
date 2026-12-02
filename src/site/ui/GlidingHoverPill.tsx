"use client";

import React, { useCallback, useRef } from "react";
import { motion, useReducedMotion, useSpring } from "framer-motion";

// Matched to the top navbar hover pill physics
const GLIDE_SPRING = { stiffness: 200, damping: 28, mass: 0.95 };
const OPACITY_SPRING = { stiffness: 300, damping: 32 };

export interface UseGlidingHoverPillOptions {
  axis?: "x" | "y";
}

export function useGlidingHoverPill({ axis = "y" }: UseGlidingHoverPillOptions = {}) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const hasHoveredRef = useRef(false);

  const pos = useSpring(0, GLIDE_SPRING);
  const size = useSpring(0, GLIDE_SPRING);
  const opacity = useSpring(0, OPACITY_SPRING);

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
  pos: ReturnType<typeof useSpring>;
  size: ReturnType<typeof useSpring>;
  opacity: ReturnType<typeof useSpring>;
  className?: string;
}

export function GlidingHoverPill({
  axis,
  pos,
  size,
  opacity,
  className = "",
}: GlidingHoverPillProps) {
  const style = axis === "x" ? { x: pos, width: size, opacity } : { y: pos, height: size, opacity };

  return <motion.span aria-hidden="true" className={className} style={style} />;
}
