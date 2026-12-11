"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowUpDown, Check, ChevronUp, Columns2, LayoutGrid, List, Search, X } from "lucide-react";

import type { AmbientBackdrop } from "./AmbientFluidCanvas";

export type CollectionSort = "latest" | "az" | "new";
export type CollectionTrigger = "all" | "scroll" | "hover" | "drag" | "click" | "cursor";
export type CollectionView = "grid" | "cinema" | "list";

type OpenMenu = "category" | "trigger" | "sort" | null;

export interface CollectionFilterOption<T extends string = string> {
  id: T;
  label: string;
  count?: number;
}

const SORT_OPTIONS: readonly CollectionFilterOption<CollectionSort>[] = [
  { id: "latest", label: "Latest" },
  { id: "az", label: "A–Z" },
  { id: "new", label: "New only" },
];

const VIEW_OPTIONS: readonly { id: CollectionView; label: string; icon: React.ReactNode }[] = [
  { id: "grid", label: "4-column grid", icon: <LayoutGrid size={14} strokeWidth={1.8} /> },
  { id: "cinema", label: "2-column cinema", icon: <Columns2 size={14} strokeWidth={1.8} /> },
  { id: "list", label: "Index list", icon: <List size={14} strokeWidth={1.8} /> },
];

interface CollectionDockProps {
  categories: readonly CollectionFilterOption[];
  activeCategory: string;
  onSelectCategory: (categoryId: string) => void;
  triggers: readonly CollectionFilterOption<CollectionTrigger>[];
  activeTrigger: CollectionTrigger;
  onSelectTrigger: (trigger: CollectionTrigger) => void;
  sortBy: CollectionSort;
  onSelectSort: (sort: CollectionSort) => void;
  viewMode: CollectionView;
  onSelectView: (view: CollectionView) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  backdrop: AmbientBackdrop;
  onToggleBackdrop: () => void;
}

