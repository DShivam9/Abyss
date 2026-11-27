import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ParallaxColumnItem,
  ParallaxColumnProps,
  SelectedPrintState,
} from "./types";
import {
  COLUMN_CONFIGS,
  DEFAULT_LEFT_IMAGES,
  DEFAULT_PRINT_COPY,
  DEFAULT_RIGHT_IMAGES,
} from "./constants";
import { CardElementRefs, useColumnScroll } from "./motion";
import { InspectSpread } from "./InspectSpread";
import styles from "./styles.module.css";

interface NormalizedPrintItem {
  src: string;
  title: string;
  description: string;
}

type InspectPhase = "idle" | "clearing" | "open" | "restoring";

function normalizeItems(
  items: ParallaxColumnItem[] | undefined,
  fallback: string[]
): NormalizedPrintItem[] {
  const source = items && items.length > 0 ? items : fallback;
  return source.map((entry, idx) => {
    if (typeof entry === "string") {
      const copy = DEFAULT_PRINT_COPY[entry];
      return {
        src: entry,
        title: copy?.title ?? `Print ${idx + 1}`,
        description: copy?.description ?? "Editorial print study presented in full frame.",
      };
    }
    const copy = DEFAULT_PRINT_COPY[entry.src];
    return {
      src: entry.src,
      title: entry.title ?? copy?.title ?? `Print ${idx + 1}`,
      description:
        entry.description ?? copy?.description ?? "Editorial print study presented in full frame.",
    };
  });
}

