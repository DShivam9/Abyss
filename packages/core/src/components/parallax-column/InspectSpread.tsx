import React, { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { SelectedPrintState } from "./types";
import styles from "./styles.module.css";

interface InspectSpreadProps {
  selected: SelectedPrintState;
  isReady: boolean;
  onCloseComplete: () => void;
}

const EASE_GLIDE = "cubic-bezier(0.45, 0, 0.2, 1)";
const EASE_EXPAND = "cubic-bezier(0.22, 1, 0.36, 1)";

function computeTargetRect(selected: SelectedPrintState) {
  const { stageWidth, stageHeight, targetSide } = selected;
  if (stageWidth < 768) {
    return {
      left: 0,
      top: 0,
      width: stageWidth,
      height: Math.round(stageHeight * 0.48),
    };
  }

  const width = Math.round(stageWidth * 0.48);
  return {
    left: targetSide === "left" ? 0 : stageWidth - width,
    top: 0,
    width,
    height: stageHeight,
  };
}

export const InspectSpread: React.FC<InspectSpreadProps> = ({
  selected,
  isReady,
  onCloseComplete,
}) => {
  const heroFrameRef = useRef<HTMLDivElement>(null);
  const heroImageRef = useRef<HTMLImageElement>(null);
  const textPanelRef = useRef<HTMLDivElement>(null);
  const isClosingRef = useRef(false);
  const hasPlayedOpenRef = useRef(false);

  const targetRect = computeTargetRect(selected);

  // Exact inset cropping the final 48% x 100% hero box down to the clicked card's exact size
  const insetX = Math.max((targetRect.width - selected.originRect.width) * 0.5, 0);
  const insetY = Math.max((targetRect.height - selected.originRect.height) * 0.5, 0);
  const cardInsetClip = `inset(${insetY.toFixed(1)}px ${insetX.toFixed(1)}px ${insetY.toFixed(1)}px ${insetX.toFixed(1)}px)`;
  const fullInsetClip = "inset(0px 0px 0px 0px)";

  // Exact translate3d putting that clipped window dead-on-top of the clicked card's screen slot
  const originCenterX = selected.originRect.left + selected.originRect.width * 0.5;
  const originCenterY = selected.originRect.top + selected.originRect.height * 0.5;
  const targetCenterX = targetRect.left + targetRect.width * 0.5;
  const targetCenterY = targetRect.top + targetRect.height * 0.5;
  const startDx = originCenterX - targetCenterX;
  const startDy = originCenterY - targetCenterY;

  // Parse clicked card's exact inner parallax offset & scale so Beat 2A handoff has ZERO zoom/crop pop
  const parsedTransform = selected.originImgTransform.match(
    /translate3d\(\s*([-\d.]+)px,\s*([-\d.]+)px,\s*0(?:px)?\)\s*scale\(\s*([\d.]+)\s*\)/
  );
  const originImgTx = parsedTransform ? parseFloat(parsedTransform[1]) : 0;
  const originImgTy = parsedTransform ? parseFloat(parsedTransform[2]) : 0;
  const originCardScale = parsedTransform ? parseFloat(parsedTransform[3]) : 1.32;

  // Match the exact pixel size of the clicked card's inner image (no artificial 0.55 clamp)
  const exactStartScale =
    Math.max(
      selected.originRect.width / Math.max(targetRect.width, 1),
      selected.originRect.height / Math.max(targetRect.height, 1)
    ) * originCardScale;
  const startImgTransform = `translate3d(${originImgTx.toFixed(2)}px, ${originImgTy.toFixed(2)}px, 0) scale(${exactStartScale.toFixed(4)})`;

  // Beat 2A (GPU transform glide) -> Beat 2B (GPU clip-path 4-corner expand) -> Beat 3 (Word-by-word text)
  useLayoutEffect(() => {
    if (!isReady || hasPlayedOpenRef.current) return;
    hasPlayedOpenRef.current = true;

    const heroFrame = heroFrameRef.current;
    const heroImage = heroImageRef.current;
    const textPanel = textPanelRef.current;
    if (!heroFrame || !heroImage) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      heroFrame.style.transform = "translate3d(0px, 0px, 0)";
      heroFrame.style.clipPath = fullInsetClip;
      heroImage.style.transform = "translate3d(0px, 0px, 0) scale(1)";
      return;
    }

    // Beat 2A (0 -> 620ms): Pure GPU translate3d glide at exact card size to target half center
    heroFrame.animate(
      [
        {
          transform: `translate3d(${startDx.toFixed(1)}px, ${startDy.toFixed(1)}px, 0)`,
          clipPath: cardInsetClip,
        },
        {
          transform: "translate3d(0px, 0px, 0)",
          clipPath: cardInsetClip,
        },
      ],
      { duration: 620, easing: EASE_GLIDE, fill: "forwards" }
    );

    // Beat 2B (580 -> 1340ms): Pure GPU clip-path expansion outward evenly from all 4 corners
    heroFrame.animate(
      [
        { clipPath: cardInsetClip },
        { clipPath: fullInsetClip },
      ],
      { duration: 760, delay: 580, easing: EASE_EXPAND, fill: "forwards" }
    );

    // Inner photo holds exact 1:1 card crop during glide, then settles smoothly into full-bleed 1.0 during expand
    heroImage.animate(
      [
        { transform: startImgTransform },
        { transform: "translate3d(0px, 0px, 0) scale(1)" },
      ],
      { duration: 840, delay: 540, easing: EASE_EXPAND, fill: "both" }
    );

    // Beat 3 (starts at 1180ms as expansion settles): pure word-by-word heading + subheading + Close
    if (textPanel) {
      const words = textPanel.querySelectorAll<HTMLElement>("[data-word]");
      words.forEach((word, idx) => {
        word.animate(
          [
            { transform: "translate3d(0, 118%, 0)", opacity: 0 },
            { transform: "translate3d(0, 0, 0)", opacity: 1 },
          ],
          {
            duration: 560,
            delay: 1180 + idx * 38,
            easing: EASE_EXPAND,
            fill: "both",
          }
        );
      });

      const closeBtn = textPanel.querySelector<HTMLElement>("[data-close-btn]");
      closeBtn?.animate(
        [
          { opacity: 0, transform: "translate3d(0, 12px, 0) scale(0.94)" },
          { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
        ],
        {
          duration: 420,
          delay: 1200 + Math.min(words.length * 38, 420) + 80,
          easing: EASE_EXPAND,
          fill: "both",
        }
      );
    }
  }, [isReady, startDx, startDy, cardInsetClip, fullInsetClip, startImgTransform]);

  // Exact silky GPU reverse: Words out -> 4-corner clip contract -> GPU translate3d glide back
  const triggerClose = useCallback(() => {
    if (isClosingRef.current || !isReady) return;
    isClosingRef.current = true;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const heroFrame = heroFrameRef.current;
    const heroImage = heroImageRef.current;
    const textPanel = textPanelRef.current;

    if (prefersReduced || !heroFrame || !heroImage) {
      onCloseComplete();
      return;
    }

    // Close Beat 1 (0 -> 300ms): Words drop cleanly into masks, Close fades
    if (textPanel) {
      const words = textPanel.querySelectorAll<HTMLElement>("[data-word]");
      words.forEach((word, idx) => {
        word.animate(
          [
            { transform: "translate3d(0, 0, 0)", opacity: 1 },
            { transform: "translate3d(0, 118%, 0)", opacity: 0 },
          ],
          { duration: 280, delay: Math.min(idx * 12, 90), easing: EASE_EXPAND, fill: "forwards" }
        );
      });

      const closeBtn = textPanel.querySelector<HTMLElement>("[data-close-btn]");
      closeBtn?.animate(
        [
          { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
          { opacity: 0, transform: "translate3d(0, 8px, 0) scale(0.95)" },
        ],
        { duration: 220, easing: "ease-out", fill: "forwards" }
      );
    }

    // Close Beat 2A (220 -> 780ms): Pure GPU clip-path contract evenly from all 4 corners
    heroFrame.animate(
      [
        { clipPath: fullInsetClip },
        { clipPath: cardInsetClip },
      ],
      { duration: 560, delay: 220, easing: EASE_EXPAND, fill: "forwards" }
    );

    heroImage.animate(
      [
        { transform: "translate3d(0px, 0px, 0) scale(1)" },
        { transform: startImgTransform },
      ],
      { duration: 580, delay: 220, easing: EASE_EXPAND, fill: "forwards" }
    );

    // Close Beat 2B (740 -> 1260ms): Pure GPU translate3d glide smoothly back to frozen runway slot
    const returnAnim = heroFrame.animate(
      [
        { transform: "translate3d(0px, 0px, 0)" },
        { transform: `translate3d(${startDx.toFixed(1)}px, ${startDy.toFixed(1)}px, 0)` },
      ],
      { duration: 520, delay: 740, easing: EASE_GLIDE, fill: "forwards" }
    );

    returnAnim.onfinish = () => {
      onCloseComplete();
    };
  }, [isReady, startDx, startDy, cardInsetClip, fullInsetClip, startImgTransform, onCloseComplete]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") triggerClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [triggerClose]);

  const titleWords = selected.title.split(/\s+/).filter(Boolean);
  const bodyWords = selected.description.split(/\s+/).filter(Boolean);

  return (
    <div
      className={styles.inspectOverlay}
      data-ready={isReady ? "true" : "false"}
      role={isReady ? "dialog" : undefined}
      aria-modal={isReady ? "true" : undefined}
      aria-label={selected.title}
    >
      <div
        ref={heroFrameRef}
        className={styles.inspectHeroFrame}
        style={{
          left: `${targetRect.left}px`,
          top: `${targetRect.top}px`,
          width: `${targetRect.width}px`,
          height: `${targetRect.height}px`,
          transform: `translate3d(${startDx.toFixed(1)}px, ${startDy.toFixed(1)}px, 0)`,
          clipPath: cardInsetClip,
        }}
      >
        <img
          ref={heroImageRef}
          src={selected.src}
          alt={selected.title}
          draggable={false}
          decoding="sync"
          className={styles.inspectImage}
          style={{ transform: startImgTransform }}
        />
      </div>

      <div
        ref={textPanelRef}
        className={styles.inspectTextPanel}
        data-side={selected.targetSide}
      >
        <div className={styles.inspectTextInner}>
          <h2 className={styles.inspectHeading}>
            {titleWords.map((word, idx) => (
              <span key={`t-${idx}`} className={styles.wordMask}>
                <span data-word className={styles.wordInner}>
                  {word}
                </span>
              </span>
            ))}
          </h2>

          <p className={styles.inspectBody}>
            {bodyWords.map((word, idx) => (
              <span key={`b-${idx}`} className={styles.wordMask}>
                <span data-word className={styles.wordInner}>
                  {word}
                </span>
              </span>
            ))}
          </p>

          <button
            type="button"
            data-close-btn
            className={styles.inspectCloseButton}
            onClick={triggerClose}
            aria-label="Close"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden="true"
              className={styles.inspectCloseIcon}
            >
              <path
                d="M1 1L13 13M13 1L1 13"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="square"
              />
            </svg>
            <span>Close</span>
          </button>
        </div>
      </div>
    </div>
  );
};
