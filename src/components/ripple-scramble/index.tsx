"use client";

import React, { useRef } from "react";

import { RippleScrambleProps, RippleScrambleVariant } from "./config";
import { getVariantSpecs } from "./helpers";
import { useRippleCanvas } from "./use-ripple-canvas";

import styles from "./styles.module.css";

export const RippleScramble: React.FC<RippleScrambleProps> = ({
  variant = "classic",
  waveSpeed = 950,
  scrambleDuration = 340,
  fontSize = 24,
  lineHeightScale = 1.65,
  staticOpacity = 0.32,
  dpr,
  className = "",
  style,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { handleClick, handlePointerMove } = useRippleCanvas({
    containerRef,
    canvasRef,
    variant,
    waveSpeed,
    scrambleDuration,
    fontSize,
    lineHeightScale,
    staticOpacity,
    dpr,
  });

  const specs = getVariantSpecs(variant, staticOpacity);

  return (
    <div
      ref={containerRef}
      style={{ backgroundColor: specs.bg, ...style }}
      className={`${styles.container} ${className}`}
    >
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        className={styles.canvas}
      />
      {/* Vignette overlay fading canvas edges into background color */}
      <div
        style={{
          background: `radial-gradient(ellipse at center, transparent 35%, ${specs.bg} 95%)`,
        }}
        className={styles.vignette}
      />
    </div>
  );
};

export type { RippleScrambleProps, RippleScrambleVariant };
export default RippleScramble;
