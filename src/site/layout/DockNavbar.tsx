"use client";

import React, { useEffect, useState, useRef, useTransition, useMemo, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion, useSpring } from "framer-motion";
import { SEARCH_INDEX } from "@/lib/registry/search-index";
import { COMPONENT_DETAILS } from "@/lib/registry/generated-meta";
import { RELEASES_DATA } from "@/lib/data/releases-data";
import { toggleTheme as runThemeTransition } from "@/site/layout/ThemeTransition";
import { BrandLogo } from "./BrandLogo";
import { buildDockCommands, type CommandItem } from "./dock-commands";
import { useTrackPointerMovement } from "@/lib/arc-hover";
import { ArcHoverLink, ArcHoverText } from "@/site/ui/ArcHoverLink";

const COLLECTION_CATEGORIES: readonly { id: string; label: string }[] = [
  { id: "3d", label: "3D" },
  { id: "gallery", label: "Gallery" },
  { id: "interaction", label: "Interaction" },
  { id: "scroll", label: "Scroll" },
  { id: "text", label: "Text" },
];

type NavDrawerTab = "collection" | "releases" | "more";
type NavBarId = NavDrawerTab | "docs";

const NAV_TABS: readonly { id: NavBarId; label: string; hasDrawer: boolean }[] = [
  { id: "collection", label: "Collection", hasDrawer: true },
  { id: "releases", label: "Releases", hasDrawer: true },
  { id: "docs", label: "Docs", hasDrawer: false },
  { id: "more", label: "More", hasDrawer: true },
];

const ALL_COMPONENTS = Object.values(COMPONENT_DETAILS);
const RECENT_RELEASES = RELEASES_DATA.slice(0, 3);
const LATEST_COMPONENT = ALL_COMPONENTS[0];
const LATEST_POSTER_SRC = LATEST_COMPONENT
  ? (LATEST_COMPONENT.posterSrc ?? LATEST_COMPONENT.filename).startsWith("/")
    ? (LATEST_COMPONENT.posterSrc ?? LATEST_COMPONENT.filename)
    : `/${LATEST_COMPONENT.posterSrc ?? LATEST_COMPONENT.filename}`
  : "";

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

const SCROLL_BRAND_THRESHOLD = 48;