export const ParallaxColumn: React.FC<ParallaxColumnProps> = ({
  leftImages,
  rightImages,
  className = "",
  style,
  onLifecycleChange,
  scrollProgress = 0,
  columnGap = 16,
  imageGap = 20,
  borderRadius = 0,
  parallaxIntensity = 1,
  rollIntensity = 1,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const columnRefs = useRef<(HTMLDivElement | null)[]>([]);
  const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardsRefs = useRef<CardElementRefs[][]>([[], []]);
  const phaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [phase, setPhase] = useState<InspectPhase>("idle");
  const [selectedPrint, setSelectedPrint] = useState<SelectedPrintState | null>(null);
  const [dismissOrderMap, setDismissOrderMap] = useState<Record<string, number>>({});
  const [visibleOtherCount, setVisibleOtherCount] = useState(0);

  useEffect(() => {
    onLifecycleChange?.("discovery");
    const timer = setTimeout(() => {
      onLifecycleChange?.("idle");
    }, 1000);
    return () => clearTimeout(timer);
  }, [onLifecycleChange]);

  useEffect(() => {
    return () => {
      if (phaseTimerRef.current) clearTimeout(phaseTimerRef.current);
    };
  }, []);

  const columnItemSets = useMemo(
    () => [
      normalizeItems(leftImages, DEFAULT_LEFT_IMAGES),
      normalizeItems(rightImages, DEFAULT_RIGHT_IMAGES),
    ],
    [leftImages, rightImages]
  );

  // Completely pause background rAF & repulsion physics during clearing, open, and restoring
  useColumnScroll({
    stageRef,
    columnRefs,
    trackRefs,
    cardsRefs,
    scrollProgress,
    imageGap,
    parallaxIntensity,
    rollIntensity,
    isPaused: phase !== "idle",
  });

  const handleCardClick = useCallback(
    (colIndex: number, imgIndex: number, item: NormalizedPrintItem, cardEl: HTMLDivElement) => {
      if (phase !== "idle" || !stageRef.current) return;

      const stageRect = stageRef.current.getBoundingClientRect();
      const cardRect = cardEl.getBoundingClientRect();
      const imgEl = cardEl.querySelector("img");
      const originImgTransform =
        imgEl?.style.transform || "translate3d(0, 0, 0) scale(1.32)";

      const clickedCenterX = cardRect.left + cardRect.width * 0.5;
      const clickedCenterY = cardRect.top + cardRect.height * 0.5;

      // Build unique sequential fade order for currently visible non-selected cards (farthest -> closest)
      const visibleOthers: { key: string; dist: number }[] = [];
      for (let c = 0; c < 2; c++) {
        const colCards = cardsRefs.current[c] ?? [];
        for (let i = 0; i < colCards.length; i++) {
          if (c === colIndex && i === imgIndex) continue;
          const el = colCards[i]?.card;
          if (!el) continue;
          const r = el.getBoundingClientRect();
          if (r.bottom < stageRect.top - 40 || r.top > stageRect.bottom + 40) continue;
          const dist = Math.hypot(
            r.left + r.width * 0.5 - clickedCenterX,
            r.top + r.height * 0.5 - clickedCenterY
          );
          visibleOthers.push({ key: `${c}-${i}`, dist });
        }
      }
      visibleOthers.sort((a, b) => b.dist - a.dist);

      const orderMap: Record<string, number> = {};
      visibleOthers.forEach((entry, idx) => {
        orderMap[entry.key] = idx;
      });
      setDismissOrderMap(orderMap);
      setVisibleOtherCount(visibleOthers.length);

      // Right column clicks move to flush Left; Left column clicks move to flush Right
      const targetSide = colIndex === 1 ? "left" : "right";

      const nextSelected: SelectedPrintState = {
        colIndex,
        imgIndex,
        src: item.src,
        title: item.title,
        description: item.description,
        originRect: {
          left: cardRect.left - stageRect.left,
          top: cardRect.top - stageRect.top,
          width: cardRect.width,
          height: cardRect.height,
        },
        originImgTransform,
        stageWidth: stageRect.width,
        stageHeight: stageRect.height,
        targetSide,
      };

      setSelectedPrint(nextSelected);

      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) {
        setPhase("open");
        return;
      }

      // Beat 1: Fade visible non-selected cards out one by one before hero begins its glide
      const clearDurationMs = Math.min(
        Math.max(visibleOthers.length * 110 + 340, 620),
        960
      );
      setPhase("clearing");
      if (phaseTimerRef.current) clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = setTimeout(() => {
        setPhase("open");
      }, clearDurationMs);
    },
    [phase]
  );

  // Close Beat 3: Keep selectedPrint & stagger map alive during "restoring" so cards fade back in smoothly (zero flash)
  const handleCloseComplete = useCallback(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setPhase("idle");
      setSelectedPrint(null);
      setDismissOrderMap({});
      return;
    }

    setPhase("restoring");
    const restoreDurationMs = Math.min(
      Math.max(visibleOtherCount * 90 + 380, 560),
      860
    );
    if (phaseTimerRef.current) clearTimeout(phaseTimerRef.current);
    phaseTimerRef.current = setTimeout(() => {
      setPhase("idle");
      setSelectedPrint(null);
      setDismissOrderMap({});
    }, restoreDurationMs);
  }, [visibleOtherCount]);

  const stageStyle = {
    ...style,
    "--column-gap": `${columnGap}px`,
    "--image-gap": `${imageGap}px`,
    "--card-radius": `${borderRadius}px`,
  } as React.CSSProperties;

  const isHidingOthers = phase === "clearing" || phase === "open";

  return (
    <div
      ref={stageRef}
      data-lenis-prevent
      className={`${styles.stage} ${className}`}
      style={stageStyle}
    >
      <div
        className={styles.columns}
        data-clearing={isHidingOthers ? "true" : "false"}
      >
        {COLUMN_CONFIGS.map((_, colIndex) => {
          const items = columnItemSets[colIndex];
          const loopedItems = [...items, ...items];

          return (
            <div
              key={colIndex}
              ref={(node) => {
                columnRefs.current[colIndex] = node;
              }}
              className={styles.column}
            >
              <div
                ref={(node) => {
                  trackRefs.current[colIndex] = node;
                }}
                className={styles.columnTrack}
              >
                {loopedItems.map((item, imgIndex) => {
                  const key = `${colIndex}-${imgIndex}`;
                  const isSelectedCard =
                    selectedPrint?.colIndex === colIndex &&
                    selectedPrint?.imgIndex === imgIndex;

                  const seqOrder = dismissOrderMap[key];
                  let delayMs = 0;
                  if (seqOrder !== undefined) {
                    if (phase === "restoring") {
                      // Reverse order on restore: closest cards reappear first, outer ones follow smoothly
                      delayMs = Math.max(visibleOtherCount - 1 - seqOrder, 0) * 90;
                    } else {
                      delayMs = seqOrder * 110;
                    }
                  }

                  return (
                    <div
                      key={`${key}-${item.src}`}
                      ref={(node) => {
                        if (!cardsRefs.current[colIndex]) cardsRefs.current[colIndex] = [];
                        if (!cardsRefs.current[colIndex][imgIndex]) {
                          cardsRefs.current[colIndex][imgIndex] = {
                            card: null,
                            image: null,
                            shadow: null,
                          };
                        }
                        cardsRefs.current[colIndex][imgIndex].card = node;
                      }}
                      className={styles.card}
                      data-selected={isSelectedCard ? "true" : "false"}
                      data-handed-off={isSelectedCard && phase === "open" ? "true" : "false"}
                      style={{ "--dismiss-delay": `${delayMs}ms` } as React.CSSProperties}
                      onClick={(event) =>
                        handleCardClick(colIndex, imgIndex, item, event.currentTarget)
                      }
                    >
                      <img
                        ref={(node) => {
                          if (!cardsRefs.current[colIndex]) cardsRefs.current[colIndex] = [];
                          if (!cardsRefs.current[colIndex][imgIndex]) {
                            cardsRefs.current[colIndex][imgIndex] = {
                              card: null,
                              image: null,
                              shadow: null,
                            };
                          }
                          cardsRefs.current[colIndex][imgIndex].image = node;
                        }}
                        src={item.src}
                        alt={item.title}
                        draggable={false}
                        decoding="async"
                        className={styles.cardImage}
                      />
                      <div
                        ref={(node) => {
                          if (!cardsRefs.current[colIndex]) cardsRefs.current[colIndex] = [];
                          if (!cardsRefs.current[colIndex][imgIndex]) {
                            cardsRefs.current[colIndex][imgIndex] = {
                              card: null,
                              image: null,
                              shadow: null,
                            };
                          }
                          cardsRefs.current[colIndex][imgIndex].shadow = node;
                        }}
                        className={styles.cardRollShadow}
                        aria-hidden="true"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {(phase === "clearing" || phase === "open") && selectedPrint && (
        <InspectSpread
          selected={selectedPrint}
          isReady={phase === "open"}
          onCloseComplete={handleCloseComplete}
        />
      )}
    </div>
  );
};

export default ParallaxColumn;
