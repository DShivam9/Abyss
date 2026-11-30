"use client";

import { useEffect } from "react";
import "./theme-transition.css";

let themeTransitionRunning = false;

export function toggleTheme(forceTarget?: "light" | "dark") {
  if (typeof window === "undefined") return;
  if (themeTransitionRunning) return;

  const currentIsLight =
    document.body.classList.contains("light-theme") ||
    document.documentElement.getAttribute("data-theme") === "light";

  if (forceTarget === "light" && currentIsLight) return;
  if (forceTarget === "dark" && !currentIsLight) return;

  const isGoingLight = forceTarget ? forceTarget === "light" : !currentIsLight;
  const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const applyTheme = () => {
    if (isGoingLight) {
      document.body.classList.add("light-theme");
      document.documentElement.classList.add("light-theme");
    } else {
      document.body.classList.remove("light-theme");
      document.documentElement.classList.remove("light-theme");
    }
    document.documentElement.setAttribute("data-theme", isGoingLight ? "light" : "dark");
    try {
      localStorage.setItem("abyss-theme", isGoingLight ? "light" : "dark");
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
    // Restore saved theme on mount
    try {
      const savedTheme = localStorage.getItem("abyss-theme");
      if (savedTheme === "light") {
        document.body.classList.add("light-theme");
        document.documentElement.classList.add("light-theme");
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
