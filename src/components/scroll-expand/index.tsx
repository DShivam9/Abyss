"use client";

import { FC, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import {
  DEFAULT_HEADLINE,
  DEFAULT_HERO_SPAN_PERCENT,
  DEFAULT_PANEL_GAP_PX,
  DEFAULT_PARALLAX_DEPTH,
  DEFAULT_SCROLL_EXPAND_ALT,
  DEFAULT_SCROLL_EXPAND_IMAGE,
  DEFAULT_SCROLL_PROMPT,
  DEFAULT_VARIANT,
  FORMATION_OPTIONS,
  VARIANT_PRESETS,
  type ScrollExpandProps,
  type ScrollExpandVariant,
} from "./config";
import { useScrollExpand } from "./use-scroll-expand";

import styles from "./styles.module.css";

export const ScrollExpand: FC<ScrollExpandProps> = ({
  imageSrc,
  imageAlt,
  items,
  headline = DEFAULT_HEADLINE,
  scrollPrompt = DEFAULT_SCROLL_PROMPT,
  outroHeadline,
  variant = DEFAULT_VARIANT,
  panelGap = DEFAULT_PANEL_GAP_PX,
  heroSpan = DEFAULT_HERO_SPAN_PERCENT,
  parallaxDepth = DEFAULT_PARALLAX_DEPTH,
  className = "",
  style,
  onLifecycleChange,
  onControlChange,
}) => {
  const rawMaskId = useId();
  const maskId = `scroll-expand-matte-${rawMaskId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const [activeVariant, setActiveVariant] = useState<ScrollExpandVariant>(variant);

  const rootRef = useRef<HTMLDivElement>(null);
  const introSectionRef = useRef<HTMLElement>(null);
  const introBlockRef = useRef<HTMLDivElement>(null);
  const introWordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const variantSelectorRef = useRef<HTMLDivElement>(null);
  const scrollPromptRef = useRef<HTMLParagraphElement>(null);
  const stageMosaicRef = useRef<HTMLElement>(null);
  const heroImgRef = useRef<HTMLImageElement>(null);
  const matteSvgRef = useRef<SVGSVGElement>(null);
  const rectTopLeftRef = useRef<SVGRectElement>(null);
  const rectTopRightRef = useRef<SVGRectElement>(null);
  const rectMidLeftRef = useRef<SVGRectElement>(null);
  const rectHeroRef = useRef<SVGRectElement>(null);
  const rectMidRightRef = useRef<SVGRectElement>(null);
  const rectBottomLeftRef = useRef<SVGRectElement>(null);
  const rectBottomRightRef = useRef<SVGRectElement>(null);
  const archPathRef = useRef<SVGPathElement>(null);
  const closingVeilRef = useRef<HTMLDivElement>(null);
  const closingWordRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const variantRef = useRef<ScrollExpandVariant>(activeVariant);
  const panelGapRef = useRef<number>(panelGap);
  const heroSpanRef = useRef<number>(heroSpan);
  const parallaxDepthRef = useRef<number>(parallaxDepth);
  const redrawRef = useRef<(() => void) | null>(null);

  const matteRects = useMemo(
    () => ({
      topLeft: rectTopLeftRef,
      topRight: rectTopRightRef,
      midLeft: rectMidLeftRef,
      hero: rectHeroRef,
      midRight: rectMidRightRef,
      bottomLeft: rectBottomLeftRef,
      bottomRight: rectBottomRightRef,
    }),
    [],
  );

  const introWords = useMemo(
    () => (headline ? headline.trim().split(/\s+/).filter(Boolean) : []),
    [headline],
  );

  const activePreset = VARIANT_PRESETS[activeVariant];
  const resolvedOutroHeadline = outroHeadline ?? activePreset.outroHeadline;

  const outroWords = useMemo(
    () => (resolvedOutroHeadline ? resolvedOutroHeadline.trim().split(/\s+/).filter(Boolean) : []),
    [resolvedOutroHeadline],
  );

  // Preload and decode all four formation WebP assets so switching 1 / 2 / 3 / 4 has zero decode stutter
  useEffect(() => {
    const preloaded = FORMATION_OPTIONS.map((preset) => {
      const image = new window.Image();
      image.src = preset.src;
      image.decode?.().catch(() => undefined);
      return image;
    });
    return () => {
      preloaded.length = 0;
    };
  }, []);

  // Keep internal activeVariant synced when parent or Tuning popover updates the variant prop
  useEffect(() => {
    setActiveVariant(variant);
  }, [variant]);

  // Mirror live control values into refs and redraw active frame without resetting scroll position
  useEffect(() => {
    closingWordRefs.current.length = outroWords.length;
    variantRef.current = activeVariant;
    panelGapRef.current = panelGap;
    heroSpanRef.current = heroSpan;
    parallaxDepthRef.current = parallaxDepth;
    redrawRef.current?.();
  }, [activeVariant, panelGap, heroSpan, parallaxDepth, outroWords]);

  const handleSelectVariant = useCallback(
    (nextVariant: ScrollExpandVariant) => {
      setActiveVariant(nextVariant);
      onControlChange?.("variant", nextVariant);
    },
    [onControlChange],
  );

  // Use each variant's curated photo unless the caller supplied a non-default custom image
  const isCustomImageProp = Boolean(imageSrc && imageSrc !== DEFAULT_SCROLL_EXPAND_IMAGE);
  const heroOverride = items?.find((item) => item.role === "hero") ?? items?.[0];
  const resolvedSrc =
    heroOverride?.src ??
    (isCustomImageProp ? imageSrc : activePreset.src) ??
    DEFAULT_SCROLL_EXPAND_IMAGE;
  const resolvedAlt =
    heroOverride?.alt ??
    (isCustomImageProp ? (imageAlt ?? DEFAULT_SCROLL_EXPAND_ALT) : activePreset.alt);

  useScrollExpand({
    rootRef,
    introSectionRef,
    introBlockRef,
    introWordRefs,
    variantSelectorRef,
    scrollPromptRef,
    stageMosaicRef,
    heroImgRef,
    matteSvgRef,
    matteRects,
    archPathRef,
    closingVeilRef,
    closingWordRefs,
    variantRef,
    panelGapRef,
    heroSpanRef,
    parallaxDepthRef,
    redrawRef,
    onLifecycleChange,
  });

  return (
    <div
      ref={rootRef}
      className={`${styles.root} ${className}`}
      style={style}
      tabIndex={0}
      role="region"
      aria-label={headline}
      data-lenis-prevent
    >
      {/* Layer 1: Full-bleed continuous photo + crisp rounded matte + word-by-word closing beat */}
      <section ref={stageMosaicRef} className={styles.stageMosaic}>
        <img ref={heroImgRef} src={resolvedSrc} alt={resolvedAlt} className={styles.unifiedPhoto} />

        <svg
          ref={matteSvgRef}
          className={styles.matteSvg}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <mask id={maskId}>
              <rect x="-8" y="-8" width="120%" height="120%" fill="white" />
              <rect ref={rectTopLeftRef} fill="black" />
              <rect ref={rectTopRightRef} fill="black" />
              <rect ref={rectMidLeftRef} fill="black" />
              <rect ref={rectHeroRef} fill="black" />
              <rect ref={rectMidRightRef} fill="black" />
              <rect ref={rectBottomLeftRef} fill="black" />
              <rect ref={rectBottomRightRef} fill="black" />
              <path ref={archPathRef} fill="black" />
            </mask>
          </defs>
          <rect
            x="-8"
            y="-8"
            width="120%"
            height="120%"
            fill="var(--stage-bg)"
            mask={`url(#${maskId})`}
          />
        </svg>

        <div ref={closingVeilRef} className={styles.closingVeil} aria-hidden="true" />

        {outroWords.length > 0 ? (
          <div className={styles.closingContent}>
            <h3 className={styles.closingHeadline} aria-label={resolvedOutroHeadline}>
              {outroWords.map((word, idx) => (
                <span key={`${activeVariant}-${word}-${idx}`} className={styles.closingWordMask}>
                  <span
                    ref={(node) => {
                      closingWordRefs.current[idx] = node;
                    }}
                    className={styles.closingWord}
                  >
                    {word}
                  </span>
                </span>
              ))}
            </h3>
          </div>
        ) : null}
      </section>

      {/* Layer 2: Centered NewBlack opening with 1 2 3 4 formation switcher and scroll down prompt */}
      <section ref={introSectionRef} className={styles.stageIntro}>
        <div ref={introBlockRef} className={styles.introBlock}>
          <h2 className={styles.introHeadline} aria-label={headline}>
            {introWords.map((word, idx) => (
              <span key={`${word}-${idx}`} className={styles.introWordMask}>
                <span
                  ref={(node) => {
                    introWordRefs.current[idx] = node;
                  }}
                  className={styles.introWord}
                >
                  {word}
                </span>
              </span>
            ))}
          </h2>

          <div
            ref={variantSelectorRef}
            className={styles.variantSelector}
            role="radiogroup"
            aria-label="Formation variant"
          >
            {FORMATION_OPTIONS.map((option) => {
              const isSelected = activeVariant === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={option.label}
                  onClick={() => handleSelectVariant(option.id)}
                  className={
                    isSelected
                      ? `${styles.variantButton} ${styles.variantButtonActive}`
                      : styles.variantButton
                  }
                >
                  {option.numeral}
                </button>
              );
            })}
          </div>

          {scrollPrompt ? (
            <p ref={scrollPromptRef} className={styles.scrollPrompt}>
              {scrollPrompt}
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
};

export default ScrollExpand;
