"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import {
  DEFAULT_DURATION_MS,
  DEFAULT_IMAGE,
  DEFAULT_PHRASES,
  DEFAULT_REVEAL_DURATION_MS,
  DEFAULT_START_DELAY_MS,
  DEFAULT_TITLE,
  DEFAULT_VARIANT,
  LOOM_RIBBON_COUNT,
  ODOMETER_DIGITS,
  ROLL_DURATION_MS,
  VARIANT_IMAGES,
  VARIANT_OPTIONS,
  type HorizonLoaderProps,
  type HorizonLoaderVariant,
} from "./config";
import {
  buildArcCurtainPath,
  buildArcHorizonRimPath,
  buildVelvetLeftPath,
  buildVelvetRightPath,
} from "./horizon-helpers";
import { useHorizonSequence } from "./use-horizon-sequence";

import styles from "./styles.module.css";

export type { HorizonLoaderProps, HorizonLoaderVariant };

const INITIAL_ARC_PATH = buildArcCurtainPath(108, 108, 0);
const INITIAL_ARC_RIM_PATH = buildArcHorizonRimPath(109.5, 109.5, 0);
const INITIAL_VELVET_LEFT_PATH = buildVelvetLeftPath(50.5, 50.5);
const INITIAL_VELVET_RIGHT_PATH = buildVelvetRightPath(49.5, 49.5);
const LOOM_INDICES = Array.from({ length: LOOM_RIBBON_COUNT }, (_, idx) => idx);

function resolveVariantImage(
  activeVariant: HorizonLoaderVariant,
  imageSrc?: string,
  images?: string[],
): string {
  const variantPath = VARIANT_IMAGES[activeVariant];
  const candidate = imageSrc || images?.[0];

  if (!candidate) return variantPath;

  // Preserve CDN base prefix if showcase passes default hero.webp URL
  if (candidate.endsWith(DEFAULT_IMAGE)) {
    const cdnPrefix = candidate.slice(0, -DEFAULT_IMAGE.length);
    return `${cdnPrefix}${variantPath}`;
  }

  return candidate;
}

