"use client";

import { FC, useRef } from "react";
import type { PolyptychFormationProps } from "./types";
import { DEFAULT_POLYPTYCH_ITEMS, DEFAULT_INTRO_LINES, DEFAULT_OUTRO_LINES } from "./constants";
import { usePolyptychScroll } from "./use-polyptych-scroll";
import styles from "./styles.module.css";

const RETICLE_COLUMNS = [0, 1, 2, 3, 4];

export const PolyptychFormation: FC<PolyptychFormationProps> = ({
  items = DEFAULT_POLYPTYCH_ITEMS,
  introLines = DEFAULT_INTRO_LINES,
  outroLines = DEFAULT_OUTRO_LINES,
  className = "",
  style,
  onLifecycleChange,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const introSectionRef = useRef<HTMLElement>(null);
  const dialogueTextRef = useRef<HTMLDivElement>(null);
  const stageMosaicRef = useRef<HTMLElement>(null);
  const rowMidRef = useRef<HTMLDivElement>(null);
  const itemHeroRef = useRef<HTMLDivElement>(null);
  const heroImgRef = useRef<HTMLImageElement>(null);
  const itemMidLeftRef = useRef<HTMLDivElement>(null);
  const itemMidRightRef = useRef<HTMLDivElement>(null);
  const midLeftImgRef = useRef<HTMLImageElement>(null);
  const midRightImgRef = useRef<HTMLImageElement>(null);
  const rowTopRef = useRef<HTMLDivElement>(null);
  const rowBotRef = useRef<HTMLDivElement>(null);
  const section2OutroRef = useRef<HTMLDivElement>(null);

  // Map items by role with safe fallbacks
  const heroItem = items.find((item) => item.role === "hero") || items[3] || items[0];
  const midLeftItem = items.find((item) => item.role === "midLeft") || items[2] || items[0];
  const midRightItem = items.find((item) => item.role === "midRight") || items[4] || items[0];
  const topLeftItem = items.find((item) => item.role === "topLeft") || items[0];
  const topRightItem = items.find((item) => item.role === "topRight") || items[1] || items[0];
  const bottomLeftItem = items.find((item) => item.role === "bottomLeft") || items[5] || items[0];
  const bottomRightItem = items.find((item) => item.role === "bottomRight") || items[6] || items[0];

  usePolyptychScroll({
    rootRef,
    scrollViewportRef,
    contentRef,
    introSectionRef,
    dialogueTextRef,
    stageMosaicRef,
    rowMidRef,
    itemHeroRef,
    heroImgRef,
    itemMidLeftRef,
    itemMidRightRef,
    midLeftImgRef,
    midRightImgRef,
    rowTopRef,
    rowBotRef,
    section2OutroRef,
    onLifecycleChange,
  });

  return (
    <div ref={rootRef} className={`${styles.root} ${className}`} style={style} data-lenis-prevent>
      {/* Background reticle lines scoped to component bounds */}
      <div className={styles.reticleGrid} aria-hidden="true">
        {RETICLE_COLUMNS.map((col) => (
          <div key={col} className={styles.reticleLine}>
            <div className={styles.segmentTop} />
            <div className={styles.segmentBot} />
          </div>
        ))}
      </div>

      <div ref={scrollViewportRef} className={styles.scrollViewport}>
        <div ref={contentRef} className={styles.scrollContent}>
          {/* Section 1: Intro Dialogue Stage */}
          <section ref={introSectionRef} className={styles.stageIntro}>
            <div ref={dialogueTextRef} className={styles.dialogueWrap}>
              {introLines.map((line) => (
                <div key={line} className={styles.dialogueLine}>
                  <div className={styles.stripBg} />
                  <span className={styles.lineText}>
                    <span className={styles.asterisk}>✽</span>
                    {line}
                    <span className={styles.asterisk}>✽</span>
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Section 2: Pinned Matrix Stage */}
          <section ref={stageMosaicRef} className={styles.stageMosaic}>
            <div className={styles.scrubWrapLayout}>
              <div ref={rowTopRef} className={`${styles.scrubRow} ${styles.rowTop}`}>
                <div className={styles.scrubItem}>
                  <img
                    src={topLeftItem.src}
                    alt={topLeftItem.alt || ""}
                    className={styles.parallaxImg}
                  />
                </div>
                <div className={styles.scrubItem}>
                  <img
                    src={topRightItem.src}
                    alt={topRightItem.alt || ""}
                    className={styles.parallaxImg}
                  />
                </div>
              </div>

              <div ref={rowMidRef} className={`${styles.scrubRow} ${styles.rowMid}`}>
                <div ref={itemMidLeftRef} className={`${styles.scrubItem} ${styles.itemMidLeft}`}>
                  <img
                    ref={midLeftImgRef}
                    src={midLeftItem.src}
                    alt={midLeftItem.alt || ""}
                    className={styles.parallaxImg}
                  />
                </div>
                <div ref={itemHeroRef} className={`${styles.scrubItem} ${styles.itemHero}`}>
                  <img
                    ref={heroImgRef}
                    src={heroItem.src}
                    alt={heroItem.alt || ""}
                    className={styles.parallaxImg}
                  />
                </div>
                <div ref={itemMidRightRef} className={`${styles.scrubItem} ${styles.itemMidRight}`}>
                  <img
                    ref={midRightImgRef}
                    src={midRightItem.src}
                    alt={midRightItem.alt || ""}
                    className={styles.parallaxImg}
                  />
                </div>
              </div>

              <div ref={rowBotRef} className={`${styles.scrubRow} ${styles.rowBot}`}>
                <div className={styles.scrubItem}>
                  <img
                    src={bottomLeftItem.src}
                    alt={bottomLeftItem.alt || ""}
                    className={styles.parallaxImg}
                  />
                </div>
                <div className={styles.scrubItem}>
                  <img
                    src={bottomRightItem.src}
                    alt={bottomRightItem.alt || ""}
                    className={styles.parallaxImg}
                  />
                </div>
              </div>
            </div>

            <div
              ref={section2OutroRef}
              className={`${styles.dialogueWrap} ${styles.section2Outro}`}
            >
              {outroLines.map((line) => (
                <span key={line} className={styles.outroSpan}>
                  <span className={styles.asterisk}>✽</span>
                  {line}
                  <span className={styles.asterisk}>✽</span>
                </span>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PolyptychFormation;
