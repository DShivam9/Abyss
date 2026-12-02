"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { COMPONENT_DETAILS } from "@/lib/registry/generated-meta";
import { CollectionCard } from "@/site/collection/CollectionCard";
import { AmbientFluidCanvas } from "@/site/collection/AmbientFluidCanvas";
import "@/site/collection/collection.css";

const ALL_COMPONENTS = Object.values(COMPONENT_DETAILS);
const CATEGORY_LABELS: Record<string, string> = {
  "3d": "3D",
  gallery: "Gallery",
  interaction: "Interaction",
  scroll: "Scroll",
  text: "Text",
};

function CollectionContent() {
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get("category")?.toLowerCase() ?? "";
  const categoryTitle = CATEGORY_LABELS[activeCategory];

  const visibleComponents = useMemo(() => {
    if (!categoryTitle) return ALL_COMPONENTS;
    return ALL_COMPONENTS.filter((comp) => comp.category === activeCategory);
  }, [activeCategory, categoryTitle]);

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    let rafId = 0;

    const revealGate = () => {
      if (isCancelled) return;
      rafId = requestAnimationFrame(() => {
        if (isCancelled) return;
        setIsReady(true);
        document.body.classList.add("is-ready");
      });
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(revealGate).catch(revealGate);
    } else {
      revealGate();
    }

    const heroEl = document.getElementById("heroSection");
    if (!heroEl) {
      return () => {
        isCancelled = true;
        if (rafId) cancelAnimationFrame(rafId);
        document.body.classList.remove("is-ready");
      };
    }

    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const scroll = window.scrollY;
          const parallaxStart = 340;
          if (scroll <= parallaxStart) {
            heroEl.style.transform = "translate3d(0, 0, 0)";
            heroEl.style.visibility = "visible";
          } else {
            const offset = (scroll - parallaxStart) * 0.55;
            heroEl.style.transform = `translate3d(0, ${-offset.toFixed(1)}px, 0)`;

            if (offset > window.innerHeight + 150) {
              heroEl.style.visibility = "hidden";
            } else {
              heroEl.style.visibility = "visible";
            }
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      isCancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      document.body.classList.remove("is-ready");
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="relative w-full min-h-screen">
      {/* Living Fluid WebGL Ambient Canvas */}
      <AmbientFluidCanvas />

      {/* 01 Widescreen Gallery Container */}
      <div className="gallery-container">
        {/* Entry Gate Stage (Pinned during aperture expansion to keep cards off-screen until open) */}
        <div className="gate-pinned-stage" id="gatePinnedStage">
          <header className="collection-gate" id="heroSection">
            <div className={`gate-main ${isReady ? "is-ready" : ""}`}>
              <div className="gate-title-row">
                <h1 className="gate-title">{categoryTitle ?? "Components"}</h1>
                <span className="gate-count" aria-label={`${visibleComponents.length} components`}>
                  {visibleComponents.length}
                </span>
              </div>
              <p className="gate-intro" id="gateIntro">
                <span className="gate-phrase gate-phrase-lead">
                  Dive into our growing collection of {ALL_COMPONENTS.length} components and
                  resources, with new pieces added as we build them.{" "}
                </span>
                <span className="gate-phrase gate-phrase-tail">
                  Feel free to explore, copy the source, and make it your own.
                </span>
              </p>
            </div>
          </header>
        </div>

        {/* 3-Across Widescreen Gallery Wall */}
        <main className="gallery-wall" id="galleryWall" aria-label="Component Collection Gallery">
          {visibleComponents.map((comp, index) => (
            <CollectionCard
              key={comp.slug}
              slug={comp.slug}
              title={comp.label}
              filename={comp.posterSrc ?? comp.filename}
              videoSrc={comp.videoSrc}
              priority={index < 6}
              isNew={Boolean(comp.isNew)}
            />
          ))}
        </main>
      </div>
    </div>
  );
}

export default function CollectionPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#080808]" />}>
      <CollectionContent />
    </Suspense>
  );
}
