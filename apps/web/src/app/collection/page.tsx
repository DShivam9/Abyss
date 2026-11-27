"use client";

import React, { Suspense, useEffect, useState } from "react";
import { COMPONENT_DETAILS } from "@/lib/registry/component-details";
import { DockNavbar } from "@/components/layout/DockNavbar";
import { CollectionCard } from "@/components/collection/CollectionCard";
import { AmbientFluidCanvas } from "@/components/collection/AmbientFluidCanvas";
import "@/components/collection/collection.css";

const ALL_COMPONENTS = Object.values(COMPONENT_DETAILS);

function CollectionContent() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Liquid light exposure in-animation trigger
    const timer = setTimeout(() => {
      setIsReady(true);
      document.body.classList.add("is-ready");
    }, 120);

    const heroEl = document.getElementById("heroSection");
    if (!heroEl) return;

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
      clearTimeout(timer);
      document.body.classList.remove("is-ready");
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="relative w-full min-h-screen">
      {/* Living Fluid WebGL Ambient Canvas */}
      <AmbientFluidCanvas />

      {/* Floating Top Dock Navigation */}
      <DockNavbar />

      {/* 01 Widescreen Gallery Container */}
      <div className="gallery-container">
        {/* Entry Gate Stage (Pinned during aperture expansion to keep cards off-screen until open) */}
        <div className="gate-pinned-stage" id="gatePinnedStage">
          <header className="collection-gate" id="heroSection">
            <div className={`gate-main ${isReady ? "is-ready" : ""}`}>
              <div className="gate-title-row">
                <h1 className="gate-title">Components</h1>
                <span className="gate-count" aria-label={`${ALL_COMPONENTS.length} components`}>
                  {ALL_COMPONENTS.length}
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
          {ALL_COMPONENTS.map((comp) => (
            <CollectionCard
              key={comp.slug}
              slug={comp.slug}
              title={comp.label}
              filename={comp.filename}
              priority={false}
              /*
                NEW COMPONENT TAG GUIDE:
                Currently set to false for all 21 catalog components.
                When adding a newly released piece:
                Set `isNew={true}` here (or conditionally check comp.isNew).
              */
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
