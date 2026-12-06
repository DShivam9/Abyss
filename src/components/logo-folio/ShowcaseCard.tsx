"use client";

import React, { useEffect, useRef } from "react";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";

import {
  FOCAL_SCALE,
  FOCAL_SCALE_TRANSITION,
  FOCUS_SPRING_TRANSITION,
  RECESSED_OPACITY,
  RECESSED_SCALE,
  SPIN_COAST_SPRING,
  SPIN_SPRING,
  THROW_RETURN_SPRING,
  YIELD_OPACITY_EASE,
  type ShowcaseItem,
} from "./config";
import { useIdleMotion } from "./use-logo-folio";

import { PlateShaderCanvas } from "./PlateShaderCanvas";

import styles from "./styles.module.css";

interface ShowcaseItemStyle extends React.CSSProperties {
  "--item-accent": string;
}

interface DrawerAccentStyle extends React.CSSProperties {
  "--drawer-accent": string;
}

interface ShowcaseItemCardProps {
  item: ShowcaseItem;
  index: number;
  totalItems: number;
  isFocused: boolean;
  activeIndex: number | null;
  draggingIndex: number | null;
  isSettling: boolean;
  hoverSuppressed: boolean;
  isStageVisible: boolean;
  prefersReducedMotion: boolean;
  focusOffsetX: number;
  onDragStart: (index: number) => void;
  onDragEnd: (
    item: ShowcaseItem,
    event: PointerEvent | MouseEvent | TouchEvent,
    info: { offset: { x: number; y: number }; velocity: { x: number; y: number } },
  ) => void;
  onClick: (event: React.MouseEvent, index: number, item: ShowcaseItem) => void;
}

interface ShowcaseDrawerProps {
  items: ShowcaseItem[];
  activeIndex: number;
  item: ShowcaseItem;
  isVisible: boolean;
  prefersReducedMotion: boolean;
  onStep: (delta: number) => void;
  onSelectIndex: (index: number) => void;
}

