"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import gsap from "gsap";

import { COMPONENT_DETAILS } from "@/lib/registry/generated-meta";
import { AmbientFluidCanvas, type AmbientBackdrop } from "@/site/collection/AmbientFluidCanvas";
import {
  clearCollectionReturnSnapshot,
  peekCollectionReturnSnapshot,
  saveCollectionReturnSnapshot,
  type CollectionReturnSnapshot,
} from "@/site/collection/collection-return-state";
import { CollectionCard } from "@/site/collection/CollectionCard";
import {
  CollectionDock,
  type CollectionFilterOption,
  type CollectionSort,
  type CollectionTrigger,
  type CollectionView,
} from "@/site/collection/CollectionDock";
import { CollectionHeroIntro } from "@/site/collection/CollectionHeroIntro";
import { ActionButton } from "@/site/ui/ActionButton";
import { CursorVideoPreview, type CursorVideoPreviewHandle } from "@/site/ui/CursorVideoPreview";

import "@/site/collection/collection.css";

const ALL_COMPONENTS = Object.values(COMPONENT_DETAILS);

const CATEGORY_ORDER: readonly { id: string; label: string }[] = [
  { id: "all", label: "All" },
  { id: "3d", label: "3D" },
  { id: "gallery", label: "Gallery" },
  { id: "interaction", label: "Interaction" },
  { id: "preloaders", label: "Preloaders" },
  { id: "scroll", label: "Scroll" },
  { id: "text", label: "Text" },
];

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORY_ORDER.map((item) => [item.id, item.label]),
);

const CATEGORY_OPTIONS: readonly CollectionFilterOption[] = CATEGORY_ORDER.map((item) => ({
  id: item.id,
  label: item.label,
  count:
    item.id === "all"
      ? ALL_COMPONENTS.length
      : ALL_COMPONENTS.filter((comp) => comp.category === item.id).length,
}));

const TRIGGER_ORDER: readonly { id: CollectionTrigger; label: string }[] = [
  { id: "all", label: "All" },
  { id: "scroll", label: "Scroll" },
  { id: "hover", label: "Hover" },
  { id: "drag", label: "Drag" },
  { id: "click", label: "Click" },
  { id: "cursor", label: "Cursor" },
];

const TRIGGER_OPTIONS: readonly CollectionFilterOption<CollectionTrigger>[] = TRIGGER_ORDER.map(
  (item) => {
    const triggerId = item.id;
    return {
      id: triggerId,
      label: item.label,
      count:
        triggerId === "all"
          ? ALL_COMPONENTS.length
          : ALL_COMPONENTS.filter((comp) => comp.interactions?.includes(triggerId)).length,
    };
  },
);

function CollectionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get("category")?.toLowerCase() ?? "";
  const resolvedUrlCategory =
    urlCategory && urlCategory !== "all" && urlCategory in CATEGORY_LABELS ? urlCategory : "all";

  // Read saved return state once per mount without clearing synchronously (Strict Mode safe)
  const returnSnapshotRef = useRef<CollectionReturnSnapshot | null | undefined>(undefined);
  if (returnSnapshotRef.current === undefined) {
    returnSnapshotRef.current = peekCollectionReturnSnapshot();
  }
  const restoredSnapshot = returnSnapshotRef.current;

  const [activeCategory, setActiveCategory] = useState<string>(
    () => restoredSnapshot?.activeCategory ?? resolvedUrlCategory,
  );
  const [activeTrigger, setActiveTrigger] = useState<CollectionTrigger>(
    () => restoredSnapshot?.activeTrigger ?? "all",
  );
  const [sortBy, setSortBy] = useState<CollectionSort>(() => restoredSnapshot?.sortBy ?? "latest");
  const [viewMode, setViewMode] = useState<CollectionView>(
    () => restoredSnapshot?.viewMode ?? "grid",
  );
  const [searchQuery, setSearchQuery] = useState(() => restoredSnapshot?.searchQuery ?? "");
  const [backdrop, setBackdrop] = useState<AmbientBackdrop>(
    () => restoredSnapshot?.backdrop ?? "beams",
  );

  const handleToggleBackdrop = useCallback(() => {
    setBackdrop((prev) =>
      prev === "beams" ? "pillars" : prev === "pillars" ? "caustics" : "beams",
    );
  }, []);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLElement | null>(null);
  const emptyRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<CursorVideoPreviewHandle | null>(null);
  const pendingRevealRef = useRef(false);
  const activeTweenRef = useRef<gsap.core.Animation | null>(null);
  const mountTimelineRef = useRef<gsap.core.Timeline | null>(null);

  // Imperative preview trigger — zero React page re-renders when sweeping list rows
  const handleListHover = useCallback((slug: string) => {
    previewRef.current?.show(slug);
  }, []);

  const handleListLeave = useCallback(() => {
    previewRef.current?.hide();
  }, []);

  // Sync local category when navigating from navbar drawer links
  useEffect(() => {
    setActiveCategory(resolvedUrlCategory);
  }, [resolvedUrlCategory]);

  // Clean up any in-flight GSAP transition on unmount
  useEffect(() => {
    return () => {
      activeTweenRef.current?.kill();
    };
  }, []);

  // Save scroll position and filter state right before navigating into a component page
  const handleGridClickCapture = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>("a[href^='/components/']");
      if (!anchor) return;

      saveCollectionReturnSnapshot({
        scrollY: window.scrollY,
        activeCategory,
        activeTrigger,
        sortBy,
        viewMode,
        searchQuery,
        backdrop,
      });
    },
    [activeCategory, activeTrigger, sortBy, viewMode, searchQuery, backdrop],
  );

  // Restore saved scroll position before first paint (Lenis clears snapshot once synced; clear here only if reduced-motion disables Lenis)
  useLayoutEffect(() => {
    const snapshot = returnSnapshotRef.current;
    if (!snapshot) return;

    window.scrollTo(0, snapshot.scrollY);

    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (!prefersReduced) return;

    let rafTwo = 0;
    const rafOne = requestAnimationFrame(() => {
      window.scrollTo(0, snapshot.scrollY);
      rafTwo = requestAnimationFrame(() => {
        clearCollectionReturnSnapshot();
      });
    });

    return () => {
      cancelAnimationFrame(rafOne);
      cancelAnimationFrame(rafTwo);
    };
  }, []);

  // Restrained cinema mount for above-fold cards and bottom dock (synced with hero roll-up)
  useLayoutEffect(() => {
    if (returnSnapshotRef.current) return;
    const shellEl = shellRef.current;
    const gridEl = gridRef.current;
    if (!shellEl || !gridEl) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const aboveFoldCards = Array.from(
        gridEl.querySelectorAll<HTMLElement>(".collection-card:not(.is-hidden)"),
      ).slice(0, 8);
      const dockEl = shellEl.querySelector<HTMLElement>(".collection-dock");

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => {
          mountTimelineRef.current = null;
        },
      });

      if (aboveFoldCards.length > 0) {
        tl.fromTo(
          aboveFoldCards,
          { opacity: 0, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.055,
            clearProps: "transform,opacity",
          },
          0.76,
        );
      }

      if (dockEl) {
        tl.fromTo(
          dockEl,
          { opacity: 0, y: 16, scale: 0.97 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.6,
            clearProps: "transform,opacity",
          },
          1.02,
        );
      }

      mountTimelineRef.current = tl;
    }, shellEl);

    return () => {
      mountTimelineRef.current = null;
      ctx.revert();
    };
  }, []);

  // Silky 2-beat transition (130ms dissolve -> swap -> 420ms staggered glide-in) for filters, sort, and view switches
  const transitionGrid = useCallback((commit: () => void) => {
    mountTimelineRef.current?.progress(1).kill();
    mountTimelineRef.current = null;
    previewRef.current?.hide();

    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const gridEl = gridRef.current;

    if (prefersReduced || !gridEl || gridEl.hidden) {
      pendingRevealRef.current = !prefersReduced;
      commit();
      return;
    }

    activeTweenRef.current?.kill();
    activeTweenRef.current = gsap.to(gridEl, {
      opacity: 0,
      y: 6,
      duration: 0.13,
      ease: "power2.in",
      onComplete: () => {
        pendingRevealRef.current = true;
        commit();
      },
    });
  }, []);

  const handleSelectCategory = (categoryId: string) => {
    if (categoryId === activeCategory) return;
    transitionGrid(() => {
      setActiveCategory(categoryId);
      const nextPath = categoryId === "all" ? "/collection" : `/collection?category=${categoryId}`;
      router.replace(nextPath, { scroll: false });
    });
  };

  const handleSelectTrigger = (trigger: CollectionTrigger) => {
    if (trigger === activeTrigger) return;
    transitionGrid(() => setActiveTrigger(trigger));
  };

  const handleSelectSort = (sort: CollectionSort) => {
    if (sort === sortBy) return;
    transitionGrid(() => setSortBy(sort));
  };

  const handleSelectView = (nextView: CollectionView) => {
    if (nextView === viewMode) return;
    transitionGrid(() => setViewMode(nextView));
  };

  const handleSearchChange = (query: string) => {
    if (query === searchQuery) return;
    mountTimelineRef.current?.progress(1).kill();
    mountTimelineRef.current = null;
    previewRef.current?.hide();
    pendingRevealRef.current = !(
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    );
    setSearchQuery(query);
  };

  const handleResetFilters = () => {
    transitionGrid(() => {
      setActiveCategory("all");
      setActiveTrigger("all");
      setSortBy("latest");
      setSearchQuery("");
      if (urlCategory) {
        router.replace("/collection", { scroll: false });
      }
    });
  };

  const orderedComponents = useMemo(() => {
    if (sortBy === "az") {
      return [...ALL_COMPONENTS].sort((a, b) => a.label.localeCompare(b.label));
    }
    return ALL_COMPONENTS;
  }, [sortBy]);

  const visibleSlugSet = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const visible = new Set<string>();

    for (const comp of ALL_COMPONENTS) {
      if (activeCategory !== "all" && comp.category !== activeCategory) continue;
      if (activeTrigger !== "all" && !comp.interactions?.includes(activeTrigger)) {
        continue;
      }
      if (sortBy === "new" && !comp.isNew) continue;

      if (query) {
        const labelMatch = comp.label.toLowerCase().includes(query);
        const slugMatch = comp.slug.toLowerCase().includes(query);
        const catMatch = (CATEGORY_LABELS[comp.category] ?? comp.category)
          .toLowerCase()
          .includes(query);
        const triggerMatch = (comp.interactions ?? []).some((t) => t.includes(query));
        if (!labelMatch && !slugMatch && !catMatch && !triggerMatch) continue;
      }

      visible.add(comp.slug);
    }

    return visible;
  }, [activeCategory, activeTrigger, sortBy, searchQuery]);

  const visibleCount = visibleSlugSet.size;

  // Silky staggered glide-in after any filter, sort, search, or layout change commits
  useLayoutEffect(() => {
    if (!pendingRevealRef.current) return;
    pendingRevealRef.current = false;

    activeTweenRef.current?.kill();

    const gridEl = gridRef.current;
    if (gridEl) {
      gsap.set(gridEl, { opacity: 1, y: 0, clearProps: "transform,opacity" });
    }

    if (visibleCount === 0) {
      if (emptyRef.current) {
        activeTweenRef.current = gsap.fromTo(
          emptyRef.current,
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.36,
            ease: "power3.out",
            clearProps: "transform,opacity",
            onComplete: () => {
              activeTweenRef.current = null;
            },
          },
        );
      }
      return;
    }

    const visibleCards = gridEl?.querySelectorAll(".collection-card:not(.is-hidden)");
    if (!visibleCards || visibleCards.length === 0) return;

    activeTweenRef.current = gsap.fromTo(
      visibleCards,
      { opacity: 0, y: 12 },
      {
        opacity: 1,
        y: 0,
        duration: 0.42,
        ease: "power3.out",
        stagger: { amount: 0.09, from: "start" },
        clearProps: "transform,opacity",
        onComplete: () => {
          activeTweenRef.current = null;
        },
      },
    );
  }, [activeCategory, activeTrigger, sortBy, viewMode, searchQuery, visibleCount]);

  const hasActiveFilters =
    activeCategory !== "all" || activeTrigger !== "all" || sortBy !== "latest";

  return (
    <div className="collection-page">
      <AmbientFluidCanvas backdrop={backdrop} />

      <div ref={shellRef} className="collection-shell">
        <header className="collection-intro">
          <CollectionHeroIntro
            totalCount={ALL_COMPONENTS.length}
            skipIntro={Boolean(restoredSnapshot)}
          />
        </header>

        <main
          ref={gridRef}
          className="collection-grid"
          data-view={viewMode}
          aria-label="Component collection"
          hidden={visibleCount === 0}
          onClickCapture={handleGridClickCapture}
          onMouseLeave={handleListLeave}
        >
          {orderedComponents.map((comp, index) => (
            <CollectionCard
              key={comp.slug}
              slug={comp.slug}
              title={comp.label}
              categoryLabel={CATEGORY_LABELS[comp.category] ?? comp.category}
              filename={comp.posterSrc ?? comp.filename}
              videoSrc={comp.videoSrc}
              priority={index < 8}
              isNew={Boolean(comp.isNew)}
              isHidden={!visibleSlugSet.has(comp.slug)}
              view={viewMode}
              onListHover={handleListHover}
            />
          ))}
        </main>

        {viewMode === "list" && (
          <CursorVideoPreview
            ref={previewRef}
            active
            className="collection-list-preview"
            frameClassName="collection-list-preview-frame"
            width={312}
            height={195}
          />
        )}

        {visibleCount === 0 && (
          <div ref={emptyRef} className="collection-empty" role="status">
            <p className="collection-empty-title">No components match your filter.</p>
            <p className="collection-empty-copy">
              Try a different keyword or clear the active category and sort.
            </p>
            <ActionButton
              label="Reset filters"
              variant="matte"
              size="sm"
              onClick={handleResetFilters}
            />
          </div>
        )}

        <CollectionDock
          categories={CATEGORY_OPTIONS}
          activeCategory={activeCategory}
          onSelectCategory={handleSelectCategory}
          triggers={TRIGGER_OPTIONS}
          activeTrigger={activeTrigger}
          onSelectTrigger={handleSelectTrigger}
          sortBy={sortBy}
          onSelectSort={handleSelectSort}
          viewMode={viewMode}
          onSelectView={handleSelectView}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
          backdrop={backdrop}
          onToggleBackdrop={handleToggleBackdrop}
        />
      </div>
    </div>
  );
}

export default function CollectionPage() {
  return (
    <Suspense fallback={<div className="collection-page" />}>
      <CollectionContent />
    </Suspense>
  );
}
