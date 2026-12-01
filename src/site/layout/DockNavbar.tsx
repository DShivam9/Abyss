"use client";

import React, { useEffect, useState, useRef, useTransition, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SEARCH_INDEX } from "@/lib/registry/search-index";
import { toggleTheme as runThemeTransition } from "@/site/layout/ThemeTransition";
import { BrandLogo } from "./BrandLogo";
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

interface DockNavbarProps {
  searchOnly?: boolean;
}

export function DockNavbar({ searchOnly = false }: DockNavbarProps = {}) {
  const router = useRouter();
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

  if (searchOnly && mode !== "search") {
    return null;
  }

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
        {!searchOnly && (
          <header className="dock-block dock-top-bar">
            {/* Left: Abyss Dual-Blade Emblem */}
            <Link
              href="/"
              className="brand-emblem-anchor"
              title="Abyss"
              onClick={() => setMode("closed")}
            >
              <BrandLogo />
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
        )}

        {/* 2. MAIN CENTERED DECK CARD */}
        <main className="dock-block dock-main-card" data-lenis-prevent>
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