const MAX_THROW_VELOCITY = 1800;
const MAX_SPIN_VELOCITY = 520;
const SPIN_DEG_PER_PX = 0.48;
const SILK_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const FADE_IN_EASE: [number, number, number, number] = [0.33, 1, 0.68, 1];
const FADE_OUT_EASE: [number, number, number, number] = [0.4, 0, 0.2, 1];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export const ShowcaseItemCard = React.memo(function ShowcaseItemCard({
  item,
  index,
  totalItems,
  isFocused,
  activeIndex,
  draggingIndex,
  isSettling,
  hoverSuppressed,
  isStageVisible,
  prefersReducedMotion,
  focusOffsetX,
  onDragStart,
  onDragEnd,
  onClick,
}: ShowcaseItemCardProps) {
  const isDragging = draggingIndex === index;
  const distanceFromActive = isFocused && activeIndex !== null ? Math.abs(index - activeIndex) : 0;
  const isFocalItem = isFocused && distanceFromActive === 0;
  const isRecessed = isFocused && !isFocalItem;
  const idleMode = !isFocused ? "rest" : isFocalItem ? item.id : "still";
  const idleMotion = useIdleMotion(
    idleMode,
    index,
    isDragging,
    prefersReducedMotion,
    isStageVisible,
  );

  // Separate X/Y motion values so release velocity projects momentum and stays catchable mid-air
  const localDragX = useMotionValue(0);
  const localDragY = useMotionValue(0);
  const dragVelocityX = useVelocity(localDragX);
  const rawTilt = useTransform(dragVelocityX, [-1400, 0, 1400], [-8, 0, 8]);
  const tiltRotate = useSpring(rawTilt, { stiffness: 280, damping: 22 });

  // Dedicated 3D all-direction spin with spring tension so rotation feels weighted, not instant
  const spinTargetX = useMotionValue(0);
  const spinTargetY = useMotionValue(0);
  const spinRotateX = useSpring(spinTargetX, SPIN_SPRING);
  const spinRotateY = useSpring(spinTargetY, SPIN_SPRING);
  const spinStateRef = useRef<{
    active: boolean;
    pointerId: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    velocityXDegPerSec: number;
    velocityYDegPerSec: number;
  } | null>(null);

  useEffect(() => {
    if (!isFocalItem) {
      spinStateRef.current = null;
      const nearestFrontX = Math.round(spinTargetX.get() / 360) * 360;
      const nearestFrontY = Math.round(spinTargetY.get() / 360) * 360;
      if (spinTargetX.get() !== nearestFrontX) {
        animate(spinTargetX, nearestFrontX, FOCUS_SPRING_TRANSITION);
      }
      if (spinTargetY.get() !== nearestFrontY) {
        animate(spinTargetY, nearestFrontY, FOCUS_SPRING_TRANSITION);
      }
    }
  }, [isFocalItem, spinTargetX, spinTargetY]);

  const deckMid = (totalItems - 1) / 2;
  const deckNorm = deckMid > 0 ? (index - deckMid) / deckMid : 0;
  const fanArchY = deckNorm * deckNorm * 72 - 26;
  const fanArchRotate = deckNorm * 16;

  const signedOffset = isFocused && activeIndex !== null ? index - activeIndex : 0;
  const focusedArcY = distanceFromActive === 0 ? -138 : distanceFromActive === 1 ? -32 : 54;
  const focusedArcRotate =
    distanceFromActive === 0 ? 0 : Math.sign(signedOffset) * (distanceFromActive === 1 ? 13 : 24);

  const targetScale = !isFocused ? 1 : isFocalItem ? FOCAL_SCALE : RECESSED_SCALE;
  const targetOpacity = !isFocused ? 1 : isFocalItem ? 1 : RECESSED_OPACITY;
  const targetY = !isFocused ? fanArchY : focusedArcY;
  const targetRotate = !isFocused ? fanArchRotate : focusedArcRotate;
  const pushDelay = isFocused ? Math.min(distanceFromActive, 2) * 0.035 : 0;

  const centerDist = Math.abs(index - deckMid);
  const isCenterItem = centerDist < 0.5;

  const accentStyle: ShowcaseItemStyle = {
    "--item-accent": item.accentColor,
    zIndex: isDragging
      ? totalItems + 10
      : isFocalItem
        ? totalItems + 5
        : totalItems - Math.round(centerDist),
  };

  const handleInternalDragStart = () => {
    localDragX.stop();
    localDragY.stop();
    onDragStart(index);
  };

  const handleInternalDragEnd = (
    event: PointerEvent | MouseEvent | TouchEvent,
    info: { offset: { x: number; y: number }; velocity: { x: number; y: number } },
  ) => {
    animate(localDragX, 0, {
      ...THROW_RETURN_SPRING,
      velocity: clamp(info.velocity.x, -MAX_THROW_VELOCITY, MAX_THROW_VELOCITY),
    });
    animate(localDragY, 0, {
      ...THROW_RETURN_SPRING,
      velocity: clamp(info.velocity.y, -MAX_THROW_VELOCITY, MAX_THROW_VELOCITY),
    });
    onDragEnd(item, event, info);
  };

  const handleFocalPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    localDragX.stop();
    localDragY.stop();

    if (!isFocalItem || prefersReducedMotion) return;
    event.stopPropagation();
    spinTargetX.stop();
    spinTargetY.stop();
    spinTargetX.set(spinRotateX.get());
    spinTargetY.set(spinRotateY.get());
    event.currentTarget.setPointerCapture(event.pointerId);
    spinStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
      lastTime: performance.now(),
      velocityXDegPerSec: 0,
      velocityYDegPerSec: 0,
    };
  };

  const handleFocalPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const state = spinStateRef.current;
    if (!state || !state.active || state.pointerId !== event.pointerId) return;

    const now = performance.now();
    const deltaX = event.clientX - state.lastX;
    const deltaY = event.clientY - state.lastY;
    const dtSec = Math.max(0.004, (now - state.lastTime) / 1000);
    const deltaYDeg = deltaX * SPIN_DEG_PER_PX;
    const deltaXDeg = -deltaY * SPIN_DEG_PER_PX;

    spinTargetY.set(spinTargetY.get() + deltaYDeg);
    spinTargetX.set(spinTargetX.get() + deltaXDeg);
    state.velocityYDegPerSec = state.velocityYDegPerSec * 0.55 + (deltaYDeg / dtSec) * 0.45;
    state.velocityXDegPerSec = state.velocityXDegPerSec * 0.55 + (deltaXDeg / dtSec) * 0.45;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.lastTime = now;
  };

  const handleFocalPointerRelease = (event: React.PointerEvent<HTMLButtonElement>) => {
    const state = spinStateRef.current;
    if (!state || !state.active || state.pointerId !== event.pointerId) return;

    spinStateRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const velocityX = clamp(state.velocityXDegPerSec, -MAX_SPIN_VELOCITY, MAX_SPIN_VELOCITY);
    const velocityY = clamp(state.velocityYDegPerSec, -MAX_SPIN_VELOCITY, MAX_SPIN_VELOCITY);

    const currentX = spinTargetX.get();
    const currentY = spinTargetY.get();
    const baseTurnX = Math.round(currentX / 360) * 360;
    const baseTurnY = Math.round(currentY / 360) * 360;

    const targetDegX = clamp(
      Math.round((currentX + velocityX * 0.28) / 360) * 360,
      baseTurnX - 360,
      baseTurnX + 360,
    );
    const targetDegY = clamp(
      Math.round((currentY + velocityY * 0.28) / 360) * 360,
      baseTurnY - 360,
      baseTurnY + 360,
    );

    animate(spinTargetX, targetDegX, {
      ...SPIN_COAST_SPRING,
      velocity: velocityX * 0.6,
    });
    animate(spinTargetY, targetDegY, {
      ...SPIN_COAST_SPRING,
      velocity: velocityY * 0.6,
    });
  };

  const unfurlDelay = 0.52 + Math.max(0, centerDist - 1) * 0.065;
  const collapseX = -(index - deckMid) * 145;
  const collapseY = -fanArchY;
  const collapseRotate = -fanArchRotate;

  return (
    <motion.li
      className={styles["showcase-anchor"]}
      style={accentStyle}
      initial={
        prefersReducedMotion
          ? { opacity: 0 }
          : isCenterItem
            ? { x: 0, y: 42, rotate: 0, scale: 0.84, opacity: 0 }
            : {
                x: collapseX,
                y: collapseY,
                rotate: collapseRotate,
                scale: 0.88,
                opacity: 0,
              }
      }
      animate={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
      transition={
        prefersReducedMotion
          ? { duration: 0.2 }
          : isCenterItem
            ? {
                y: { duration: 0.52, delay: 0.05, ease: SILK_EASE },
                scale: { duration: 0.52, delay: 0.05, ease: SILK_EASE },
                opacity: { duration: 0.36, delay: 0.05, ease: FADE_IN_EASE },
              }
            : {
                x: { duration: 0.82, delay: unfurlDelay, ease: SILK_EASE },
                y: { duration: 0.82, delay: unfurlDelay, ease: SILK_EASE },
                rotate: { duration: 0.82, delay: unfurlDelay, ease: SILK_EASE },
                scale: { duration: 0.78, delay: unfurlDelay, ease: SILK_EASE },
                opacity: {
                  duration: 0.24,
                  delay: unfurlDelay + 0.02,
                  ease: FADE_IN_EASE,
                },
              }
      }
    >
      <motion.div
        className={styles["showcase-focus-layer"]}
        data-recessed={isRecessed ? "true" : "false"}
        animate={{
          x: isFocused ? focusOffsetX : 0,
          y: targetY,
          rotate: targetRotate,
          scale: targetScale,
          opacity: targetOpacity,
        }}
        transition={
          prefersReducedMotion
            ? { duration: 0.15 }
            : {
                x: isFocused
                  ? { ...FOCUS_SPRING_TRANSITION, delay: pushDelay }
                  : FOCUS_SPRING_TRANSITION,
                y: FOCUS_SPRING_TRANSITION,
                rotate: FOCUS_SPRING_TRANSITION,
                scale: isFocalItem ? FOCAL_SCALE_TRANSITION : FOCUS_SPRING_TRANSITION,
                opacity: {
                  duration: 0.42,
                  delay: pushDelay,
                  ease: YIELD_OPACITY_EASE,
                },
              }
        }
      >
        <motion.button
          type="button"
          className={styles["showcase-item-button"]}
          data-focused={isFocused ? "true" : "false"}
          data-focal={isFocalItem ? "true" : "false"}
          data-dragging={isDragging || isSettling ? "true" : "false"}
          data-hover-suppressed={hoverSuppressed ? "true" : "false"}
          aria-label={item.title}
          aria-pressed={isFocalItem}
          drag={!prefersReducedMotion && !isFocused}
          dragMomentum={false}
          style={{
            x: localDragX,
            y: localDragY,
            rotate: prefersReducedMotion || isFocused ? 0 : tiltRotate,
          }}
          whileTap={prefersReducedMotion || isFocused ? undefined : { scale: 0.96 }}
          onPointerDown={handleFocalPointerDown}
          onPointerMove={handleFocalPointerMove}
          onPointerUp={handleFocalPointerRelease}
          onPointerCancel={handleFocalPointerRelease}
          onDragStart={handleInternalDragStart}
          onDragEnd={handleInternalDragEnd}
          onClick={(event) => onClick(event, index, item)}
        >
          {!isFocused && <span className={styles["showcase-item-label"]}>{item.title}</span>}
          <span className={styles["showcase-item-hover-wrap"]}>
            <motion.span
              className={styles["showcase-spin-layer"]}
              style={{ rotateX: spinRotateX, rotateY: spinRotateY }}
            >
              <span className={styles["showcase-media-sizer"]}>
                <img
                  src={item.imageSrc}
                  alt=""
                  aria-hidden="true"
                  width={252}
                  height={252}
                  draggable={false}
                  className={styles["showcase-item-sizer-img"]}
                />
                <span className={styles["showcase-media-upsample"]}>
                  <motion.img
                    src={item.imageSrc}
                    alt={item.imageAlt}
                    width={504}
                    height={504}
                    draggable={false}
                    data-item-id={item.id}
                    style={idleMotion}
                    className={styles["showcase-item-media"]}
                  />
                </span>
              </span>
            </motion.span>
          </span>
        </motion.button>
      </motion.div>
    </motion.li>
  );
});

