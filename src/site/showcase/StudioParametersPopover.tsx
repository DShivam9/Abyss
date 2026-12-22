"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, X } from "lucide-react";

import type { ControlConfig } from "@/lib/registry/types";

interface StudioParametersPopoverProps {
  controls: readonly ControlConfig[];
  controlValues: Record<string, number | boolean | string>;
  isOpen: boolean;
  onClose: () => void;
  onControlChange?: (key: string, value: number | boolean | string) => void;
  onResetControls?: () => void;
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/**
 * Odometer rolling readout: each digit rolls smoothly on a clipped 0-9 vertical reel.
 */
function RollingNumber({ value }: { value: string }) {
  return (
    <span className="studio-rolling-num" aria-label={value}>
      {value.split("").map((ch, idx) => {
        if (ch >= "0" && ch <= "9") {
          const d = Number(ch);
          return (
            <span key={`d-${idx}`} className="studio-rolling-col" aria-hidden="true">
              <span
                className="studio-rolling-strip"
                style={{ transform: `translate3d(0, -${d * 10}%, 0)` }}
              >
                {DIGITS.map((digit) => (
                  <span key={digit} className="studio-rolling-digit">
                    {digit}
                  </span>
                ))}
              </span>
            </span>
          );
        }
        return (
          <span key={`c-${idx}`} className="studio-rolling-static" aria-hidden="true">
            {ch}
          </span>
        );
      })}
    </span>
  );
}

interface TactileSliderProps {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit?: string;
  onChange: (next: number) => void;
}

function quantize(raw: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, raw));
  const snapped = Math.round((clamped - min) / step) * step + min;
  const decimals = step < 1 ? Math.min(4, String(step).split(".")[1]?.length ?? 2) : 0;
  return Number(Math.min(max, Math.max(min, snapped)).toFixed(decimals));
}

/**
 * 60fps GPU-composited single-row hardware milled fader:
 * - Outer slot stays 100% stationary & calm (zero box shift, zero glow)
 * - Connected gray fill layer + vertical notch share one silky under-damped spring
 * - Press/hold smoothly lifts gray fill tone and springs vertical notch taller (14px -> 20px)
 * - rAF-batched parent updates so heavy WebGL stages stay silky during scrub
 */
