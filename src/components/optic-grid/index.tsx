"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { OpticGridProps, OpticGridMode, OpticGridFx, OpticGridScale } from "./types";
import { SCALE_LEVELS, LAYOUT_MODES, FX_OPTIONS, DEFAULT_OPTIC_IMAGES } from "./constants";
import { useOpticGrid } from "./use-optic-grid";
import styles from "./styles.module.css";

export * from "./types";
export * from "./constants";

export const OpticGrid: React.FC<OpticGridProps> = ({
  defaultMode = "contact",
  defaultFx = "none",
  defaultScale = "75",
  showControls = true,
  className = "",
  style,
  onLifecycleChange,
}) => {
  const [mode, setMode] = useState<OpticGridMode>(defaultMode);
  const [fx, setFx] = useState<OpticGridFx>(defaultFx);
  const [scale, setScale] = useState<OpticGridScale>(defaultScale);
  const [layoutDropdownOpen, setLayoutDropdownOpen] = useState(false);
  const [fxDropdownOpen, setFxDropdownOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const topBarRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);

  const { isIntroRunning, applyTransition } = useOpticGrid({
    fx,
    rootRef,
    topBarRef,
    gridRef,
    imgRefs,
    onLifecycleChange,
  });

  const handleSelectMode = useCallback(
    (newMode: OpticGridMode) => {
      if (newMode === mode) {
        setLayoutDropdownOpen(false);
        return;
      }
      applyTransition(() => {
        if (gridRef.current) gridRef.current.dataset.mode = newMode;
        setMode(newMode);
      }, newMode !== "contact");
      setLayoutDropdownOpen(false);
    },
    [mode, applyTransition],
  );

  const handleSelectScale = useCallback(
    (newScale: OpticGridScale) => {
      if (newScale === scale) return;
      applyTransition(() => {
        if (gridRef.current) gridRef.current.dataset.scale = newScale;
        setScale(newScale);
      }, mode !== "contact");
    },
    [scale, mode, applyTransition],
  );

  const handleStepScale = useCallback(
    (delta: -1 | 1) => {
      const idx = SCALE_LEVELS.indexOf(scale);
      const nextIdx = idx + delta;
      if (nextIdx >= 0 && nextIdx < SCALE_LEVELS.length) {
        handleSelectScale(SCALE_LEVELS[nextIdx]);
      }
    },
    [scale, handleSelectScale],
  );

  const handleCycleScale = useCallback(() => {
    const idx = SCALE_LEVELS.indexOf(scale);
    const nextIdx = (idx + 1) % SCALE_LEVELS.length;
    handleSelectScale(SCALE_LEVELS[nextIdx]);
  }, [scale, handleSelectScale]);

  // Attach outside-click listener only while a dropdown is open
  useEffect(() => {
    if (!layoutDropdownOpen && !fxDropdownOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setLayoutDropdownOpen(false);
        setFxDropdownOpen(false);
      }
    };
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, [layoutDropdownOpen, fxDropdownOpen]);

  const currentScaleIdx = SCALE_LEVELS.indexOf(scale);
  const currentModeLabel = LAYOUT_MODES.find((m) => m.id === mode)?.label || "Contact";
  const currentFxLabel = FX_OPTIONS.find((f) => f.id === fx)?.label || "Clean";

  return (
    <div ref={rootRef} data-lenis-prevent className={`${styles.root} ${className}`} style={style}>
      {showControls && (
        <header ref={topBarRef} className={styles.topBar}>
          <div className={styles.modeControls} aria-label="Layout Modes">
            <div
              className={`${styles.fxDropdown} ${layoutDropdownOpen ? styles.fxDropdownOpen : ""}`}
            >
              <button
                className={`${styles.pillBtn} ${styles.dropdownTrigger}`}
                type="button"
                aria-haspopup="true"
                aria-expanded={layoutDropdownOpen}
                onClick={(e) => {
                  e.stopPropagation();
                  setFxDropdownOpen(false);
                  setLayoutDropdownOpen((prev) => !prev);
                }}
              >
                <span className={styles.dropdownLabel}>LAYOUT</span>
                <span className={styles.dropdownSelected}>{currentModeLabel}</span>
                <svg
                  className={styles.dropdownChevron}
                  width="8"
                  height="5"
                  viewBox="0 0 8 5"
                  fill="none"
                >
                  <path
                    d="M1 1L4 4L7 1"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <div className={`${styles.dropdownMenu} ${styles.dropdownMenuLeft}`} role="menu">
                {LAYOUT_MODES.map((item) => (
                  <button
                    key={item.id}
                    className={`${styles.dropdownItem} ${mode === item.id ? styles.dropdownItemActive : ""}`}
                    role="menuitem"
                    onClick={() => handleSelectMode(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.brandTitle}>OPTIC GRID</div>

          <div className={styles.rightControls}>
            <div className={`${styles.fxDropdown} ${fxDropdownOpen ? styles.fxDropdownOpen : ""}`}>
              <button
                className={`${styles.pillBtn} ${styles.dropdownTrigger}`}
                type="button"
                aria-haspopup="true"
                aria-expanded={fxDropdownOpen}
                onClick={(e) => {
                  e.stopPropagation();
                  setLayoutDropdownOpen(false);
                  setFxDropdownOpen((prev) => !prev);
                }}
              >
                <span className={styles.dropdownLabel}>OPTICS</span>
                <span className={styles.dropdownSelected}>{currentFxLabel}</span>
                <svg
                  className={styles.dropdownChevron}
                  width="8"
                  height="5"
                  viewBox="0 0 8 5"
                  fill="none"
                >
                  <path
                    d="M1 1L4 4L7 1"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <div className={styles.dropdownMenu} role="menu">
                {FX_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    className={`${styles.dropdownItem} ${fx === item.id ? styles.dropdownItemActive : ""}`}
                    role="menuitem"
                    onClick={() => {
                      setFx(item.id);
                      setFxDropdownOpen(false);
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.scaleStepper} aria-label="Scale Stepper">
              <button
                className={styles.stepperBtn}
                aria-label="Decrease Scale"
                title="Decrease scale"
                disabled={currentScaleIdx <= 0}
                onClick={() => handleStepScale(-1)}
              >
                <svg width="7" height="2" viewBox="0 0 7 2" fill="none">
                  <path
                    d="M0.5 1H6.5"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
              <div
                className={styles.stepperGauge}
                title="Click to cycle scale"
                onClick={handleCycleScale}
              >
                <span className={styles.stepperValue}>{scale}%</span>
                <div className={styles.stepperPips} aria-hidden="true">
                  {SCALE_LEVELS.map((step) => (
                    <span
                      key={step}
                      className={`${styles.pip} ${step === scale ? styles.pipActive : ""}`}
                      title={`${step}%`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectScale(step);
                      }}
                    />
                  ))}
                </div>
              </div>
              <button
                className={styles.stepperBtn}
                aria-label="Increase Scale"
                title="Increase scale"
                disabled={currentScaleIdx >= SCALE_LEVELS.length - 1}
                onClick={() => handleStepScale(1)}
              >
                <svg width="7" height="7" viewBox="0 0 7 7" fill="none">
                  <path
                    d="M3.5 0.5V6.5M0.5 3.5H6.5"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        </header>
      )}

      <main className={styles.stage}>
        <div
          ref={gridRef}
          className={styles.latticeGrid}
          data-scale={scale}
          data-mode={mode}
          data-intro={isIntroRunning ? "active" : undefined}
        >
          {DEFAULT_OPTIC_IMAGES.map((img, i) => (
            <img
              key={img.src}
              ref={(el) => {
                imgRefs.current[i] = el;
              }}
              className={styles.latticeImg}
              src={img.src}
              alt=""
              style={{ aspectRatio: img.aspectRatio }}
            />
          ))}
        </div>
      </main>
    </div>
  );
};

export default OpticGrid;