export function CollectionDock({
  categories,
  activeCategory,
  onSelectCategory,
  triggers,
  activeTrigger,
  onSelectTrigger,
  sortBy,
  onSelectSort,
  viewMode,
  onSelectView,
  searchQuery,
  onSearchChange,
  hasActiveFilters,
  onResetFilters,
  backdrop,
  onToggleBackdrop,
}: CollectionDockProps) {
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [isInputFocused, setIsInputFocused] = useState(false);

  const dockRootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activeViewIndex = Math.max(
    0,
    VIEW_OPTIONS.findIndex((option) => option.id === viewMode),
  );

  const activeCategoryLabel =
    activeCategory === "all"
      ? "Category"
      : (categories.find((c) => c.id === activeCategory)?.label ?? "Category");
  const activeTriggerLabel =
    activeTrigger === "all"
      ? "Trigger"
      : (triggers.find((t) => t.id === activeTrigger)?.label ?? "Trigger");
  const activeSortLabel = SORT_OPTIONS.find((s) => s.id === sortBy)?.label ?? "Latest";

  // Press "/" outside inputs to focus the dock search bar
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }

      event.preventDefault();
      setOpenMenu(null);
      searchInputRef.current?.focus();
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  // Close active popover on outside click or Escape
  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!dockRootRef.current?.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  const toggleMenu = (menu: Exclude<OpenMenu, null>) => {
    setOpenMenu((prev) => (prev === menu ? null : menu));
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      if (searchQuery) {
        onSearchChange("");
      } else {
        searchInputRef.current?.blur();
      }
    }
  };

  return (
    <div className="collection-dock-anchor">
      <div
        ref={dockRootRef}
        className="collection-dock"
        role="region"
        aria-label="Search, filter, and switch layout"
      >
        {/* Left Zone: 3-Mode Layout Switcher */}
        <div
          className="collection-view-switch"
          style={{ "--active-idx": activeViewIndex } as React.CSSProperties}
          role="group"
          aria-label="Collection layout"
        >
          <span className="collection-view-indicator" aria-hidden="true" />
          {VIEW_OPTIONS.map((option) => {
            const active = viewMode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                className={`collection-view-btn ${active ? "is-active" : ""}`}
                onClick={() => onSelectView(option.id)}
                aria-pressed={active}
                aria-label={option.label}
                title={option.label}
              >
                {option.icon}
              </button>
            );
          })}
        </div>

        <span className="collection-dock-divider" aria-hidden="true" />

        {/* Center Zone: Always-open Search */}
        <div className="collection-dock-search-wrap">
          <Search
            size={14}
            strokeWidth={1.8}
            className="collection-dock-search-icon"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onFocus={() => {
              setIsInputFocused(true);
              setOpenMenu(null);
            }}
            onBlur={() => setIsInputFocused(false)}
            onChange={(event) => onSearchChange(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search components..."
            aria-label="Search components"
            className="collection-dock-search-input"
            autoComplete="off"
            spellCheck={false}
          />
          {searchQuery ? (
            <button
              type="button"
              className="collection-dock-clear-btn"
              onClick={() => {
                onSearchChange("");
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
            >
              <X size={12} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : (
            <kbd className="collection-dock-kbd" aria-hidden="true">
              {isInputFocused ? "Esc" : "/"}
            </kbd>
          )}
        </div>

        <span className="collection-dock-divider" aria-hidden="true" />

        {/* Right Zone: Filters & Sort (Category / Trigger / Sort) */}
        <div className="collection-dock-pills">
          {/* Category Pill */}
          <div className="collection-pill-slot">
            <button
              type="button"
              className={`collection-dock-pill ${activeCategory !== "all" ? "is-active" : ""} ${openMenu === "category" ? "is-open" : ""}`}
              onClick={() => toggleMenu("category")}
              aria-expanded={openMenu === "category"}
              aria-haspopup="menu"
            >
              <span>{activeCategoryLabel}</span>
              <ChevronUp
                size={12}
                strokeWidth={2}
                className="collection-pill-chevron"
                aria-hidden="true"
              />
            </button>

            <div
              className="collection-pill-menu"
              data-open={openMenu === "category" ? "true" : "false"}
              role="menu"
              aria-label="Filter by category"
              aria-hidden={openMenu !== "category"}
            >
              {categories.map((cat) => {
                const selected = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    tabIndex={openMenu === "category" ? 0 : -1}
                    className={`collection-menu-item ${selected ? "is-selected" : ""}`}
                    onClick={() => {
                      onSelectCategory(cat.id);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{cat.label}</span>
                    <span className="collection-menu-item-meta">
                      {cat.count !== undefined && (
                        <span className="collection-menu-count">{cat.count}</span>
                      )}
                      {selected && <Check size={12} strokeWidth={2.2} aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Trigger / Interaction Type Pill */}
          <div className="collection-pill-slot">
            <button
              type="button"
              className={`collection-dock-pill ${activeTrigger !== "all" ? "is-active" : ""} ${openMenu === "trigger" ? "is-open" : ""}`}
              onClick={() => toggleMenu("trigger")}
              aria-expanded={openMenu === "trigger"}
              aria-haspopup="menu"
            >
              <span>{activeTriggerLabel}</span>
              <ChevronUp
                size={12}
                strokeWidth={2}
                className="collection-pill-chevron"
                aria-hidden="true"
              />
            </button>

            <div
              className="collection-pill-menu"
              data-open={openMenu === "trigger" ? "true" : "false"}
              role="menu"
              aria-label="Filter by interaction trigger"
              aria-hidden={openMenu !== "trigger"}
            >
              {triggers.map((trigger) => {
                const selected = activeTrigger === trigger.id;
                return (
                  <button
                    key={trigger.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    tabIndex={openMenu === "trigger" ? 0 : -1}
                    className={`collection-menu-item ${selected ? "is-selected" : ""}`}
                    onClick={() => {
                      onSelectTrigger(trigger.id);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{trigger.label}</span>
                    <span className="collection-menu-item-meta">
                      {trigger.count !== undefined && (
                        <span className="collection-menu-count">{trigger.count}</span>
                      )}
                      {selected && <Check size={12} strokeWidth={2.2} aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sort Pill */}
          <div className="collection-pill-slot">
            <button
              type="button"
              className={`collection-dock-pill ${sortBy !== "latest" ? "is-active" : ""} ${openMenu === "sort" ? "is-open" : ""}`}
              onClick={() => toggleMenu("sort")}
              aria-expanded={openMenu === "sort"}
              aria-haspopup="menu"
            >
              <ArrowUpDown size={12} strokeWidth={1.9} aria-hidden="true" />
              <span>{activeSortLabel}</span>
            </button>

            <div
              className="collection-pill-menu is-narrow"
              data-open={openMenu === "sort" ? "true" : "false"}
              role="menu"
              aria-label="Sort order"
              aria-hidden={openMenu !== "sort"}
            >
              {SORT_OPTIONS.map((option) => {
                const selected = sortBy === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    tabIndex={openMenu === "sort" ? 0 : -1}
                    className={`collection-menu-item ${selected ? "is-selected" : ""}`}
                    onClick={() => {
                      onSelectSort(option.id);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{option.label}</span>
                    {selected && <Check size={12} strokeWidth={2.2} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="collection-dock-quick-reset"
              onClick={() => {
                onResetFilters();
                setOpenMenu(null);
              }}
              aria-label="Reset all filters"
              title="Reset filters"
            >
              <X size={13} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        <span className="collection-dock-divider" aria-hidden="true" />

        {/* Far Right: Ambient Backdrop Switcher (Diagonal Beams -> Pillar Beams -> Water Caustics) */}
        <button
          type="button"
          className="collection-dock-backdrop-btn"
          onClick={onToggleBackdrop}
          aria-label={
            backdrop === "beams"
              ? "Switch backdrop to pillar beams"
              : backdrop === "pillars"
                ? "Switch backdrop to water caustics"
                : "Switch backdrop to diagonal beams"
          }
          title={
            backdrop === "beams"
              ? "Backdrop: Diagonal Beams"
              : backdrop === "pillars"
                ? "Backdrop: Pillar Beams"
                : "Backdrop: Water Caustics"
          }
        >
          {backdrop === "beams" ? (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3 13L9 3M7 13L13 3M2 8.5L5.5 3"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          ) : backdrop === "pillars" ? (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3.5 13V9.5M6.5 13V5.5M9.5 13V3.5M12.5 13V8.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M2 6C3.8 4.4 5.6 4.4 7.4 6C9.2 7.6 11 7.6 14 5.6M2 10.6C4 9 5.8 9 7.8 10.6C9.6 12 11.4 12 14 10"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