function TactileSlider({ label, min, max, step, value, unit, onChange }: TactileSliderProps) {
  const slotRef = useRef<HTMLDivElement | null>(null);
  const washRef = useRef<HTMLDivElement | null>(null);
  const needleRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const isDraggingRef = useRef(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const targetRatio = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
  const trackWidthRef = useRef(252);
  const pendingValRef = useRef<number | null>(null);
  const lastEmittedRef = useRef(value);
  lastEmittedRef.current = value;

  const springRef = useRef({
    ratio: targetRatio,
    vRatio: 0,
    target: targetRatio,
    needleScaleY: 1,
    vNeedleScaleY: 0,
    targetNeedleScaleY: 1,
    rafId: 0,
    lastTs: 0,
  });

  const applyGpuVisuals = (ratio: number, needleScaleY: number) => {
    const clampedR = Math.max(0, Math.min(1, ratio));
    const w = trackWidthRef.current;

    if (washRef.current) {
      washRef.current.style.transform = `scaleX(${clampedR.toFixed(4)})`;
    }

    // Notch sits flush on right edge of gray fill layer
    if (needleRef.current) {
      const xPx = Math.max(0, Math.min(w - 2, clampedR * w - 1));
      needleRef.current.style.transform = `translate3d(${xPx.toFixed(2)}px, -50%, 0) scaleY(${needleScaleY.toFixed(3)})`;
    }
  };

  const kickSpring = () => {
    const sp = springRef.current;
    if (sp.rafId) return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reducedMotion) {
      if (pendingValRef.current !== null && pendingValRef.current !== lastEmittedRef.current) {
        const nextVal = pendingValRef.current;
        pendingValRef.current = null;
        lastEmittedRef.current = nextVal;
        onChangeRef.current(nextVal);
      }
      sp.ratio = sp.target;
      sp.vRatio = 0;
      sp.needleScaleY = sp.targetNeedleScaleY;
      sp.vNeedleScaleY = 0;
      applyGpuVisuals(sp.ratio, sp.needleScaleY);
      return;
    }

    const tick = (now: number) => {
      const dt = Math.max(0, Math.min((now - sp.lastTs) / 1000, 0.035));
      sp.lastTs = now;

      // Flush at most 1 React state update per frame while scrubbing
      if (pendingValRef.current !== null && pendingValRef.current !== lastEmittedRef.current) {
        const nextVal = pendingValRef.current;
        pendingValRef.current = null;
        lastEmittedRef.current = nextVal;
        onChangeRef.current(nextVal);
      }

      // Silky physical weight on drag; gentle overshoot & settle on click-jump / reset
      const kRatio = isDraggingRef.current ? 220 : 200;
      const dRatio = isDraggingRef.current ? 17 : 14;
      sp.vRatio += ((sp.target - sp.ratio) * kRatio - sp.vRatio * dRatio) * dt;
      sp.ratio += sp.vRatio * dt;

      // Vertical notch hold spring (14px rest -> 20px held)
      sp.vNeedleScaleY +=
        ((sp.targetNeedleScaleY - sp.needleScaleY) * 360 - sp.vNeedleScaleY * 20) * dt;
      sp.needleScaleY += sp.vNeedleScaleY * dt;

      applyGpuVisuals(sp.ratio, sp.needleScaleY);

      const ratioSettled = Math.abs(sp.target - sp.ratio) < 0.0005 && Math.abs(sp.vRatio) < 0.0025;
      const needleSettled =
        Math.abs(sp.targetNeedleScaleY - sp.needleScaleY) < 0.004 &&
        Math.abs(sp.vNeedleScaleY) < 0.02;

      if (!ratioSettled || !needleSettled || pendingValRef.current !== null) {
        sp.rafId = window.requestAnimationFrame(tick);
      } else {
        sp.ratio = sp.target;
        sp.vRatio = 0;
        sp.needleScaleY = sp.targetNeedleScaleY;
        sp.vNeedleScaleY = 0;
        applyGpuVisuals(sp.ratio, sp.needleScaleY);
        sp.rafId = 0;
      }
    };

    sp.lastTs = performance.now();
    sp.rafId = window.requestAnimationFrame(tick);
  };

  useEffect(() => {
    const syncWidth = () => {
      if (slotRef.current && slotRef.current.clientWidth > 0) {
        trackWidthRef.current = slotRef.current.clientWidth;
        const sp = springRef.current;
        applyGpuVisuals(sp.ratio, sp.needleScaleY);
      }
    };
    syncWidth();
    window.addEventListener("resize", syncWidth, { passive: true });
    return () => window.removeEventListener("resize", syncWidth);
  }, []);

  useEffect(() => {
    // Never fight pointer drag with quantized prop round-trips; clear stale pending edits on external reset
    if (isDraggingRef.current) return;
    pendingValRef.current = null;
    springRef.current.target = targetRatio;
    kickSpring();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetRatio]);

  useEffect(() => {
    const sp = springRef.current;
    return () => {
      if (sp.rafId) {
        window.cancelAnimationFrame(sp.rafId);
        sp.rafId = 0;
      }
    };
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const slot = slotRef.current;
    if (!slot) return;

    event.preventDefault();
    isDraggingRef.current = true;
    setIsDragging(true);

    // Cache slot rect ONCE on pointerdown (zero layout thrash during drag)
    const rect = slot.getBoundingClientRect();
    const rectLeft = rect.left;
    const rectWidth = Math.max(1, rect.width);
    trackWidthRef.current = rectWidth;

    springRef.current.targetNeedleScaleY = 1.43;

    const updateFromX = (clientX: number) => {
      const rawRatio = (clientX - rectLeft) / rectWidth;
      const clamped = Math.min(1, Math.max(0, rawRatio));
      springRef.current.target = clamped;
      pendingValRef.current = quantize(min + clamped * (max - min), min, max, step);
      kickSpring();
    };

    updateFromX(event.clientX);

    const onMove = (moveEvent: PointerEvent) => {
      updateFromX(moveEvent.clientX);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      isDraggingRef.current = false;
      setIsDragging(false);

      const sp = springRef.current;
      sp.targetNeedleScaleY = 1;
      // Settle cleanly onto final quantized value on release
      const finalVal = pendingValRef.current ?? lastEmittedRef.current;
      sp.target = max > min ? Math.min(1, Math.max(0, (finalVal - min) / (max - min))) : 0;
      kickSpring();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const mult = event.shiftKey ? 10 : 1;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      onChange(quantize(value + step * mult, min, max, step));
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      onChange(quantize(value - step * mult, min, max, step));
    } else if (event.key === "Home") {
      event.preventDefault();
      onChange(min);
    } else if (event.key === "End") {
      event.preventDefault();
      onChange(max);
    }
  };

  const formatted = `${value.toFixed(step < 1 ? 2 : 0)}${unit || ""}`;

  return (
    <div
      ref={slotRef}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      className={`studio-fader-slot ${isDragging ? "is-dragging" : ""}`}
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
    >
      <div className="studio-fader-dots" aria-hidden="true" />
      <div
        ref={washRef}
        className="studio-fader-wash"
        style={{ transform: `scaleX(${targetRatio})` }}
        aria-hidden="true"
      />
      <div ref={needleRef} className="studio-fader-needle" aria-hidden="true" />
      <div className="studio-fader-content">
        <span className="studio-param-label">{label}</span>
        <span className="studio-param-val">
          <RollingNumber value={formatted} />
        </span>
      </div>
    </div>
  );
}

export function StudioParametersPopover({
  controls,
  controlValues,
  isOpen,
  onClose,
  onControlChange,
  onResetControls,
}: StudioParametersPopoverProps) {
  return (
    <div
      className={`studio-controls-popover ${isOpen ? "is-open" : ""}`}
      role="dialog"
      aria-label="Component tuning"
      aria-hidden={!isOpen}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <div className="studio-popover-head">
        <span className="studio-section-label">Tuning</span>
        <div className="studio-popover-actions">
          <button
            type="button"
            className="studio-popover-icon-btn"
            onClick={() => onResetControls?.()}
            aria-label="Reset tuning"
            title="Reset defaults"
          >
            <RotateCcw size={12} strokeWidth={1.9} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="studio-popover-icon-btn"
            onClick={onClose}
            aria-label="Close tuning"
            title="Close (ESC)"
          >
            <X size={13} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="studio-controls-list">
        {controls.map((ctrl, idx) => {
          const val = controlValues[ctrl.key] ?? ctrl.default;
          const key = `${ctrl.key}-${idx}`;

          if (ctrl.type === "slider") {
            const min = ctrl.min ?? 0;
            const max = ctrl.max ?? 100;
            const step = ctrl.step ?? (max <= 2 ? 0.01 : 1);
            return (
              <TactileSlider
                key={key}
                label={ctrl.label}
                min={min}
                max={max}
                step={step}
                value={Number(val)}
                unit={ctrl.unit}
                onChange={(next) => onControlChange?.(ctrl.key, next)}
              />
            );
          }

          if (ctrl.type === "select" && ctrl.options) {
            return (
              <div key={key} className="studio-control-group">
                <span className="studio-control-name">{ctrl.label}</span>
                <div className="studio-segmented">
                  {ctrl.options.map((opt) => {
                    const optVal = typeof opt === "string" ? opt : opt.value;
                    const optLabel = typeof opt === "string" ? opt : opt.label;
                    const active = String(val) === String(optVal);
                    return (
                      <button
                        key={optVal}
                        type="button"
                        className={`studio-seg-btn ${active ? "is-active" : ""}`}
                        onClick={() => onControlChange?.(ctrl.key, optVal)}
                        title={optLabel}
                      >
                        <span className="studio-seg-label">{optLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          }

          if (ctrl.type === "toggle") {
            const checked = Boolean(val);
            return (
              <div key={key} className="studio-toggle-row">
                <span className="studio-control-name">{ctrl.label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  className={`studio-switch ${checked ? "is-on" : ""}`}
                  onClick={() => onControlChange?.(ctrl.key, !checked)}
                >
                  <span className="studio-switch-thumb" />
                </button>
              </div>
            );
          }

          return null;
        })}
      </div>
    </div>
  );
}