export default function HorizonLoader({
  imageSrc,
  images,
  title = DEFAULT_TITLE,
  phrases = DEFAULT_PHRASES,
  children,
  variant = DEFAULT_VARIANT,
  progress,
  duration = DEFAULT_DURATION_MS,
  rollDuration = ROLL_DURATION_MS,
  revealDuration = DEFAULT_REVEAL_DURATION_MS,
  showProgressLine = true,
  startDelay = DEFAULT_START_DELAY_MS,
  onComplete,
  onControlChange,
  showReplay = true,
  className = "",
  style,
}: HorizonLoaderProps) {
  const rawId = useId().replace(/:/g, "");
  const horizonEdgeId = `horizon-edge-${rawId}`;
  const horizonTintId = `horizon-tint-${rawId}`;

  const [activeVariant, setActiveVariant] = useState<HorizonLoaderVariant>(variant);
  const resolvedImageSrc = resolveVariantImage(activeVariant, imageSrc, images);
  const activePhrases = phrases.length > 0 ? phrases : DEFAULT_PHRASES;

  const rootRef = useRef<HTMLDivElement>(null);
  const curtainSvgRef = useRef<SVGSVGElement>(null);
  const arcLiningPathRef = useRef<SVGPathElement>(null);
  const silkPathRef = useRef<SVGPathElement>(null);
  const velvetLiningLeftPathRef = useRef<SVGPathElement>(null);
  const velvetLiningRightPathRef = useRef<SVGPathElement>(null);
  const velvetLeftPathRef = useRef<SVGPathElement>(null);
  const velvetRightPathRef = useRef<SVGPathElement>(null);
  const loomStageRef = useRef<HTMLDivElement>(null);
  const loomTopRefs = useRef<(HTMLDivElement | null)[]>([]);
  const loomBottomRefs = useRef<(HTMLDivElement | null)[]>([]);
  const phraseRefs = useRef<(HTMLDivElement | null)[]>([]);
  const heroImageRef = useRef<HTMLImageElement>(null);
  const counterLaneRef = useRef<HTMLDivElement>(null);
  const carriageTrackRef = useRef<HTMLDivElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const counterCarriageRef = useRef<HTMLDivElement>(null);
  const colHundredsRef = useRef<HTMLDivElement>(null);
  const trackHundredsRef = useRef<HTMLDivElement>(null);
  const trackTensRef = useRef<HTMLDivElement>(null);
  const trackOnesRef = useRef<HTMLDivElement>(null);
  const heroSectionRef = useRef<HTMLElement>(null);
  const heroTitleRef = useRef<HTMLHeadingElement>(null);
  const controlDockRef = useRef<HTMLDivElement>(null);

  // Keep internal variant synced when Tuning popover updates the variant prop
  useEffect(() => {
    setActiveVariant(variant);
  }, [variant]);

  const classNames = useMemo(
    () => ({
      counterLaneHidden: styles.counterLaneHidden,
      heroSectionVisible: styles.heroSectionVisible,
    }),
    [],
  );

  const { replay, switchVariant } = useHorizonSequence({
    imageSrc: resolvedImageSrc,
    variant: activeVariant,
    progress,
    duration,
    rollDuration,
    revealDuration,
    startDelay,
    onComplete,
    classNames,
    rootRef,
    curtainSvgRef,
    arcLiningPathRef,
    silkPathRef,
    velvetLiningLeftPathRef,
    velvetLiningRightPathRef,
    velvetLeftPathRef,
    velvetRightPathRef,
    loomStageRef,
    loomTopRefs,
    loomBottomRefs,
    phraseRefs,
    heroImageRef,
    counterLaneRef,
    carriageTrackRef,
    progressFillRef,
    counterCarriageRef,
    colHundredsRef,
    trackHundredsRef,
    trackTensRef,
    trackOnesRef,
    heroSectionRef,
    heroTitleRef,
    controlDockRef,
  });

  const handleSelectVariant = useCallback(
    (nextVariant: HorizonLoaderVariant) => {
      if (nextVariant === activeVariant) {
        replay();
        return;
      }
      switchVariant(() => {
        setActiveVariant(nextVariant);
        onControlChange?.("variant", nextVariant);
      });
    },
    [activeVariant, onControlChange, replay, switchVariant],
  );

  return (
    <div ref={rootRef} className={`${styles.root} ${className}`} style={style}>
      {/* Single full-bleed hero photograph unveiled at 100 */}
      <div className={styles.heroImageLayer}>
        <img
          ref={heroImageRef}
          className={styles.heroImage}
          decoding="async"
          src={resolvedImageSrc}
          alt="Full-bleed opening photograph"
        />
      </div>

      {/* Shared SVG stage driving feathered horizon Arc and Split */}
      <svg
        ref={curtainSvgRef}
        className={styles.curtainSvg}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <filter
            id={horizonEdgeId}
            filterUnits="userSpaceOnUse"
            x="-30"
            y="-80"
            width="160"
            height="260"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur stdDeviation="1.8" />
          </filter>
          <filter
            id={horizonTintId}
            filterUnits="userSpaceOnUse"
            x="-30"
            y="-80"
            width="160"
            height="260"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur stdDeviation="3.6" />
          </filter>
        </defs>
        <path
          ref={silkPathRef}
          d={INITIAL_ARC_PATH}
          fill="var(--stage-bg)"
          filter={`url(#${horizonEdgeId})`}
        />
        <path
          ref={arcLiningPathRef}
          d={INITIAL_ARC_RIM_PATH}
          fill="none"
          stroke="var(--arc-horizon-glow)"
          strokeWidth={3.2}
          strokeLinecap="round"
          opacity={0}
          filter={`url(#${horizonTintId})`}
        />
        <path
          ref={velvetLiningLeftPathRef}
          d={INITIAL_VELVET_LEFT_PATH}
          fill="var(--split-lining)"
          style={{ display: "none" }}
        />
        <path
          ref={velvetLiningRightPathRef}
          d={INITIAL_VELVET_RIGHT_PATH}
          fill="var(--split-lining)"
          style={{ display: "none" }}
        />
        <path
          ref={velvetLeftPathRef}
          d={INITIAL_VELVET_LEFT_PATH}
          fill="var(--stage-bg)"
          style={{ display: "none" }}
        />
        <path
          ref={velvetRightPathRef}
          d={INITIAL_VELVET_RIGHT_PATH}
          fill="var(--stage-bg)"
          style={{ display: "none" }}
        />
      </svg>

      {/* Variant 3 ("Strips"): 9 harmonic split-blade columns parting top-up & bottom-down */}
      <div
        ref={loomStageRef}
        className={styles.loomStage}
        style={{ display: "none" }}
        aria-hidden="true"
      >
        {LOOM_INDICES.map((idx) => (
          <div key={`loom-${idx}`} className={styles.loomColumn}>
            <div
              ref={(element) => {
                loomTopRefs.current[idx] = element;
              }}
              className={styles.loomBladeTop}
            />
            <div
              ref={(element) => {
                loomBottomRefs.current[idx] = element;
              }}
              className={styles.loomBladeBottom}
            />
          </div>
        ))}
      </div>

      {/* Pure typographic center stage: word-by-word swap at 00 -> 25 -> 50 -> 75 -> 100 */}
      <div className={styles.phraseStage} aria-hidden="true">
        <div className={styles.phraseMask}>
          {activePhrases.map((line, idx) => (
            <div
              key={`phrase-${idx}`}
              ref={(element) => {
                phraseRefs.current[idx] = element;
              }}
              className={styles.phraseItem}
            >
              {line.split(/\s+/).map((word, wordIdx) => (
                <span key={`word-${idx}-${wordIdx}`} data-word="" className={styles.phraseWord}>
                  {word}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom travelling counter (00 -> 25 -> 50 -> 75 -> 100) + leading-edge progress line */}
      <div ref={counterLaneRef} className={`${styles.counterLane} ${styles.counterLaneHidden}`}>
        <div ref={carriageTrackRef} className={styles.carriageTrack}>
          {showProgressLine && (
            <div className={styles.progressRail} aria-hidden="true">
              <div ref={progressFillRef} className={styles.progressFill} />
            </div>
          )}
          <div ref={counterCarriageRef} className={styles.counterCarriage}>
            <div className={styles.odometerWrap} aria-label="Loading progress">
              <div ref={colHundredsRef} className={`${styles.digitCol} ${styles.hundredsCol}`}>
                <div ref={trackHundredsRef} className={styles.digitTrack}>
                  <span aria-hidden="true">&nbsp;</span>
                  <span>1</span>
                </div>
              </div>
              <div className={styles.digitCol}>
                <div ref={trackTensRef} className={styles.digitTrack}>
                  {ODOMETER_DIGITS.map((digit, idx) => (
                    <span key={`tens-${idx}`}>{digit}</span>
                  ))}
                </div>
              </div>
              <div className={styles.digitCol}>
                <div ref={trackOnesRef} className={styles.digitTrack}>
                  {ODOMETER_DIGITS.map((digit, idx) => (
                    <span key={`ones-${idx}`}>{digit}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet lone hero title in center + architectural bottom-center control dock */}
      <section ref={heroSectionRef} className={styles.heroSection}>
        {children ?? (
          <>
            <div className={styles.heroCenter}>
              <h1 ref={heroTitleRef} className={styles.heroTitle}>
                {title.split(/\s+/).map((word, idx) => (
                  <span key={`hero-word-${idx}`} data-hero-word="" className={styles.heroWord}>
                    {word}
                  </span>
                ))}
              </h1>
            </div>

            {showReplay && (
              <div ref={controlDockRef} className={styles.controlDock}>
                <div className={styles.variantGroup} role="radiogroup" aria-label="Reveal variant">
                  {VARIANT_OPTIONS.map((option) => {
                    const isSelected = activeVariant === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleSelectVariant(option.id)}
                        className={
                          isSelected
                            ? `${styles.variantTab} ${styles.variantTabActive}`
                            : styles.variantTab
                        }
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>

                <span className={styles.dockDivider} aria-hidden="true" />

                <button type="button" onClick={replay} className={styles.replayButton}>
                  <svg
                    className={styles.replayIcon}
                    width="14"
                    height="14"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3.2 7.5A4.8 4.8 0 1 1 4.6 11M3.2 7.5V3.8M3.2 7.5H6.8"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>Replay</span>
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export { HorizonLoader };
