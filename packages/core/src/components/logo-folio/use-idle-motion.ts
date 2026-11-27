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
  isStageVisible = true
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
      if (!isPaused) {
        sim.restClock += dt;
      }
      const period = RESTING_DRIFT_PERIODS[index % RESTING_DRIFT_PERIODS.length];
      const phase = (sim.restClock / period) * TWO_PI;
      targetX = Math.sin(phase) * 2;
      targetY = -3 + Math.cos(phase) * 3;
      targetRotate = Math.sin(phase) * 1.8;
    } else if (mode === "sparkle") {
      if (!isPaused) {
        sim.focalClock += dt;
      }
      // Quiet radiant breath: subtle scale pulse paired with whisper sway
      const phase = (sim.focalClock / 5.4) * TWO_PI;
      const breath = (1 - Math.cos(phase)) * 0.5;
      const pulseScale = 1 + breath * 0.028;
      targetY = -breath * 2;
      targetRotate = Math.sin(phase * 0.5) * 2.5;
      targetScaleX = pulseScale;
      targetScaleY = pulseScale;
    } else if (mode === "flame") {
      if (!isPaused) {
        sim.focalClock += dt;
      }
      // Asymmetric thermal breath: quicker buoyant lift, slower gravity settle
      const theta = (sim.focalClock / 2.8) * TWO_PI;
      const thermalLift =
        0.5 - 0.5 * Math.cos(theta) + 0.16 * Math.sin(2 * theta);
      targetY = -thermalLift * 7;
      targetRotate = Math.sin(theta * 0.5) * 1.5;
    } else if (mode === "frost") {
      if (!isPaused) {
        sim.focalClock += dt;
      }
      // Glacial suspension: slow tilt and gentle chill float in still air
      const phase = (sim.focalClock / 7.8) * TWO_PI;
      targetY = -1.5 + Math.cos(phase) * 1.5;
      targetRotate = Math.sin(phase) * 3.5;
    } else if (mode === "orbit") {
      if (!isPaused) {
        sim.focalClock += dt;
      }
      // Tilted elliptical planetary drift with gentle curve banking
      const phase = (sim.focalClock / 7.2) * TWO_PI;
      targetX = Math.sin(phase) * 5.5;
      targetY = -Math.cos(phase) * 4;
      targetRotate = Math.sin(phase - 0.45) * 4.8;
    } else if (mode === "antler") {
      if (!isPaused) {
        sim.focalClock += dt;
      }
      // Calm woodland poise: slow breathing sway with subtle vertical lift
      const phase = (sim.focalClock / 6.8) * TWO_PI;
      targetY = -2 + Math.cos(phase) * 2;
      targetRotate = Math.sin(phase) * 2.2;
    } else if (mode === "column") {
      if (!isPaused) {
        sim.focalClock += dt;
      }
      // Architectural stillness: minimal, heavy vertical breath
      const phase = (sim.focalClock / 6.2) * TWO_PI;
      const lift = (1 - Math.cos(phase)) * 0.5;
      targetY = -lift * 3.5;
      targetScaleX = 1 + lift * 0.012;
      targetScaleY = 1 + lift * 0.012;
    } else if (mode === "helmet") {
      if (!isPaused) {
        sim.focalClock += dt;
      }
      // Poised nod: slow subtle tilt and grounded breath
      const phase = (sim.focalClock / 6.4) * TWO_PI;
      targetY = -1.8 + Math.cos(phase) * 1.8;
      targetRotate = Math.sin(phase) * 2.8;
    } else if (mode !== "still") {
      // Fallback focal breathe for custom user-supplied item IDs
      if (!isPaused) {
        sim.focalClock += dt;
      }
      const phase = (sim.focalClock / 5.6) * TWO_PI;
      targetY = -2 + Math.sin(phase) * 2;
      targetRotate = Math.sin(phase) * 2;
    }

    const alpha = 1 - Math.exp(-IDLE_BLEND_RATE * dt);
    const curX = x.get();
    const curY = y.get();
    const curRotate = rotate.get();
    const curScaleX = scaleX.get();
    const curScaleY = scaleY.get();

    // Skip redundant transform writes once a recessed item has fully settled
    if (
      mode === "still" &&
      Math.abs(curX) < 0.01 &&
      Math.abs(curY) < 0.01 &&
      Math.abs(curRotate) < 0.01 &&
      Math.abs(curScaleX - 1) < 0.0005 &&
      Math.abs(curScaleY - 1) < 0.0005
    ) {
      if (curX !== 0) x.set(0);
      if (curY !== 0) y.set(0);
      if (curRotate !== 0) rotate.set(0);
      if (curScaleX !== 1) scaleX.set(1);
      if (curScaleY !== 1) scaleY.set(1);
      return;
    }

    x.set(lerp(curX, targetX, alpha));
    y.set(lerp(curY, targetY, alpha));
    rotate.set(lerp(curRotate, targetRotate, alpha));
    scaleX.set(lerp(curScaleX, targetScaleX, alpha));
    scaleY.set(lerp(curScaleY, targetScaleY, alpha));
  });

  return { x, y, rotate, scaleX, scaleY };
}