export const ShowcaseDrawer = React.memo(function ShowcaseDrawer({
  items,
  activeIndex,
  item,
  isVisible,
  prefersReducedMotion,
  onStep,
  onSelectIndex,
}: ShowcaseDrawerProps) {
  const accentStyle: DrawerAccentStyle = {
    "--drawer-accent": item.accentColor,
    pointerEvents: isVisible ? "auto" : "none",
  };

  return (
    <motion.aside
      className={styles["showcase-plate"]}
      style={accentStyle}
      aria-label={`${item.title} details`}
      aria-hidden={!isVisible}
      initial={false}
      animate={
        isVisible
          ? prefersReducedMotion
            ? { opacity: 1, x: "-50%" }
            : { opacity: 1, x: "-50%", y: 0, scale: 1 }
          : prefersReducedMotion
            ? { opacity: 0, x: "-50%" }
            : { opacity: 0, x: "-50%", y: 10, scale: 0.95 }
      }
      transition={
        prefersReducedMotion
          ? { duration: 0.16 }
          : isVisible
            ? {
                y: { duration: 0.5, delay: 0.04, ease: SILK_EASE },
                scale: { duration: 0.5, delay: 0.04, ease: SILK_EASE },
                opacity: { duration: 0.38, delay: 0.04, ease: FADE_IN_EASE },
              }
            : {
                y: { duration: 0.28, ease: FADE_OUT_EASE },
                scale: { duration: 0.28, ease: FADE_OUT_EASE },
                opacity: { duration: 0.24, ease: FADE_OUT_EASE },
              }
      }
      onClick={(event) => event.stopPropagation()}
    >
      <PlateShaderCanvas
        itemId={item.id}
        accentColor={item.accentColor}
        isVisible={isVisible}
        prefersReducedMotion={prefersReducedMotion}
      />

      <div className={styles["showcase-plate-header"]}>
        <AnimatePresence mode="wait">
          <motion.h2
            key={item.id}
            className={styles["showcase-plate-title"]}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, letterSpacing: "0.14em", filter: "blur(6px)" }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, letterSpacing: "-0.025em", filter: "blur(0px)" }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.14 } }
                : {
                    opacity: 0,
                    letterSpacing: "0.06em",
                    filter: "blur(4px)",
                    transition: { duration: 0.18, ease: FADE_OUT_EASE },
                  }
            }
            transition={{
              letterSpacing: { duration: 0.56, ease: SILK_EASE },
              filter: { duration: 0.48, ease: SILK_EASE },
              opacity: { duration: 0.36, ease: FADE_IN_EASE },
            }}
          >
            {item.title}
          </motion.h2>
        </AnimatePresence>

        <div className={styles["showcase-plate-controls"]}>
          <button
            type="button"
            className={styles["showcase-control-button"]}
            aria-label="Previous item"
            onClick={(event) => {
              event.stopPropagation();
              onStep(-1);
            }}
          >
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M10 3.5L5.5 8L10 12.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <div className={styles["showcase-control-dots"]} role="tablist" aria-label="Select item">
            {items.map((entry, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Select ${entry.title}`}
                  className={styles["showcase-control-dot-hit"]}
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectIndex(idx);
                  }}
                >
                  <span
                    className={styles["showcase-control-dot"]}
                    data-active={isCurrent ? "true" : "false"}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className={styles["showcase-control-button"]}
            aria-label="Next item"
            onClick={(event) => {
              event.stopPropagation();
              onStep(1);
            }}
          >
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M6 3.5L10.5 8L6 12.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      <div className={styles["showcase-plate-body"]}>
        <AnimatePresence mode="wait">
          <motion.div
            key={item.id}
            className={styles["showcase-plate-copy"]}
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.14 } }
                : {
                    opacity: 0,
                    filter: "blur(2.5px)",
                    transition: { duration: 0.18, ease: FADE_OUT_EASE },
                  }
            }
          >
            <p className={`${styles["showcase-plate-summary"]} ${styles["showcase-photo-reveal"]}`}>
              {item.summary}
            </p>

            {item.metadata && item.metadata.length > 0 ? (
              <ul
                className={`${styles["showcase-plate-metadata"]} ${styles["showcase-photo-reveal-delayed"]}`}
              >
                {item.metadata.map((entry) => (
                  <li key={entry.label} className={styles["showcase-plate-meta-row"]}>
                    <span className={styles["showcase-plate-meta-label"]}>{entry.label}</span>
                    <span className={styles["showcase-plate-meta-value"]}>{entry.value}</span>
                  </li>
                ))}
              </ul>
            ) : item.note ? (
              <p
                className={`${styles["showcase-plate-note"]} ${styles["showcase-photo-reveal-delayed"]}`}
              >
                {item.note}
              </p>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.aside>
  );
});
