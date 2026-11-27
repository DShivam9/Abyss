"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { KINETIC_WEDGES, type KineticWedgeSpec } from "./home-data";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface WedgeItemProps {
  spec: KineticWedgeSpec;
  isExpanded: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
}

function InteractiveLineWedge({
  spec,
  isExpanded,
  onActivate,
  onDeactivate,
}: WedgeItemProps) {
  const mediaWrapRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const [scrubPercentage, setScrubPercentage] = useState(50);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const pct = Math.round(relX * 100);
    setScrubPercentage(pct);

    if (mediaWrapRef.current) {
      const tx = (relX - 0.5) * -18;
      const ty = (relY - 0.5) * -12;
      mediaWrapRef.current.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(1.12)`;
    }
    if (indicatorRef.current) {
      indicatorRef.current.style.transform = `translate3d(${(relX * 100).toFixed(1)}%, 0, 0)`;
    }
  };

  const handlePointerLeave = () => {
    if (mediaWrapRef.current) {
      mediaWrapRef.current.style.transform = "translate3d(0px, 0px, 0) scale(1.04)";
    }
    onDeactivate();
  };

  return (
    <div
      className={`kinetic-wedge-row ${isExpanded ? "is-expanded" : ""}`}
      data-drift={spec.driftDirection}
    >
      <span className="kinetic-word kinetic-word--lead">{spec.leadWord}</span>

      <div
        className="kinetic-wedge-pill"
        role="button"
        tabIndex={0}
        aria-label={`${spec.leadWord} ${spec.trailWord} interactive wedge`}
        onPointerEnter={onActivate}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onFocus={onActivate}
        onBlur={onDeactivate}
      >
        <div ref={mediaWrapRef} className="kinetic-wedge-media">
          <Image
            src={spec.previewImage}
            alt={`${spec.leadWord} ${spec.trailWord}`}
            fill
            sizes="340px"
            className="kinetic-wedge-img"
          />
        </div>

        <div className="kinetic-wedge-hud">
          <span className="kinetic-wedge-caption">{spec.caption}</span>
          <span className="kinetic-wedge-readout">{scrubPercentage}%</span>
        </div>

        <div className="kinetic-wedge-scrub-rail" aria-hidden="true">
          <span
            ref={indicatorRef}
            className="kinetic-wedge-scrub-thumb"
            style={{ transform: `translate3d(${scrubPercentage}%, 0, 0)` }}
          />
        </div>
      </div>

      <span className="kinetic-word kinetic-word--trail">{spec.trailWord}</span>
    </div>
  );
}

export function KineticWedgeStage() {
  const sectionRef = useRef<HTMLElement>(null);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);

  useGSAP(
    () => {
      const sectionEl = sectionRef.current;
      if (!sectionEl) return;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }

      const rows = sectionEl.querySelectorAll<HTMLElement>(".kinetic-wedge-row");
      rows.forEach((row, idx) => {
        const dir = Number(row.getAttribute("data-drift") || 1);
        gsap.fromTo(
          row,
          { xPercent: dir * -6 },
          {
            xPercent: dir * 6,
            ease: "none",
            scrollTrigger: {
              trigger: sectionEl,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
            },
          }
        );

        const words = row.querySelectorAll<HTMLElement>(".kinetic-word");
        gsap.fromTo(
          words,
          { yPercent: 28, opacity: 0.18 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: {
              trigger: row,
              start: "top 88%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      className="kinetic-wedge-section"
      aria-label="Abyss Craft Statement"
    >
      <div className="kinetic-wedge-container">
        <div className="kinetic-wedge-stack">
          {KINETIC_WEDGES.map((spec, idx) => (
            <InteractiveLineWedge
              key={spec.id}
              spec={spec}
              isExpanded={expandedIndex === idx}
              onActivate={() => setExpandedIndex(idx)}
              onDeactivate={() =>
                setExpandedIndex((current) => (current === idx ? null : current))
              }
            />
          ))}
        </div>

        <div className="kinetic-manifesto-foot">
          <p className="kinetic-manifesto-copy">
            We find interactions across the web, strip them down to what makes them feel good, and rebuild a version that moves better. Every piece works standalone. Copy the source, change the numbers, and ship it.
          </p>
        </div>
      </div>
    </section>
  );
}
