import { useEffect, useRef } from "react";
import { useAnimationFrame, useMotionValue } from "framer-motion";

const RESTING_DRIFT_PERIODS = [6.4, 7.1, 6.8, 7.5];
// Exponential smoothing rate (1/s) so mode switches blend seamlessly without snapping
const IDLE_BLEND_RATE = 7.5;
const TWO_PI = Math.PI * 2;

function lerp(current: number, target: number, alpha: number): number {
  return current + (target - current) * alpha;
}

export function useIdleMotion(
  mode: string,
  index: number,
  isPaused: boolean,
  prefersReducedMotion: boolean,
  isStageVisible = true,
) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useMotionValue(0);
  const scaleX = useMotionValue(1);
  const scaleY = useMotionValue(1);

  const simRef = useRef({
    prevMode: mode,
    restClock: index * 1.7,
    focalClock: 0,
  });

  useEffect(() => {
    if (!prefersReducedMotion) return;
    x.set(0);
    y.set(0);
    rotate.set(0);
    scaleX.set(1);
    scaleY.set(1);
  }, [prefersReducedMotion, x, y, rotate, scaleX, scaleY]);

  useAnimationFrame((_time, deltaMs) => {
    if (prefersReducedMotion || !isStageVisible) return;

    const dt = Math.min(deltaMs / 1000, 0.05);
    const sim = simRef.current;

    if (sim.prevMode !== mode) {
      if (mode !== "rest" && mode !== "still") {
        sim.focalClock = 0;
      }
      sim.prevMode = mode;
    }

    let targetX = 0;
    let targetY = 0;
    let targetRotate = 0;
    let targetScaleX = 1;
    let targetScaleY = 1;

    if (mode === "rest") {
      if (!isPaused) sim.restClock += dt;
      const period = RESTING_DRIFT_PERIODS[index % RESTING_DRIFT_PERIODS.length];
      const phase = (sim.restClock / period) * TWO_PI;
      targetX = Math.sin(phase) * 2;
      targetY = -3 + Math.cos(phase) * 3;
      targetRotate = Math.sin(phase) * 1.8;
    } else if (mode === "sparkle") {
      if (!isPaused) sim.focalClock += dt;
      const phase = (sim.focalClock / 5.4) * TWO_PI;
      const breath = (1 - Math.cos(phase)) * 0.5;
      const pulseScale = 1 + breath * 0.028;
      targetY = -breath * 2;
      targetRotate = Math.sin(phase * 0.5) * 2.5;
      targetScaleX = pulseScale;
      targetScaleY = pulseScale;
    } else if (mode === "flame") {
      if (!isPaused) sim.focalClock += dt;
      const theta = (sim.focalClock / 2.8) * TWO_PI;
      const thermalLift = 0.5 - 0.5 * Math.cos(theta) + 0.16 * Math.sin(2 * theta);
      targetY = -thermalLift * 7;
      targetRotate = Math.sin(theta * 0.5) * 1.5;
    } else if (mode === "frost") {
      if (!isPaused) sim.focalClock += dt;
      const phase = (sim.focalClock / 7.8) * TWO_PI;
      targetY = -1.5 + Math.cos(phase) * 1.5;
      targetRotate = Math.sin(phase) * 3.5;
    } else if (mode === "orbit") {
      if (!isPaused) sim.focalClock += dt;
      const phase = (sim.focalClock / 7.2) * TWO_PI;
      targetX = Math.sin(phase) * 5.5;
      targetY = -Math.cos(phase) * 4;
      targetRotate = Math.sin(phase - 0.45) * 4.8;
    } else if (mode === "antler") {
      if (!isPaused) sim.focalClock += dt;
      const phase = (sim.focalClock / 6.8) * TWO_PI;
      targetY = -2 + Math.cos(phase) * 2;
      targetRotate = Math.sin(phase) * 2.2;
    } else if (mode === "column") {
      if (!isPaused) sim.focalClock += dt;
      const phase = (sim.focalClock / 6.2) * TWO_PI;
      const lift = (1 - Math.cos(phase)) * 0.5;
      targetY = -lift * 3.5;
      targetScaleX = 1 + lift * 0.012;
      targetScaleY = 1 + lift * 0.012;
    } else if (mode === "helmet") {
      if (!isPaused) sim.focalClock += dt;
      const phase = (sim.focalClock / 6.4) * TWO_PI;
      targetY = -1.8 + Math.cos(phase) * 1.8;
      targetRotate = Math.sin(phase) * 2.8;
    } else if (mode !== "still") {
      if (!isPaused) sim.focalClock += dt;
      const phase = (sim.focalClock / 5.6) * TWO_PI;
      targetY = -2 + Math.sin(phase) * 2;
      targetRotate = Math.sin(phase) * 2;
    }

    const alpha = 1 - Math.exp(-IDLE_BLEND_RATE * dt);
    const currentX = x.get();
    const currentY = y.get();
    const currentRotate = rotate.get();
    const currentScaleX = scaleX.get();
    const currentScaleY = scaleY.get();

    // Skip redundant transform writes once a recessed item has fully settled
    if (
      mode === "still" &&
      Math.abs(currentX) < 0.01 &&
      Math.abs(currentY) < 0.01 &&
      Math.abs(currentRotate) < 0.01 &&
      Math.abs(currentScaleX - 1) < 0.0005 &&
      Math.abs(currentScaleY - 1) < 0.0005
    ) {
      if (currentX !== 0) x.set(0);
      if (currentY !== 0) y.set(0);
      if (currentRotate !== 0) rotate.set(0);
      if (currentScaleX !== 1) scaleX.set(1);
      if (currentScaleY !== 1) scaleY.set(1);
      return;
    }

    x.set(lerp(currentX, targetX, alpha));
    y.set(lerp(currentY, targetY, alpha));
    rotate.set(lerp(currentRotate, targetRotate, alpha));
    scaleX.set(lerp(currentScaleX, targetScaleX, alpha));
    scaleY.set(lerp(currentScaleY, targetScaleY, alpha));
  });

  return { x, y, rotate, scaleX, scaleY };
}

