"use client";

import { RefObject, useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";

import {
  DEFAULT_AMBIENT_VOLUME,
  DualDeckAudioEngine,
  formatShortTime,
  playHapticTick,
} from "./audio";
import {
  ACTIVE_REST_LIFT_PX,
  ARTWORK_DISSOLVE_SCALE,
  ARTWORK_OUTGOING_SCALE,
  DEFAULT_DELTA_SECONDS,
  DEFAULT_STAGE_BG,
  DRAG_CLICK_THRESHOLD_PX,
  DRAG_FLICK_INERTIA,
  ENTRANCE_ARC_DELAY_SECONDS,
  ENTRANCE_ARC_DURATION_SECONDS,
  ENTRANCE_ARTWORK_DELAY_SECONDS,
  ENTRANCE_ARTWORK_DURATION_SECONDS,
  ENTRANCE_DOME_DELAY_SECONDS,
  ENTRANCE_DOME_DURATION_SECONDS,
  ENTRANCE_IMAGE_SCALE_DURATION_SECONDS,
  ENTRANCE_READY_TIMEOUT_MS,
  FAN_APEX_LIFT_PX,
  FAN_BASE_SCALE_BOOST,
  FAN_RADIUS_EXPAND_RATIO,
  FAN_SPRING_OMEGA,
  FAN_STEP_EXPAND_DEG,
  HEMISPHERE_COMPACT_BREAKPOINT_PX,
  HEMISPHERE_HORIZON_CUTOFF_DEG,
  HEMISPHERE_HORIZON_FADE_START_DEG,
  HEMISPHERE_MAX_RADIUS_PX,
  HEMISPHERE_MIN_RADIUS_PX,
  HEMISPHERE_RADIUS_RATIO,
  HEMISPHERE_STEP_COMPACT_DEG,
  HEMISPHERE_STEP_DESKTOP_DEG,
  IDLE_SANCTUARY_TIMEOUT_MS,
  IDLE_TRANSITION_SECONDS,
  MAX_DELTA_SECONDS,
  POINTER_ANGLE_TAU_SECONDS,
  SELECT_GLIDE_MIN_TAU_SECONDS,
  SETTLE_EPSILON_INDEX,
  SNAP_IDLE_DELAY_MS,
  SPOKE_DIM_OPACITY,
  SPOKE_REST_OPACITY,
  SPRING_SETTLE_EPSILON,
  TRACK_SETTLE_DELAY_MS,
  WAVE_MAX_PARTING_DEG,
  WAVE_MAX_RADIAL_LIFT_PX,
  WAVE_SCALE_BLOOM,
  WAVE_SIGMA_DEG,
  WAVEFORM_BAR_COUNT,
  WAVEFORM_HOVER_BOOST,
  WAVEFORM_MIN_BAR_SCALE,
  WAVEFORM_PLAYHEAD_BOOST,
  WAVEFORM_SETTLE_EPSILON,
  WAVEFORM_SMOOTH_TAU_SECONDS,
  WHEEL_DELTA_CAP_PX,
  WHEEL_INDEX_SENSITIVITY,
  type TrackItem,
} from "./config";

export interface UseTracklistGalleryParams {
  containerRef: RefObject<HTMLDivElement | null>;
  bgPlaneARef: RefObject<HTMLDivElement | null>;
  bgPlaneBRef: RefObject<HTMLDivElement | null>;
  artworkStageRef: RefObject<HTMLDivElement | null>;
  hemisphereViewportRef: RefObject<HTMLDivElement | null>;
  tracklistRef: RefObject<HTMLDivElement | null>;
  domeIndicatorRef: RefObject<HTMLDivElement | null>;
  artworkPlaneARef: RefObject<HTMLImageElement | null>;
  artworkPlaneBRef: RefObject<HTMLImageElement | null>;
  waveformRef: RefObject<HTMLButtonElement | null>;
  waveformTooltipRef: RefObject<HTMLSpanElement | null>;
  baseTracks: TrackItem[];
  ringLength: number;
  scrubWeight: number;
  crossfadeDuration: number;
  previewDuration: number;
  fullTrack: boolean;
  hapticTick: boolean;
  onTrackChange?: (track: TrackItem, index: number) => void;
}

function getShortestSignedOffset(
  slotIndex: number,
  centerIndex: number,
  ringLength: number,
): number {
  let offset = (((slotIndex - centerIndex) % ringLength) + ringLength) % ringLength;
  if (offset > ringLength / 2) {
    offset -= ringLength;
  }
  return offset;
}

/**
 * Advances an analytical critically-damped spring one timestep (zero overshoot, zero drift).
 */
function stepCriticallyDampedSpring(
  value: number,
  velocity: number,
  target: number,
  omega: number,
  dt: number,
): [number, number] {
  const displacement = value - target;
  const expTerm = Math.exp(-omega * dt);
  const nextValue = target + (displacement + (velocity + omega * displacement) * dt) * expTerm;
  const nextVelocity = (velocity - (velocity + omega * displacement) * omega * dt) * expTerm;
  return [nextValue, nextVelocity];
}

export function useTracklistGallery({
  containerRef,
  bgPlaneARef,
  bgPlaneBRef,
  artworkStageRef,
  hemisphereViewportRef,
  tracklistRef,
  domeIndicatorRef,
  artworkPlaneARef,
  artworkPlaneBRef,
  waveformRef,
  waveformTooltipRef,
  baseTracks,
  ringLength,
  scrubWeight,
  crossfadeDuration,
  previewDuration,
  fullTrack,
  hapticTick,
  onTrackChange,
}: UseTracklistGalleryParams) {
  const [activeSlotIndex, setActiveSlotIndex] = useState<number>(0);
  const [settledSlotIndex, setSettledSlotIndex] = useState<number>(0);
  const [hoveredSlotIndex, setHoveredSlotIndex] = useState<number | null>(null);
  const [isArcHovered, setIsArcHovered] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hasInteractedAudio, setHasInteractedAudio] = useState<boolean>(false);
  const [isWaveformHovered, setIsWaveformHovered] = useState<boolean>(false);
  const [isIdleMode, setIsIdleMode] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(DEFAULT_AMBIENT_VOLUME);
  const [isFullTrack, setIsFullTrack] = useState<boolean>(fullTrack);

  const currentIndexRef = useRef<number>(0);
  const targetIndexRef = useRef<number>(0);
  const activeSlotRef = useRef<number>(0);
  const isArcHoveredRef = useRef<boolean>(false);
  const targetPointerAngleRef = useRef<number>(0);
  const activeStepDegRef = useRef<number>(HEMISPHERE_STEP_DESKTOP_DEG);
  const lastPreviewSlotRef = useRef<number | null>(null);
  const lastSettledAudioSlotRef = useRef<number>(0);
  const activeArtworkPlaneRef = useRef<"A" | "B">("A");
  const activeBgPlaneRef = useRef<"A" | "B">("A");
  const lastDisplayedSrcRef = useRef<string>(baseTracks[0]?.imageSrc ?? "");
  const lastDisplayedBgRef = useRef<string>(baseTracks[0]?.accentBg ?? DEFAULT_STAGE_BG);
  const waveformRectRef = useRef<DOMRect | null>(null);
  const playbackRatioRef = useRef<number>(0);
  const waveformHoverRatioRef = useRef<number | null>(null);
  const isScrubbingRef = useRef<boolean>(false);
  const wakeWaveformRef = useRef<(() => void) | null>(null);
  const isSelectGlideRef = useRef<boolean>(false);
  const introUnfurlRef = useRef<number>(0);
  const idleRetractRef = useRef<number>(0);
  const isIdleRef = useRef<boolean>(false);
  const hasMountedIdleRef = useRef<boolean>(false);
  const suppressNextClickRef = useRef<boolean>(false);
  const wakeLoopRef = useRef<(() => void) | null>(null);
  const renderArcNowRef = useRef<(() => void) | null>(null);
  const engineRef = useRef<DualDeckAudioEngine | null>(null);

  const scrubWeightRef = useRef(scrubWeight);
  scrubWeightRef.current = scrubWeight;

  const crossfadeDurationRef = useRef(crossfadeDuration);
  crossfadeDurationRef.current = crossfadeDuration;

  const previewDurationRef = useRef(previewDuration);
  previewDurationRef.current = previewDuration;

  const hapticTickRef = useRef(hapticTick);
  hapticTickRef.current = hapticTick;

  const onTrackChangeRef = useRef(onTrackChange);
  onTrackChangeRef.current = onTrackChange;

  const reducedMotionRef = useRef<boolean>(false);

  // Defer preloading secondary covers until after the ceremonial entrance settles so page load stays 120Hz.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const preloaded: HTMLImageElement[] = [];
    const timer = setTimeout(() => {
      for (let i = 1; i < baseTracks.length; i++) {
        const img = new Image();
        img.src = baseTracks[i].imageSrc;
        img.decode?.().catch(() => {});
        preloaded.push(img);
      }
    }, 2400);
    return () => {
      clearTimeout(timer);
      preloaded.length = 0;
    };
  }, [baseTracks]);

  // Sync reduced-motion media query on mount and live system changes.
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mediaQuery.matches;
    const handleChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const playingTrackRealIndex =
    ((settledSlotIndex % baseTracks.length) + baseTracks.length) % baseTracks.length;
  const playingTrack = baseTracks[playingTrackRealIndex] ?? baseTracks[0];

  // Visual artwork & stage color follow activeSlotIndex immediately even during fast scrolling.
  const activeVisualSlot = hoveredSlotIndex !== null ? hoveredSlotIndex : activeSlotIndex;
  const previewTrackRealIndex =
    ((activeVisualSlot % baseTracks.length) + baseTracks.length) % baseTracks.length;
  const displayTrack = baseTracks[previewTrackRealIndex] ?? playingTrack;
  const displayTrackNumber = String(previewTrackRealIndex + 1).padStart(2, "0");

  // Debounce settled audio track so fast dial flicks tick cleanly without spamming crossfades.
  useEffect(() => {
    activeSlotRef.current = activeSlotIndex;
    const timer = setTimeout(() => {
      setSettledSlotIndex(activeSlotIndex);
    }, TRACK_SETTLE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [activeSlotIndex]);

  // Compositor-only dual-plane image & background crossfade (zero filter:blur, zero per-frame bg repaint).
  useEffect(() => {
    const planeA = artworkPlaneARef.current;
    const planeB = artworkPlaneBRef.current;
    const bgA = bgPlaneARef.current;
    const bgB = bgPlaneBRef.current;

    const dissolveDuration = reducedMotionRef.current
      ? 0
      : Math.max(0.45, Math.min(0.68, crossfadeDurationRef.current * 0.28));

    const nextSrc = displayTrack.imageSrc;
    if (planeA && planeB && nextSrc !== lastDisplayedSrcRef.current) {
      lastDisplayedSrcRef.current = nextSrc;

      const incomingIsB = activeArtworkPlaneRef.current === "A";
      const incoming = incomingIsB ? planeB : planeA;
      const outgoing = incomingIsB ? planeA : planeB;
      activeArtworkPlaneRef.current = incomingIsB ? "B" : "A";

      incoming.src = nextSrc;
      incoming.alt = `${displayTrack.title} by ${displayTrack.artist}`;
      incoming.style.zIndex = "2";
      outgoing.style.zIndex = "1";

      gsap.killTweensOf(incoming);
      gsap.killTweensOf(outgoing);

      if (dissolveDuration === 0) {
        gsap.set(incoming, { opacity: 1, scale: 1, force3D: true });
        gsap.set(outgoing, { opacity: 0, scale: 1, force3D: true });
      } else {
        gsap.fromTo(
          incoming,
          { opacity: 0, scale: ARTWORK_DISSOLVE_SCALE, force3D: true },
          {
            opacity: 1,
            scale: 1,
            duration: dissolveDuration,
            ease: "power2.out",
            force3D: true,
            overwrite: "auto",
          },
        );

        gsap.to(outgoing, {
          scale: ARTWORK_OUTGOING_SCALE,
          opacity: 0.72,
          duration: dissolveDuration,
          ease: "power2.out",
          force3D: true,
          overwrite: "auto",
        });
      }
    }

    const nextBg = displayTrack.accentBg ?? DEFAULT_STAGE_BG;
    if (bgA && bgB && nextBg !== lastDisplayedBgRef.current) {
      lastDisplayedBgRef.current = nextBg;

      const incomingIsB = activeBgPlaneRef.current === "A";
      const incomingBg = incomingIsB ? bgB : bgA;
      const outgoingBg = incomingIsB ? bgA : bgB;
      activeBgPlaneRef.current = incomingIsB ? "B" : "A";

      incomingBg.style.backgroundColor = nextBg;
      incomingBg.style.zIndex = "1";
      outgoingBg.style.zIndex = "0";

      gsap.killTweensOf(incomingBg);
      if (dissolveDuration === 0) {
        gsap.set(incomingBg, { opacity: 1 });
      } else {
        gsap.fromTo(
          incomingBg,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.72,
            ease: "power2.out",
            overwrite: "auto",
          },
        );
      }
    }
  }, [displayTrack, artworkPlaneARef, artworkPlaneBRef, bgPlaneARef, bgPlaneBRef]);

  // Reset seek progress and emit onTrackChange when the settled playing track changes.
  useEffect(() => {
    if (settledSlotIndex === lastSettledAudioSlotRef.current) return;
    lastSettledAudioSlotRef.current = settledSlotIndex;

    playbackRatioRef.current = 0;
    wakeWaveformRef.current?.();

    onTrackChangeRef.current?.(playingTrack, playingTrackRealIndex);
  }, [settledSlotIndex, playingTrack, playingTrackRealIndex]);

  // Initialize sample-accurate dual-deck engine once and tear down cleanly on unmount.
  useEffect(() => {
    const engine = new DualDeckAudioEngine(
      {
        onProgress: ({ ratio }) => {
          playbackRatioRef.current = Math.max(0, Math.min(1, ratio));
          wakeWaveformRef.current?.();
        },
        onPlayStateChange: (playing) => {
          setIsPlaying(playing);
          if (playing) {
            setHasInteractedAudio(true);
            wakeWaveformRef.current?.();
          }
        },
        onTrackComplete: () => {
          isSelectGlideRef.current = true;
          targetIndexRef.current = Math.round(targetIndexRef.current) + 1;
          wakeLoopRef.current?.();
        },
      },
      previewDurationRef.current,
    );

    engineRef.current = engine;

    const handleVisibility = () => {
      engine.handleVisibilityChange(document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Dormant live-breathing + magnetic-hover minimal waveform visualizer loop.
  useEffect(() => {
    const container = containerRef.current;
    const waveform = waveformRef.current;
    if (!container || !waveform) return;

    const targetLevels = new Float32Array(WAVEFORM_BAR_COUNT);
    const smoothedLevels = new Float32Array(WAVEFORM_BAR_COUNT);
    let rafId = 0;
    let isVisible = true;
    let isDisposed = false;
    let lastTime = 0;

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      if (isDisposed || !isVisible || document.hidden) {
        rafId = 0;
        return;
      }

      const dt =
        lastTime === 0
          ? DEFAULT_DELTA_SECONDS
          : Math.min(MAX_DELTA_SECONDS, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const hasAudio =
        !reducedMotionRef.current && (engineRef.current?.getFrequencyLevels(targetLevels) ?? false);
      if (!hasAudio) {
        targetLevels.fill(0);
      }

      const hoverRatio = waveformHoverRatioRef.current;
      const playRatio = playbackRatioRef.current;
      const alpha = 1 - Math.exp(-dt / WAVEFORM_SMOOTH_TAU_SECONDS);
      const bars = waveform.children;
      const barCount = Math.min(bars.length, WAVEFORM_BAR_COUNT);
      const playedCount = Math.round(playRatio * barCount);
      const hoverBarPos = hoverRatio !== null ? hoverRatio * (barCount - 1) : -100;
      let maxEnergy = 0;

      for (let i = 0; i < barCount; i++) {
        let desired = targetLevels[i];

        // Magnetic proximity ripple lifts +-3 bars cleanly under cursor.
        if (hoverRatio !== null && !reducedMotionRef.current) {
          const dist = i - hoverBarPos;
          const hoverRipple = Math.exp(-(dist * dist) / 3.4) * WAVEFORM_HOVER_BOOST;
          desired = Math.min(1, desired + hoverRipple);
        }

        // Subtle playhead emphasis marks active playback bar.
        if (hasAudio && i === playedCount - 1) {
          desired = Math.min(1, desired + WAVEFORM_PLAYHEAD_BOOST);
        }

        const next = smoothedLevels[i] + (desired - smoothedLevels[i]) * alpha;
        smoothedLevels[i] =
          next < WAVEFORM_SETTLE_EPSILON && !hasAudio && hoverRatio === null ? 0 : next;
        if (smoothedLevels[i] > maxEnergy) maxEnergy = smoothedLevels[i];

        const bar = bars[i] as HTMLElement;
        const scaleY = WAVEFORM_MIN_BAR_SCALE + smoothedLevels[i] * (1 - WAVEFORM_MIN_BAR_SCALE);
        bar.style.transform = `scaleY(${scaleY.toFixed(3)})`;

        let nextState = "idle";
        if (i === playedCount - 1 && playedCount > 0) {
          nextState = "playhead";
        } else if (i < playedCount) {
          nextState = "played";
        } else if (hoverRatio !== null && i <= Math.round(hoverBarPos)) {
          nextState = "preview";
        }
        if (bar.dataset.state !== nextState) {
          bar.dataset.state = nextState;
        }
      }

      // Sleep automatically when paused, not hovering, and all bars have settled flat.
      if (!hasAudio && hoverRatio === null && maxEnergy < WAVEFORM_SETTLE_EPSILON) {
        rafId = 0;
        lastTime = 0;
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (isDisposed || !isVisible || document.hidden) return;
      if (!rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    };
    wakeWaveformRef.current = wake;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry ? entry.isIntersecting : true;
        if (visible !== isVisible) {
          isVisible = visible;
          if (!isVisible) stopLoop();
          else wake();
        }
      },
      { threshold: 0.01 },
    );
    observer.observe(container);

    const handleVisibility = () => {
      if (document.hidden) stopLoop();
      else wake();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      isDisposed = true;
      wakeWaveformRef.current = null;
      stopLoop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [containerRef, waveformRef]);

  // Sync live previewDuration and fullTrack props into state & audio engine.
  useEffect(() => {
    engineRef.current?.setPreviewDuration(previewDuration);
  }, [previewDuration]);

  useEffect(() => {
    setIsFullTrack(fullTrack);
    engineRef.current?.setFullTrackMode(fullTrack);
  }, [fullTrack]);

  // Enter serene idle listening mode after 15s of no cursor/scroll/key input; wake immediately on activity.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let idleTimer: ReturnType<typeof setTimeout> | null = null;

    const resetIdleTimer = () => {
      if (idleTimer) clearTimeout(idleTimer);
      if (isIdleRef.current) {
        isIdleRef.current = false;
        setIsIdleMode(false);
      }
      idleTimer = setTimeout(() => {
        if (document.hidden || isArcHoveredRef.current || isScrubbingRef.current) {
          resetIdleTimer();
          return;
        }
        isIdleRef.current = true;
        setIsIdleMode(true);
      }, IDLE_SANCTUARY_TIMEOUT_MS);
    };

    const handleActivity = () => {
      resetIdleTimer();
    };

    resetIdleTimer();

    const events = ["pointermove", "wheel"] as const;
    events.forEach((evt) => window.addEventListener(evt, handleActivity, { passive: true }));

    return () => {
      if (idleTimer) clearTimeout(idleTimer);
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
    };
  }, [containerRef]);

  // Smoothly retract the hemisphere off-screen & float artwork + controls to dead-center when idle.
  useEffect(() => {
    // Skip initial mount so idle wake never collides with the page-load entrance timeline.
    if (!hasMountedIdleRef.current) {
      hasMountedIdleRef.current = true;
      return;
    }

    const container = containerRef.current;
    const artworkStage = artworkStageRef.current;
    const dome = domeIndicatorRef.current;
    if (!container || !artworkStage) return;

    const duration = reducedMotionRef.current ? 0 : IDLE_TRANSITION_SECONDS;
    const retractProxy = { value: idleRetractRef.current };

    const computeCenterShiftY = () => {
      const containerH = container.clientHeight;
      const stageH = artworkStage.offsetHeight;
      const stageTop = artworkStage.offsetTop;
      const targetTop = Math.max(0, (containerH - stageH) * 0.5);
      return Math.max(0, targetTop - stageTop);
    };

    const tl = gsap.timeline();

    if (isIdleMode) {
      // Beat 1: Hemisphere arc smoothly folds and drops off-screen first.
      const shiftY = computeCenterShiftY();
      tl.to(
        retractProxy,
        {
          value: 1,
          duration: duration * 0.85,
          ease: "power3.inOut",
          onUpdate: () => {
            idleRetractRef.current = retractProxy.value;
            renderArcNowRef.current?.();
          },
          onComplete: () => {
            idleRetractRef.current = 1;
            renderArcNowRef.current?.();
          },
        },
        0,
      );
      if (dome) {
        tl.to(
          dome,
          {
            opacity: 0,
            y: 34,
            duration: duration * 0.6,
            ease: "power2.inOut",
            force3D: true,
            overwrite: "auto",
          },
          0,
        );
      }
      // Beat 2: Once arc clears downward, artwork + controls glide smoothly to dead-center.
      tl.to(
        artworkStage,
        {
          y: shiftY,
          duration: duration * 1.02,
          ease: "power3.inOut",
          force3D: true,
          overwrite: "auto",
        },
        duration * 0.54,
      );
    } else {
      // Reverse Beat 1: Artwork glides back up to center-top first to open space.
      tl.to(
        artworkStage,
        {
          y: 0,
          duration: duration * 0.84,
          ease: "expo.out",
          force3D: true,
          overwrite: "auto",
        },
        0,
      );
      // Reverse Beat 2: Hemisphere arc rises and blooms back up smoothly beneath it.
      tl.to(
        retractProxy,
        {
          value: 0,
          duration: duration * 0.94,
          ease: "expo.out",
          onUpdate: () => {
            idleRetractRef.current = retractProxy.value;
            renderArcNowRef.current?.();
          },
          onComplete: () => {
            idleRetractRef.current = 0;
            renderArcNowRef.current?.();
          },
        },
        duration * 0.24,
      );
      if (dome) {
        tl.to(
          dome,
          {
            opacity: 1,
            y: 0,
            duration: duration * 0.78,
            ease: "expo.out",
            force3D: true,
            overwrite: "auto",
          },
          duration * 0.36,
        );
      }
    }

    let hasObservedInitial = false;
    const resizeObserver = new ResizeObserver(() => {
      // Skip ResizeObserver's immediate mount fire so it never teleports artwork before Beat 2 glides.
      if (!hasObservedInitial) {
        hasObservedInitial = true;
        return;
      }
      if (isIdleRef.current && idleRetractRef.current >= 0.99) {
        gsap.set(artworkStage, { y: computeCenterShiftY() });
      }
    });
    resizeObserver.observe(container);

    return () => {
      tl.kill();
      resizeObserver.disconnect();
    };
  }, [isIdleMode, containerRef, artworkStageRef, domeIndicatorRef]);

  // Crossfade audio smoothly ONLY when the selected/playing track updates (never on hover).
  useEffect(() => {
    engineRef.current?.transitionTo(playingTrack, crossfadeDurationRef.current);
  }, [playingTrack]);

  // Measure cached viewport geometry and run dormant fan-spring + polar Gaussian wave physics.
  useEffect(() => {
    const container = containerRef.current;
    const viewport = hemisphereViewportRef.current;
    const tracklist = tracklistRef.current;
    if (!container || !viewport || !tracklist) return;

    const measureArc = () => {
      const width = Math.max(container.clientWidth, 320);
      const baseRadius = Math.max(
        HEMISPHERE_MIN_RADIUS_PX,
        Math.min(HEMISPHERE_MAX_RADIUS_PX, width * HEMISPHERE_RADIUS_RATIO),
      );
      const baseStepDeg =
        width < HEMISPHERE_COMPACT_BREAKPOINT_PX
          ? HEMISPHERE_STEP_COMPACT_DEG
          : HEMISPHERE_STEP_DESKTOP_DEG;
      const viewportRect = viewport.getBoundingClientRect();
      return {
        baseRadius,
        baseStepDeg,
        viewportRect,
      };
    };

    let { baseRadius, baseStepDeg, viewportRect } = measureArc();

    let fanSpring = 0;
    let fanVelocity = 0;
    let pointerAngleDeg = 0;
    let rafId = 0;
    let isVisible = true;
    let isDisposed = false;
    let lastFrameTime = 0;
    let lastRoundedIndex = Math.round(currentIndexRef.current);
    let snapTimeout: ReturnType<typeof setTimeout> | null = null;

    let isPointerDown = false;
    let isDragging = false;
    let dragPointerId = -1;
    let dragStartX = 0;
    let dragLastX = 0;
    let dragVelocityIndexPerSec = 0;
    let dragLastTime = 0;

    // Layout every spoke along the breathing hemisphere with silky radial bloom, idle retract, & polar wave.
    const layoutHemisphere = (centerIdx: number, fanAmount: number, ptrAngleDeg: number) => {
      const items = tracklist.children;
      const unfurl = reducedMotionRef.current ? 1 : introUnfurlRef.current;
      const idleRetract = reducedMotionRef.current
        ? isIdleRef.current
          ? 1
          : 0
        : idleRetractRef.current;
      const presence = unfurl * (1 - idleRetract);
      const activeFan = reducedMotionRef.current ? 0 : fanAmount * presence;
      // Start cleanly separated (0.72 -> 1.0 spread) with subtle -4.5deg -> 0deg dial lock (zero text pile-up).
      const radius =
        baseRadius * (0.94 + 0.06 * presence) * (1 + activeFan * FAN_RADIUS_EXPAND_RATIO);
      const stepDeg = (baseStepDeg + activeFan * FAN_STEP_EXPAND_DEG) * (0.72 + 0.28 * presence);
      const introSweepDeg = (1 - unfurl) * -4.5;
      activeStepDegRef.current = stepDeg;
      const idleDropY = idleRetract * Math.max(220, viewportRect.height + 60);
      const apexLiftY = -activeFan * FAN_APEX_LIFT_PX + (1 - unfurl) * 32 + idleDropY;
      const baseOpacity = SPOKE_REST_OPACITY - activeFan * (SPOKE_REST_OPACITY - SPOKE_DIM_OPACITY);
      const twoSigmaSq = 2 * WAVE_SIGMA_DEG * WAVE_SIGMA_DEG;

      for (let i = 0; i < items.length; i++) {
        const element = items[i] as HTMLElement;
        const offset = getShortestSignedOffset(i, centerIdx, ringLength);
        const fullAngleDeg = offset * (baseStepDeg + activeFan * FAN_STEP_EXPAND_DEG);
        const rawAngleDeg = offset * stepDeg + introSweepDeg;
        const absFullAngle = Math.abs(fullAngleDeg);

        if (absFullAngle >= HEMISPHERE_HORIZON_CUTOFF_DEG) {
          element.style.opacity = "0";
          element.style.pointerEvents = "none";
          continue;
        }

        // Continuous Gaussian wave under cursor angle + gentle sideways parting around focal spoke.
        const signedAngleDiff = rawAngleDeg - ptrAngleDeg;
        const absAngleDiff = Math.abs(signedAngleDiff);
        const pointerWave =
          activeFan > 0.005 ? Math.exp(-(absAngleDiff * absAngleDiff) / twoSigmaSq) * activeFan : 0;

        // Subtle angular parting pushes immediate neighbors slightly outward to frame hovered title.
        const partingSign = signedAngleDiff === 0 ? 0 : Math.sign(signedAngleDiff);
        const partingEnvelope =
          activeFan > 0.005
            ? Math.sin(Math.min(1, absAngleDiff / (Math.max(stepDeg, 1) * 2.2)) * Math.PI) *
              Math.exp(-(absAngleDiff * absAngleDiff) / (twoSigmaSq * 1.8)) *
              activeFan
            : 0;
        const finalAngleDeg = rawAngleDeg + partingSign * partingEnvelope * WAVE_MAX_PARTING_DEG;
        const finalAngleRad = (finalAngleDeg * Math.PI) / 180;

        // Rest highlight keeps the centered selected track gently elevated when not hovering.
        const centerFocus = Math.exp(-(offset * offset) / 0.9);
        const restLift = centerFocus * (1 - activeFan) * ACTIVE_REST_LIFT_PX * unfurl;
        const hoverLift = pointerWave * WAVE_MAX_RADIAL_LIFT_PX;
        const introRadialSlide = (1 - unfurl) * (14 + Math.abs(offset) * 5);
        const totalRadialLift = reducedMotionRef.current
          ? 0
          : restLift + hoverLift - introRadialSlide;

        const x = Math.sin(finalAngleRad) * radius;
        const y = (1 - Math.cos(finalAngleRad)) * radius + apexLiftY;

        const scale =
          1 +
          activeFan * FAN_BASE_SCALE_BOOST +
          pointerWave * WAVE_SCALE_BLOOM +
          centerFocus * (1 - activeFan) * 0.06;

        let horizonFade = 1;
        if (absFullAngle > HEMISPHERE_HORIZON_FADE_START_DEG) {
          horizonFade =
            1 -
            (absFullAngle - HEMISPHERE_HORIZON_FADE_START_DEG) /
              (HEMISPHERE_HORIZON_CUTOFF_DEG - HEMISPHERE_HORIZON_FADE_START_DEG);
        }

        // Smooth center-outward reveal synced to radial bloom and idle retraction.
        const rawReveal = Math.max(0, Math.min(1, unfurl * 1.45 - Math.abs(offset) * 0.08));
        const spokeReveal = rawReveal * rawReveal * (3 - 2 * rawReveal) * (1 - idleRetract);
        const prominence = Math.max(pointerWave, centerFocus * (1 - activeFan * 0.65));
        const opacity = (baseOpacity + prominence * (1 - baseOpacity)) * horizonFade * spokeReveal;

        element.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), ${y.toFixed(2)}px, 0) rotate(${finalAngleDeg.toFixed(2)}deg) translate3d(0, ${(-totalRadialLift).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        element.style.opacity = opacity.toFixed(3);
        element.style.pointerEvents = opacity > 0.08 ? "auto" : "none";
      }
    };

    layoutHemisphere(currentIndexRef.current, 0, 0);
    renderArcNowRef.current = () => {
      if (!isDisposed) {
        layoutHemisphere(currentIndexRef.current, fanSpring, pointerAngleDeg);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      if (isDisposed || !isVisible || document.hidden) {
        rafId = 0;
        return;
      }

      const dt =
        lastFrameTime === 0
          ? DEFAULT_DELTA_SECONDS
          : Math.min(MAX_DELTA_SECONDS, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const tau = reducedMotionRef.current
        ? 0.02
        : isDragging
          ? 0.045
          : isSelectGlideRef.current
            ? Math.max(SELECT_GLIDE_MIN_TAU_SECONDS, scrubWeightRef.current)
            : Math.max(0.05, scrubWeightRef.current);
      const alpha = 1 - Math.exp(-dt / tau);
      const prevIndex = currentIndexRef.current;
      currentIndexRef.current += (targetIndexRef.current - currentIndexRef.current) * alpha;
      const indexSpeedPerSec = Math.abs(currentIndexRef.current - prevIndex) / dt;

      const roundedIdx = Math.round(currentIndexRef.current);
      const wrappedActive = ((roundedIdx % ringLength) + ringLength) % ringLength;
      if (roundedIdx !== lastRoundedIndex) {
        lastRoundedIndex = roundedIdx;
        activeSlotRef.current = wrappedActive;
        setActiveSlotIndex(wrappedActive);
        if (hapticTickRef.current) {
          playHapticTick(Math.min(1, indexSpeedPerSec / 12));
        }
      }

      // Keep arc smoothly lifted whenever cursor is inside the hemisphere band (zero drop-pop on click).
      const fanTarget = isArcHoveredRef.current ? 1 : 0;
      if (reducedMotionRef.current) {
        fanSpring = fanTarget;
        fanVelocity = 0;
      } else {
        [fanSpring, fanVelocity] = stepCriticallyDampedSpring(
          fanSpring,
          fanVelocity,
          fanTarget,
          FAN_SPRING_OMEGA,
          dt,
        );
      }

      // Smooth pointer polar angle so the Gaussian wave glides like silk across spokes.
      const angleAlpha = reducedMotionRef.current
        ? 1
        : 1 - Math.exp(-dt / POINTER_ANGLE_TAU_SECONDS);
      pointerAngleDeg += (targetPointerAngleRef.current - pointerAngleDeg) * angleAlpha;

      layoutHemisphere(currentIndexRef.current, fanSpring, pointerAngleDeg);

      const remainingIndex = Math.abs(targetIndexRef.current - currentIndexRef.current);
      const fanSettled =
        Math.abs(fanTarget - fanSpring) < SPRING_SETTLE_EPSILON &&
        Math.abs(fanVelocity) < SPRING_SETTLE_EPSILON;
      const angleSettled = Math.abs(targetPointerAngleRef.current - pointerAngleDeg) < 0.05;

      if (!isDragging && remainingIndex < SETTLE_EPSILON_INDEX) {
        currentIndexRef.current = targetIndexRef.current;
        isSelectGlideRef.current = false;
      }

      if (!isDragging && remainingIndex < SETTLE_EPSILON_INDEX && fanSettled && angleSettled) {
        fanSpring = fanTarget;
        fanVelocity = 0;
        pointerAngleDeg = targetPointerAngleRef.current;
        layoutHemisphere(currentIndexRef.current, fanSpring, pointerAngleDeg);
        rafId = 0;
        lastFrameTime = 0;
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    const wakeLoop = () => {
      if (isDisposed || !isVisible || document.hidden) return;
      if (!rafId) {
        lastFrameTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    };
    wakeLoopRef.current = wakeLoop;

    const scheduleSnap = () => {
      if (snapTimeout) clearTimeout(snapTimeout);
      snapTimeout = setTimeout(() => {
        if (isDragging) return;
        targetIndexRef.current = Math.round(targetIndexRef.current);
        wakeLoop();
      }, SNAP_IDLE_DELAY_MS);
    };

    // Check if pointer sits inside the actual curved hemisphere band (never empty outer corners).
    const updateArcZoneHover = (clientX: number, clientY: number) => {
      if (isSelectGlideRef.current || isDragging) return;
      const activeRadius = baseRadius * (1 + fanSpring * FAN_RADIUS_EXPAND_RATIO);
      const centerX = viewportRect.left + viewportRect.width * 0.5;
      const circleCenterY = viewportRect.top + 56 - fanSpring * FAN_APEX_LIFT_PX + activeRadius;

      const dx = clientX - centerX;
      const dy = circleCenterY - clientY;
      const radialDist = Math.hypot(dx, dy);
      const angleDeg = Math.abs((Math.atan2(dx, Math.max(dy, 1)) * 180) / Math.PI);

      const insideBand =
        radialDist >= activeRadius - 210 &&
        radialDist <= activeRadius + 55 &&
        angleDeg <= HEMISPHERE_HORIZON_CUTOFF_DEG;

      if (insideBand !== isArcHoveredRef.current) {
        isArcHoveredRef.current = insideBand;
        setIsArcHovered(insideBand);
        if (!insideBand) {
          lastPreviewSlotRef.current = null;
          setHoveredSlotIndex(null);
          targetPointerAngleRef.current = 0;
        }
        wakeLoop();
      }
    };

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      engineRef.current?.unlock();
      isSelectGlideRef.current = false;
      // Clear stale hover preview so artwork & bg follow the scrolling dial cleanly.
      if (lastPreviewSlotRef.current !== null) {
        lastPreviewSlotRef.current = null;
        setHoveredSlotIndex(null);
      }
      const primaryDelta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const clampedDelta =
        Math.sign(primaryDelta) * Math.min(WHEEL_DELTA_CAP_PX, Math.abs(primaryDelta));
      targetIndexRef.current += clampedDelta * WHEEL_INDEX_SENSITIVITY;
      wakeLoop();
      scheduleSnap();
    };

    const handleViewportPointerEnter = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      viewportRect = viewport.getBoundingClientRect();
      updateArcZoneHover(event.clientX, event.clientY);
    };

    const handleViewportPointerLeave = () => {
      isArcHoveredRef.current = false;
      setIsArcHovered(false);
      lastPreviewSlotRef.current = null;
      setHoveredSlotIndex(null);
      targetPointerAngleRef.current = 0;
      wakeLoop();
    };

    const handlePointerDown = (event: PointerEvent) => {
      engineRef.current?.unlock();
      if (event.button !== 0) return;
      isPointerDown = true;
      isDragging = false;
      dragPointerId = event.pointerId;
      dragStartX = event.clientX;
      dragLastX = event.clientX;
      dragVelocityIndexPerSec = 0;
      dragLastTime = performance.now();
      suppressNextClickRef.current = false;
      if (snapTimeout) clearTimeout(snapTimeout);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isPointerDown || event.pointerId !== dragPointerId) {
        if (event.pointerType !== "touch") {
          updateArcZoneHover(event.clientX, event.clientY);
        }
        return;
      }

      const now = performance.now();
      const totalMoveX = Math.abs(event.clientX - dragStartX);

      // Only capture pointer once movement exceeds click threshold so button clicks always fire cleanly.
      if (!isDragging && totalMoveX > DRAG_CLICK_THRESHOLD_PX) {
        isDragging = true;
        isSelectGlideRef.current = false;
        suppressNextClickRef.current = true;
        viewport.setPointerCapture(event.pointerId);
      }

      if (!isDragging) return;

      const deltaX = event.clientX - dragLastX;
      const elapsedSec = Math.max((now - dragLastTime) / 1000, 0.004);
      dragLastX = event.clientX;
      dragLastTime = now;

      const arcStepPx = baseRadius * ((baseStepDeg * Math.PI) / 180);
      const deltaIndex = -deltaX / Math.max(arcStepPx, 52);
      dragVelocityIndexPerSec = deltaIndex / elapsedSec;

      targetIndexRef.current += deltaIndex;
      wakeLoop();
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!isPointerDown || event.pointerId !== dragPointerId) return;
      const wasDragging = isDragging;
      isPointerDown = false;
      isDragging = false;

      if (wasDragging && viewport.hasPointerCapture(event.pointerId)) {
        viewport.releasePointerCapture(event.pointerId);
      }

      if (wasDragging) {
        const clampedVel = Math.max(-10, Math.min(10, dragVelocityIndexPerSec));
        targetIndexRef.current += clampedVel * DRAG_FLICK_INERTIA;
        wakeLoop();
        scheduleSnap();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "ArrowRight" ||
        event.key === "ArrowDown" ||
        event.key === "ArrowLeft" ||
        event.key === "ArrowUp"
      ) {
        event.preventDefault();
        engineRef.current?.unlock();
        isSelectGlideRef.current = true;
        const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
        targetIndexRef.current = Math.round(targetIndexRef.current) + delta;
        wakeLoop();
      } else if (event.key === " " && event.target === container) {
        event.preventDefault();
        engineRef.current?.togglePlayPause();
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      const next = measureArc();
      baseRadius = next.baseRadius;
      baseStepDeg = next.baseStepDeg;
      viewportRect = next.viewportRect;
      layoutHemisphere(currentIndexRef.current, fanSpring, pointerAngleDeg);
    });
    resizeObserver.observe(container);
    resizeObserver.observe(viewport);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        const visible = entry ? entry.isIntersecting : true;
        if (visible !== isVisible) {
          isVisible = visible;
          if (!isVisible) stopLoop();
          else wakeLoop();
        }
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(container);

    const handleVisibility = () => {
      if (document.hidden) stopLoop();
      else wakeLoop();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    const handleContainerPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest("button")) return;
      engineRef.current?.unlock();
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    container.addEventListener("keydown", handleKeyDown);
    container.addEventListener("pointerdown", handleContainerPointerDown, { passive: true });
    viewport.addEventListener("pointerenter", handleViewportPointerEnter);
    viewport.addEventListener("pointerleave", handleViewportPointerLeave);
    viewport.addEventListener("pointerdown", handlePointerDown);
    viewport.addEventListener("pointermove", handlePointerMove);
    viewport.addEventListener("pointerup", handlePointerUp);
    viewport.addEventListener("pointercancel", handlePointerUp);

    return () => {
      isDisposed = true;
      wakeLoopRef.current = null;
      renderArcNowRef.current = null;
      stopLoop();
      if (snapTimeout) clearTimeout(snapTimeout);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      container.removeEventListener("wheel", handleWheel);
      container.removeEventListener("keydown", handleKeyDown);
      container.removeEventListener("pointerdown", handleContainerPointerDown);
      viewport.removeEventListener("pointerenter", handleViewportPointerEnter);
      viewport.removeEventListener("pointerleave", handleViewportPointerLeave);
      viewport.removeEventListener("pointerdown", handlePointerDown);
      viewport.removeEventListener("pointermove", handlePointerMove);
      viewport.removeEventListener("pointerup", handlePointerUp);
      viewport.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [containerRef, hemisphereViewportRef, tracklistRef, ringLength]);

  // Gate ceremonial entrance on cover decode, font readiness, and 2 clean frames so load never drops frames.
  useEffect(() => {
    const artworkStage = artworkStageRef.current;
    const planeA = artworkPlaneARef.current;
    const dome = domeIndicatorRef.current;

    const prefersReduced =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    reducedMotionRef.current = prefersReduced;

    if (prefersReduced) {
      introUnfurlRef.current = 1;
      renderArcNowRef.current?.();
      if (artworkStage) gsap.set(artworkStage, { opacity: 1, y: 0, force3D: true });
      if (planeA) gsap.set(planeA, { scale: 1, force3D: true });
      if (dome) gsap.set(dome, { xPercent: -50, opacity: 1, y: 0, scale: 1, force3D: true });
      return;
    }

    introUnfurlRef.current = 0;
    renderArcNowRef.current?.();
    if (artworkStage) gsap.set(artworkStage, { opacity: 0, y: 22, force3D: true });
    if (planeA) gsap.set(planeA, { scale: 1.07, force3D: true });
    if (dome) gsap.set(dome, { xPercent: -50, opacity: 0, y: 12, scale: 0.92, force3D: true });

    let isCancelled = false;
    let rafOuter = 0;
    let rafInner = 0;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let tl: gsap.core.Timeline | null = null;

    const waitForCoverDecode = (): Promise<void> => {
      if (!planeA) return Promise.resolve();
      if (planeA.complete && planeA.naturalWidth > 0) {
        return typeof planeA.decode === "function"
          ? planeA.decode().catch(() => undefined)
          : Promise.resolve();
      }
      return new Promise((resolve) => {
        const finish = () => {
          planeA.removeEventListener("load", handleLoad);
          planeA.removeEventListener("error", finish);
          resolve();
        };
        const handleLoad = () => {
          planeA.removeEventListener("load", handleLoad);
          planeA.removeEventListener("error", finish);
          if (typeof planeA.decode === "function") {
            planeA
              .decode()
              .catch(() => undefined)
              .finally(resolve);
          } else {
            resolve();
          }
        };
        planeA.addEventListener("load", handleLoad, { once: true });
        planeA.addEventListener("error", finish, { once: true });
      });
    };

    const waitForFonts = (): Promise<void> => {
      if (typeof document === "undefined" || !document.fonts?.ready) {
        return Promise.resolve();
      }
      return document.fonts.ready.then(() => undefined).catch(() => undefined);
    };

    const readinessRace = Promise.race([
      Promise.all([waitForCoverDecode(), waitForFonts()]),
      new Promise<void>((resolve) => {
        timeoutId = setTimeout(resolve, ENTRANCE_READY_TIMEOUT_MS);
      }),
    ]);

    readinessRace.then(() => {
      if (isCancelled) return;
      rafOuter = requestAnimationFrame(() => {
        if (isCancelled) return;
        rafInner = requestAnimationFrame(() => {
          if (isCancelled) return;

          const unfurlProxy = { progress: 0 };
          tl = gsap.timeline();

          if (artworkStage) {
            tl.to(
              artworkStage,
              {
                opacity: 1,
                y: 0,
                duration: ENTRANCE_ARTWORK_DURATION_SECONDS,
                ease: "power3.out",
                force3D: true,
              },
              ENTRANCE_ARTWORK_DELAY_SECONDS,
            );
          }

          if (planeA) {
            tl.to(
              planeA,
              {
                scale: 1,
                duration: ENTRANCE_IMAGE_SCALE_DURATION_SECONDS,
                ease: "power2.out",
                force3D: true,
              },
              ENTRANCE_ARTWORK_DELAY_SECONDS,
            );
          }

          // Zero-velocity ceremonial start (power3.inOut) prevents frame-1 velocity cliffs on cold load.
          tl.to(
            unfurlProxy,
            {
              progress: 1,
              duration: ENTRANCE_ARC_DURATION_SECONDS,
              ease: "power3.inOut",
              onUpdate: () => {
                introUnfurlRef.current = unfurlProxy.progress;
                renderArcNowRef.current?.();
              },
              onComplete: () => {
                introUnfurlRef.current = 1;
                renderArcNowRef.current?.();
              },
            },
            ENTRANCE_ARC_DELAY_SECONDS,
          );

          if (dome) {
            tl.to(
              dome,
              {
                opacity: 1,
                y: 0,
                scale: 1,
                duration: ENTRANCE_DOME_DURATION_SECONDS,
                ease: "power3.out",
                force3D: true,
              },
              ENTRANCE_DOME_DELAY_SECONDS,
            );
          }
        });
      });
    });

    return () => {
      isCancelled = true;
      if (timeoutId !== null) clearTimeout(timeoutId);
      if (rafOuter) cancelAnimationFrame(rafOuter);
      if (rafInner) cancelAnimationFrame(rafInner);
      tl?.kill();
    };
  }, [artworkStageRef, artworkPlaneARef, domeIndicatorRef]);

  const jumpToSlot = useCallback(
    (slotIndex: number) => {
      if (suppressNextClickRef.current) {
        suppressNextClickRef.current = false;
        return;
      }
      engineRef.current?.unlock();
      if (hapticTickRef.current) {
        playHapticTick();
      }
      isSelectGlideRef.current = true;
      lastPreviewSlotRef.current = null;
      setHoveredSlotIndex(null);
      targetPointerAngleRef.current = 0;

      const offset = getShortestSignedOffset(slotIndex, currentIndexRef.current, ringLength);
      targetIndexRef.current = Math.round(currentIndexRef.current + offset);
      wakeLoopRef.current?.();
    },
    [ringLength],
  );

  const handleSlotEnter = useCallback(
    (slotIndex: number, pointerType?: string) => {
      if (pointerType === "touch" || isSelectGlideRef.current) return;
      isArcHoveredRef.current = true;
      setIsArcHovered(true);
      lastPreviewSlotRef.current = slotIndex;
      setHoveredSlotIndex(slotIndex);
      const offset = getShortestSignedOffset(slotIndex, currentIndexRef.current, ringLength);
      targetPointerAngleRef.current = offset * activeStepDegRef.current;
      wakeLoopRef.current?.();
    },
    [ringLength],
  );

  // Keep preview latched across small gaps between spokes; only clear when leaving the arc band.
  const handleSlotLeave = useCallback((slotIndex: number) => {
    if (!isArcHoveredRef.current && lastPreviewSlotRef.current === slotIndex) {
      lastPreviewSlotRef.current = null;
      setHoveredSlotIndex(null);
    }
  }, []);

  const updateWaveformPointer = useCallback(
    (clientX: number, rect: DOMRect, shouldSeek: boolean) => {
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      waveformHoverRatioRef.current = ratio;

      const tooltip = waveformTooltipRef.current;
      if (tooltip) {
        const windowDur =
          engineRef.current?.getActiveWindowDuration() ?? previewDurationRef.current;
        tooltip.textContent = formatShortTime(ratio * windowDur);
        const clampedX = Math.max(14, Math.min(rect.width - 14, ratio * rect.width));
        tooltip.style.transform = `translate3d(${(clampedX - 14).toFixed(1)}px, 0, 0)`;
      }

      if (shouldSeek) {
        engineRef.current?.unlock();
        engineRef.current?.seek(ratio);
      }
      wakeWaveformRef.current?.();
    },
    [waveformTooltipRef],
  );

  const handleWaveformPointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      isScrubbingRef.current = true;
      waveformRectRef.current = event.currentTarget.getBoundingClientRect();
      event.currentTarget.setPointerCapture(event.pointerId);
      updateWaveformPointer(event.clientX, waveformRectRef.current, true);
    },
    [updateWaveformPointer],
  );

  const handleWaveformPointerMove = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (!waveformRectRef.current) {
        waveformRectRef.current = event.currentTarget.getBoundingClientRect();
        setIsWaveformHovered(true);
      }
      updateWaveformPointer(event.clientX, waveformRectRef.current, isScrubbingRef.current);
    },
    [updateWaveformPointer],
  );

  const handleWaveformPointerUp = useCallback((event: React.PointerEvent<HTMLButtonElement>) => {
    if (!isScrubbingRef.current) return;
    isScrubbingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (hapticTickRef.current) {
      playHapticTick();
    }
  }, []);

  const handleWaveformPointerLeave = useCallback(() => {
    if (isScrubbingRef.current) return;
    waveformRectRef.current = null;
    setIsWaveformHovered(false);
    waveformHoverRatioRef.current = null;
    wakeWaveformRef.current?.();
  }, []);

  const togglePlayPause = useCallback(() => {
    engineRef.current?.togglePlayPause();
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleVolumeChange = useCallback((nextVolume: number) => {
    const clamped = Math.max(0, Math.min(1, nextVolume));
    setVolume(clamped);
    setIsMuted(clamped === 0);
    engineRef.current?.setVolume(clamped);
  }, []);

  const toggleFullTrack = useCallback(() => {
    setIsFullTrack((prev) => {
      const next = !prev;
      engineRef.current?.setFullTrackMode(next);
      return next;
    });
  }, []);

  return {
    activeSlotIndex,
    hoveredSlotIndex,
    isArcHovered,
    displayTrack,
    displayTrackNumber,
    isPlaying,
    hasInteractedAudio,
    isWaveformHovered,
    isMuted,
    volume,
    isFullTrack,
    handleSlotEnter,
    handleSlotLeave,
    jumpToSlot,
    handleWaveformPointerDown,
    handleWaveformPointerMove,
    handleWaveformPointerUp,
    handleWaveformPointerLeave,
    togglePlayPause,
    toggleMute,
    handleVolumeChange,
    toggleFullTrack,
  };
}
