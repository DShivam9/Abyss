"use client";

import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";

const LINE_ONE_WORDS = ["Motion", "components,"] as const;
const LINE_TWO_WORDS = ["built", "for", "React."] as const;

interface CollectionHeroIntroProps {
  totalCount: number;
  skipIntro?: boolean;
}

export const CollectionHeroIntro = React.memo(function CollectionHeroIntro({
  totalCount,
  skipIntro = false,
}: CollectionHeroIntroProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || skipIntro) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const l1Words = Array.from(
        root.querySelectorAll<HTMLElement>(".collection-title-primary .collection-word-inner"),
      );
      const l2Words = Array.from(
        root.querySelectorAll<HTMLElement>(".collection-title-secondary .collection-word-inner"),
      );
      const summaryEl = root.querySelector<HTMLElement>(".collection-summary");

      if (l1Words.length === 0 || l2Words.length === 0) return;

      gsap.set([...l1Words, ...l2Words], {
        yPercent: 112,
        rotate: 2.2,
        opacity: 0.001,
        transformOrigin: "0% 100%",
      });

      if (summaryEl) {
        gsap.set(summaryEl, { opacity: 0, y: 12 });
      }

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set([...l1Words, ...l2Words, summaryEl], {
            clearProps: "transform,opacity",
          });
        },
      });

      // Beat 1 (0.10s): Line 1 silky word-by-word masked roll-up
      tl.to(
        l1Words,
        {
          yPercent: 0,
          rotate: 0,
          opacity: 1,
          duration: 0.78,
          ease: "power4.out",
          stagger: 0.085,
        },
        0.1,
      );

      // Beat 2 (0.28s): Line 2 follows right behind with matching silk curve
      tl.to(
        l2Words,
        {
          yPercent: 0,
          rotate: 0,
          opacity: 1,
          duration: 0.78,
          ease: "power4.out",
          stagger: 0.075,
        },
        0.28,
      );

      // Beat 3 (0.62s): Subtitle quiet rise once headline settles
      if (summaryEl) {
        tl.to(
          summaryEl,
          {
            opacity: 1,
            y: 0,
            duration: 0.62,
            ease: "power3.out",
          },
          0.62,
        );
      }
    }, root);

    return () => ctx.revert();
  }, [skipIntro]);

  const renderWords = (words: readonly string[], lineKey: string) =>
    words.map((word, idx) => (
      <React.Fragment key={`${lineKey}-${idx}`}>
        <span className="collection-word-mask">
          <span className="collection-word-inner">{word}</span>
        </span>
        {idx < words.length - 1 ? " " : null}
      </React.Fragment>
    ));

  return (
    <div ref={rootRef} className="collection-hero-inner">
      <h1 className="collection-title">
        <span className="collection-title-line collection-title-primary">
          {renderWords(LINE_ONE_WORDS, "l1")}
        </span>
        <span className="collection-title-line collection-title-secondary">
          {renderWords(LINE_TWO_WORDS, "l2")}
        </span>
      </h1>

      <p className="collection-summary">
        {totalCount} standalone pieces. Copy the source, make it yours.
      </p>
    </div>
  );
});