// Soft, warm Web Audio UI haptics (zero external assets)
let audioCtx: AudioContext | null = null;

function getAudioContext(resumeOnGesture = true): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioContextCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return null;

  if (!audioCtx) {
    audioCtx = new AudioContextCtor();
  }
  if (resumeOnGesture && audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

function jitter(value: number, spread = 0.02): number {
  return value * (1 + (Math.random() * 2 - 1) * spread);
}

function playSoftTone(
  ctx: AudioContext,
  startAt: number,
  freq: number,
  attackSec: number,
  decaySec: number,
  peakGain: number,
  cutoffHz = 1200,
) {
  const oscillator = ctx.createOscillator();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(jitter(freq), startAt);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(cutoffHz, startAt);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(peakGain, startAt + attackSec);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + attackSec + decaySec);

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start(startAt);
  oscillator.stop(startAt + attackSec + decaySec + 0.01);
}

export function playSelectSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playSoftTone(ctx, now, 330, 0.012, 0.13, 0.04, 1250);
  playSoftTone(ctx, now + 0.024, 440, 0.014, 0.15, 0.032, 1300);
}

export function playStepSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playSoftTone(ctx, now, 420, 0.007, 0.055, 0.036, 1000);
}

export function playCloseSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playSoftTone(ctx, now, 330, 0.014, 0.11, 0.034, 800);
  playSoftTone(ctx, now + 0.028, 220, 0.018, 0.16, 0.038, 720);
}

export function playUnfurlSound(): void {
  const ctx = getAudioContext(false);
  if (!ctx) return;

  const scheduleNotes = () => {
    if (ctx.state !== "running") return;
    const now = ctx.currentTime;
    playSoftTone(ctx, now + 0.08, 294, 0.018, 0.16, 0.044, 1000);
    playSoftTone(ctx, now + 0.52, 330, 0.016, 0.16, 0.04, 1150);
    playSoftTone(ctx, now + 0.585, 392, 0.016, 0.17, 0.036, 1200);
    playSoftTone(ctx, now + 0.65, 494, 0.02, 0.22, 0.032, 1250);
  };

  if (ctx.state === "running") {
    scheduleNotes();
    return;
  }

  // Only attempt resume if the tab already has user activation
  const hasActivated =
    typeof navigator !== "undefined" &&
    "userActivation" in navigator &&
    (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation
      ?.hasBeenActive;

  if (!hasActivated) return;

  const startedAt = performance.now();
  void ctx.resume().then(() => {
    if (performance.now() - startedAt < 180) {
      scheduleNotes();
    }
  });
}
