"use client";

import React, { useEffect, useRef } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import {
  FOCAL_SCALE_TRANSITION,
  FOCUS_SPRING_TRANSITION,
  ShowcaseItem,
  YIELD_OPACITY_EASE,
} from "./constants";
import { useIdleMotion } from "./use-idle-motion";
import styles from "./styles.module.css";

interface ShowcaseItemStyle extends React.CSSProperties {
  "--item-accent": string;
}

const MAX_THROW_VELOCITY = 1800;
const MAX_SPIN_VELOCITY = 520;
const SPIN_DEG_PER_PX = 0.48;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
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
    info: { offset: { x: number; y: number }; velocity: { x: number; y: number } }
  ) => void;
  onClick: (event: React.MouseEvent, index: number, item: ShowcaseItem) => void;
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
  const distanceFromActive =
    isFocused && activeIndex !== null ? Math.abs(index - activeIndex) : 0;
  const isFocalItem = isFocused && distanceFromActive === 0;
  const isRecessed = isFocused && !isFocalItem;
  const idleMode = !isFocused ? "rest" : isFocalItem ? item.id : "still";
  const idleMotion = useIdleMotion(
    idleMode,
    index,
    isDragging,
    prefersReducedMotion,
    isStageVisible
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
  const spinRotateX = useSpring(spinTargetX, {
    stiffness: 260,
    damping: 28,
    mass: 0.85,
  });
  const spinRotateY = useSpring(spinTargetY, {
    stiffness: 260,
    damping: 28,
    mass: 0.85,
  });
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

  // Symmetric hand-held fan geometry at rest (scales cleanly across 4 to 7+ marks)
  const deckMid = (totalItems - 1) / 2;
  const deckNorm = deckMid > 0 ? (index - deckMid) / deckMid : 0;
  const fanArchY = deckNorm * deckNorm * 72 - 26;
  const fanArchRotate = deckNorm * 16;

  const signedOffset =
    isFocused && activeIndex !== null ? index - activeIndex : 0;
  const focusedArcY =
    distanceFromActive === 0 ? -138 : distanceFromActive === 1 ? -32 : 54;
  const focusedArcRotate =
    distanceFromActive === 0
      ? 0
      : Math.sign(signedOffset) * (distanceFromActive === 1 ? 13 : 24);

  const targetScale = !isFocused ? 1 : isFocalItem ? 1.95 : 0.78;
  const targetOpacity = !isFocused ? 1 : isFocalItem ? 1 : 0.22;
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
    info: { offset: { x: number; y: number }; velocity: { x: number; y: number } }
  ) => {
    animate(localDragX, 0, {
      type: "spring",
      stiffness: 260,
      damping: 18,
      velocity: clamp(info.velocity.x, -MAX_THROW_VELOCITY, MAX_THROW_VELOCITY),
    });
    animate(localDragY, 0, {
      type: "spring",
      stiffness: 260,
      damping: 18,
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
    const dx = event.clientX - state.lastX;
    const dy = event.clientY - state.lastY;
    const dtSec = Math.max(0.004, (now - state.lastTime) / 1000);
    const deltaYDeg = dx * SPIN_DEG_PER_PX;
    const deltaXDeg = -dy * SPIN_DEG_PER_PX;

    spinTargetY.set(spinTargetY.get() + deltaYDeg);
    spinTargetX.set(spinTargetX.get() + deltaXDeg);
    state.velocityYDegPerSec =
      state.velocityYDegPerSec * 0.55 + (deltaYDeg / dtSec) * 0.45;
    state.velocityXDegPerSec =
      state.velocityXDegPerSec * 0.55 + (deltaXDeg / dtSec) * 0.45;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.lastTime = now;
  };

  const handleFocalPointerRelease = (
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    const state = spinStateRef.current;
    if (!state || !state.active || state.pointerId !== event.pointerId) return;

    spinStateRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const vx = clamp(state.velocityXDegPerSec, -MAX_SPIN_VELOCITY, MAX_SPIN_VELOCITY);
    const vy = clamp(state.velocityYDegPerSec, -MAX_SPIN_VELOCITY, MAX_SPIN_VELOCITY);

    const curX = spinTargetX.get();
    const curY = spinTargetY.get();
    const baseTurnX = Math.round(curX / 360) * 360;
    const baseTurnY = Math.round(curY / 360) * 360;

    // Cap flick coast to at most one clean 360deg rotation per axis
    const targetDegX = clamp(
      Math.round((curX + vx * 0.28) / 360) * 360,
      baseTurnX - 360,
      baseTurnX + 360
    );
    const targetDegY = clamp(
      Math.round((curY + vy * 0.28) / 360) * 360,
      baseTurnY - 360,
      baseTurnY + 360
    );

    animate(spinTargetX, targetDegX, {
      type: "spring",
      stiffness: 48,
      damping: 18,
      mass: 1.5,
      velocity: vx * 0.6,
    });
    animate(spinTargetY, targetDegY, {
      type: "spring",
      stiffness: 48,
      damping: 18,
      mass: 1.5,
      velocity: vy * 0.6,
    });
  };

  // Two-beat scene: center anchor arrives alone first, then outer marks fan out from behind it
  const unfurlDelay = 0.52 + Math.max(0, centerDist - 1) * 0.065;
  const collapseX = -(index - deckMid) * 145;
  const collapseY = -fanArchY;
  const collapseRotate = -fanArchRotate;
  const UNFURL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
  const UNFURL_FADE_EASE: [number, number, number, number] = [0.33, 1, 0.68, 1];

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
              y: { duration: 0.52, delay: 0.05, ease: UNFURL_EASE },
              scale: { duration: 0.52, delay: 0.05, ease: UNFURL_EASE },
              opacity: { duration: 0.36, delay: 0.05, ease: UNFURL_FADE_EASE },
            }
            : {
              x: { duration: 0.82, delay: unfurlDelay, ease: UNFURL_EASE },
              y: { duration: 0.82, delay: unfurlDelay, ease: UNFURL_EASE },
              rotate: { duration: 0.82, delay: unfurlDelay, ease: UNFURL_EASE },
              scale: { duration: 0.78, delay: unfurlDelay, ease: UNFURL_EASE },
              opacity: {
                duration: 0.24,
                delay: unfurlDelay + 0.02,
                ease: UNFURL_FADE_EASE,
              },
            }
      }
    >
      {/* Layer 1: Focus position, focal-plane scale, arc Y, and optical recess */}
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
              scale: isFocalItem
                ? FOCAL_SCALE_TRANSITION
                : FOCUS_SPRING_TRANSITION,
              opacity: {
                duration: 0.42,
                delay: pushDelay,
                ease: YIELD_OPACITY_EASE,
              },
            }
        }
      >
        {/* Layer 2: Velocity-projected drag and press only */}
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
          whileTap={
            prefersReducedMotion || isFocused ? undefined : { scale: 0.96 }
          }
          onPointerDown={handleFocalPointerDown}
          onPointerMove={handleFocalPointerMove}
          onPointerUp={handleFocalPointerRelease}
          onPointerCancel={handleFocalPointerRelease}
          onDragStart={handleInternalDragStart}
          onDragEnd={handleInternalDragEnd}
          onClick={(event) => onClick(event, index, item)}
        >
          {!isFocused && (
            <span className={styles["showcase-item-label"]}>{item.title}</span>
          )}
          {/* Layer 3: Pure CSS hover scale (never fights Framer focus scale) */}
          <span className={styles["showcase-item-hover-wrap"]}>
            {/* Layer 3.5: Focused all-direction 3D spin layer */}
            <motion.span
              className={styles["showcase-spin-layer"]}
              style={{ rotateX: spinRotateX, rotateY: spinRotateY }}
            >
              {/* Layer 4: 2x supersampled idle layer so 1.85x focus never upscales a 1x texture */}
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
