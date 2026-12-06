"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

import {
  DEFAULT_SHOWCASE_ITEMS,
  DRAG_CLICK_THRESHOLD_PX,
  FOCUS_SPREAD_PX,
  FOCUS_SPRING_TRANSITION,
  SETTLE_DURATION_MS,
  type LogoFolioProps,
  type ShowcaseItem,
} from "./config";
import { playCloseSound, playSelectSound, playStepSound, playUnfurlSound } from "./use-logo-folio";

import { ShowcaseDrawer, ShowcaseItemCard } from "./ShowcaseCard";

import styles from "./styles.module.css";

export function LogoFolio({
  items = DEFAULT_SHOWCASE_ITEMS,
  sound = true,
  className = "",
  style,
  onLifecycleChange,
  onSelectItem,
}: LogoFolioProps) {
  const motionReduced = useReducedMotion();
  const prefersReducedMotion =
    Boolean(motionReduced) ||
    (typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));

  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [settlingId, setSettlingId] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [lastActiveIndex, setLastActiveIndex] = useState(0);
  const [hoverSuppressed, setHoverSuppressed] = useState(false);
  const [isStageInView, setIsStageInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);

  const stageRef = useRef<HTMLElement | null>(null);
  const rowRef = useRef<HTMLUListElement | null>(null);
  const itemCentersRef = useRef<number[]>([]);
  const wasDraggedRef = useRef(false);
  const settleTimerRef = useRef<number | null>(null);
  const closeLockUntilRef = useRef(0);
  const activeIndexRef = useRef<number | null>(null);
  activeIndexRef.current = activeIndex;

  const isStageActive = isStageInView && isTabVisible;
  const isFocused = activeIndex !== null;
  const displayIndex = activeIndex ?? lastActiveIndex;
  const displayItem = items[displayIndex] ?? items[0] ?? null;

  // Measure resting centers once on mount and on resize so clicks never force layout reads
  useEffect(() => {
    const rowElement = rowRef.current;
    if (!rowElement) return;

    const measureCenters = () => {
      const rowMidpoint = rowElement.offsetWidth / 2;
      const centers: number[] = [];
      for (let i = 0; i < rowElement.children.length; i++) {
        const listItem = rowElement.children[i] as HTMLElement;
        centers.push(listItem.offsetLeft + listItem.offsetWidth / 2 - rowMidpoint);
      }
      itemCentersRef.current = centers;
    };

    measureCenters();
    const observer = new ResizeObserver(measureCenters);
    observer.observe(rowElement);
    return () => observer.disconnect();
  }, [items.length]);

  // Pause idle RAF + WebGL shader when stage leaves viewport or tab hides
  useEffect(() => {
    const stageElement = stageRef.current;
    if (!stageElement || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsStageInView(entry.isIntersecting);
      },
      { threshold: 0.01 },
    );
    observer.observe(stageElement);

    const handleVisibilityChange = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // Announce initial idle lifecycle and play entrance unfurl cue
  useEffect(() => {
    onLifecycleChange?.("idle");
    if (sound) playUnfurlSound();
    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, [sound, onLifecycleChange]);

  const closeFocus = useCallback(() => {
    if (sound) playCloseSound();
    closeLockUntilRef.current = performance.now() + SETTLE_DURATION_MS;
    setHoverSuppressed(true);
    setActiveIndex(null);
    onLifecycleChange?.("recovery");
    onSelectItem?.(null);
  }, [sound, onLifecycleChange, onSelectItem]);

  const handleStep = useCallback(
    (delta: number) => {
      const current = activeIndexRef.current;
      if (current === null) return;
      if (sound) playStepSound();
      const nextIndex = (current + delta + items.length) % items.length;
      setActiveIndex(nextIndex);
      setLastActiveIndex(nextIndex);
      onSelectItem?.(items[nextIndex]);
    },
    [items, sound, onSelectItem],
  );

  const handleSelectIndex = useCallback(
    (idx: number) => {
      if (sound && idx !== activeIndexRef.current) playStepSound();
      setActiveIndex(idx);
      setLastActiveIndex(idx);
      onSelectItem?.(items[idx]);
    },
    [items, sound, onSelectItem],
  );

  // Allow keyboard stepping and Escape close while a mark is focused
  useEffect(() => {
    if (!isFocused) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeFocus();
      } else if (event.key === "ArrowRight") {
        handleStep(1);
      } else if (event.key === "ArrowLeft") {
        handleStep(-1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFocused, handleStep, closeFocus]);

  const handleDragStart = useCallback(
    (index: number) => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      setSettlingId(null);
      wasDraggedRef.current = true;
      setDraggingIndex(index);
      onLifecycleChange?.("buildUp");
    },
    [onLifecycleChange],
  );

  const handleDragEnd = useCallback(
    (
      item: ShowcaseItem,
      event: PointerEvent | MouseEvent | TouchEvent,
      info: { offset: { x: number; y: number } },
    ) => {
      setDraggingIndex(null);
      setSettlingId(item.id);
      settleTimerRef.current = window.setTimeout(() => {
        setSettlingId((prev) => (prev === item.id ? null : prev));
        settleTimerRef.current = null;
      }, SETTLE_DURATION_MS);

      onLifecycleChange?.("recovery");

      if (event.target instanceof HTMLElement) {
        event.target.blur();
      }

      if (Math.hypot(info.offset.x, info.offset.y) > DRAG_CLICK_THRESHOLD_PX) {
        wasDraggedRef.current = true;
      }
      window.setTimeout(() => {
        wasDraggedRef.current = false;
      }, 0);
    },
    [onLifecycleChange],
  );

  const handleItemClick = useCallback(
    (event: React.MouseEvent, index: number, item: ShowcaseItem) => {
      event.stopPropagation();
      if (wasDraggedRef.current) {
        wasDraggedRef.current = false;
        return;
      }

      const current = activeIndexRef.current;
      if (sound) {
        if (current === null) {
          playSelectSound();
        } else if (current !== index) {
          playStepSound();
        }
      }
      setActiveIndex(index);
      setLastActiveIndex(index);
      onLifecycleChange?.("peak");
      onSelectItem?.(item);
    },
    [sound, onLifecycleChange, onSelectItem],
  );

  const rowShiftX =
    isFocused && activeIndex !== null ? -(itemCentersRef.current[activeIndex] ?? 0) : 0;

  return (
    <section
      ref={stageRef}
      className={`${styles["showcase-stage"]} ${className}`}
      style={style}
      aria-label="Interactive media showcase"
      onPointerMove={() => {
        if (hoverSuppressed && performance.now() >= closeLockUntilRef.current) {
          setHoverSuppressed(false);
        }
      }}
      onClick={() => {
        if (isFocused) closeFocus();
      }}
    >
      <div className={styles["showcase-canvas"]}>
        <motion.ul
          ref={rowRef}
          className={styles["showcase-row"]}
          animate={{ x: rowShiftX }}
          transition={prefersReducedMotion ? { duration: 0.15 } : FOCUS_SPRING_TRANSITION}
        >
          {items.map((item, index) => {
            const offsetFromActive = isFocused && activeIndex !== null ? index - activeIndex : 0;
            const focusOffsetX = isFocused ? offsetFromActive * FOCUS_SPREAD_PX : 0;

            return (
              <ShowcaseItemCard
                key={item.id}
                item={item}
                index={index}
                totalItems={items.length}
                isFocused={isFocused}
                activeIndex={activeIndex}
                draggingIndex={draggingIndex}
                isSettling={settlingId === item.id}
                hoverSuppressed={hoverSuppressed}
                isStageVisible={isStageActive}
                prefersReducedMotion={prefersReducedMotion}
                focusOffsetX={focusOffsetX}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onClick={handleItemClick}
              />
            );
          })}
        </motion.ul>
      </div>

      {displayItem && (
        <ShowcaseDrawer
          items={items}
          activeIndex={displayIndex}
          item={displayItem}
          isVisible={isFocused && isStageActive}
          prefersReducedMotion={prefersReducedMotion}
          onStep={handleStep}
          onSelectIndex={handleSelectIndex}
        />
      )}
    </section>
  );
}

export default LogoFolio;
export * from "./config";