export function DockNavbar({ searchOnly = false }: DockNavbarProps = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const prefersReducedMotion = useReducedMotion();
  useTrackPointerMovement();

  const [mode, setMode] = useState<"closed" | "menu" | "search">("closed");
  const [activeTab, setActiveTab] = useState<NavDrawerTab>("collection");
  const [hoveredNavId, setHoveredNavId] = useState<NavBarId | null>(null);
  const [drawerViewportHeight, setDrawerViewportHeight] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isScrolled, setIsScrolled] = useState(false);
  const [isNavHidden, setIsNavHidden] = useState(false);

  const modeRef = useRef(mode);
  modeRef.current = mode;

  const leaveTimerRef = useRef<number | null>(null);
  const navTabRefs = useRef<Record<NavBarId, HTMLElement | null>>({
    collection: null,
    releases: null,
    docs: null,
    more: null,
  });
  const drawerPanelRefs = useRef<Record<NavDrawerTab, HTMLDivElement | null>>({
    collection: null,
    releases: null,
    more: null,
  });
  const pillVisibleRef = useRef(false);
  const pillX = useSpring(0, { stiffness: 200, damping: 28, mass: 0.95, restDelta: 0.001 });
  const pillWidth = useSpring(0, { stiffness: 200, damping: 28, mass: 0.95, restDelta: 0.001 });
  const pillOpacity = useSpring(0, { stiffness: 240, damping: 30 });
  const drawerVideoRef = useRef<HTMLVideoElement | null>(null);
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

  // Direction-aware scroll hide/reveal: hides on scroll down, returns only on scroll up or top
  useEffect(() => {
    if (searchOnly) return;
    setIsNavHidden(false);

    let lastY = window.scrollY;
    let accumulatedDelta = 0;
    let lastDir: 1 | -1 | 0 = 0;

    const onScroll = () => {
      const y = window.scrollY;
      const scrolled = y >= SCROLL_BRAND_THRESHOLD;
      setIsScrolled((prev) => (prev === scrolled ? prev : scrolled));

      if (modeRef.current !== "closed" || !scrolled) {
        setIsNavHidden(false);
        lastY = y;
        accumulatedDelta = 0;
        lastDir = 0;
        return;
      }

      const delta = y - lastY;
      lastY = y;
      if (delta === 0) return;

      const dir: 1 | -1 = delta > 0 ? 1 : -1;
      if (dir !== lastDir) {
        accumulatedDelta = 0;
        lastDir = dir;
      }
      accumulatedDelta += Math.abs(delta);

      if (dir === 1 && y > 140 && accumulatedDelta >= 56) {
        setIsNavHidden(true);
      } else if (dir === -1 && accumulatedDelta >= 24) {
        setIsNavHidden(false);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname, searchOnly]);

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current !== null) window.clearTimeout(leaveTimerRef.current);
    };
  }, []);

  const moveNavPill = useCallback(
    (tab: NavBarId) => {
      const target = navTabRefs.current[tab];
      if (!target) return;
      const left = target.offsetLeft;
      const width = target.offsetWidth;
      if (!pillVisibleRef.current || prefersReducedMotion) {
        pillX.jump(left);
        pillWidth.jump(width);
      } else {
        pillX.set(left);
        pillWidth.set(width);
      }
      pillOpacity.set(1);
      pillVisibleRef.current = true;
    },
    [pillOpacity, pillWidth, pillX, prefersReducedMotion],
  );

  const hideNavPill = useCallback(() => {
    pillOpacity.set(0);
    pillVisibleRef.current = false;
    setHoveredNavId(null);
  }, [pillOpacity]);

  const cancelDrawerClose = useCallback(() => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  }, []);

  const openDrawerTab = useCallback(
    (tab: NavDrawerTab) => {
      cancelDrawerClose();
      moveNavPill(tab);
      setHoveredNavId(tab);
      setActiveTab(tab);
      setMode((prev) => (prev === "search" ? prev : "menu"));
    },
    [cancelDrawerClose, moveNavPill],
  );

  const hoverStandaloneNav = useCallback(
    (tab: NavBarId) => {
      cancelDrawerClose();
      moveNavPill(tab);
      setHoveredNavId(tab);
      setMode((prev) => (prev === "menu" ? "closed" : prev));
    },
    [cancelDrawerClose, moveNavPill],
  );

  const scheduleDrawerClose = useCallback(() => {
    cancelDrawerClose();
    leaveTimerRef.current = window.setTimeout(() => {
      leaveTimerRef.current = null;
      hideNavPill();
      setMode((prev) => (prev === "menu" ? "closed" : prev));
    }, 120);
  }, [cancelDrawerClose, hideNavPill]);

  const closeMenuAndBlur = useCallback(
    (e?: React.MouseEvent<HTMLElement>) => {
      cancelDrawerClose();
      hideNavPill();
      setMode("closed");
      e?.currentTarget.blur();
    },
    [cancelDrawerClose, hideNavPill],
  );

  // Close drawer and clear pill on route change or window blur (tabbing away)
  useEffect(() => {
    cancelDrawerClose();
    hideNavPill();
    setMode((prev) => (prev === "menu" ? "closed" : prev));
  }, [pathname, cancelDrawerClose, hideNavPill]);

  useEffect(() => {
    const onWindowBlur = () => {
      cancelDrawerClose();
      hideNavPill();
      setMode((prev) => (prev === "menu" ? "closed" : prev));
    };
    window.addEventListener("blur", onWindowBlur);
    return () => window.removeEventListener("blur", onWindowBlur);
  }, [cancelDrawerClose, hideNavPill]);

  useEffect(() => {
    if (mode === "search") {
      hideNavPill();
    }
  }, [mode, hideNavPill]);

  // Dynamically match drawer height to each tab's natural content height
  useEffect(() => {
    if (searchOnly) return;
    const activePanel = drawerPanelRefs.current[activeTab];
    if (!activePanel) return;

    const syncHeight = () => {
      const nextHeight = Math.max(activePanel.offsetHeight, 210);
      setDrawerViewportHeight((prev) => (prev === nextHeight ? prev : nextHeight));
    };

    syncHeight();
    const observer = new ResizeObserver(syncHeight);
    observer.observe(activePanel);
    return () => observer.disconnect();
  }, [activeTab, searchOnly]);

  // Play the single featured collection video only while Collection tab is visible
  useEffect(() => {
    const video = drawerVideoRef.current;
    if (!video) return;
    if (mode === "menu" && activeTab === "collection") {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [mode, activeTab]);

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

      {/* ── WIDE FLOATING TOP BAR + HOVER SHOWCASE DRAWER ── */}
      {!searchOnly && (
        <div
          className={`site-nav-shell ${isScrolled ? "is-scrolled" : ""} ${isNavHidden ? "is-nav-hidden" : ""} ${hoveredNavId !== null ? "is-nav-hovered" : ""} ${mode === "menu" ? "is-drawer-open" : ""}`}
        >
          <header className="site-nav-bar">
            <div className="site-nav-inner">
              {/* Left: Dual-Blade Emblem + ABYSS (wordmark collapses on scroll) */}
              <Link
                href="/"
                className="site-nav-brand"
                title="Abyss"
                aria-label="Abyss Home"
                onClick={() => setMode("closed")}
              >
                <span className="site-nav-emblem" aria-hidden="true">
                  <BrandLogo />
                </span>
                <span className="site-nav-wordmark">ABYSS</span>
              </Link>

              {/* Center: Hover-driven primary links (single persistent spring pill, scoped hover zone) */}
              <nav
                className="site-nav-center"
                aria-label="Primary"
                onMouseEnter={cancelDrawerClose}
                onMouseLeave={scheduleDrawerClose}
              >
                <motion.span
                  className="site-nav-hover-pill"
                  style={{ x: pillX, width: pillWidth, opacity: pillOpacity }}
                  aria-hidden="true"
                />
                {NAV_TABS.map((tab) => {
                  const isTabHighlighted =
                    hoveredNavId === tab.id || (mode === "menu" && activeTab === tab.id);
                  if (tab.id === "docs") {
                    const isDocsRoute = pathname?.startsWith("/docs");
                    return (
                      <Link
                        key={tab.id}
                        ref={(el) => {
                          navTabRefs.current[tab.id] = el;
                        }}
                        href="/docs"
                        className={`site-nav-trigger ${isTabHighlighted ? "is-hovered" : ""} ${isDocsRoute ? "is-current" : ""}`}
                        aria-current={isDocsRoute ? "page" : undefined}
                        onMouseEnter={() => hoverStandaloneNav("docs")}
                        onFocus={(e) => {
                          if (e.currentTarget.matches(":focus-visible")) hoverStandaloneNav("docs");
                        }}
                        onClick={closeMenuAndBlur}
                      >
                        <span className="site-nav-trigger-label">
                          <ArcHoverText label={tab.label} />
                        </span>
                      </Link>
                    );
                  }
                  if (tab.id === "more") {
                    return (
                      <button
                        key={tab.id}
                        ref={(el) => {
                          navTabRefs.current[tab.id] = el;
                        }}
                        type="button"
                        className={`site-nav-trigger ${isTabHighlighted ? "is-hovered" : ""}`}
                        onMouseEnter={() => openDrawerTab("more")}
                        onFocus={(e) => {
                          if (e.currentTarget.matches(":focus-visible")) openDrawerTab("more");
                        }}
                        onClick={() =>
                          setMode((prev) =>
                            prev === "menu" && activeTab === "more" ? "closed" : "menu",
                          )
                        }
                        aria-expanded={mode === "menu" && activeTab === "more"}
                      >
                        <span className="site-nav-trigger-label">
                          <ArcHoverText label={tab.label} />
                        </span>
                      </button>
                    );
                  }
                  const drawerTab: NavDrawerTab = tab.id;
                  const href = drawerTab === "collection" ? "/collection" : "/releases";
                  const isCurrentRoute =
                    (drawerTab === "collection" && pathname?.startsWith("/collection")) ||
                    (drawerTab === "releases" && pathname?.startsWith("/releases"));
                  return (
                    <Link
                      key={drawerTab}
                      ref={(el) => {
                        navTabRefs.current[drawerTab] = el;
                      }}
                      href={href}
                      className={`site-nav-trigger ${isTabHighlighted ? "is-hovered" : ""} ${isCurrentRoute ? "is-current" : ""}`}
                      aria-current={isCurrentRoute ? "page" : undefined}
                      onMouseEnter={() => openDrawerTab(drawerTab)}
                      onFocus={(e) => {
                        if (e.currentTarget.matches(":focus-visible")) openDrawerTab(drawerTab);
                      }}
                      onClick={closeMenuAndBlur}
                    >
                      <span className="site-nav-trigger-label">
                        <ArcHoverText label={tab.label} />
                      </span>
                    </Link>
                  );
                })}
              </nav>

              {/* Right: Instant Command Search */}
              <div className="site-nav-right">
                <button
                  type="button"
                  className="site-nav-search-btn"
                  id="searchTriggerBtn"
                  onClick={() => setMode((prev) => (prev === "search" ? "closed" : "search"))}
                  aria-label="Global Search (⌘K)"
                  title="Global Search (⌘K)"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="120 -840 720 720"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M260-120q-58 0-99-41t-41-99q0-58 41-99t99-41h60v-160h-60q-58 0-99-41t-41-99q0-58 41-99t99-41q58 0 99 41t41 99v60h160v-60q0-58 41-99t99-41q58 0 99 41t41 99q0 58-41 99t-99 41h-60v160h60q58 0 99 41t41 99q0 58-41 99t-99 41q-58 0-99-41t-41-99v-60H400v60q0 58-41 99t-99 41Zm0-80q25 0 42.5-17.5T320-260v-60h-60q-25 0-42.5 17.5T200-260q0 25 17.5 42.5T260-200Zm440 0q25 0 42.5-17.5T760-260q0-25-17.5-42.5T700-320h-60v60q0 25 17.5 42.5T700-200ZM400-400h160v-160H400v160ZM260-640h60v-60q0-25-17.5-42.5T260-760q-25 0-42.5 17.5T200-700q0 25 17.5 42.5T260-640Zm380 0h60q25 0 42.5-17.5T760-700q0-25-17.5-42.5T700-760q-25 0-42.5 17.5T640-700v60Z" />
                  </svg>
                  <span className="site-nav-keycap">K</span>
                </button>
              </div>
            </div>
          </header>

          {/* WIDE FLOATING HOVER DRAWER (SCULPTED FOLDER UNIT: DRAWER + FUSED LEGAL TAB) */}
          <div className="site-nav-drawer-stack">
            <div
              className="site-nav-drawer-bridge"
              onMouseEnter={cancelDrawerClose}
              onMouseLeave={scheduleDrawerClose}
              aria-hidden="true"
            />
            <div className="site-nav-folder-unit">
              <section
                id="siteShowcaseDrawer"
                className="site-nav-drawer"
                aria-label="Navigation preview"
                data-lenis-prevent
                onMouseEnter={cancelDrawerClose}
                onMouseLeave={scheduleDrawerClose}
              >
                <div className="site-nav-drawer-inner">
                  <div
                    className="drawer-panels-viewport"
                    style={
                      drawerViewportHeight ? { height: `${drawerViewportHeight}px` } : undefined
                    }
                  >
                    {/* Collection Panel: Statement Left + Action Center + Live Specimen Right */}
                    <div
                      ref={(el) => {
                        drawerPanelRefs.current.collection = el;
                      }}
                      className="site-nav-drawer-grid drawer-panel drawer-panel-split3"
                      data-state={activeTab === "collection" ? "active" : "inactive"}
                      aria-hidden={activeTab !== "collection"}
                    >
                      <div className="drawer-impact-column">
                        <h3 className="drawer-impact-heading">Built to make people stop.</h3>
                        <p className="drawer-summary-copy">
                          {ALL_COMPONENTS.length} hand-built React pieces. No bloat, no wrappers.
                          Take the source and ship it.
                        </p>
                      </div>

                      <div className="drawer-center-grid">
                        <div className="drawer-link-group">
                          <span className="drawer-group-label">By category</span>
                          <div className="drawer-category-list">
                            {COLLECTION_CATEGORIES.map((cat) => (
                              <ArcHoverLink
                                key={cat.id}
                                href={`/collection?category=${cat.id}`}
                                label={cat.label}
                                pill
                                tabIndex={mode === "menu" && activeTab === "collection" ? 0 : -1}
                                onClick={closeMenuAndBlur}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="drawer-link-group">
                          <span className="drawer-group-label">Collection</span>
                          <div className="drawer-category-list">
                            <ArcHoverLink
                              href="/collection"
                              left="All"
                              right="components"
                              pill
                              trailing={
                                <span className="drawer-count-badge">{ALL_COMPONENTS.length}</span>
                              }
                              tabIndex={mode === "menu" && activeTab === "collection" ? 0 : -1}
                              onClick={closeMenuAndBlur}
                            />
                            {LATEST_COMPONENT && (
                              <ArcHoverLink
                                href={`/components/${LATEST_COMPONENT.slug}`}
                                left="Latest"
                                right="drop"
                                pill
                                tabIndex={mode === "menu" && activeTab === "collection" ? 0 : -1}
                                onClick={closeMenuAndBlur}
                              />
                            )}
                            <ArcHoverLink
                              href="/releases"
                              label="Releases"
                              pill
                              tabIndex={mode === "menu" && activeTab === "collection" ? 0 : -1}
                              onClick={closeMenuAndBlur}
                            />
                          </div>
                        </div>
                      </div>

                      {LATEST_COMPONENT && (
                        <Link
                          href={`/components/${LATEST_COMPONENT.slug}`}
                          className="drawer-featured-card"
                          tabIndex={mode === "menu" && activeTab === "collection" ? 0 : -1}
                          onClick={() => setMode("closed")}
                        >
                          <div className="drawer-featured-media">
                            {LATEST_COMPONENT.videoSrc ? (
                              <video
                                ref={drawerVideoRef}
                                src={LATEST_COMPONENT.videoSrc}
                                muted
                                loop
                                playsInline
                                preload="metadata"
                                className="drawer-featured-video"
                              />
                            ) : (
                              <Image
                                src={LATEST_POSTER_SRC}
                                alt={LATEST_COMPONENT.label}
                                fill
                                sizes="420px"
                                className="drawer-featured-img"
                              />
                            )}
                          </div>
                          <span className="drawer-featured-caption">
                            <span>{LATEST_COMPONENT.label}</span>
                            <span className="drawer-featured-caption-tag">Latest</span>
                          </span>
                        </Link>
                      )}
                    </div>

                    {/* More Panel: Upcoming Drops + Community */}
                    <div
                      ref={(el) => {
                        drawerPanelRefs.current.more = el;
                      }}
                      className="site-nav-drawer-grid drawer-panel"
                      data-state={activeTab === "more" ? "active" : "inactive"}
                      aria-hidden={activeTab !== "more"}
                    >
                      <div className="drawer-impact-column">
                        <h3 className="drawer-impact-heading">Still cooking in the background.</h3>
                        <p className="drawer-summary-copy">
                          Drops, contributions, and community spaces are being built behind the
                          scenes. Check out the components while we finish up.
                        </p>
                        <Link
                          href="/collection"
                          className="drawer-primary-link"
                          tabIndex={mode === "menu" && activeTab === "more" ? 0 : -1}
                          onClick={() => {
                            hideNavPill();
                            setMode("closed");
                          }}
                        >
                          <span className="drawer-primary-link-left">
                            <ArcHoverText left="Browse" right="Collection" />
                            <span className="drawer-count-badge">{ALL_COMPONENTS.length}</span>
                          </span>
                          {MENU_ARROW_ICON}
                        </Link>
                      </div>

                      <div className="drawer-links-column">
                        <div className="drawer-link-group">
                          <span className="drawer-group-label">Upcoming</span>
                          <div className="drawer-upcoming-grid">
                            <div className="drawer-upcoming-item">
                              <span>Drops</span>
                              <span className="drawer-soon-tag">Soon</span>
                            </div>
                          </div>
                        </div>

                        <div className="drawer-link-group">
                          <span className="drawer-group-label">Community</span>
                          <div className="drawer-upcoming-grid">
                            <div className="drawer-upcoming-item">
                              <span>Contribute</span>
                              <span className="drawer-soon-tag">Soon</span>
                            </div>
                            <div className="drawer-upcoming-item">
                              <span>Join Abyss</span>
                              <span className="drawer-soon-tag">Soon</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Releases Panel: Statement Left + Action Center + Chronological Feed Right */}
                    <div
                      ref={(el) => {
                        drawerPanelRefs.current.releases = el;
                      }}
                      className="site-nav-drawer-grid drawer-panel drawer-panel-split3"
                      data-state={activeTab === "releases" ? "active" : "inactive"}
                      aria-hidden={activeTab !== "releases"}
                    >
                      <div className="drawer-impact-column">
                        <h3 className="drawer-impact-heading">Shipped in the open.</h3>
                        <p className="drawer-summary-copy">
                          New pieces, tighter physics, faster frames. Every drop lands straight
                          here.
                        </p>
                      </div>

                      <div className="drawer-center-actions">
                        <Link
                          href="/releases"
                          className="drawer-primary-link"
                          tabIndex={mode === "menu" && activeTab === "releases" ? 0 : -1}
                          onClick={() => setMode("closed")}
                        >
                          <ArcHoverText left="View" right="Releases" />
                          {MENU_ARROW_ICON}
                        </Link>
                      </div>

                      <div className="drawer-releases-feed">
                        <span className="drawer-group-label">Latest updates</span>
                        <div className="drawer-releases-list">
                          {RECENT_RELEASES.map((entry) => (
                            <Link
                              key={entry.id}
                              href="/releases"
                              className="drawer-release-entry"
                              tabIndex={mode === "menu" && activeTab === "releases" ? 0 : -1}
                              onClick={() => setMode("closed")}
                            >
                              <span className="drawer-release-date">{entry.date}</span>
                              <span className="drawer-release-title">
                                <ArcHoverText label={entry.title} />
                              </span>
                              {MENU_ARROW_ICON}
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Fused Bottom-Left Folder Tab (Legal Links) */}
              <footer
                className="drawer-legal-pill"
                onMouseEnter={cancelDrawerClose}
                onMouseLeave={scheduleDrawerClose}
              >
                <div className="drawer-legal-links">
                  <Link
                    href="/privacy-policy"
                    className="drawer-legal-link"
                    tabIndex={mode === "menu" ? 0 : -1}
                    onClick={() => setMode("closed")}
                  >
                    <ArcHoverText left="Privacy" right="Policy" />
                  </Link>
                  <Link
                    href="/cookie-policy"
                    className="drawer-legal-link"
                    tabIndex={mode === "menu" ? 0 : -1}
                    onClick={() => setMode("closed")}
                  >
                    <ArcHoverText left="Cookie" right="Policy" />
                  </Link>
                  <Link
                    href="/terms-and-conditions"
                    className="drawer-legal-link"
                    tabIndex={mode === "menu" ? 0 : -1}
                    onClick={() => setMode("closed")}
                  >
                    <ArcHoverText left="Terms &" right="Conditions" />
                  </Link>
                </div>
              </footer>
            </div>
          </div>
        </div>
      )}

      {/* ── DEDICATED COMMAND PALETTE (⌘K ONLY) ── */}
      <div className="dock-column-container" data-lenis-prevent>
        <main className="dock-block dock-main-card" data-lenis-prevent>
          {/* COMMAND DECK (SEARCH) */}
          <div className="dock-deck-view deck-view-search" data-lenis-prevent>
            <div className="search-input-box">
              <svg className="search-input-icon" viewBox="120 -840 720 720" fill="currentColor">
                <path d="M260-120q-58 0-99-41t-41-99q0-58 41-99t99-41h60v-160h-60q-58 0-99-41t-41-99q0-58 41-99t99-41q58 0 99 41t41 99v60h160v-60q0-58 41-99t99-41q58 0 99 41t41 99q0 58-41 99t-99 41h-60v160h60q58 0 99 41t41 99q0 58-41 99t-99 41q-58 0-99-41t-41-99v-60H400v60q0 58-41 99t-99 41Zm0-80q25 0 42.5-17.5T320-260v-60h-60q-25 0-42.5 17.5T200-260q0 25 17.5 42.5T260-200Zm440 0q25 0 42.5-17.5T760-260q0-25-17.5-42.5T700-320h-60v60q0 25 17.5 42.5T700-200ZM400-400h160v-160H400v160ZM260-640h60v-60q0-25-17.5-42.5T260-760q-25 0-42.5 17.5T200-700q0 25 17.5 42.5T260-640Zm380 0h60q25 0 42.5-17.5T760-700q0-25-17.5-42.5T700-760q-25 0-42.5 17.5T640-700v60Z" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                className="dock-search-input"
                placeholder={`Search ${SEARCH_INDEX.length} components or actions...`}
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
                  <span className="empty-title">No matching results</span>
                  <span className="empty-subtext">Try a component name, theme, or page.</span>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* ── CURSOR PREVIEW WINDOW (HOVER STREAM) ── */}
      <ComponentHoverPreview ref={previewRef} active={mode === "search"} />
    </>
  );
}
