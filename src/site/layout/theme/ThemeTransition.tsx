"use client";

import { useEffect } from "react";

import { LEGACY_THEME_STORAGE_KEY, THEME_STORAGE_KEY } from "@/lib/constants";

import "./theme-transition.css";

let themeTransitionRunning = false;

export function toggleTheme(forceTarget?: "light" | "dark") {
  if (typeof window === "undefined") return;
  if (themeTransitionRunning) return;

  const currentIsLight = document.documentElement.getAttribute("data-theme") === "light";

  if (forceTarget === "light" && currentIsLight) return;
  if (forceTarget === "dark" && !currentIsLight) return;

  const isGoingLight = forceTarget ? forceTarget === "light" : !currentIsLight;
  const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const applyTheme = () => {
    const nextTheme = isGoingLight ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {}
  };

  if (!("startViewTransition" in document) || isReduced) {
    applyTheme();
    return;
  }

  themeTransitionRunning = true;
  document.documentElement.classList.add("theme-transitioning");

  try {
    const transition = document.startViewTransition(() => {
      applyTheme();
    });

    transition.finished.finally(() => {
      document.documentElement.classList.remove("theme-transitioning");
      themeTransitionRunning = false;
    });
  } catch {
    applyTheme();
    document.documentElement.classList.remove("theme-transitioning");
    themeTransitionRunning = false;
  }
}

export function ThemeTransition() {
  useEffect(() => {
    // Restore saved theme on mount (with one-time legacy key fallback)
    try {
      const savedTheme =
        localStorage.getItem(THEME_STORAGE_KEY) ?? localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
      if (savedTheme === "light") {
        document.documentElement.setAttribute("data-theme", "light");
      }
    } catch {}

    // Global keyboard shortcut 't' to toggle theme
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "t" || e.key === "T") {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
        ) {
          return;
        }
        if (!e.metaKey && !e.ctrlKey && !e.altKey) {
          toggleTheme();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return null;
}
