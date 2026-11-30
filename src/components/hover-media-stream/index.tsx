"use client";

import React, { useRef, useMemo } from "react";
import { HoverMediaStreamProps } from "./types";
import { DEFAULT_ITEMS } from "./constants";
import { useHoverMediaStream } from "./use-hover-media-stream";
import styles from "./styles.module.css";

export const HoverMediaStream: React.FC<HoverMediaStreamProps> = ({
  items = DEFAULT_ITEMS,
  backdropBlur = 80,
  ambientBrightness = 0.4,
  lineDuration = 1.25,
  fontSize = 62,
  enableAudio = true,
  className = "",
  style,
  onLifecycleChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const streamItems = useMemo(() => {
    return items && items.length > 0 ? items : DEFAULT_ITEMS;
  }, [items]);

  useHoverMediaStream({
    containerRef,
    streamItems,
    lineDuration,
    enableAudio,
    onLifecycleChange,
  });

  const dynamicCSSVars = {
    "--hms-blur": `${backdropBlur}px`,
    "--hms-brightness": ambientBrightness,
    "--hms-font-size": `${fontSize}px`,
    ...style,
  } as React.CSSProperties;

  return (
    <div ref={containerRef} className={`${styles.wrapper} ${className}`} style={dynamicCSSVars}>
      {/* Ambient Video Backdrop scoped to wrapper bounds */}
      <div className={styles.backdrop}>
        {streamItems.map((item, idx) => (
          <div key={`ambient-${item.id}-${idx}`}>
            {item.mediaType === "video" ? (
              <video
                src={item.src}
                loop
                muted
                playsInline
                preload="auto"
                className={styles.ambientMedia}
              />
            ) : (
              <img src={item.src} alt={item.title} className={styles.ambientMedia} />
            )}
          </div>
        ))}
      </div>

      {/* Menu Rows */}
      <nav className={styles.menu}>
        {streamItems.map((item, idx) => {
          const isEven = idx % 2 === 0;
          const indexFormatted = String(idx + 1).padStart(2, "0");

          return (
            <div
              key={item.id}
              className={styles.menuRow}
              data-index={idx}
              style={
                {
                  "--c1": item.palette?.[0] || "#ffffff",
                  "--c2": item.palette?.[1] || "#ffffff",
                  "--c3": item.palette?.[2] || item.palette?.[0] || "#ffffff",
                  "--c4": item.palette?.[3] || item.palette?.[1] || "#ffffff",
                } as React.CSSProperties
              }
            >
              <div
                className={`${styles.rowImageStage} ${isEven ? styles.flankLeft : styles.flankRight}`}
              >
                {item.mediaType === "video" ? (
                  <video
                    src={item.src}
                    loop
                    muted
                    playsInline
                    preload="auto"
                    className={styles.stageMedia}
                  />
                ) : (
                  <img src={item.src} alt={item.title} className={styles.stageMedia} />
                )}
              </div>

              <div className={styles.titleContainer}>
                <span className={styles.titleText}>
                  {item.title.split("").map((char, cIdx) => (
                    <span
                      key={cIdx}
                      className={styles.titleChar}
                      style={{ "--char-i": cIdx } as React.CSSProperties}
                    >
                      {char === " " ? "\u00A0" : char}
                    </span>
                  ))}
                </span>
                <span
                  className={`${styles.titleIndexBadge} ${isEven ? styles.badgeRight : styles.badgeLeft}`}
                >
                  [{indexFormatted}]
                </span>
              </div>

              <div className={styles.connectedBaseline}>
                <div className={`${styles.lineHalf} ${styles.lineHalfLeft}`} />
                <div className={`${styles.lineHalf} ${styles.lineHalfRight}`} />
                <div className={`${styles.flankWeave} ${styles.flankWeaveLeft}`}>
                  <div className={`${styles.weaveLine} ${styles.weaveLineH}`} />
                  <div className={`${styles.weaveLine} ${styles.weaveLineV1}`} />
                  <div className={`${styles.weaveLine} ${styles.weaveLineV2}`} />
                  <div className={`${styles.weaveLine} ${styles.weaveLineDiag}`} />
                </div>
                <div className={`${styles.flankWeave} ${styles.flankWeaveRight}`}>
                  <div className={`${styles.weaveLine} ${styles.weaveLineH}`} />
                  <div className={`${styles.weaveLine} ${styles.weaveLineV1}`} />
                  <div className={`${styles.weaveLine} ${styles.weaveLineV2}`} />
                  <div className={`${styles.weaveLine} ${styles.weaveLineDiag}`} />
                </div>
              </div>

              <div className={styles.moireStrand}>
                <div className={`${styles.moireHalf} ${styles.moireHalfLeft}`} />
                <div className={`${styles.moireHalf} ${styles.moireHalfRight}`} />
              </div>
            </div>
          );
        })}
      </nav>
    </div>
  );
};

export default HoverMediaStream;
