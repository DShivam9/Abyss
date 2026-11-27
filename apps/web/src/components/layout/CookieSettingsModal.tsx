"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import {
  COOKIE_PREFS_EVENT,
  type CookiePreferences,
  DEFAULT_COOKIE_PREFERENCES,
  OPEN_COOKIE_SETTINGS_EVENT,
  readCookiePreferences,
  writeCookiePreferences,
} from "@/lib/cookie-preferences";
import {
  AbyssCrestStar,
  applySheetHullGeometry,
  buildCrestSheetPath,
  DEFAULT_SHEET_SIZE,
} from "./CookieCrestHull";

const CLOSE_TRANSITION_MS = 220;
const STEP_EASE: [number, number, number, number] = [0.23, 1, 0.32, 1];

type PanelStep = "overview" | "configure";

const STEP_VARIANTS = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction * 14,
    filter: "blur(3px)",
  }),
  center: {
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -14,
    filter: "blur(3px)",
  }),
};

export function CookieSettingsModal({
  initialOpen = false,
}: {
  initialOpen?: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState<PanelStep>("overview");
  const [direction, setDirection] = useState(1);
  const [prefs, setPrefs] = useState<CookiePreferences>(DEFAULT_COOKIE_PREFERENCES);

  const sheetRef = useRef<HTMLDivElement>(null);
  const hullSvgRef = useRef<SVGSVGElement>(null);
  const hullPathRef = useRef<SVGPathElement>(null);
  const morphRef = useRef<HTMLDivElement>(null);
  const overviewStepRef = useRef<HTMLDivElement>(null);
  const configureStepRef = useRef<HTMLDivElement>(null);
  const previousHeightRef = useRef<number | null>(null);
  const heightAnimRef = useRef<{ stop: () => void } | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const syncHull = useCallback(() => {
    const sheetEl = sheetRef.current;
    if (!sheetEl) return;
    const rect = sheetEl.getBoundingClientRect();
    applySheetHullGeometry(
      hullSvgRef.current,
      hullPathRef.current,
      rect.width,
      rect.height
    );
  }, []);

  const openModal = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    heightAnimRef.current?.stop();
    previousHeightRef.current = null;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    setPrefs(readCookiePreferences());
    setStep("overview");
    setDirection(1);
    setMounted(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setVisible(true);
        closeBtnRef.current?.focus();
      });
    });
  }, []);

  const closeModal = useCallback(() => {
    heightAnimRef.current?.stop();
    previousHeightRef.current = null;
    setVisible(false);
    closeTimerRef.current = window.setTimeout(() => {
      setMounted(false);
      closeTimerRef.current = null;
      previousFocusRef.current?.focus();
    }, CLOSE_TRANSITION_MS);
  }, []);

  useEffect(() => {
    setPrefs(readCookiePreferences());
    if (initialOpen) {
      openModal();
    }

    const handleSync = () => setPrefs(readCookiePreferences());
    window.addEventListener(COOKIE_PREFS_EVENT, handleSync);
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, openModal);

    return () => {
      window.removeEventListener(COOKIE_PREFS_EVENT, handleSync);
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, openModal);
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
      heightAnimRef.current?.stop();
    };
  }, [initialOpen, openModal]);

  useEffect(() => {
    if (!mounted) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mounted, closeModal]);

  useLayoutEffect(() => {
    if (!mounted) return;
    syncHull();
    const sheetEl = sheetRef.current;
    if (!sheetEl) return;

    const ro = new ResizeObserver(syncHull);
    ro.observe(sheetEl);
    return () => ro.disconnect();
  }, [mounted, syncHull]);

  useLayoutEffect(() => {
    if (!mounted) return;
    const morphEl = morphRef.current;
    const stepEl =
      step === "overview" ? overviewStepRef.current : configureStepRef.current;
    const fromH = previousHeightRef.current;

    if (!morphEl || !stepEl || fromH === null || prefersReducedMotion) {
      if (morphEl) morphEl.style.height = "auto";
      syncHull();
      previousHeightRef.current = null;
      return;
    }

    const toH = Math.ceil(stepEl.scrollHeight);
    previousHeightRef.current = null;

    if (Math.abs(toH - fromH) < 2) {
      morphEl.style.height = "auto";
      syncHull();
      return;
    }

    heightAnimRef.current?.stop();
    morphEl.style.height = `${fromH}px`;
    syncHull();

    heightAnimRef.current = animate(fromH, toH, {
      duration: 0.3,
      ease: STEP_EASE,
      onUpdate: (latest) => {
        morphEl.style.height = `${latest}px`;
        syncHull();
      },
      onComplete: () => {
        morphEl.style.height = "auto";
        syncHull();
        heightAnimRef.current = null;
      },
    });
  }, [mounted, step, prefersReducedMotion, syncHull]);

  const goToStep = (nextStep: PanelStep) => {
    const morphEl = morphRef.current;
    if (morphEl) {
      previousHeightRef.current = Math.ceil(morphEl.getBoundingClientRect().height);
    }
    setDirection(nextStep === "configure" ? 1 : -1);
    setStep(nextStep);
  };

  const updatePreferences = (next: CookiePreferences) => {
    setPrefs(next);
    writeCookiePreferences(next);
  };

  const handleToggle = (key: keyof CookiePreferences) => {
    updatePreferences({
      ...prefs,
      [key]: !prefs[key],
    });
  };

  const handleAcceptAll = () => {
    updatePreferences({ analytics: true, speedInsights: true });
    closeModal();
  };

  const handleRejectAll = () => {
    updatePreferences({ analytics: false, speedInsights: false });
    closeModal();
  };

  if (!mounted) {
    return null;
  }

  return (
    <div
      className={`abyss-cookie-backdrop ${visible ? "is-open" : ""}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          closeModal();
        }
      }}
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="abyss-cookie-heading"
        className={`abyss-cookie-sheet ${visible ? "is-open" : ""}`}
      >
        <svg
          ref={hullSvgRef}
          width={DEFAULT_SHEET_SIZE.width}
          height={DEFAULT_SHEET_SIZE.height}
          viewBox={`0 0 ${DEFAULT_SHEET_SIZE.width} ${DEFAULT_SHEET_SIZE.height}`}
          className="abyss-cookie-hull"
          aria-hidden="true"
        >
          <path
            ref={hullPathRef}
            d={buildCrestSheetPath(DEFAULT_SHEET_SIZE.width, DEFAULT_SHEET_SIZE.height)}
            fill="var(--cs-bg)"
            stroke="var(--cs-border)"
            strokeWidth={1}
          />
        </svg>

        <AbyssCrestStar />

        <button
          ref={closeBtnRef}
          type="button"
          className="abyss-cookie-close"
          onClick={closeModal}
          aria-label="Close Cookie Settings"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <div className="abyss-cookie-content">
          <div ref={morphRef} className="abyss-cookie-morph">
            <AnimatePresence mode="popLayout" initial={false} custom={direction}>
              {step === "overview" ? (
                <motion.div
                  key="overview"
                  custom={direction}
                  variants={STEP_VARIANTS}
                  initial={prefersReducedMotion ? false : "enter"}
                  animate="center"
                  exit={prefersReducedMotion ? undefined : "exit"}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: 0.24, ease: STEP_EASE }
                  }
                  className="abyss-cookie-step"
                >
                  <div ref={overviewStepRef}>
                    <h2 id="abyss-cookie-heading" className="abyss-cookie-title">
                      Privacy &amp; Site Storage
                    </h2>

                    <div className="abyss-cookie-copy">
                      <p>
                        Abyss works without accounts, ad trackers, or marketing cookies. We store your theme choice locally in your browser so dark or light mode stays consistent when you return.
                      </p>
                      <p>
                        With your consent, Vercel Analytics and Speed Insights also measure aggregate route visits and page load timing so we can keep interactive demos smooth. Read more in our{" "}
                        <Link
                          href="/cookie-policy"
                          className="abyss-cookie-inline-link"
                          onClick={closeModal}
                        >
                          Cookie Policy
                        </Link>
                        .
                      </p>
                    </div>

                    <div className="abyss-cookie-actions">
                      <button
                        type="button"
                        className="abyss-cookie-primary-btn"
                        onClick={handleAcceptAll}
                      >
                        Accept All
                      </button>

                      <div className="abyss-cookie-secondary-links">
                        <button
                          type="button"
                          className="abyss-cookie-link-btn"
                          onClick={handleRejectAll}
                        >
                          Reject All
                        </button>
                        <button
                          type="button"
                          className="abyss-cookie-link-btn"
                          onClick={() => goToStep("configure")}
                        >
                          Manage Settings
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="configure"
                  custom={direction}
                  variants={STEP_VARIANTS}
                  initial={prefersReducedMotion ? false : "enter"}
                  animate="center"
                  exit={prefersReducedMotion ? undefined : "exit"}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: 0.24, ease: STEP_EASE }
                  }
                  className="abyss-cookie-step"
                >
                  <div ref={configureStepRef}>
                    <button
                      type="button"
                      className="abyss-cookie-back-btn"
                      onClick={() => goToStep("overview")}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <line x1="19" y1="12" x2="5" y2="12" />
                        <polyline points="12 19 5 12 12 5" />
                      </svg>
                      <span>Back</span>
                    </button>

                    <h2 id="abyss-cookie-heading" className="abyss-cookie-title">
                      Cookie Settings
                    </h2>
                    <p className="abyss-cookie-desc">
                      Changes save right away on this device.
                    </p>

                    <div className="abyss-cookie-rows">
                      <div className="abyss-cookie-row">
                        <div className="abyss-cookie-row-info">
                          <span className="abyss-cookie-row-label">
                            Theme Storage <code>abyss-theme</code>
                          </span>
                          <span className="abyss-cookie-row-sub">
                            Remembers your light or dark appearance between visits.
                          </span>
                        </div>
                        <span className="abyss-cookie-always">Always active</span>
                      </div>

                      <div className="abyss-cookie-row">
                        <div className="abyss-cookie-row-info">
                          <label
                            htmlFor="abyss-toggle-analytics"
                            className="abyss-cookie-row-label"
                          >
                            Vercel Analytics
                          </label>
                          <span className="abyss-cookie-row-sub">
                            Aggregate route visits, broad region, and device type.
                          </span>
                        </div>
                        <button
                          id="abyss-toggle-analytics"
                          type="button"
                          role="switch"
                          aria-checked={prefs.analytics}
                          onClick={() => handleToggle("analytics")}
                          className={`abyss-cookie-switch ${prefs.analytics ? "is-on" : ""}`}
                        >
                          <span className="abyss-cookie-switch-thumb" />
                        </button>
                      </div>

                      <div className="abyss-cookie-row">
                        <div className="abyss-cookie-row-info">
                          <label
                            htmlFor="abyss-toggle-speed"
                            className="abyss-cookie-row-label"
                          >
                            Vercel Speed Insights
                          </label>
                          <span className="abyss-cookie-row-sub">
                            Real-world load speed and rendering responsiveness metrics.
                          </span>
                        </div>
                        <button
                          id="abyss-toggle-speed"
                          type="button"
                          role="switch"
                          aria-checked={prefs.speedInsights}
                          onClick={() => handleToggle("speedInsights")}
                          className={`abyss-cookie-switch ${prefs.speedInsights ? "is-on" : ""}`}
                        >
                          <span className="abyss-cookie-switch-thumb" />
                        </button>
                      </div>
                    </div>

                    <div className="abyss-cookie-actions">
                      <button
                        type="button"
                        className="abyss-cookie-primary-btn"
                        onClick={closeModal}
                      >
                        Done
                      </button>

                      <div className="abyss-cookie-secondary-links">
                        <button
                          type="button"
                          className="abyss-cookie-link-btn"
                          onClick={handleRejectAll}
                        >
                          Reject All
                        </button>
                        <button
                          type="button"
                          className="abyss-cookie-link-btn"
                          onClick={handleAcceptAll}
                        >
                          Accept All
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
