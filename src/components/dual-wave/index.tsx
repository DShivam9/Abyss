"use client";

import { useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";

import {
  DEFAULT_FONT_FAMILY,
  DEFAULT_ITEMS,
  DEFAULT_MAX_BLUR,
  DEFAULT_MAX_ROTATION,
  DEFAULT_SCROLL_DAMPING,
  DEFAULT_SPACING,
  DEFAULT_WAVE_RANGE,
  MIN_SPACING,
  type DualWaveProps,
} from "./config";
import { useDualWave } from "./use-dual-wave";
import { computeCenterImageWidth } from "./wave-math";

import styles from "./styles.module.css";

const EDGE_BLUR_LAYERS = [
  { blurMultiplier: 1, zIndex: 1, stopStart: "60%", stopMid: "100%", stopEnd: null },
  { blurMultiplier: 3.5, zIndex: 2, stopStart: "30%", stopMid: "70%", stopEnd: "100%" },
  { blurMultiplier: 8, zIndex: 3, stopStart: "0%", stopMid: "35%", stopEnd: "70%" },
] as const;

function ProgressiveEdgeBlur({ maxBlur }: { maxBlur: number }) {
  if (maxBlur <= 0.1) return null;

  const height = Math.max(60, Math.min(220, maxBlur * 36));
  const blurScale = maxBlur / 2.5;

  const renderEdge = (direction: "to bottom" | "to top", positionClass: string) => (
    <div
      className={`absolute inset-x-0 ${positionClass} pointer-events-none z-30 overflow-hidden`}
      style={{ height: `${height}px` }}
    >
      {EDGE_BLUR_LAYERS.map((layer) => {
        const blurPx = (layer.blurMultiplier * blurScale).toFixed(2);
        const mask = layer.stopEnd
          ? `linear-gradient(${direction}, transparent ${layer.stopStart}, #000 ${layer.stopMid}, transparent ${layer.stopEnd})`
          : `linear-gradient(${direction}, transparent ${layer.stopStart}, #000 ${layer.stopMid})`;
        return (
          <div
            key={`${direction}-${layer.zIndex}`}
            className="absolute inset-0 pointer-events-none"
            style={{
              zIndex: layer.zIndex,
              backdropFilter: `blur(${blurPx}px)`,
              WebkitBackdropFilter: `blur(${blurPx}px)`,
              maskImage: mask,
              WebkitMaskImage: mask,
            }}
          />
        );
      })}
    </div>
  );

  return (
    <>
      {renderEdge("to bottom", "top-0")}
      {renderEdge("to top", "bottom-0")}
    </>
  );
}

export const DualWave = ({
  items,
  imageSrc,
  fontFamily: propFontFamily,
  amplitude,
  spacing: propSpacing,
  maxBlur: propMaxBlur,
  maxRotation: propMaxRotation,
  scrollDamping: propScrollDamping,
  wavePattern = "barrel",
  className = "",
  style,
  onLifecycleChange,
  isFullscreen = false,
}: DualWaveProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const centerImageFrameRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  const waveRange = amplitude !== undefined ? (amplitude / 60) * 100 : DEFAULT_WAVE_RANGE;
  const spacing = propSpacing !== undefined ? Math.max(MIN_SPACING, propSpacing) : DEFAULT_SPACING;
  const scrollDamping = propScrollDamping ?? DEFAULT_SCROLL_DAMPING;
  const maxBlur = propMaxBlur ?? DEFAULT_MAX_BLUR;
  const maxRotation = propMaxRotation ?? DEFAULT_MAX_ROTATION;
  const resolvedFontFamily = propFontFamily || DEFAULT_FONT_FAMILY;

  const displayItems = useMemo(() => {
    const base = items && items.length > 0 ? items : DEFAULT_ITEMS;
    const repeatCount = Math.max(4, Math.ceil(2600 / (base.length * 35)));
    const list: typeof base = [];
    for (let repeat = 0; repeat < repeatCount; repeat += 1) {
      for (let index = 0; index < base.length; index += 1) {
        list.push({ ...base[index], id: `${base[index].id}-${repeat}` });
      }
    }
    return list;
  }, [items]);

  const leftColumnItems = useMemo(
    () => displayItems.filter((_, idx) => idx % 2 === 0),
    [displayItems],
  );
  const rightColumnItems = useMemo(
    () => displayItems.filter((_, idx) => idx % 2 !== 0),
    [displayItems],
  );

  const { dimensions, activeImageIdx, jumpToItem } = useDualWave({
    containerRef,
    centerImageFrameRef,
    itemRefs,
    displayItems,
    leftColumnCount: leftColumnItems.length,
    rightColumnCount: rightColumnItems.length,
    isFullscreen,
    waveRange,
    spacing,
    scrollDamping,
    wavePattern,
    maxBlur,
    maxRotation,
    onLifecycleChange,
  });

  const imageWidth = computeCenterImageWidth(dimensions.width, isFullscreen);
  const imageHeight = Math.round(imageWidth * 1.34);
  const itemTextStyle = {
    fontFamily: resolvedFontFamily,
    fontWeight: 200,
    fontSize: isFullscreen ? "clamp(1.2rem, 2.8vw, 2.2rem)" : "clamp(1.0rem, 2.0vw, 1.6rem)",
  };

  return (
    <div ref={containerRef} className={`${styles.container} ${className}`} style={style}>
      <div className={styles.viewport}>
        {leftColumnItems.map((item, columnIndex) => {
          const originalIdx = columnIndex * 2;
          return (
            <div
              key={`${item.id}-${originalIdx}`}
              ref={(element) => {
                itemRefs.current[originalIdx] = element;
              }}
              className={`${styles.columnItem} ${styles.columnItemLeft}`}
              onClick={() => jumpToItem(originalIdx, true, columnIndex)}
            >
              <span className={styles.itemText} style={itemTextStyle}>
                {item.name}
              </span>
            </div>
          );
        })}

        <div
          ref={centerImageFrameRef}
          className={styles.centerImageFrame}
          style={{ width: `${imageWidth}px`, height: `${imageHeight}px` }}
        >
          <AnimatePresence mode="popLayout">
            <motion.div
              key={activeImageIdx}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1.0 }}
              exit={{ opacity: 0, scale: 1.03 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className={styles.centerImageInner}
            >
              <img
                src={encodeURI(displayItems[activeImageIdx]?.imageSrc || imageSrc || "")}
                alt={displayItems[activeImageIdx]?.name || "Active item"}
                className={styles.centerImage}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {rightColumnItems.map((item, columnIndex) => {
          const originalIdx = columnIndex * 2 + 1;
          return (
            <div
              key={`${item.id}-${originalIdx}`}
              ref={(element) => {
                itemRefs.current[originalIdx] = element;
              }}
              className={`${styles.columnItem} ${styles.columnItemRight}`}
              onClick={() => jumpToItem(originalIdx, false, columnIndex)}
            >
              <span className={styles.itemText} style={itemTextStyle}>
                {item.name}
              </span>
            </div>
          );
        })}

        <ProgressiveEdgeBlur maxBlur={maxBlur} />
      </div>
    </div>
  );
};

export default DualWave;
