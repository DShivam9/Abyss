"use client";

import { useRef, type CSSProperties } from "react";

import {
  DEFAULT_DURATION_MS,
  DEFAULT_IMAGES,
  DEFAULT_START_DELAY_MS,
  ODOMETER_DIGITS,
  PLACEHOLDER_PIXEL,
  POSITIONS,
} from "./config";

import "./mosaic-loader.css";

import type { MosaicLoaderProps } from "./config";
import { useMosaicSequence } from "./use-mosaic-sequence";

export type { MosaicLoaderProps };

const STATIC_CARDS = POSITIONS.map((pos, index) => ({ ...pos, id: index }));

export default function MosaicLoader({
  images = DEFAULT_IMAGES,
  duration = DEFAULT_DURATION_MS,
  startDelay = DEFAULT_START_DELAY_MS,
  onComplete,
  showReplay = true,
  className = "",
  style,
}: MosaicLoaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const preloaderStageRef = useRef<HTMLDivElement>(null);
  const contentStageRef = useRef<HTMLDivElement>(null);
  const centerHudRef = useRef<HTMLDivElement>(null);
  const odometerWrapRef = useRef<HTMLDivElement>(null);
  const trackHundredsRef = useRef<HTMLDivElement>(null);
  const trackTensRef = useRef<HTMLDivElement>(null);
  const trackOnesRef = useRef<HTMLDivElement>(null);
  const colHundredsRef = useRef<HTMLDivElement>(null);
  const colTensRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLImageElement | null)[]>([]);

  const { replay } = useMosaicSequence({
    images,
    duration,
    startDelay,
    onComplete,
    rootRef,
    preloaderStageRef,
    contentStageRef,
    centerHudRef,
    odometerWrapRef,
    trackHundredsRef,
    trackTensRef,
    trackOnesRef,
    colHundredsRef,
    colTensRef,
    cardRefs,
  });

  return (
    <div
      ref={rootRef}
      className={`mosaic-loader-root ${className}`}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 20,
        background: "#fafaf9",
        overflow: "hidden",
        userSelect: "none",
        fontFamily: "'Saint Regus', -apple-system, sans-serif",
        ...style,
      }}
    >
      <section ref={preloaderStageRef} className="mosaic-preloader-stage">
        <div ref={centerHudRef} className="mosaic-hud">
          <div ref={odometerWrapRef} className="mosaic-odometer-wrap">
            <div ref={colHundredsRef} className="mosaic-digit-col" style={{ display: "none" }}>
              <div ref={trackHundredsRef} className="mosaic-digit-track">
                <span>0</span>
                <span>1</span>
              </div>
            </div>
            <div ref={colTensRef} className="mosaic-digit-col" style={{ display: "none" }}>
              <div ref={trackTensRef} className="mosaic-digit-track">
                {ODOMETER_DIGITS.map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </div>
            </div>
            <div className="mosaic-digit-col">
              <div ref={trackOnesRef} className="mosaic-digit-track">
                {ODOMETER_DIGITS.map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {STATIC_CARDS.map((pos, index) => (
          <img
            key={pos.id}
            ref={(element) => {
              cardRefs.current[index] = element;
            }}
            className="mosaic-card-img"
            decoding="async"
            src={PLACEHOLDER_PIXEL}
            alt="Mosaic photograph"
            style={
              {
                left: `${pos.xPct}vw`,
                top: `${pos.yPct}vh`,
                width: `${pos.w}px`,
                height: `${pos.h}px`,
                "--depth-speed": (0.75 + pos.depthFactor * 0.45).toFixed(2),
              } as CSSProperties
            }
          />
        ))}
      </section>

      {showReplay && (
        <section ref={contentStageRef} className="mosaic-content-stage">
          <button type="button" onClick={replay} className="mosaic-replay-btn">
            Replay
          </button>
        </section>
      )}
    </div>
  );
}

export { MosaicLoader };
