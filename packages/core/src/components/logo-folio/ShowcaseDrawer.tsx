"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShowcaseItem } from "./constants";
import { PlateShaderCanvas } from "./PlateShaderCanvas";
import styles from "./styles.module.css";

interface ShowcaseDrawerProps {
  items: ShowcaseItem[];
  activeIndex: number;
  item: ShowcaseItem;
  isVisible: boolean;
  prefersReducedMotion: boolean;
  onStep: (delta: number) => void;
  onSelectIndex: (index: number) => void;
}

interface DrawerAccentStyle extends React.CSSProperties {
  "--drawer-accent": string;
}

const SILK_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const FADE_IN_EASE: [number, number, number, number] = [0.33, 1, 0.68, 1];
const FADE_OUT_EASE: [number, number, number, number] = [0.4, 0, 0.2, 1];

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

          <div
            className={styles["showcase-control-dots"]}
            role="tablist"
            aria-label="Select item"
          >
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
            <p
              className={`${styles["showcase-plate-summary"]} ${styles["showcase-photo-reveal"]}`}
            >
              {item.summary}
            </p>

            {item.metadata && item.metadata.length > 0 ? (
              <ul
                className={`${styles["showcase-plate-metadata"]} ${styles["showcase-photo-reveal-delayed"]}`}
              >
                {item.metadata.map((entry) => (
                  <li key={entry.label} className={styles["showcase-plate-meta-row"]}>
                    <span className={styles["showcase-plate-meta-label"]}>
                      {entry.label}
                    </span>
                    <span className={styles["showcase-plate-meta-value"]}>
                      {entry.value}
                    </span>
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
