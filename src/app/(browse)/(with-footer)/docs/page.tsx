"use client";

import React, { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DOC_NAV_GROUPS, DOC_PAGES, type DocPageId } from "@/site/docs/docs-data";
import { DocsArticleBody } from "@/site/docs/DocsArticleBody";
import { DocsRightRail } from "@/site/docs/DocsRightRail";
import { ActionButton } from "@/site/ui/ActionButton";
import { GlidingHoverPill, useGlidingHoverPill } from "@/site/ui/GlidingHoverPill";
import "@/site/docs/docs.css";

const SILK_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EXIT_EASE: [number, number, number, number] = [0.4, 0, 1, 1];
const VALID_DOC_IDS = new Set<string>(DOC_PAGES.map((p) => p.id));

function DocsPageContent() {
  const prefersReduced = useReducedMotion();
  const searchParams = useSearchParams();
  const sectionParam = searchParams.get("section");
  const initialId: DocPageId =
    sectionParam && VALID_DOC_IDS.has(sectionParam)
      ? (sectionParam as DocPageId)
      : "introduction";

  const [activePageId, setActivePageId] = useState<DocPageId>(initialId);

  useEffect(() => {
    if (sectionParam && VALID_DOC_IDS.has(sectionParam)) {
      setActivePageId(sectionParam as DocPageId);
    }
  }, [sectionParam]);

  const btnRefs = useRef<Partial<Record<DocPageId, HTMLButtonElement | null>>>({});
  const shouldScrollTopRef = useRef(false);
  const { containerRef, moveToElement, pillProps } = useGlidingHoverPill({ axis: "y" });

  const activeIndex = DOC_PAGES.findIndex((p) => p.id === activePageId);
  const activePage = DOC_PAGES[activeIndex] ?? DOC_PAGES[0];
  const prevPage = activeIndex > 0 ? DOC_PAGES[activeIndex - 1] : null;
  const nextPage = activeIndex < DOC_PAGES.length - 1 ? DOC_PAGES[activeIndex + 1] : null;

  useLayoutEffect(() => {
    const syncToActive = () => {
      const activeEl = btnRefs.current[activePageId];
      if (activeEl) moveToElement(activeEl);
    };
    syncToActive();
    window.addEventListener("resize", syncToActive);
    return () => window.removeEventListener("resize", syncToActive);
  }, [activePageId, moveToElement]);

  const handleSelectPage = (id: DocPageId) => {
    if (id === activePageId) return;
    shouldScrollTopRef.current = window.scrollY > 0;
    setActivePageId(id);
  };

  const handleExitComplete = () => {
    if (shouldScrollTopRef.current) {
      shouldScrollTopRef.current = false;
      window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "instant" });
    }
  };

  const returnPillHome = () => {
    const activeEl = btnRefs.current[activePageId];
    if (activeEl) moveToElement(activeEl);
  };

  return (
    <div className="docs-page">
      <main
        id="main-content"
        className="w-full max-w-[1400px] mx-auto px-6 md:px-10 pt-32 md:pt-36 pb-24 md:pb-32"
      >
        <div className="docs-shell">
          {/* Left Sticky Pill Box Navigation */}
          <aside className="docs-sidebar select-none">
            <div className="docs-nav-pill">
              <p className="docs-nav-pill-brand">Docs</p>
              <div ref={containerRef} className="docs-nav-pill-body" onMouseLeave={returnPillHome}>
                <GlidingHoverPill {...pillProps} className="docs-sidebar-hover-pill" />
                <nav aria-label="Documentation sections" className="docs-nav-groups">
                  {DOC_NAV_GROUPS.map((group) => (
                    <div key={group.label} className="docs-nav-group-block">
                      <p className="docs-sidebar-group">{group.label}</p>
                      <div className="docs-sidebar-list">
                        {group.ids.map((id) => {
                          const page = DOC_PAGES.find((p) => p.id === id);
                          if (!page) return null;
                          const isActive = activePageId === id;
                          return (
                            <button
                              key={id}
                              ref={(el) => {
                                btnRefs.current[id] = el;
                              }}
                              type="button"
                              aria-current={isActive ? "page" : undefined}
                              onClick={() => handleSelectPage(id)}
                              onMouseEnter={(e) => moveToElement(e.currentTarget)}
                              onFocus={(e) => {
                                if (e.currentTarget.matches(":focus-visible")) {
                                  moveToElement(e.currentTarget);
                                }
                              }}
                              className={`docs-sidebar-link ${isActive ? "is-active" : ""}`}
                            >
                              {page.title}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </nav>
              </div>
            </div>
          </aside>

          {/* Center Reading Document (optically centered between symmetric left & right columns) */}
          <article className="docs-main min-w-0">
            {/* Mobile-only section switcher (strictly hidden on desktop >= 1024px) */}
            <nav aria-label="Documentation pages" className="docs-mobile-nav">
              {DOC_PAGES.map((page) => (
                <button
                  key={page.id}
                  type="button"
                  aria-current={activePageId === page.id ? "page" : undefined}
                  onClick={() => handleSelectPage(page.id)}
                  className={`docs-mobile-btn ${activePageId === page.id ? "is-active" : ""}`}
                >
                  {page.title}
                </button>
              ))}
            </nav>

            <AnimatePresence mode="wait" initial={false} onExitComplete={handleExitComplete}>
              <motion.div
                key={activePage.id}
                style={{ transformOrigin: "50% 180px" }}
                exit={
                  prefersReduced
                    ? { opacity: 0, transition: { duration: 0.1 } }
                    : {
                      opacity: 0,
                      scale: 0.976,
                      filter: "blur(4px)",
                      transition: { duration: 0.15, ease: EXIT_EASE },
                    }
                }
              >
                <motion.header
                  className="docs-header"
                  style={{ transformOrigin: "50% 60%" }}
                  initial={
                    prefersReduced
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 1.024, filter: "blur(6px)" }
                  }
                  animate={
                    prefersReduced
                      ? { opacity: 1 }
                      : { opacity: 1, scale: 1, filter: "blur(0px)" }
                  }
                  transition={
                    prefersReduced
                      ? { duration: 0.14 }
                      : { duration: 0.39, ease: SILK_EASE }
                  }
                >
                  <p className="docs-eyebrow">
                    <span>Docs</span>
                    <span aria-hidden="true" className="opacity-45">
                      /
                    </span>
                    <span>{activePage.group}</span>
                  </p>
                  <h1
                    className="docs-h1"
                    style={{ fontFamily: "var(--font-newblack, sans-serif)" }}
                  >
                    {activePage.title}
                  </h1>
                  <p className="docs-lead">{activePage.subtitle}</p>
                </motion.header>

                <motion.div
                  style={{ transformOrigin: "50% 140px" }}
                  initial={
                    prefersReduced
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 1.014, filter: "blur(4px)" }
                  }
                  animate={
                    prefersReduced
                      ? { opacity: 1 }
                      : { opacity: 1, scale: 1, filter: "blur(0px)" }
                  }
                  transition={
                    prefersReduced
                      ? { duration: 0.14 }
                      : { duration: 0.41, delay: 0.04, ease: SILK_EASE }
                  }
                >
                  <DocsArticleBody pageId={activePage.id} onNavigate={handleSelectPage} />
                </motion.div>
              </motion.div>
            </AnimatePresence>

            {/* Previous / Next Section Pager */}
            <nav aria-label="Pagination" className="docs-pager">
              {prevPage ? (
                <div className="docs-pager-slot is-prev">
                  <span className="docs-pager-dir">Previous</span>
                  <ActionButton
                    label={prevPage.title}
                    arrow="left"
                    size="md"
                    onClick={() => handleSelectPage(prevPage.id)}
                  />
                </div>
              ) : (
                <span />
              )}

              {nextPage ? (
                <div className="docs-pager-slot is-next">
                  <span className="docs-pager-dir">Next</span>
                  <ActionButton
                    label={nextPage.title}
                    arrow="right"
                    size="md"
                    onClick={() => handleSelectPage(nextPage.id)}
                  />
                </div>
              ) : (
                <span />
              )}
            </nav>
          </article>

          {/* Right Sticky CTA + Email Rail */}
          <aside className="docs-right-rail">
            <DocsRightRail />
          </aside>
        </div>
      </main>
    </div>
  );
}

export default function DocsPage() {
  return (
    <Suspense fallback={null}>
      <DocsPageContent />
    </Suspense>
  );
}
