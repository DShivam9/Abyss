"use client";

import { useRef } from "react";
import { PaperCurveProps } from "./types";
import {
  DEFAULT_SPREADS,
  DEFAULT_CURVATURE,
  DEFAULT_MOMENTUM_FLEX,
  DEFAULT_DEPTH_PARALLAX,
  DEFAULT_EXIT_CURL,
  BAKED_CURVE_DEPTH,
  BAKED_SPAN_CAMBER,
} from "./constants";
import { usePaperCurve } from "./use-paper-curve";
import styles from "./styles.module.css";

function getSpreadClass(variant?: string): string {
  switch (variant) {
    case "hero":
      return styles.hero;
    case "wide":
      return styles.wide;
    case "intimate":
      return styles.intimate;
    case "align-right":
      return styles.alignRight;
    case "align-left":
      return styles.alignLeft;
    case "asymmetric-left":
      return styles.asymmetricLeft;
    case "asymmetric-right":
      return styles.asymmetricRight;
    case "chasm-dialogue":
      return styles.chasmDialogue;
    case "corner-touch":
      return styles.cornerTouch;
    case "tight-diptych":
      return styles.tightDiptych;
    case "triptych-stagger":
      return styles.triptychStagger;
    default:
      return "";
  }
}

function getOffsetClass(offset?: string): string {
  switch (offset) {
    case "offset-down-sm":
      return styles.offsetDownSm;
    case "offset-down-md":
      return styles.offsetDownMd;
    case "offset-down-lg":
      return styles.offsetDownLg;
    case "offset-up-sm":
      return styles.offsetUpSm;
    case "offset-up-md":
      return styles.offsetUpMd;
    default:
      return "";
  }
}

export function PaperCurve({
  curvature,
  momentumFlex,
  depthParallax,
  exitCurl,
  baseCurve,
  distance,
  velocityBoost,
  spanCamber,
  exitArc,
  blurIntensity = 0.0,
  parallaxScale,
  title = "PAPER CURVE",
  spreads = DEFAULT_SPREADS,
  dpr,
  className = "",
  style,
  onLifecycleChange,
}: PaperCurveProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLElement>(null);

  usePaperCurve({
    rootRef,
    scrollViewportRef,
    contentRef,
    curvature: curvature ?? baseCurve ?? DEFAULT_CURVATURE,
    distance: distance ?? BAKED_CURVE_DEPTH,
    momentumFlex: momentumFlex ?? velocityBoost ?? DEFAULT_MOMENTUM_FLEX,
    spanCamber: spanCamber ?? BAKED_SPAN_CAMBER,
    exitCurl: exitCurl ?? exitArc ?? DEFAULT_EXIT_CURL,
    blurIntensity,
    depthParallax: depthParallax ?? parallaxScale ?? DEFAULT_DEPTH_PARALLAX,
    dpr,
    onLifecycleChange,
  });

  return (
    <div ref={rootRef} data-lenis-prevent className={`${styles.root} ${className}`} style={style}>
      <div ref={scrollViewportRef} className={styles.scrollViewport}>
        <main ref={contentRef} className={styles.streamContainer}>
          {title && (
            <section className={styles.introStage}>
              <div className={styles.introLockup}>
                <h1 className={styles.introHeading}>{title}</h1>
              </div>
            </section>
          )}

          <div className={styles.cardsRunway}>
            {spreads.map((spread) => (
              <div
                key={spread.id}
                className={`${
                  spread.type === "single"
                    ? styles.spreadSingle
                    : spread.type === "triptych"
                      ? styles.spreadTriptych
                      : styles.spreadDuo
                } ${getSpreadClass(spread.variant)}`}
              >
                {spread.items.map((item) => (
                  <div
                    key={item.id}
                    className={`${styles.card} ${getOffsetClass(item.offsetClass)}`}
                    data-src={item.src || ""}
                    data-type={item.type}
                    data-aspect={item.aspectRatio}
                    data-parallax={item.parallax ?? ""}
                    style={item.maxWidth ? { maxWidth: `${item.maxWidth}px` } : undefined}
                  >
                    {item.type === "video" ? (
                      <video
                        src={item.src}
                        muted
                        loop
                        playsInline
                        autoPlay
                        className={styles.media}
                        style={{ aspectRatio: item.aspectRatio }}
                      />
                    ) : (
                      <img
                        src={item.src}
                        alt={item.alt}
                        className={styles.media}
                        style={{ aspectRatio: item.aspectRatio }}
                        loading="lazy"
                      />
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

export default PaperCurve;
