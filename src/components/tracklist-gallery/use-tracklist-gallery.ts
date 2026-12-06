"use client";

import { RefObject, useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";

import {
  BAKED_VOLUME,
  crossFadeTrackAudio,
  destroyGlobalAudio,
  getGlobalAudio,
  playGlobalAudio,
  playHapticTick,
  unlockAndPlayAudio,
} from "./audio";
import { ExtendedTrackItem } from "./config";

export interface UseTracklistGalleryParams {
  containerRef: RefObject<HTMLDivElement | null>;
  tracklistRef: RefObject<HTMLDivElement | null>;
  baseTracks: ExtendedTrackItem[];
  titleSize: number;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
}

export function useTracklistGallery({
  containerRef,
  tracklistRef,
  baseTracks,
  titleSize,
  onLifecycleChange,
}: UseTracklistGalleryParams) {
  const initialCenterIndex = baseTracks.length * 2;
  const [activeCenterIndex, setActiveCenterIndex] = useState<number>(initialCenterIndex);
  const [settledCenterIndex, setSettledCenterIndex] = useState<number>(initialCenterIndex);
  const [audioProgress, setAudioProgress] = useState<number>(0);

  const targetYRef = useRef<number | null>(null);
  const activeCenterRef = useRef<number>(initialCenterIndex);
  activeCenterRef.current = activeCenterIndex;

  const reducedMotion =
    typeof window !== "undefined"
      ? (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
      : false;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const titleSizeRef = useRef(titleSize);
  titleSizeRef.current = titleSize;

  const onLifecycleChangeRef = useRef(onLifecycleChange);
  onLifecycleChangeRef.current = onLifecycleChange;

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettledCenterIndex(activeCenterIndex);
    }, 220);
    return () => clearTimeout(timer);
  }, [activeCenterIndex]);

  const activeTrackRealIndex =
    ((settledCenterIndex % baseTracks.length) + baseTracks.length) % baseTracks.length;
  const currentTrack = baseTracks[activeTrackRealIndex] || baseTracks[0];

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ctx = gsap.context(() => {
      gsap.to(container, {
        backgroundColor: currentTrack.accentBg || "#1E3810",
        duration: reducedMotionRef.current ? 0 : 0.8,
        ease: "power2.out",
      });
    }, container);
    return () => ctx.revert();
  }, [containerRef, activeTrackRealIndex, currentTrack]);

  useEffect(() => {
    const container = containerRef.current;
    const track = baseTracks[activeTrackRealIndex];
    if (!track?.audioSrc || !container) return;

    const audio = getGlobalAudio();
    const targetVol = BAKED_VOLUME;
    const isSameTrack =
      audio.src &&
      (audio.src.endsWith(track.audioSrc) ||
        audio.src.includes(encodeURIComponent(track.audioSrc)));
    let isCancelled = false;

    if (!audio.src) {
      audio.src = track.audioSrc || "";
      audio.currentTime = track.audioStartTime || 0;
      audio.volume = targetVol;
      if (!document.hidden) {
        audio.play().catch(() => {});
      }
    } else if (!isSameTrack) {
      crossFadeTrackAudio(audio, track, targetVol, () => isCancelled);
    } else {
      audio.volume = targetVol;
    }

    audio.ontimeupdate = () => {
      if (audio.duration > 0) {
        setAudioProgress((audio.currentTime / audio.duration) * 100);
      }
    };

    audio.onended = () => {
      let itemStep = titleSizeRef.current + 40;
      const tracklist = tracklistRef.current;
      if (tracklist && tracklist.children.length >= 2) {
        const first = tracklist.children[0] as HTMLElement;
        const second = tracklist.children[1] as HTMLElement;
        const measured = second.offsetTop - first.offsetTop;
        if (measured > 0) itemStep = measured;
      }
      if (targetYRef.current !== null) {
        targetYRef.current -= itemStep;
      }
    };

    const handleUnlock = () => unlockAndPlayAudio(audio, targetVol);

    if (!document.hidden) {
      audio
        .play()
        .then(() => {
          audio.muted = false;
          audio.volume = targetVol;
        })
        .catch(() => {
          audio.muted = true;
          audio.play().catch(() => {});
        });
    }

    const handleVisibilityChange = () => {
      const activeAudio = getGlobalAudio();
      gsap.killTweensOf(activeAudio);
      if (document.hidden) {
        gsap.to(activeAudio, {
          volume: 0,
          duration: 0.2,
          ease: "power1.in",
          onComplete: () => {
            if (document.hidden) activeAudio.pause();
          },
        });
      } else if (!isCancelled) {
        activeAudio
          .play()
          .then(() => {
            if (isCancelled || document.hidden) return;
            activeAudio.muted = false;
            gsap.to(activeAudio, {
              volume: targetVol,
              duration: 0.3,
              ease: "power1.out",
            });
          })
          .catch(() => {});
      }
    };

    const unlockEvents = ["pointerdown", "keydown", "touchstart", "click"] as const;

    document.addEventListener("visibilitychange", handleVisibilityChange);
    unlockEvents.forEach((evt) => {
      container.addEventListener(evt, handleUnlock, { passive: true, capture: true });
    });

    return () => {
      isCancelled = true;
      gsap.killTweensOf(audio);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      unlockEvents.forEach((evt) => {
        container.removeEventListener(evt, handleUnlock, { capture: true });
      });
    };
  }, [containerRef, tracklistRef, activeTrackRealIndex, baseTracks]);

  useEffect(() => {
    return () => {
      destroyGlobalAudio();
    };
  }, []);

  const jumpToTrack = useCallback(
    (index: number) => {
      playHapticTick();
      playGlobalAudio();
      const tracklist = tracklistRef.current;
      const container = containerRef.current;
      let itemStep = titleSizeRef.current + 40;
      let itemH = titleSizeRef.current;
      if (tracklist && tracklist.children.length >= 2) {
        const first = tracklist.children[0] as HTMLElement;
        const second = tracklist.children[1] as HTMLElement;
        const measured = second.offsetTop - first.offsetTop;
        if (measured > 0) itemStep = measured;
        if (first.offsetHeight > 0) itemH = first.offsetHeight;
      }
      const containerHeight = Math.max(container?.clientHeight ?? 520, 1);
      const centerLineY = containerHeight / 2 - itemH / 2;
      targetYRef.current = centerLineY - index * itemStep;
      onLifecycleChangeRef.current?.("peak");
    },
    [containerRef, tracklistRef],
  );

  useEffect(() => {
    const container = containerRef.current;
    const tracklist = tracklistRef.current;
    if (!container || !tracklist) return;

    const measureMetrics = () => {
      let step = titleSize + 40;
      let h = titleSize;
      if (tracklist.children.length >= 2) {
        const first = tracklist.children[0] as HTMLElement;
        const second = tracklist.children[1] as HTMLElement;
        const measured = second.offsetTop - first.offsetTop;
        if (measured > 0) step = measured;
        if (first.offsetHeight > 0) h = first.offsetHeight;
      }
      const containerHeight = Math.max(container.clientHeight, 1);
      return {
        itemStep: step,
        itemH: h,
        singleSetHeight: baseTracks.length * step,
        centerLineY: containerHeight / 2 - h / 2,
      };
    };

    let { itemStep, singleSetHeight, centerLineY } = measureMetrics();

    if (targetYRef.current === null) {
      targetYRef.current = centerLineY - activeCenterRef.current * itemStep;
    }

    let yPos = targetYRef.current;
    let animId = 0;
    let isVisible = true;
    let isDisposed = false;
    let lastCenterIdx = activeCenterRef.current;
    let snapTimeout: ReturnType<typeof setTimeout> | null = null;
    let lastLoopTime = 0;

    gsap.set(tracklist, { y: Math.round(yPos), force3D: false });

    const scheduleSnap = () => {
      if (snapTimeout) clearTimeout(snapTimeout);
      snapTimeout = setTimeout(() => {
        if (targetYRef.current === null) return;
        const currentTarget = targetYRef.current;
        const nearestTrackIndex = Math.round((centerLineY - currentTarget) / itemStep);
        targetYRef.current = centerLineY - nearestTrackIndex * itemStep;
      }, 250);
    };

    const handleWheel = (e: WheelEvent) => {
      playGlobalAudio();
      const normalizedDelta = Math.sign(e.deltaY) * Math.min(80, Math.abs(e.deltaY));
      if (targetYRef.current !== null) {
        targetYRef.current -= normalizedDelta * 0.7;
        scheduleSnap();
      }
    };

    let touchStartY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      playGlobalAudio();
      touchStartY = e.touches[0].clientY;
      if (snapTimeout) clearTimeout(snapTimeout);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const deltaY = touchStartY - e.touches[0].clientY;
      touchStartY = e.touches[0].clientY;
      if (targetYRef.current !== null) {
        targetYRef.current -= deltaY * 1.1;
      }
    };

    const handleTouchEnd = () => {
      scheduleSnap();
    };

    container.addEventListener("wheel", handleWheel, { passive: true });
    container.addEventListener("touchstart", handleTouchStart, { passive: true });
    container.addEventListener("touchmove", handleTouchMove, { passive: true });
    container.addEventListener("touchend", handleTouchEnd, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      const next = measureMetrics();
      itemStep = next.itemStep;
      singleSetHeight = next.singleSetHeight;
      centerLineY = next.centerLineY;
      targetYRef.current = centerLineY - lastCenterIdx * itemStep;
    });
    resizeObserver.observe(container);

    const stopLoop = () => {
      if (animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      }
    };

    const startLoop = () => {
      if (isDisposed || !isVisible || document.hidden) return;
      lastLoopTime = 0;
      if (!animId) animId = requestAnimationFrame(updateLoop);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const updateLoop = (now: number) => {
      if (isDisposed || !isVisible || document.hidden) {
        animId = 0;
        return;
      }
      animId = requestAnimationFrame(updateLoop);

      const dt =
        lastLoopTime === 0 ? 0.016 : Math.min(0.05, Math.max(0.001, (now - lastLoopTime) / 1000));
      lastLoopTime = now;

      if (targetYRef.current !== null && singleSetHeight > 0) {
        const damp = 1 - Math.pow(1 - (reducedMotionRef.current ? 0.35 : 0.08), dt * 60);
        yPos += (targetYRef.current - yPos) * damp;

        if (yPos > centerLineY - 2 * singleSetHeight) {
          yPos -= singleSetHeight;
          targetYRef.current -= singleSetHeight;
        } else if (yPos < centerLineY - 4 * singleSetHeight) {
          yPos += singleSetHeight;
          targetYRef.current += singleSetHeight;
        }

        gsap.set(tracklist, { y: Math.round(yPos), force3D: false });

        const centerIdx = Math.round((centerLineY - yPos) / itemStep);
        if (centerIdx !== lastCenterIdx) {
          lastCenterIdx = centerIdx;
          setActiveCenterIndex(centerIdx);
          playHapticTick();
          onLifecycleChangeRef.current?.("peak");
        }
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry ? entry.isIntersecting : true;
        if (visible !== isVisible) {
          isVisible = visible;
          if (isVisible) startLoop();
          else stopLoop();
        }
      },
      { threshold: 0 },
    );
    observer.observe(container);

    startLoop();

    return () => {
      isDisposed = true;
      observer.disconnect();
      resizeObserver.disconnect();
      stopLoop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (snapTimeout) clearTimeout(snapTimeout);
      container.removeEventListener("wheel", handleWheel);
      container.removeEventListener("touchstart", handleTouchStart);
      container.removeEventListener("touchmove", handleTouchMove);
      container.removeEventListener("touchend", handleTouchEnd);
    };
  }, [containerRef, tracklistRef, baseTracks, titleSize]);

  const handleScrub = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const audio = getGlobalAudio();
    if (!audio || !audio.duration) return;
    playGlobalAudio();
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const clickX = e.clientX - rect.left;
    const newProgress = Math.max(0, Math.min(1, clickX / rect.width));
    audio.currentTime = newProgress * audio.duration;
    setAudioProgress(newProgress * 100);
  }, []);

  return {
    activeCenterIndex,
    currentTrack,
    audioProgress,
    jumpToTrack,
    handleScrub,
  };
}
