import { useCallback, useEffect, useRef, useState } from "react";

interface UseLensArcOptions {
  itemCount: number;
  pageCount: number;
  initialIndex: number;
  isOpen: boolean;
  onSelectIndex: (index: number) => void;
}

const ARC_STEP_RAD = 0.185;
const ARC_RADIUS = 285;
const RADIAL_TILT_FACTOR = 0.72;
const PAGE_GROUP_GAP = 0.45;
const MAX_VISIBLE_DELTA = 5.2;

const WHEEL_GAIN = 0.095;
const FRICTION_RATE = 5.4;
const BOUND_STIFFNESS = 38;
const BOUND_DAMPING = 7;
const DETENT_SPEED_THRESHOLD = 1.6;
const DETENT_PULL = 18;
const MAX_OVERSHOOT = 0.75;
const POINTER_SPRING_RATE = 15;

export function useLensArc({
  itemCount,
  pageCount,
  initialIndex,
  isOpen,
  onSelectIndex,
}: UseLensArcOptions) {
  const itemElsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const barrelElRef = useRef<HTMLDivElement | null>(null);
  const outerRingRef = useRef<SVGGElement | null>(null);
  const innerPrismRef = useRef<SVGGElement | null>(null);

  const posRef = useRef(initialIndex);
  const velRef = useRef(0);
  const keyTargetRef = useRef<number | null>(null);
  const hoveredIndexRef = useRef<number | null>(null);
  const pointerDeltaRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const touchYRef = useRef<number | null>(null);
  const lastCommittedRef = useRef(initialIndex);

  const [focusedIndex, setFocusedIndex] = useState(initialIndex);

  const maxIndex = itemCount - 1;

  const clampIndex = useCallback(
    (value: number) => Math.max(0, Math.min(maxIndex, value)),
    [maxIndex],
  );

  const toVisualSlot = useCallback(
    (index: number) => (index >= pageCount ? index + PAGE_GROUP_GAP : index),
    [pageCount],
  );

  const posToSlot = useCallback(
    (pos: number) => {
      if (pos <= 0) return pos;
      if (pos >= maxIndex) return toVisualSlot(maxIndex) + (pos - maxIndex);
      const base = Math.floor(pos);
      const frac = pos - base;
      const a = toVisualSlot(base);
      const b = toVisualSlot(base + 1);
      return a + (b - a) * frac;
    },
    [maxIndex, toVisualSlot],
  );

  const paintArc = useCallback(
    (position: number, pointerDelta: number) => {
      const posSlot = posToSlot(position);
      const els = itemElsRef.current;

      for (let i = 0; i < els.length; i++) {
        const el = els[i];
        if (!el) continue;

        const delta = toVisualSlot(i) - posSlot;
        const absDelta = Math.abs(delta);

        if (absDelta > MAX_VISIBLE_DELTA) {
          el.style.opacity = "0";
          el.style.visibility = "hidden";
          el.style.pointerEvents = "none";
          continue;
        }

        const angle = delta * ARC_STEP_RAD;
        const y = Math.sin(angle) * ARC_RADIUS;
        const x = (Math.cos(angle) - 1) * ARC_RADIUS;
        const rotDeg = angle * (180 / Math.PI) * RADIAL_TILT_FACTOR;
        const scale = Math.max(0.68, 1 - absDelta * 0.062);
        const opacity = Math.max(0, 1 - Math.pow(absDelta / 4.7, 1.32));

        el.style.visibility = "visible";
        el.style.pointerEvents = opacity > 0.14 ? "auto" : "none";
        el.style.opacity = opacity.toFixed(3);
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      }

      if (barrelElRef.current) {
        const pAngle = pointerDelta * ARC_STEP_RAD;
        const pY = Math.sin(pAngle) * ARC_RADIUS;
        const pX = (Math.cos(pAngle) - 1) * ARC_RADIUS;
        const pRotDeg = pAngle * (180 / Math.PI) * RADIAL_TILT_FACTOR;
        barrelElRef.current.style.transform = `translate3d(${pX.toFixed(1)}px, calc(-50% + ${pY.toFixed(1)}px), 0) rotate(${pRotDeg.toFixed(2)}deg)`;
      }

      const spinPhase = position + pointerDelta * 0.35;
      if (outerRingRef.current) {
        outerRingRef.current.style.transform = `rotate(${(spinPhase * 22).toFixed(2)}deg)`;
      }
      if (innerPrismRef.current) {
        innerPrismRef.current.style.transform = `rotate(${(-spinPhase * 45).toFixed(2)}deg)`;
      }
    },
    [posToSlot, toVisualSlot],
  );

  const runLoop = useCallback(
    (now: number) => {
      const dt = lastFrameRef.current
        ? Math.min(0.032, Math.max(0.001, (now - lastFrameRef.current) / 1000))
        : 0.016;
      lastFrameRef.current = now;

      let pos = posRef.current;
      let vel = velRef.current;
      let dialSettled = false;

      if (keyTargetRef.current !== null) {
        const target = keyTargetRef.current;
        const diff = target - pos;
        pos += diff * (1 - Math.exp(-14 * dt));
        vel = 0;

        if (Math.abs(diff) < 0.002) {
          pos = target;
          keyTargetRef.current = null;
          dialSettled = true;
        }
      } else {
        pos += vel * dt;
        vel *= Math.exp(-FRICTION_RATE * dt);

        if (pos < 0) {
          pos = Math.max(-MAX_OVERSHOOT, pos);
          vel += (-pos * BOUND_STIFFNESS - vel * BOUND_DAMPING) * dt;
        } else if (pos > maxIndex) {
          pos = Math.min(maxIndex + MAX_OVERSHOOT, pos);
          vel += ((maxIndex - pos) * BOUND_STIFFNESS - vel * BOUND_DAMPING) * dt;
        } else if (Math.abs(vel) < DETENT_SPEED_THRESHOLD) {
          const nearest = Math.round(pos);
          vel += (nearest - pos) * DETENT_PULL * dt;
        }

        const clampedNearest = Math.round(clampIndex(pos));
        if (Math.abs(vel) < 0.012 && Math.abs(clampedNearest - pos) < 0.003) {
          pos = clampedNearest;
          vel = 0;
          dialSettled = true;
        }
      }

      const posSlot = posToSlot(pos);
      const rawPointerTarget =
        hoveredIndexRef.current !== null
          ? Math.max(-4.3, Math.min(4.3, toVisualSlot(hoveredIndexRef.current) - posSlot))
          : 0;
      const pointerDiff = rawPointerTarget - pointerDeltaRef.current;
      pointerDeltaRef.current += pointerDiff * (1 - Math.exp(-POINTER_SPRING_RATE * dt));
      const pointerSettled = Math.abs(pointerDiff) < 0.002;
      if (pointerSettled) {
        pointerDeltaRef.current = rawPointerTarget;
      }

      posRef.current = pos;
      velRef.current = vel;
      paintArc(pos, pointerDeltaRef.current);

      const nearest = Math.round(clampIndex(pos));
      if (nearest !== lastCommittedRef.current) {
        lastCommittedRef.current = nearest;
        setFocusedIndex(nearest);
      }

      if (dialSettled && pointerSettled) {
        rafRef.current = null;
        lastFrameRef.current = 0;
        return;
      }

      rafRef.current = window.requestAnimationFrame(runLoop);
    },
    [clampIndex, maxIndex, paintArc, posToSlot, toVisualSlot],
  );

  const kickLoop = useCallback(() => {
    if (rafRef.current === null) {
      lastFrameRef.current = 0;
      rafRef.current = window.requestAnimationFrame(runLoop);
    }
  }, [runLoop]);

  const setHoveredPointerIndex = useCallback(
    (index: number | null) => {
      if (hoveredIndexRef.current === index) return;
      hoveredIndexRef.current = index;
      kickLoop();
    },
    [kickLoop],
  );

  const stepByKey = useCallback(
    (delta: number) => {
      const base = keyTargetRef.current ?? Math.round(clampIndex(posRef.current));
      const next = clampIndex(base + delta);
      keyTargetRef.current = next;
      velRef.current = 0;
      if (next !== lastCommittedRef.current) {
        lastCommittedRef.current = next;
        setFocusedIndex(next);
      }
      kickLoop();
    },
    [clampIndex, kickLoop],
  );

  useEffect(() => {
    if (!isOpen) return;
    posRef.current = initialIndex;
    velRef.current = 0;
    keyTargetRef.current = null;
    hoveredIndexRef.current = null;
    pointerDeltaRef.current = 0;
    lastCommittedRef.current = initialIndex;
    setFocusedIndex(initialIndex);
    paintArc(initialIndex, 0);
  }, [isOpen, initialIndex, paintArc]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        stepByKey(1);
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        stepByKey(-1);
      } else if (e.key === "Enter") {
        e.preventDefault();
        const target = keyTargetRef.current ?? Math.round(clampIndex(posRef.current));
        onSelectIndex(target);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, stepByKey, onSelectIndex, clampIndex]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.stopPropagation();
      keyTargetRef.current = null;
      const raw = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      const clampedDelta = Math.max(-130, Math.min(130, raw));
      velRef.current = Math.max(-24, Math.min(24, velRef.current + clampedDelta * WHEEL_GAIN));
      kickLoop();
    },
    [kickLoop],
  );

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    e.stopPropagation();
    keyTargetRef.current = null;
    velRef.current = 0;
    touchYRef.current = e.touches[0]?.clientY ?? null;
  }, []);

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      e.stopPropagation();
      const y = e.touches[0]?.clientY;
      if (y === undefined || touchYRef.current === null) return;
      const dy = touchYRef.current - y;
      touchYRef.current = y;
      posRef.current = Math.max(
        -MAX_OVERSHOOT,
        Math.min(maxIndex + MAX_OVERSHOOT, posRef.current + dy * 0.018),
      );
      velRef.current = Math.max(-20, Math.min(20, dy * 0.45));
      paintArc(posRef.current, pointerDeltaRef.current);
      kickLoop();
    },
    [kickLoop, maxIndex, paintArc],
  );

  const handleTouchEnd = useCallback(() => {
    touchYRef.current = null;
    kickLoop();
  }, [kickLoop]);

  return {
    itemElsRef,
    barrelElRef,
    outerRingRef,
    innerPrismRef,
    focusedIndex,
    setHoveredPointerIndex,
    handleWheel,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  };
}
