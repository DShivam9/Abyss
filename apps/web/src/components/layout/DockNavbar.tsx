"use client";

import React, { useEffect, useState, useRef, useTransition, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { SEARCH_INDEX } from "@/lib/registry/search-index";
import { COMPONENT_DETAILS } from "@/lib/registry/component-details";
import { toggleTheme as runThemeTransition } from "@/components/layout/ThemeTransition";
import { buildDockCommands, type CommandItem } from "./dock-commands";

const MENU_ARROW_ICON = (
  <svg
    className="link-diagonal-arrow"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="6" y1="18" x2="18" y2="6" />
    <polyline points="9 6 18 6 18 15" />
  </svg>
);

import { ComponentHoverPreview, ComponentHoverPreviewHandle } from "./ComponentHoverPreview";

export function DockNavbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();

  const [mode, setMode] = useState<"closed" | "menu" | "search">("closed");
  const [searchQuery, setSearchQuery] = useState("");

  const searchInputRef = useRef<HTMLInputElement>(null);
  const resultsViewportRef = useRef<HTMLDivElement>(null);
  const activePillRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<ComponentHoverPreviewHandle>(null);
  const selectedIndexRef = useRef<number>(-1);
  const hasMovedMouseRef = useRef<boolean>(false);

  const pillY = useRef({ current: -999, target: -999, h: 38, opacity: 0 });
  const mousePos = useRef({ x: -999, y: -999, curX: -999, curY: -999 });

  const clearRowSelection = useCallback(() => {
    const rows = resultsViewportRef.current?.querySelectorAll<HTMLElement>(".search-result-row");
    if (rows && selectedIndexRef.current >= 0) {
      rows[selectedIndexRef.current]?.classList.remove("is-selected");
    }
    selectedIndexRef.current = -1;
    pillY.current.target = -999;
    pillY.current.current = -999;
    if (activePillRef.current) {
      activePillRef.current.style.opacity = "0";
    }
  }, []);

  const handleItemLeave = useCallback(() => {
    previewRef.current?.hide();
  }, []);

  const navigateTo = useCallback(
    (path: string) => {
      setMode("closed");
      handleItemLeave();
      startTransition(() => {
        router.push(path);
      });
    },
    [handleItemLeave, router],
  );

  const toggleTheme = useCallback((target: "dark" | "light") => {
    runThemeTransition(target);
  }, []);

  const allCommands = useMemo<CommandItem[]>(
    () => buildDockCommands({ navigateTo, toggleTheme }),
    [navigateTo, toggleTheme],
  );

  // Filtered commands list
  const filteredCommands = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allCommands;
    return allCommands.filter(
      (cmd) =>
        cmd.title.toLowerCase().includes(q) ||
        cmd.category.toLowerCase().includes(q) ||
        (cmd.slug && cmd.slug.toLowerCase().includes(q)),
    );
  }, [searchQuery, allCommands]);

  // Sync mode classes with document.body
  useEffect(() => {
    const body = document.body;
    body.classList.remove("dock-open", "mode-menu", "mode-search");
    if (mode === "menu") {
      body.classList.add("dock-open", "mode-menu");
    } else if (mode === "search") {
      body.classList.add("dock-open", "mode-search");
      hasMovedMouseRef.current = false;
      clearRowSelection();
      handleItemLeave();
      setTimeout(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }, 60);
    } else {
      clearRowSelection();
      handleItemLeave();
    }
    return () => {
      body.classList.remove("dock-open", "mode-menu", "mode-search");
    };
  }, [mode, clearRowSelection, handleItemLeave]);

  // Global keyboard shortcuts (⌘K, Esc)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMode((prev) => (prev === "search" ? "closed" : "search"));
      } else if (e.key === "Escape") {
        setMode("closed");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Track global mouse position and run frame loop only while search deck is open
  useEffect(() => {
    if (mode !== "search") return;

    const onMouseMove = (e: MouseEvent) => {
      hasMovedMouseRef.current = true;
      mousePos.current.x = e.clientX;
      mousePos.current.y = e.clientY;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    let animId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.033);
      lastTime = now;

      if (pillY.current.target !== -999) {
        const pillBlend = 1 - Math.exp(-26 * dt);
        pillY.current.current += (pillY.current.target - pillY.current.current) * pillBlend;
        if (Math.abs(pillY.current.target - pillY.current.current) < 0.05) {
          pillY.current.current = pillY.current.target;
        }
        if (activePillRef.current) {
          const snappedY = Math.round(pillY.current.current);
          activePillRef.current.style.transform = `translate3d(0, ${snappedY}px, 0)`;
          activePillRef.current.style.height = `${pillY.current.h}px`;
          activePillRef.current.style.opacity = "1";
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      cancelAnimationFrame(animId);
    };
  }, [mode]);

  const updatePillPosition = (rowEl: HTMLElement | null) => {
    if (!rowEl) {
      if (activePillRef.current) activePillRef.current.style.opacity = "0";
      return;
    }
    pillY.current.target = rowEl.offsetTop;
    pillY.current.h = rowEl.offsetHeight;
    if (pillY.current.current === -999) {
      pillY.current.current = rowEl.offsetTop;
    }
  };

  const setActiveRowDom = (nextIndex: number) => {
    const rows = resultsViewportRef.current?.querySelectorAll<HTMLElement>(".search-result-row");
    if (!rows) return null;
    if (selectedIndexRef.current >= 0) {
      rows[selectedIndexRef.current]?.classList.remove("is-selected");
    }
    selectedIndexRef.current = nextIndex;
    const targetRow = nextIndex >= 0 ? (rows[nextIndex] ?? null) : null;
    targetRow?.classList.add("is-selected");
    return targetRow;
  };

  const syncKeyboardSelection = (nextIndex: number) => {
    handleItemLeave();
    const targetRow = setActiveRowDom(nextIndex);
    const cmd = filteredCommands[nextIndex];
    if (targetRow && cmd && !cmd.isStatic) {
      updatePillPosition(targetRow);
    } else {
      updatePillPosition(null);
    }
    targetRow?.scrollIntoView({ block: "nearest" });
  };

  const handleItemHover = (cmd: CommandItem, idx: number, rowEl: HTMLElement) => {
    if (!hasMovedMouseRef.current) return;
    setActiveRowDom(idx);

    if (cmd.isStatic) {
      updatePillPosition(null);
      handleItemLeave();
      return;
    }

    updatePillPosition(rowEl);
    if (!cmd.slug) {
      handleItemLeave();
      return;
    }

    previewRef.current?.show(cmd.slug);
  };

  const handleViewportScroll = () => {
    if (!hasMovedMouseRef.current) return;
    const { x, y } = mousePos.current;
    if (x < 0 || y < 0) return;
    const hitEl = document.elementFromPoint(x, y);
    const rowEl = hitEl?.closest<HTMLElement>(".search-result-row") ?? null;
    if (!rowEl) {
      clearRowSelection();
      handleItemLeave();
      return;
    }
    const idxAttr = rowEl.dataset.rowIndex;
    if (idxAttr === undefined) return;
    const idx = Number(idxAttr);
    const cmd = filteredCommands[idx];
    if (cmd) {
      handleItemHover(cmd, idx, rowEl);
    }
  };

  // Group items by category when search is empty
  const isSearchEmpty = searchQuery.trim() === "";

  let lastCategory = "";

  return (
    <>
      {/* ── BACKDROP SCRIM ── */}
      <div
        className="menu-backdrop-scrim"
        id="menuScrim"
        onClick={() => setMode("closed")}
        aria-hidden="true"
      />

      {/* ── MASTER COLUMN ENVELOPE (700PX WIDE) ── */}
      <div className="dock-column-container" data-lenis-prevent>
        {/* 1. TOP NAV BAR */}
        <header className="skiper-block skiper-top-bar">
          {/* Left: Abyss Dual-Blade Emblem */}
          <Link
            href="/"
            className="brand-emblem-anchor"
            title="Abyss"
            onClick={(e) => {
              if (pathname === "/") {
                e.preventDefault();
                setMode((prev) => (prev === "menu" ? "closed" : "menu"));
              } else {
                setMode("closed");
              }
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="46 59 420 394" fill="currentColor">
              <path d="M 293.67 59.65 C 293.98 59.65 294.29 59.65 294.61 59.65 C 294.65 75.82 294.69 91.99 294.71 108.16 C 294.72 115.66 294.73 123.17 294.75 130.68 C 294.77 137.23 294.78 143.77 294.79 150.32 C 294.79 153.78 294.80 157.25 294.81 160.71 C 294.82 163.98 294.83 167.24 294.82 170.51 C 294.82 171.70 294.83 172.90 294.83 174.09 C 294.89 184.31 293.99 193.60 288.97 202.71 C 283.72 211.27 275.56 217.43 267.19 222.70 C 263.25 225.19 259.69 228.12 256.12 231.11 C 255.13 231.93 254.11 232.73 253.10 233.53 C 243.01 241.61 236.37 253.14 231.52 264.95 C 228.33 273.70 226.70 282.38 226.61 291.69 C 226.60 292.36 226.60 293.02 226.59 293.70 C 226.56 295.87 226.53 298.03 226.51 300.20 C 226.49 301.71 226.47 303.22 226.45 304.73 C 226.40 308.28 226.36 311.84 226.32 315.40 C 226.27 319.45 226.22 323.50 226.17 327.55 C 226.06 335.87 225.96 344.20 225.87 352.52 C 224.77 350.37 223.78 348.40 223.24 346.04 C 220.13 333.45 214.77 321.83 206.07 312.13 C 205.16 311.10 204.29 310.04 203.43 308.97 C 190.64 293.32 170.91 283.45 152.32 276.32 C 118.34 263.57 81.93 258.30 46.00 254.59 C 46.00 254.28 46.00 253.97 46.00 253.65 C 46.53 253.62 47.06 253.59 47.61 253.56 C 143.28 248.29 143.28 248.29 174.78 228.10 C 188.31 218.94 199.86 206.24 209.54 193.19 C 210.86 191.41 212.20 189.65 213.55 187.88 C 227.42 169.64 240.13 150.63 252.50 131.34 C 253.18 130.28 253.86 129.22 254.54 128.16 C 268.73 106.05 282.27 83.36 293.67 59.65 Z" />
              <path d="M 347.09 214.68 C 348.92 215.00 350.75 215.29 352.58 215.59 C 356.68 216.26 360.77 216.95 364.86 217.64 C 373.74 219.14 382.61 220.62 391.49 222.10 C 392.04 222.19 392.60 222.28 393.17 222.38 C 413.91 225.82 434.68 228.60 455.59 230.84 C 459.06 231.21 462.53 231.60 466.00 231.99 C 466.00 232.30 466.00 232.61 466.00 232.93 C 465.63 232.95 465.26 232.98 464.89 233.00 C 387.49 238.31 387.49 238.31 361.27 255.58 C 348.77 264.06 337.98 275.06 328.76 286.96 C 327.64 288.40 326.51 289.82 325.38 291.24 C 317.21 301.49 309.58 312.07 302.17 322.87 C 301.07 324.47 299.96 326.07 298.86 327.66 C 293.09 336.01 287.45 344.43 281.85 352.90 C 274.86 363.48 267.84 374.00 260.00 383.98 C 258.80 385.52 257.62 387.07 256.46 388.63 C 243.75 405.50 229.56 421.63 212.68 434.45 C 211.79 435.14 210.90 435.82 210.02 436.51 C 202.66 442.16 195.21 447.56 187.26 452.35 C 186.63 452.03 186.01 451.72 185.37 451.40 C 185.93 450.91 186.49 450.42 187.07 449.91 C 189.67 447.61 192.23 445.28 194.79 442.93 C 195.21 442.54 195.63 442.15 196.07 441.75 C 214.61 424.54 228.25 401.44 235.79 377.39 C 236.03 376.59 236.28 375.80 236.52 375.01 C 236.74 374.30 236.95 373.60 237.18 372.87 C 237.73 370.94 238.25 369.01 238.72 367.06 C 238.95 366.13 239.18 365.21 239.43 364.28 C 242.95 350.62 242.31 336.51 242.35 322.51 C 242.41 298.69 242.76 276.77 254.69 255.35 C 257.24 251.03 260.36 247.18 263.61 243.37 C 264.36 242.48 265.08 241.55 265.78 240.62 C 273.73 230.40 285.68 223.72 297.43 218.80 C 301.44 217.24 305.50 216.02 309.68 215.04 C 310.13 214.93 310.59 214.82 311.06 214.71 C 322.89 212.01 335.22 212.63 347.09 214.68 Z" />
            </svg>
          </Link>

          {/* Right: Actions Group (Global Search + Hamburger) */}
          <div className="dock-nav-actions">
            <button
              className="nav-icon-btn search-trigger-btn"
              id="searchTriggerBtn"
              onClick={() => setMode((prev) => (prev === "search" ? "closed" : "search"))}
              aria-label="Global Search (⌘K)"
              title="Global Search (⌘K)"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="120 -840 720 720"
                fill="currentColor"
              >
                <path d="M260-120q-58 0-99-41t-41-99q0-58 41-99t99-41h60v-160h-60q-58 0-99-41t-41-99q0-58 41-99t99-41q58 0 99 41t41 99v60h160v-60q0-58 41-99t99-41q58 0 99 41t41 99q0 58-41 99t-99 41h-60v160h60q58 0 99 41t41 99q0 58-41 99t-99 41q-58 0-99-41t-41-99v-60H400v60q0 58-41 99t-99 41Zm0-80q25 0 42.5-17.5T320-260v-60h-60q-25 0-42.5 17.5T200-260q0 25 17.5 42.5T260-200Zm440 0q25 0 42.5-17.5T760-260q0-25-17.5-42.5T700-320h-60v60q0 25 17.5 42.5T700-200ZM400-400h160v-160H400v160ZM260-640h60v-60q0-25-17.5-42.5T260-760q-25 0-42.5 17.5T200-700q0 25 17.5 42.5T260-640Zm380 0h60q25 0 42.5-17.5T760-700q0-25-17.5-42.5T700-760q-25 0-42.5 17.5T640-700v60Z" />
              </svg>
            </button>

            <button
              className="nav-icon-btn hamburger-toggle-btn"
              id="menuToggleBtn"
              onClick={() => setMode((prev) => (prev === "menu" ? "closed" : "menu"))}
              aria-label="Toggle Navigation"
            >
              <svg
                className="icon-menu-default"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="120 -720 720 480"
                fill="currentColor"
              >
                <path d="M120-240v-80h720v80H120Zm0-200v-80h720v80H120Zm0-200v-80h720v80H120Z" />
              </svg>
              <svg
                className="icon-menu-open"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="120 -720 720 480"
                fill="currentColor"
              >
                <path d="M120-240v-80h520v80H120Zm664-40L584-480l200-200 56 56-144 144 144 144-56 56ZM120-440v-80h400v80H120Zm0-200v-80h520v80H120Z" />
              </svg>
            </button>
          </div>
        </header>

        {/* 2. MAIN CENTERED DECK CARD */}
        <main className="skiper-block skiper-main-card" data-lenis-prevent>
          {/* VIEW A: MENU LINKS LIST */}
          <div className="dock-deck-view deck-view-menu">
            <nav className="menu-links-list">
              <Link href="/collection" className="menu-item-link" onClick={() => setMode("closed")}>
                <span>Collection</span>
                {MENU_ARROW_ICON}
              </Link>
              <Link href="/docs" className="menu-item-link" onClick={() => setMode("closed")}>
                <span>How It Works</span>
                {MENU_ARROW_ICON}
              </Link>
              <Link href="/releases" className="menu-item-link" onClick={() => setMode("closed")}>
                <span>Releases</span>
                {MENU_ARROW_ICON}
              </Link>
              <div className="menu-item-link menu-item-upcoming">
                <span>Drops</span>
                <span className="menu-item-tag">Soon</span>
              </div>
              <div className="menu-item-link menu-item-upcoming">
                <span>Contribute</span>
                <span className="menu-item-tag">Soon</span>
              </div>
              <div className="menu-item-link menu-item-upcoming">
                <span>Join Abyss</span>
                <span className="menu-item-tag">Soon</span>
              </div>
            </nav>

            {/* Corner Policy Links with Cookies button */}
            <footer className="card-corner-footer">
              <Link
                href="/privacy-policy"
                className="card-corner-link"
                onClick={() => setMode("closed")}
              >
                Privacy Policy
              </Link>
              <Link
                href="/cookie-policy"
                className="card-corner-link"
                onClick={() => setMode("closed")}
              >
                Cookie Policy
              </Link>
              <Link
                href="/terms-and-conditions"
                className="card-corner-link"
                onClick={() => setMode("closed")}
              >
                Terms &amp; Conditions
              </Link>
            </footer>
          </div>

          {/* VIEW B: DEDICATED COMMAND DECK (SEARCH) */}
          <div className="dock-deck-view deck-view-search" data-lenis-prevent>
            <div className="search-input-box">
              <svg className="search-input-icon" viewBox="120 -840 720 720" fill="currentColor">
                <path d="M260-120q-58 0-99-41t-41-99q0-58 41-99t99-41h60v-160h-60q-58 0-99-41t-41-99q0-58 41-99t99-41q58 0 99 41t41 99v60h160v-60q0-58 41-99t99-41q58 0 99 41t41 99q0 58-41 99t-99 41h-60v160h60q58 0 99 41t41 99q0 58-41 99t-99 41q-58 0-99-41t-41-99v-60H400v60q0 58-41 99t-99 41Zm0-80q25 0 42.5-17.5T320-260v-60h-60q-25 0-42.5 17.5T200-260q0 25 17.5 42.5T260-200Zm440 0q25 0 42.5-17.5T760-260q0-25-17.5-42.5T700-320h-60v60q0 25 17.5 42.5T700-200ZM400-400h160v-160H400v160ZM260-640h60v-60q0-25-17.5-42.5T260-760q-25 0-42.5 17.5T200-700q0 25 17.5 42.5T260-640Zm380 0h60q25 0 42.5-17.5T760-700q0-25-17.5-42.5T700-760q-25 0-42.5 17.5T640-700v60Z" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                className="dock-search-input"
                placeholder={`Search ${SEARCH_INDEX.length} components, docs, tokens...`}
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (val.trim()) {
                    requestAnimationFrame(() => syncKeyboardSelection(0));
                  } else {
                    clearRowSelection();
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    const total = Math.max(1, filteredCommands.length);
                    const nextIdx =
                      selectedIndexRef.current < 0 ? 0 : (selectedIndexRef.current + 1) % total;
                    syncKeyboardSelection(nextIdx);
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    const total = Math.max(1, filteredCommands.length);
                    const nextIdx =
                      selectedIndexRef.current < 0
                        ? total - 1
                        : (selectedIndexRef.current - 1 + total) % total;
                    syncKeyboardSelection(nextIdx);
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    if (selectedIndexRef.current >= 0) {
                      const target = filteredCommands[selectedIndexRef.current];
                      if (target && !target.isStatic) {
                        target.action();
                      }
                    }
                  }
                }}
                autoComplete="off"
                spellCheck="false"
              />
              <kbd className="search-esc-badge" onClick={() => setMode("closed")}>
                ESC
              </kbd>
            </div>

            {/* Results Viewport */}
            <div
              ref={resultsViewportRef}
              className="search-results-viewport"
              data-lenis-prevent
              onWheel={(e) => e.stopPropagation()}
              onScroll={handleViewportScroll}
              onMouseLeave={() => {
                clearRowSelection();
                handleItemLeave();
              }}
            >
              {/* Sliding Active Pill */}
              <div ref={activePillRef} className="search-active-pill" />

              {filteredCommands.map((cmd, idx) => {
                const isSelected = idx === selectedIndexRef.current;
                const showHeader = isSearchEmpty && cmd.category !== lastCategory;
                if (showHeader) {
                  lastCategory = cmd.category;
                }

                return (
                  <React.Fragment key={cmd.id}>
                    {showHeader && (
                      <div className="search-group-header">
                        {cmd.category === "Components"
                          ? `Components (${SEARCH_INDEX.length})`
                          : cmd.category}
                      </div>
                    )}
                    <div
                      data-row-index={idx}
                      className={`search-result-row ${cmd.isStatic ? "is-static" : ""} ${isSelected ? "is-selected" : ""}`}
                      onMouseEnter={(e) => handleItemHover(cmd, idx, e.currentTarget)}
                      onClick={cmd.isStatic ? undefined : cmd.action}
                    >
                      <div className="result-left-meta">
                        <span className="result-item-icon-slot" aria-hidden="true">
                          {cmd.icon}
                        </span>
                        <span className="result-title">{cmd.title}</span>
                      </div>
                      <span className="result-action-hint">{cmd.actionHint}</span>
                    </div>
                  </React.Fragment>
                );
              })}

              {filteredCommands.length === 0 && (
                <div className="search-empty-state">
                  <span className="empty-title">No matching components</span>
                  <span className="empty-subtext">
                    Try searching for layout, animation, or navigation keywords.
                  </span>
                </div>
              )}
            </div>

            {/* Command Footer */}
            <footer className="search-command-footer">
              <span className="command-hint">
                <kbd className="cmd-kbd">↑</kbd>
                <kbd className="cmd-kbd">↓</kbd> navigate
              </span>
              <span className="command-hint">
                <kbd className="cmd-kbd">↵</kbd> select
              </span>
              <span className="command-hint">
                <kbd className="cmd-kbd">esc</kbd> close
              </span>
            </footer>
          </div>
        </main>
      </div>

      {/* ── CURSOR PREVIEW WINDOW (HOVER STREAM) ── */}
      <ComponentHoverPreview ref={previewRef} active={mode === "search"} />
    </>
  );
}
