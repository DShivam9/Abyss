"use client";

import { useEffect, useRef, RefObject } from "react";
import gsap from "gsap";
import { StreamMediaItem } from "./types";
import {
  IDLE_TEXT_COLOR,
  STAGE_CLIP_HIDDEN,
  STAGE_CLIP_VISIBLE,
  STREAM_MOTION,
} from "./constants";
import { playTactileHoverSound } from "./audio";
import styles from "./styles.module.css";

type LifecycleState = "idle" | "discovery" | "buildUp" | "peak" | "recovery";

interface CachedRow {
  row: HTMLElement;
  index: number;
  titleText: HTMLElement | null;
  indexBadge: HTMLElement | null;
  lineLeft: HTMLElement | null;
  lineRight: HTMLElement | null;
  moireLeft: HTMLElement | null;
  moireRight: HTMLElement | null;
  weaves: NodeListOf<HTMLElement>;
  stage: HTMLElement | null;
  media: HTMLVideoElement | HTMLImageElement | null;
  bgMedia: HTMLVideoElement | HTMLImageElement | undefined;
}

export interface UseHoverMediaStreamParams {
  containerRef: RefObject<HTMLDivElement | null>;
  streamItems: StreamMediaItem[];
  lineDuration: number;
  enableAudio: boolean;
  onLifecycleChange?: (state: LifecycleState) => void;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export function useHoverMediaStream({
  containerRef,
  streamItems,
  lineDuration,
  enableAudio,
  onLifecycleChange,
}: UseHoverMediaStreamParams) {
  const lineDurationRef = useRef(lineDuration);
  lineDurationRef.current = lineDuration;
  const enableAudioRef = useRef(enableAudio);
  enableAudioRef.current = enableAudio;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const rowElements = container.querySelectorAll<HTMLElement>(`.${styles.menuRow}`);
    const ambientBackdrops = container.querySelectorAll<HTMLElement>(`.${styles.ambientMedia}`);

    let currentlyHoveredRow: HTMLElement | null = null;
    let exitTimeout: ReturnType<typeof setTimeout> | null = null;

    const cachedRows: CachedRow[] = Array.from(rowElements).map((row, index) => ({
      row,
      index,
      titleText: row.querySelector<HTMLElement>(`.${styles.titleText}`),
      indexBadge: row.querySelector<HTMLElement>(`.${styles.titleIndexBadge}`),
      lineLeft: row.querySelector<HTMLElement>(`.${styles.lineHalfLeft}`),
      lineRight: row.querySelector<HTMLElement>(`.${styles.lineHalfRight}`),
      moireLeft: row.querySelector<HTMLElement>(`.${styles.moireHalfLeft}`),
      moireRight: row.querySelector<HTMLElement>(`.${styles.moireHalfRight}`),
      weaves: row.querySelectorAll<HTMLElement>(`.${styles.flankWeave}`),
      stage: row.querySelector<HTMLElement>(`.${styles.rowImageStage}`),
      media: row.querySelector<HTMLVideoElement | HTMLImageElement>(`.${styles.stageMedia}`),
      bgMedia: ambientBackdrops[index] as HTMLVideoElement | HTMLImageElement | undefined,
    }));

    const dur = (seconds: number) => (prefersReducedMotion() ? 0.01 : seconds);
    const delay = (seconds: number) => (prefersReducedMotion() ? 0 : seconds);

    const ctx = gsap.context(() => {}, container);
    const runInContext = (fn: () => void) => ctx.add(fn);

    function pauseAllVideos() {
      cachedRows.forEach((item) => {
        if (item.media instanceof HTMLVideoElement) item.media.pause();
        if (item.bgMedia instanceof HTMLVideoElement) item.bgMedia.pause();
      });
    }

    // Reset a single row back to its idle collapsed state
    function resetRow(item: CachedRow, immediateOverwrite: boolean) {
      const overwrite = immediateOverwrite ? true : ("auto" as const);
      item.row.classList.remove("active");
      if (item.media instanceof HTMLVideoElement) item.media.pause();

      if (item.titleText) {
        gsap.to(item.titleText, {
          y: 0,
          letterSpacing: STREAM_MOTION.IDLE_LETTER_SPACING,
          color: IDLE_TEXT_COLOR,
          duration: dur(immediateOverwrite ? 0.3 : 0.35),
          ease: STREAM_MOTION.EASE_DISMISS,
          overwrite,
        });
      }
      if (item.indexBadge) {
        gsap.to(item.indexBadge, {
          opacity: 0,
          y: 4,
          duration: dur(immediateOverwrite ? 0.2 : 0.25),
          ease: STREAM_MOTION.EASE_SOFT,
          overwrite,
        });
      }
      if (item.lineLeft && item.lineRight) {
        gsap.to([item.lineLeft, item.lineRight], {
          scaleX: 0,
          opacity: 0,
          duration: dur(0.35),
          ease: immediateOverwrite ? STREAM_MOTION.EASE_SOFT : STREAM_MOTION.EASE_PRIMARY,
          overwrite,
        });
      }
      if (item.moireLeft && item.moireRight) {
        gsap.to([item.moireLeft, item.moireRight], {
          scaleX: 0,
          opacity: 0,
          duration: dur(0.3),
          ease: immediateOverwrite ? STREAM_MOTION.EASE_SOFT : STREAM_MOTION.EASE_PRIMARY,
          overwrite,
        });
      }
      if (item.weaves.length > 0) {
        gsap.to(item.weaves, {
          opacity: 0,
          scale: 0.8,
          duration: dur(0.3),
          ease: STREAM_MOTION.EASE_SOFT,
          overwrite,
        });
      }
      if (item.stage) {
        gsap.to(item.stage, {
          clipPath: STAGE_CLIP_HIDDEN,
          duration: dur(immediateOverwrite ? 0.4 : 0.45),
          ease: immediateOverwrite ? STREAM_MOTION.EASE_SOFT : STREAM_MOTION.EASE_PRIMARY,
          overwrite,
        });
      }
      if (item.media) {
        gsap.to(item.media, {
          scale: STREAM_MOTION.MEDIA_IDLE_SCALE,
          duration: dur(immediateOverwrite ? 0.4 : 0.45),
          ease: STREAM_MOTION.EASE_PRIMARY,
          overwrite,
        });
      }
    }

    function dismissAll() {
      currentlyHoveredRow = null;
      container?.classList.remove("has-active");

      runInContext(() => {
        cachedRows.forEach((item) => {
          resetRow(item, false);
          if (item.bgMedia) {
            gsap.to(item.bgMedia, {
              opacity: 0,
              scale: STREAM_MOTION.BACKDROP_IDLE_SCALE,
              duration: dur(0.8),
              ease: STREAM_MOTION.EASE_SOFT,
              overwrite: "auto",
              onComplete: () => {
                if (!currentlyHoveredRow && item.bgMedia instanceof HTMLVideoElement) {
                  item.bgMedia.classList.remove("active");
                  item.bgMedia.pause();
                }
              },
            });
          }
        });
      });
    }

    const cleanupFns: Array<() => void> = [];

    cachedRows.forEach((item) => {
      const handleRowMouseEnter = () => {
        if (exitTimeout) {
          clearTimeout(exitTimeout);
          exitTimeout = null;
        }

        currentlyHoveredRow = item.row;
        container.classList.add("has-active");
        onLifecycleChange?.("peak");

        if (enableAudioRef.current) {
          playTactileHoverSound();
        }

        // Sync backdrop video playhead to foreground preview video
        if (item.media instanceof HTMLVideoElement && item.bgMedia instanceof HTMLVideoElement) {
          item.bgMedia.currentTime = item.media.currentTime;
        }

        if (item.media instanceof HTMLVideoElement) item.media.play().catch(() => {});
        if (item.bgMedia) {
          item.bgMedia.classList.add("active");
          if (item.bgMedia instanceof HTMLVideoElement) item.bgMedia.play().catch(() => {});
        }

        runInContext(() => {
          // Cross-fade ambient backdrop: show hovered row's media, hide others
          cachedRows.forEach((other) => {
            if (!other.bgMedia) return;
            if (other.index === item.index) {
              gsap.to(other.bgMedia, {
                opacity: 1,
                scale: STREAM_MOTION.BACKDROP_ACTIVE_SCALE,
                duration: dur(1.4),
                ease: STREAM_MOTION.EASE_SOFT,
                overwrite: "auto",
              });
            } else {
              gsap.to(other.bgMedia, {
                opacity: 0,
                scale: STREAM_MOTION.BACKDROP_IDLE_SCALE,
                duration: dur(1.1),
                ease: STREAM_MOTION.EASE_SOFT,
                overwrite: "auto",
                onComplete: () => {
                  if (
                    currentlyHoveredRow !== other.row &&
                    other.bgMedia instanceof HTMLVideoElement
                  ) {
                    other.bgMedia.classList.remove("active");
                    other.bgMedia.pause();
                  }
                },
              });
            }
          });

          // Collapse non-hovered rows
          cachedRows.forEach((other) => {
            if (other.index !== item.index) {
              resetRow(other, true);
            }
          });

          item.row.classList.add("active");
          const activeLineDur = lineDurationRef.current;

          // Lift hovered title and widen tracking
          if (item.titleText) {
            gsap.fromTo(
              item.titleText,
              { y: 0, letterSpacing: STREAM_MOTION.IDLE_LETTER_SPACING },
              {
                y: -3,
                letterSpacing: STREAM_MOTION.ACTIVE_LETTER_SPACING,
                duration: dur(0.85),
                ease: STREAM_MOTION.EASE_PRIMARY,
                overwrite: "auto",
              },
            );
          }

          if (item.indexBadge) {
            gsap.fromTo(
              item.indexBadge,
              { opacity: 0, y: 5 },
              {
                opacity: 1,
                y: 0,
                duration: dur(0.65),
                delay: delay(0.08),
                ease: STREAM_MOTION.EASE_PRIMARY,
                overwrite: "auto",
              },
            );
          }

          if (item.lineLeft && item.lineRight) {
            gsap.fromTo(
              [item.lineLeft, item.lineRight],
              { scaleX: 0, opacity: 0 },
              {
                scaleX: 1,
                opacity: 1,
                duration: dur(activeLineDur),
                delay: delay(0.06),
                ease: STREAM_MOTION.EASE_PRIMARY,
                overwrite: "auto",
              },
            );
          }

          if (item.moireLeft && item.moireRight) {
            gsap.fromTo(
              [item.moireLeft, item.moireRight],
              { scaleX: 0, opacity: 0 },
              {
                scaleX: 1,
                opacity: 0.85,
                duration: dur(activeLineDur * 1.16),
                delay: delay(0.12),
                ease: STREAM_MOTION.EASE_PRIMARY,
                overwrite: "auto",
              },
            );
          }

          // Scale in side weave marks on hover
          if (item.weaves.length > 0) {
            gsap.fromTo(
              item.weaves,
              { opacity: 0, scale: 0.7 },
              {
                opacity: 1,
                scale: 1,
                duration: dur(0.9),
                delay: delay(0.22),
                ease: STREAM_MOTION.EASE_WEAVE,
                overwrite: "auto",
              },
            );
          }

          // Reveal row preview stage via bottom-up clip-path
          if (item.stage) {
            gsap.fromTo(
              item.stage,
              { clipPath: STAGE_CLIP_HIDDEN },
              {
                clipPath: STAGE_CLIP_VISIBLE,
                duration: dur(0.95),
                delay: delay(0.1),
                ease: STREAM_MOTION.EASE_PRIMARY,
                overwrite: "auto",
              },
            );
          }

          if (item.media) {
            gsap.fromTo(
              item.media,
              { scale: STREAM_MOTION.MEDIA_ENTER_SCALE },
              {
                scale: 1,
                duration: dur(1.25),
                delay: delay(0.1),
                ease: STREAM_MOTION.EASE_PRIMARY,
                overwrite: "auto",
              },
            );
          }
        });
      };

      const handleRowMouseLeave = () => {
        exitTimeout = setTimeout(() => {
          dismissAll();
        }, STREAM_MOTION.EXIT_DEBOUNCE_MS);
      };

      item.row.addEventListener("mouseenter", handleRowMouseEnter);
      item.row.addEventListener("mouseleave", handleRowMouseLeave);
      cleanupFns.push(() => {
        item.row.removeEventListener("mouseenter", handleRowMouseEnter);
        item.row.removeEventListener("mouseleave", handleRowMouseLeave);
      });
    });

    const handleContainerMouseLeave = () => dismissAll();
    const handleVisibilityChange = () => {
      if (document.hidden) pauseAllVideos();
    };

    container.addEventListener("mouseleave", handleContainerMouseLeave);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    cleanupFns.push(() => {
      container.removeEventListener("mouseleave", handleContainerMouseLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    });

    return () => {
      if (exitTimeout) clearTimeout(exitTimeout);
      cleanupFns.forEach((fn) => fn());
      pauseAllVideos();
      ctx.revert();
    };
  }, [containerRef, streamItems, onLifecycleChange]);
}
