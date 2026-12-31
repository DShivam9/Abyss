"use client";

import { RefObject, useEffect, useRef } from "react";
import * as THREE from "three";

import {
  CLICK_MAX_DRAG_PX,
  CLOTH_BEND_COMPLIANCE,
  CLOTH_COLS,
  CLOTH_HOVER_COUPLING,
  CLOTH_HOVER_MAX_SPEED,
  CLOTH_HOVER_PRESS_RATIO,
  CLOTH_HOVER_RADIUS_RATIO,
  CLOTH_MAX_PIN_ACCEL,
  CLOTH_MAX_PIN_VELOCITY,
  CLOTH_NORMAL_DRAG,
  CLOTH_NORMAL_DRAG_MAX,
  CLOTH_PIN_RADIUS_CELLS,
  CLOTH_RELATIVE_HOLD_DAMPING,
  CLOTH_ROWS,
  CLOTH_SHEAR_COMPLIANCE,
  CLOTH_SLEEP_OFFSET_EPSILON,
  CLOTH_SLEEP_SPEED_EPSILON,
  CLOTH_STARCH_BEYOND_RATIO,
  CLOTH_STARCH_SATURATION_PX,
  CLOTH_STARCH_STIFFNESS,
  CLOTH_SUBSTEPS,
  CLOTH_UNFOLD_STRENGTH,
  CLOTH_WORLD_DAMPING,
  DEFAULT_CLOTH_SOFTNESS,
  DEFAULT_WEAVE_SHEEN,
  DRAG_FOLLOW_TAU_SECONDS,
  DRAG_INERTIA_FRICTION,
  DRAG_INERTIA_GAIN,
  DRAG_TO_SPREAD_RATIO,
  FOCUS_DOCK_Z,
  FOCUS_FOLIO_ENTER_SECONDS,
  FOCUS_FOLIO_EXIT_SECONDS,
  FOCUS_FOLIO_STAGGER_T,
  FOCUS_HERO_ENTER_SECONDS,
  FOCUS_HERO_EXIT_SECONDS,
  MARQUEE_BG_RGB,
  MARQUEE_CAMERA_FOV_DEG,
  MARQUEE_CAMERA_Z,
  MARQUEE_CARD_FACING_YAW_RAD,
  MARQUEE_PLATE_GAP,
  MARQUEE_PLATE_HEIGHT,
  MARQUEE_ROLL_RAD,
  MARQUEE_TURN_RAD,
  MARQUEE_YAW_RAD,
  MAX_DPR,
  RESIZE_COMMIT_DELAY_MS,
  SCROLL_GLIDE_TAU_SECONDS,
  SCROLL_SETTLE_EPSILON,
  WHEEL_TO_SPREAD_RATIO,
  type SilkSpread,
} from "./config";
import {
  SILK_PLATE_FRAGMENT_SHADER,
  SILK_PLATE_VERTEX_SHADER,
  TITLE_BANNER_FRAGMENT_SHADER,
  TITLE_BANNER_VERTEX_SHADER,
} from "./shaders";

import styles from "./styles.module.css";

// ---------------------------------------------------------------------------
// 1. Zero-GC 25x33 XPBD Cloth Solver (Soft-Saturating Return + Anti-Fold + Brush)
// ---------------------------------------------------------------------------

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function cubicBezier(x1: number, y1: number, x2: number, y2: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  let u = x;
  for (let i = 0; i < 4; i++) {
    const curX = ((ax * u + bx) * u + cx) * u - x;
    const dx = (3 * ax * u + 2 * bx) * u + cx;
    if (Math.abs(dx) < 1e-5) break;
    u = Math.max(0, Math.min(1, u - curX / dx));
  }
  return ((ay * u + by) * u + cy) * u;
}

interface SurfaceBrushInput {
  localX: number;
  localY: number;
  vx: number;
  vy: number;
  speed: number;
  reach: number;
}

class ClothSheet {
  readonly cols: number;
  readonly rows: number;
  readonly count: number;

  width: number;
  height: number;
  centerX = 0;
  centerY = 0;
  centerZ = 0;

  feltVx = 0;
  feltVy = 0;
  feltVz = 0;
  awake = false;
  gustPhase = 0;

  readonly pos: Float32Array;
  readonly prev: Float32Array;
  readonly vel: Float32Array;
  readonly normals: Float32Array;
  readonly homeX: Float32Array;
  readonly homeY: Float32Array;
  readonly invMass: Float32Array;
  readonly gust: Float32Array;
  readonly edgeEnvelope: Float32Array;
  readonly foldOver: Float32Array;

  private constraintA: Uint16Array;
  private constraintB: Uint16Array;
  private constraintRest: Float32Array;
  private constraintSoft: Float32Array;
  private readonly rawA: Uint16Array;
  private readonly rawB: Uint16Array;
  private readonly rawSoft: Float32Array;

  constructor(width: number, height: number, seed = 0, cols = CLOTH_COLS, rows = CLOTH_ROWS) {
    this.cols = cols;
    this.rows = rows;
    this.count = cols * rows;
    this.width = Math.max(width, 1);
    this.height = Math.max(height, 1);

    this.pos = new Float32Array(this.count * 3);
    this.prev = new Float32Array(this.count * 3);
    this.vel = new Float32Array(this.count * 3);
    this.normals = new Float32Array(this.count * 3);
    this.homeX = new Float32Array(this.count);
    this.homeY = new Float32Array(this.count);
    this.invMass = new Float32Array(this.count);
    this.gust = new Float32Array(this.count);
    this.edgeEnvelope = new Float32Array(this.count);
    this.foldOver = new Float32Array(this.count);

    const aList: number[] = [];
    const bList: number[] = [];
    const softList: number[] = [];

    const pushEdge = (x0: number, y0: number, x1: number, y1: number, soft: number) => {
      if (x1 < 0 || x1 >= cols || y1 < 0 || y1 >= rows) return;
      aList.push(y0 * cols + x0);
      bList.push(y1 * cols + x1);
      softList.push(soft);
    };

    for (let iy = 0; iy < rows; iy++) {
      for (let ix = 0; ix < cols; ix++) {
        pushEdge(ix, iy, ix + 1, iy, 0);
        pushEdge(ix, iy, ix, iy + 1, 0);
        pushEdge(ix, iy, ix + 1, iy + 1, CLOTH_SHEAR_COMPLIANCE);
        pushEdge(ix, iy, ix - 1, iy + 1, CLOTH_SHEAR_COMPLIANCE);
        pushEdge(ix, iy, ix + 2, iy, CLOTH_BEND_COMPLIANCE);
        pushEdge(ix, iy, ix, iy + 2, CLOTH_BEND_COMPLIANCE);
      }
    }

    this.rawA = Uint16Array.from(aList);
    this.rawB = Uint16Array.from(bList);
    this.rawSoft = Float32Array.from(softList);
    this.constraintA = new Uint16Array(aList.length);
    this.constraintB = new Uint16Array(bList.length);
    this.constraintRest = new Float32Array(aList.length);
    this.constraintSoft = new Float32Array(aList.length);

    const halfW = this.width * 0.5;
    const halfH = this.height * 0.5;
    for (let iy = 0; iy < rows; iy++) {
      const ny = iy / (rows - 1);
      const localY = halfH - ny * this.height;
      const envYInner = smoothstep(0.03, 0.1, ny) * smoothstep(0.03, 0.1, 1 - ny);
      for (let ix = 0; ix < cols; ix++) {
        const nx = ix / (cols - 1);
        const idx = iy * cols + ix;
        this.homeX[idx] = nx * this.width - halfW;
        this.homeY[idx] = localY;
        this.gust[idx] =
          0.72 + 0.36 * Math.sin(nx * 4.4 + ny * 3.1 + seed * 1.7) * Math.cos(ny * 3.8 - nx * 2.1);
        const envX = smoothstep(0.03, 0.1, nx) * smoothstep(0.03, 0.1, 1 - nx);
        this.edgeEnvelope[idx] = envX * envYInner;
      }
    }

    this.setPin(0, 0);
    this.placeFlat(0, 0, 0);
  }

  /** Pin sheet at local point and sort constraints radially outward for stiff convergence. */
  setPin(localX: number, localY: number) {
    const cellW = this.width / (this.cols - 1);
    const cellH = this.height / (this.rows - 1);
    const distGrid = new Float32Array(this.count);

    for (let i = 0; i < this.count; i++) {
      const d = Math.hypot(
        (this.homeX[i] - localX) / Math.max(cellW, 1),
        (this.homeY[i] - localY) / Math.max(cellH, 1),
      );
      distGrid[i] = d;
      const nextInv = d <= CLOTH_PIN_RADIUS_CELLS ? 0 : 1;
      if (nextInv === 0) {
        this.vel[i * 3] = 0;
        this.vel[i * 3 + 1] = 0;
        this.vel[i * 3 + 2] = 0;
      }
      this.invMass[i] = nextInv;
    }

    const order = Array.from({ length: this.rawA.length }, (_, idx) => idx).sort(
      (i, j) =>
        Math.min(distGrid[this.rawA[i]], distGrid[this.rawB[i]]) -
        Math.min(distGrid[this.rawA[j]], distGrid[this.rawB[j]]),
    );

    for (let i = 0; i < order.length; i++) {
      const srcIdx = order[i];
      const a = this.rawA[srcIdx];
      const b = this.rawB[srcIdx];
      this.constraintA[i] = a;
      this.constraintB[i] = b;
      this.constraintSoft[i] = this.rawSoft[srcIdx];
      this.constraintRest[i] = Math.hypot(
        this.homeX[b] - this.homeX[a],
        this.homeY[b] - this.homeY[a],
      );
    }
  }

  placeFlat(cx: number, cy: number, cz: number) {
    this.centerX = cx;
    this.centerY = cy;
    this.centerZ = cz;
    this.feltVx = 0;
    this.feltVy = 0;
    this.feltVz = 0;
    this.awake = false;

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      this.pos[o] = cx + this.homeX[i];
      this.pos[o + 1] = cy + this.homeY[i];
      this.pos[o + 2] = cz;
      this.prev[o] = this.pos[o];
      this.prev[o + 1] = this.pos[o + 1];
      this.prev[o + 2] = this.pos[o + 2];
      this.vel[o] = 0;
      this.vel[o + 1] = 0;
      this.vel[o + 2] = 0;
      this.normals[o] = 0;
      this.normals[o + 1] = 0;
      this.normals[o + 2] = 1;
    }
  }

  wake() {
    this.awake = true;
  }

  /** Detect inverted local quads so unfold force prevents self-overlapping creases. */
  private computeFoldOver() {
    const cols = this.cols;
    const rows = this.rows;
    const pos = this.pos;
    const foldOver = this.foldOver;

    for (let iy = 0; iy < rows; iy++) {
      for (let ix = 0; ix < cols; ix++) {
        const idx = iy * cols + ix;
        const o = idx * 3;
        let maxFold = 0;

        for (let q = 0; q < 4; q++) {
          const di = q & 1 ? -1 : 1;
          const dj = q & 2 ? -1 : 1;
          const ni = ix + di;
          const nj = iy + dj;
          if (ni < 0 || ni >= cols || nj < 0 || nj >= rows) continue;

          const oA = (iy * cols + ni) * 3;
          const oB = (nj * cols + ix) * 3;

          const ax = pos[oA] - pos[o];
          const ay = pos[oA + 1] - pos[o + 1];
          const az = pos[oA + 2] - pos[o + 2];

          const bx = pos[oB] - pos[o];
          const by = pos[oB + 1] - pos[o + 1];
          const bz = pos[oB + 2] - pos[o + 2];

          const cx = ay * bz - az * by;
          const cy = az * bx - ax * bz;
          const cz = (ax * by - ay * bx) * di * dj;
          const len = Math.sqrt(cx * cx + cy * cy + cz * cz);
          if (len > 1e-5) {
            const inverted = cz / len;
            if (inverted > maxFold) maxFold = inverted;
          }
        }

        foldOver[idx] = maxFold;
      }
    }
  }

  step(
    dt: number,
    targetX: number,
    targetY: number,
    targetZ: number,
    airDragScale: number,
    softnessScale: number,
    brush: SurfaceBrushInput | null = null,
    subSteps: number = CLOTH_SUBSTEPS,
    enableFoldOver = true,
  ): boolean {
    const moveDist =
      Math.abs(targetX - this.centerX) +
      Math.abs(targetY - this.centerY) +
      Math.abs(targetZ - this.centerZ);

    if (!this.awake && moveDist < 0.02 && !brush) {
      return false;
    }

    this.awake = true;
    const clampedDt = Math.min(Math.max(dt, 1 / 240), 1 / 30);

    let desiredVx = (targetX - this.centerX) / clampedDt;
    let desiredVy = (targetY - this.centerY) / clampedDt;
    let desiredVz = (targetZ - this.centerZ) / clampedDt;

    const speed = Math.sqrt(desiredVx * desiredVx + desiredVy * desiredVy + desiredVz * desiredVz);
    if (speed > CLOTH_MAX_PIN_VELOCITY) {
      const scale = CLOTH_MAX_PIN_VELOCITY / speed;
      desiredVx *= scale;
      desiredVy *= scale;
      desiredVz *= scale;
    }

    const ax = desiredVx - this.feltVx;
    const ay = desiredVy - this.feltVy;
    const az = desiredVz - this.feltVz;
    const accelMag = Math.sqrt(ax * ax + ay * ay + az * az);
    const maxAccelStep = CLOTH_MAX_PIN_ACCEL * clampedDt;
    if (accelMag > maxAccelStep && accelMag > 0) {
      const scale = maxAccelStep / accelMag;
      desiredVx = this.feltVx + ax * scale;
      desiredVy = this.feltVy + ay * scale;
      desiredVz = this.feltVz + az * scale;
    }

    this.feltVx = desiredVx;
    this.feltVy = desiredVy;
    this.feltVz = desiredVz;

    const carryX = targetX - this.centerX - desiredVx * clampedDt;
    const carryY = targetY - this.centerY - desiredVy * clampedDt;
    const carryZ = targetZ - this.centerZ - desiredVz * clampedDt;
    if (carryX !== 0 || carryY !== 0 || carryZ !== 0) {
      for (let i = 0; i < this.count; i++) {
        const o = i * 3;
        this.pos[o] += carryX;
        this.pos[o + 1] += carryY;
        this.pos[o + 2] += carryZ;
      }
    }

    const startX = this.centerX + carryX;
    const startY = this.centerY + carryY;
    const startZ = this.centerZ + carryZ;

    this.centerX = targetX;
    this.centerY = targetY;
    this.centerZ = targetZ;

    const pinVx = (targetX - startX) / clampedDt;
    const pinVy = (targetY - startY) / clampedDt;
    const pinVz = (targetZ - startZ) / clampedDt;

    if (enableFoldOver) {
      this.computeFoldOver();
    }
    this.gustPhase += clampedDt * 5.2;

    const subDt = clampedDt / subSteps;
    const invSubDtSq = 1 / (subDt * subDt);
    const pinSpeed = Math.sqrt(pinVx * pinVx + pinVy * pinVy + pinVz * pinVz);
    const baseStarch = CLOTH_STARCH_STIFFNESS * (1.32 - Math.min(softnessScale, 1.15) * 0.52);
    // Smooth speed-scaled aerodynamic drag: gentle ripple on slow scroll, expressive wave on fast flick without folding
    const dragCoeff =
      CLOTH_NORMAL_DRAG * Math.max(airDragScale, 0) * (1 + Math.min(pinSpeed, 2400) / 2200);
    const softMult = 0.25 + softnessScale * 1.15;
    const edgeCount = this.constraintA.length;
    const eddyMag = Math.min(pinSpeed, 2400) * 0.11 * Math.max(airDragScale, 0);

    for (let s = 0; s < subSteps; s++) {
      const frac = (s + 1) / subSteps;
      const curX = startX + (targetX - startX) * frac;
      const curY = startY + (targetY - startY) * frac;
      const curZ = startZ + (targetZ - startZ) * frac;

      for (let i = 0; i < this.count; i++) {
        const o = i * 3;
        if (this.invMass[i] === 0) {
          this.pos[o] = curX + this.homeX[i];
          this.pos[o + 1] = curY + this.homeY[i];
          this.pos[o + 2] = curZ;
          this.prev[o] = this.pos[o];
          this.prev[o + 1] = this.pos[o + 1];
          this.prev[o + 2] = this.pos[o + 2];
          continue;
        }

        const px = this.pos[o];
        const py = this.pos[o + 1];
        const pz = this.pos[o + 2];
        this.prev[o] = px;
        this.prev[o + 1] = py;
        this.prev[o + 2] = pz;

        let vx = this.vel[o];
        let vy = this.vel[o + 1];
        let vz = this.vel[o + 2];

        const homeWorldX = curX + this.homeX[i];
        const homeWorldY = curY + this.homeY[i];
        const homeWorldZ = curZ;

        const farX = px - homeWorldX;
        const farY = py - homeWorldY;
        const farZ = pz - homeWorldZ;
        const off = Math.sqrt(farX * farX + farY * farY + farZ * farZ);

        const pull =
          baseStarch *
          (off > CLOTH_STARCH_SATURATION_PX
            ? (CLOTH_STARCH_SATURATION_PX +
                (off - CLOTH_STARCH_SATURATION_PX) * CLOTH_STARCH_BEYOND_RATIO) /
              off
            : 1);

        const nx = this.normals[o];
        const ny = this.normals[o + 1];
        const nz = this.normals[o + 2];
        const localEddy = eddyMag * (this.gust[i] - 0.72) * Math.sin(this.gustPhase + i * 0.05);
        const relVz = vz - localEddy;
        const into = vx * nx + vy * ny + relVz * nz;
        const clampedDrag = Math.max(
          -CLOTH_NORMAL_DRAG_MAX,
          Math.min(CLOTH_NORMAL_DRAG_MAX, dragCoeff * into),
        );

        vx +=
          (-pull * farX -
            CLOTH_RELATIVE_HOLD_DAMPING * (vx - pinVx) -
            clampedDrag * nx -
            CLOTH_WORLD_DAMPING * vx) *
          subDt;
        vy +=
          (-pull * farY -
            CLOTH_RELATIVE_HOLD_DAMPING * (vy - pinVy) -
            clampedDrag * ny -
            CLOTH_WORLD_DAMPING * vy) *
          subDt;
        vz +=
          (-pull * farZ -
            CLOTH_RELATIVE_HOLD_DAMPING * (vz - pinVz) -
            clampedDrag * nz -
            CLOTH_WORLD_DAMPING * vz) *
          subDt;

        if (enableFoldOver) {
          const folded = this.foldOver[i];
          if (folded > 0.01) {
            const side = farZ < -0.25 ? -1 : 1;
            vz +=
              pull *
              CLOTH_UNFOLD_STRENGTH *
              Math.sqrt(farX * farX + farY * farY) *
              folded *
              side *
              subDt;
          }
        }

        if (brush) {
          const bx = this.homeX[i] - brush.localX;
          const by = this.homeY[i] - brush.localY;
          const r2 = (bx * bx + by * by) / (brush.reach * brush.reach);
          if (r2 < 5.0) {
            const under = Math.exp(-r2) * this.edgeEnvelope[i];
            if (under > 0.01) {
              const gain = Math.min(CLOTH_HOVER_COUPLING * under * subDt, 0.45);
              vx += (brush.vx - (vx - pinVx)) * gain;
              vy += (brush.vy - (vy - pinVy)) * gain;
              vz += (-CLOTH_HOVER_PRESS_RATIO * brush.speed - (vz - pinVz)) * gain;
            }
          }
        }

        this.pos[o] = px + vx * subDt;
        this.pos[o + 1] = py + vy * subDt;
        this.pos[o + 2] = pz + vz * subDt;
      }

      for (let e = 0; e < edgeCount; e++) {
        const idxA = this.constraintA[e];
        const idxB = this.constraintB[e];
        const wA = this.invMass[idxA];
        const wB = this.invMass[idxB];
        const wSum = wA + wB;
        if (wSum === 0) continue;

        const oA = idxA * 3;
        const oB = idxB * 3;
        const dx = this.pos[oB] - this.pos[oA];
        const dy = this.pos[oB + 1] - this.pos[oA + 1];
        const dz = this.pos[oB + 2] - this.pos[oA + 2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < 1e-5) continue;

        const rest = this.constraintRest[e];
        const alpha = this.constraintSoft[e] * softMult * invSubDtSq;
        const corr = (dist - rest) / (dist * (wSum + alpha));

        const cx = dx * corr;
        const cy = dy * corr;
        const cz = dz * corr;

        if (wA > 0) {
          this.pos[oA] += cx * wA;
          this.pos[oA + 1] += cy * wA;
          this.pos[oA + 2] += cz * wA;
        }
        if (wB > 0) {
          this.pos[oB] -= cx * wB;
          this.pos[oB + 1] -= cy * wB;
          this.pos[oB + 2] -= cz * wB;
        }
      }

      const invSubDt = 1 / subDt;
      for (let i = 0; i < this.count; i++) {
        if (this.invMass[i] === 0) continue;
        const o = i * 3;
        this.vel[o] = (this.pos[o] - this.prev[o]) * invSubDt;
        this.vel[o + 1] = (this.pos[o + 1] - this.prev[o + 1]) * invSubDt;
        this.vel[o + 2] = (this.pos[o + 2] - this.prev[o + 2]) * invSubDt;
      }
    }

    this.computeNormals();

    let maxSpeed = 0;
    let maxOffset = 0;
    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const vMag = Math.abs(this.vel[o]) + Math.abs(this.vel[o + 1]) + Math.abs(this.vel[o + 2]);
      if (vMag > maxSpeed) maxSpeed = vMag;

      const dMag =
        Math.abs(this.pos[o] - (targetX + this.homeX[i])) +
        Math.abs(this.pos[o + 1] - (targetY + this.homeY[i])) +
        Math.abs(this.pos[o + 2] - targetZ);
      if (dMag > maxOffset) maxOffset = dMag;
    }

    if (
      moveDist < 0.05 &&
      maxSpeed < CLOTH_SLEEP_SPEED_EPSILON &&
      maxOffset < CLOTH_SLEEP_OFFSET_EPSILON
    ) {
      this.placeFlat(targetX, targetY, targetZ);
      return false;
    }

    return true;
  }

  computeNormals() {
    const cols = this.cols;
    const rows = this.rows;
    const pos = this.pos;
    const normals = this.normals;

    for (let iy = 0; iy < rows; iy++) {
      const yUp = iy > 0 ? iy - 1 : iy;
      const yDown = iy < rows - 1 ? iy + 1 : iy;

      for (let ix = 0; ix < cols; ix++) {
        const xLeft = ix > 0 ? ix - 1 : ix;
        const xRight = ix < cols - 1 ? ix + 1 : ix;

        const oL = (iy * cols + xLeft) * 3;
        const oR = (iy * cols + xRight) * 3;
        const oU = (yUp * cols + ix) * 3;
        const oD = (yDown * cols + ix) * 3;

        const tx = pos[oR] - pos[oL];
        const ty = pos[oR + 1] - pos[oL + 1];
        const tz = pos[oR + 2] - pos[oL + 2];

        const bx = pos[oU] - pos[oD];
        const by = pos[oU + 1] - pos[oD + 1];
        const bz = pos[oU + 2] - pos[oD + 2];

        const nx = ty * bz - tz * by;
        const ny = tz * bx - tx * bz;
        const nz = tx * by - ty * bx;

        const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
        const o = (iy * cols + ix) * 3;
        if (len > 1e-5) {
          normals[o] = nx / len;
          normals[o + 1] = ny / len;
          normals[o + 2] = nz / len;
        } else {
          normals[o] = 0;
          normals[o + 1] = 0;
          normals[o + 2] = 1;
        }
      }
    }
  }

  syncToGeometry(geometry: THREE.BufferGeometry) {
    const posAttr = geometry.getAttribute("position") as THREE.BufferAttribute;
    const normAttr = geometry.getAttribute("normal") as THREE.BufferAttribute;
    (posAttr.array as Float32Array).set(this.pos);
    (normAttr.array as Float32Array).set(this.normals);
    posAttr.needsUpdate = true;
    normAttr.needsUpdate = true;

    if (!geometry.boundingSphere) {
      geometry.boundingSphere = new THREE.Sphere();
    }
    geometry.boundingSphere.center.set(this.centerX, this.centerY, this.centerZ);
    geometry.boundingSphere.radius = Math.hypot(this.width, this.height) * 0.75;
  }
}

// ---------------------------------------------------------------------------
// 2. Helpers
// ---------------------------------------------------------------------------

function wrapSigned(value: number, count: number): number {
  const half = count * 0.5;
  let wrapped = ((value % count) + count) % count;
  if (wrapped > half) wrapped -= count;
  return wrapped;
}

function computeCoverUv(
  imageWidth: number,
  imageHeight: number,
  planeWidth: number,
  planeHeight: number,
  outScale: THREE.Vector2,
  outOffset: THREE.Vector2,
) {
  if (imageWidth <= 0 || imageHeight <= 0 || planeWidth <= 0 || planeHeight <= 0) {
    outScale.set(1, 1);
    outOffset.set(0, 0);
    return;
  }

  const imageAspect = imageWidth / imageHeight;
  const planeAspect = planeWidth / planeHeight;

  if (imageAspect > planeAspect) {
    const scaleX = planeAspect / imageAspect;
    outScale.set(scaleX, 1);
    outOffset.set((1 - scaleX) * 0.5, 0);
  } else {
    const scaleY = imageAspect / planeAspect;
    outScale.set(1, scaleY);
    outOffset.set(0, (1 - scaleY) * 0.5);
  }
}

// ---------------------------------------------------------------------------
// 3. Main Tilted 3D Circular Cloth Orbit Hook
// ---------------------------------------------------------------------------

interface MarqueePlateRecord {
  index: number;
  slotGroup: THREE.Group;
  plateMesh: THREE.Mesh;
  plateGeometry: THREE.PlaneGeometry;
  plateMaterial: THREE.ShaderMaterial;
  texture: THREE.Texture;
  cloth: ClothSheet;
  width: number;
  height: number;
  prevSlotX: number;
  prevWorldX: number;
  prevWorldY: number;
  prevWorldZ: number;
  wasHovered: boolean;
  prevUvX: number;
  prevUvY: number;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  focusY = 0.5,
) {
  ctx.fillStyle = "#e6e0d5";
  ctx.fillRect(dx, dy, dw, dh);
  if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) return;

  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const srcAspect = iw / ih;
  const dstAspect = dw / dh;

  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;
  if (srcAspect > dstAspect) {
    sw = ih * dstAspect;
    sx = (iw - sw) * 0.5;
  } else {
    sh = iw / dstAspect;
    sy = (ih - sh) * focusY;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(/\s+/);
  let line = "";
  let y = startY;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

interface FolioFontStack {
  display: string;
  body: string;
  mono: string;
}

function resolveFolioFonts(el: HTMLElement): FolioFontStack {
  const cs = getComputedStyle(el);
  const displayVar = cs.getPropertyValue("--font-newblack").trim();
  const bodyVar = cs.getPropertyValue("--font-soehne").trim();
  const monoVar = cs.getPropertyValue("--font-jetbrains-mono").trim();
  return {
    display: displayVar ? `${displayVar}, sans-serif` : '"New Black", sans-serif',
    body: bodyVar ? `${bodyVar}, sans-serif` : '"Soehne", sans-serif',
    mono: monoVar ? `${monoVar}, monospace` : '"JetBrains Mono", monospace',
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return `rgba(22, 20, 18, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function hexLuminance(hex: string): number {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function hexSaturation(hex: string): number {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return 0;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

function resolveFolioPalette(
  spread: SilkSpread,
  spreadIndex: number,
): {
  ground: string;
  ink: string;
  accent: string;
} {
  const swatches =
    spread.palette && spread.palette.length > 0
      ? spread.palette
      : ["#111110", "#EBE5DC", "#8E877E", "#F5F1E9"];

  // Pick the single most vibrant signature color from the artwork's palette
  // (for the 3 repeated artworks on indices 9..11, use their secondary vibrant/ivory tone so every card stays distinct)
  let ground = swatches[1] ?? swatches[0] ?? "#111110";
  if (spreadIndex === 0) {
    ground = "#121210";
  } else if (spreadIndex === 9) {
    ground = swatches[1] ?? "#EBE5DC";
  } else if (spreadIndex === 10) {
    ground = swatches[2] ?? "#FA2828";
  } else if (spreadIndex === 11) {
    ground = swatches[1] ?? "#E1FA28";
  } else if (spreadIndex === 6) {
    ground = swatches[2] ?? "#7738C5";
  } else if (spreadIndex === 8) {
    ground = swatches[0] ?? "#02149A";
  } else {
    let bestScore = -1;
    for (let i = 0; i < swatches.length; i++) {
      const sat = hexSaturation(swatches[i]);
      const lum = hexLuminance(swatches[i]);
      const score = sat * (0.4 + 0.6 * Math.sin(Math.min(1, lum) * Math.PI));
      if (score > bestScore) {
        bestScore = score;
        ground = swatches[i];
      }
    }
  }

  // Pick crisp high-contrast ink automatically based on ground luminance
  const groundLum = hexLuminance(ground);
  const ink = groundLum > 0.22 ? "#0C0B0A" : "#F6F1E8";
  const accent = groundLum > 0.22 ? "rgba(12, 11, 10, 0.72)" : "rgba(246, 241, 232, 0.78)";
  return { ground, ink, accent };
}

function traceMinimalImageFrame(
  ctx: CanvasRenderingContext2D,
  shapeId: number,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  // Minimal, architectural inner image frame — subtle corner treatment so the outer card cutout leads
  const subtle = shapeId % 3;
  ctx.beginPath();
  if (subtle === 0) {
    // Crisp architectural 8px micro-radius frame
    const r = 8;
    ctx.roundRect(x, y, w, h, r);
  } else if (subtle === 1) {
    // Subtle asymmetric corner pair (34px top-left & bottom-right, 4px opposite)
    ctx.roundRect(x, y, w, h, [34, 4, 34, 4]);
  } else {
    // Refined 22px soft gallery frame
    ctx.roundRect(x, y, w, h, 22);
  }
}

function drawOpticalGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string) {
  ctx.save();
  ctx.strokeStyle = hexToRgba(color, 0.72);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function renderFolioCanvas(
  canvas: HTMLCanvasElement,
  spread: SilkSpread,
  img: HTMLImageElement | undefined,
  fonts: FolioFontStack,
  spreadIndex: number,
): { contentHeight: number; ground: string; accent: string; shapeId: number } {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  const shapeId = spread.cardCut ?? spreadIndex % 12;
  const { ground, ink, accent } = resolveFolioPalette(spread, spreadIndex);
  if (!ctx) return { contentHeight: h, ground, accent, shapeId };

  const swatches =
    spread.palette && spread.palette.length > 0
      ? spread.palette
      : [ground, ink, "#8E877E", "#F5F1E9"];

  // Pure single vibrant signature color directly from the artwork (zero gradients, zero colored borders)
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w, h);

  // Subtle tactile matte print grain
  const isLightGround = hexLuminance(ground) > 0.22;
  ctx.fillStyle = isLightGround ? "rgba(12, 11, 10, 0.028)" : "rgba(255, 255, 255, 0.032)";
  for (let g = 0; g < 1600; g++) {
    const gx = (g * 397) % w;
    const gy = (g * 743) % h;
    ctx.fillRect(gx, gy, 2, 2);
  }

  const padX = 96;
  const contentW = w - padX * 2;
  const topInset = 104;

  // Bare two-digit editorial index (01..12) + minimal concentric optical glyph
  const indexNum = String(spreadIndex + 1).padStart(2, "0");
  ctx.fillStyle = accent;
  ctx.font = `500 22px ${fonts.mono}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(indexNum, padX, topInset);
  drawOpticalGlyph(ctx, w - padX - 12, topInset - 7, ink);

  let y = topInset + 106;

  // Monumental display title in New Black
  ctx.fillStyle = ink;
  ctx.font = `500 100px ${fonts.display}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(spread.title, padX, y);
  y += 66;

  // Curatorial lead in Sohne
  ctx.fillStyle = hexToRgba(ink, 0.86);
  ctx.font = `400 33px ${fonts.body}`;
  y = drawWrappedText(ctx, spread.caption, padX, y, contentW * 0.94, 49);
  y += 46;

  // Clean borderless architectural detail image frame
  const macroH = Math.round(contentW * 0.72);
  ctx.save();
  traceMinimalImageFrame(ctx, shapeId, padX, y, contentW, macroH);
  ctx.clip();
  drawCoverImage(ctx, img, padX, y, contentW, macroH, 0.38);
  ctx.restore();

  y += macroH + 72;

  // Study paragraph in Sohne
  ctx.fillStyle = hexToRgba(ink, 0.8);
  ctx.font = `400 30px ${fonts.body}`;
  if (spread.study) {
    y = drawWrappedText(ctx, spread.study, padX, y, contentW * 0.94, 48);
    y += 38;
  }

  // First note in Sohne
  if (spread.notes?.[0]) {
    y = drawWrappedText(ctx, spread.notes[0], padX, y, contentW * 0.94, 48);
    y += 64;
  }

  // Proportional hex pigment registration bar
  if (swatches.length > 0 && y + 250 < h) {
    ctx.fillStyle = accent;
    ctx.font = `500 18px ${fonts.mono}`;
    ctx.fillText("PALETTE", padX, y);
    y += 26;

    const count = Math.min(swatches.length, 4);
    const weights = [0.34, 0.28, 0.22, 0.16];
    const barH = 108;
    let curX = padX;

    for (let s = 0; s < count; s++) {
      const hex = swatches[s].toUpperCase();
      const segW = s === count - 1 ? padX + contentW - curX : Math.round(contentW * weights[s]);
      ctx.fillStyle = hex;
      ctx.fillRect(curX, y, segW, barH);

      ctx.strokeStyle = hexToRgba(accent, 0.55);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(curX + 0.5, y + barH);
      ctx.lineTo(curX + 0.5, y + barH + 14);
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.font = `500 20px ${fonts.mono}`;
      ctx.fillText(hex, curX + 2, y + barH + 40);

      curX += segW;
    }

    ctx.strokeStyle = hexToRgba(ink, 0.26);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(padX + 0.75, y + 0.75, contentW - 1.5, barH - 1.5);

    y += barH + 96;
  }

  // Closing note in Sohne
  if (spread.notes?.[1] && y + 140 < h) {
    ctx.fillStyle = hexToRgba(ink, 0.8);
    ctx.font = `400 30px ${fonts.body}`;
    y = drawWrappedText(ctx, spread.notes[1], padX, y, contentW * 0.94, 48);
    y += 88;
  }

  const finalH = Math.min(h, Math.max(y + 110, Math.round(w / 0.875) + 320));
  return { contentHeight: finalH, ground, accent: ink, shapeId };
}

function renderTitleCardCanvas(
  canvas: HTMLCanvasElement,
  word: string,
  charPhases: Float32Array,
  displayFont: string,
  anchorSide: 0 | 1,
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Matte obsidian silk card ground
  ctx.fillStyle = "#141311";
  ctx.fillRect(0, 0, w, h);

  // Subtle woven silk micro-grain
  ctx.fillStyle = "rgba(255, 255, 255, 0.028)";
  for (let g = 0; g < 420; g++) {
    const gx = (g * 271) % w;
    const gy = (g * 521) % h;
    ctx.fillRect(gx, gy, 2, 2);
  }

  const fontSize = Math.round(h * 0.56);
  ctx.font = `400 ${fontSize}px ${displayFont}`;
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#F4EFE6";

  const chars = word.split("");
  const trackAdjust = -fontSize * 0.032;
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW =
    widths.reduce((acc, cw) => acc + cw, 0) + Math.max(0, chars.length - 1) * trackAdjust;
  const eyeletClearance = h * 0.52;
  const usableStart = anchorSide === 0 ? eyeletClearance : 0;
  const usableW = w - eyeletClearance;
  let curX = usableStart + (usableW - totalW) * 0.5;
  const centerY = h * 0.52;
  const maskH = Math.round(fontSize * 1.12);
  const maskTop = Math.round(centerY - maskH * 0.5);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cw = widths[i];
    const p = charPhases[i] ?? 0;
    const frac = p - Math.trunc(p);
    const offsetY = -frac * maskH;

    ctx.save();
    ctx.beginPath();
    ctx.rect(curX - 6, maskTop, cw + 12, maskH);
    ctx.clip();
    ctx.fillText(ch, curX, centerY + offsetY - maskH);
    ctx.fillText(ch, curX, centerY + offsetY);
    ctx.fillText(ch, curX, centerY + offsetY + maskH);
    ctx.restore();

    curX += cw + trackAdjust;
  }
}

interface TitleCardRecord {
  word: string;
  anchorSide: 0 | 1;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  geometry: THREE.PlaneGeometry;
  material: THREE.ShaderMaterial;
  mesh: THREE.Mesh;
  group: THREE.Group;
  cloth: ClothSheet;
  width: number;
  height: number;
  homePos: THREE.Vector3;
  entryOffsetX: number;
  prevWorldX: number;
  prevWorldY: number;
  prevWorldZ: number;
  charPhases: Float32Array;
}

export interface UseSilkCarouselParams {
  rootRef: RefObject<HTMLDivElement | null>;
  onFocusChange?: (index: number | null) => void;
  spreads: SilkSpread[];
  scrollSpeed: number;
  clothWave: number;
  bannerWind: number;
  imageGap: number;
  dpr?: number;
}

export function useSilkCarousel({
  rootRef,
  onFocusChange,
  spreads,
  scrollSpeed,
  clothWave,
  bannerWind,
  imageGap,
  dpr,
}: UseSilkCarouselParams) {
  const livePropsRef = useRef({
    spreads,
    scrollSpeed,
    clothWave,
    bannerWind,
    imageGap,
    dpr,
    onFocusChange,
  });
  livePropsRef.current = {
    spreads,
    scrollSpeed,
    clothWave,
    bannerWind,
    imageGap,
    dpr,
    onFocusChange,
  };

  const wakeLoopRef = useRef<() => void>(() => {});
  const spreadKey = spreads.map((item) => `${item.id}:${item.src}`).join("|");

  // Wake dormant render loop when visual or physics tuning props change
  useEffect(() => {
    wakeLoopRef.current();
  }, [scrollSpeed, clothWave, bannerWind, imageGap, dpr]);

  // Mount Three.js Tilted 3D Circular Cloth Orbit with 25x33 XPBD physics
  useEffect(() => {
    const root = rootRef.current;
    if (typeof window === "undefined" || !root) return;

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    canvas.setAttribute("aria-hidden", "true");
    root.appendChild(canvas);

    const getContainerSize = () => ({
      width: Math.max(root.clientWidth, 1),
      height: Math.max(root.clientHeight, 1),
    });

    const getResolvedDpr = () =>
      Math.min(livePropsRef.current.dpr ?? window.devicePixelRatio ?? 1, MAX_DPR);

    let { width: viewportWidth, height: viewportHeight } = getContainerSize();

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(viewportWidth, viewportHeight, false);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    renderer.setPixelRatio(getResolvedDpr());
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      MARQUEE_CAMERA_FOV_DEG,
      viewportWidth / viewportHeight,
      20,
      4000,
    );

    const syncCamera = () => {
      const aspect = viewportWidth / viewportHeight;
      camera.aspect = aspect;
      const narrowPull = aspect < 1.15 ? (1.15 - aspect) * 580 : 0;
      camera.position.set(0, 0, MARQUEE_CAMERA_Z + narrowPull);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    };
    syncCamera();

    const marqueeGroup = new THREE.Group();
    scene.add(marqueeGroup);

    const cosYaw = Math.cos(MARQUEE_YAW_RAD);
    const sinYaw = Math.sin(MARQUEE_YAW_RAD);
    const cosRoll = Math.cos(MARQUEE_ROLL_RAD);
    const sinRoll = Math.sin(MARQUEE_ROLL_RAD);

    const toRoom = (trackX: number): [number, number, number] => {
      const ax = trackX * cosYaw;
      const az = -trackX * sinYaw;
      return [ax * cosRoll, ax * sinRoll, az];
    };

    const atmosphereColor = new THREE.Color(
      MARQUEE_BG_RGB[0],
      MARQUEE_BG_RGB[1],
      MARQUEE_BG_RGB[2],
    );
    const textureLoader = new THREE.TextureLoader();
    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const prevRay = new THREE.Ray();
    const planeNormal = new THREE.Vector3();
    const sheetPlane = new THREE.Plane();
    const worldHitCur = new THREE.Vector3();
    const worldHitPrev = new THREE.Vector3();
    const localHitCur = new THREE.Vector3();
    const localHitPrev = new THREE.Vector3();
    const localHitPoint = new THREE.Vector3();
    const worldDeltaVec = new THREE.Vector3();
    const invSlotQuat = new THREE.Quaternion();
    const focusWorldPos = new THREE.Vector3(-228, 0, FOCUS_DOCK_Z);
    const folioWorldPos = new THREE.Vector3(218, 0, FOCUS_DOCK_Z);
    const focusTargetQuat = new THREE.Quaternion();
    const focusTiltEuler = new THREE.Euler(0, 0, 0, "YXZ");
    const focusTiltedQuat = new THREE.Quaternion();
    const folioTurnEuler = new THREE.Euler(0, 0, 0, "YXZ");
    const folioWorldDelta = new THREE.Vector3();
    const folioInvQuat = new THREE.Quaternion();

    const FOLIO_PLANE_WIDTH = 420;
    const FOLIO_PLANE_HEIGHT = MARQUEE_PLATE_HEIGHT;
    const FOLIO_CANVAS_W = 1024;
    const FOLIO_CANVAS_H = 2600;
    const FOLIO_VISIBLE_WINDOW_H = FOLIO_CANVAS_W * (FOLIO_PLANE_HEIGHT / FOLIO_PLANE_WIDTH);

    const folioCanvas = document.createElement("canvas");
    folioCanvas.width = FOLIO_CANVAS_W;
    folioCanvas.height = FOLIO_CANVAS_H;

    const folioTexture = new THREE.CanvasTexture(folioCanvas);
    folioTexture.generateMipmaps = true;
    folioTexture.minFilter = THREE.LinearMipmapLinearFilter;
    folioTexture.magFilter = THREE.LinearFilter;
    folioTexture.anisotropy = maxAnisotropy;

    const folioUvScale = new THREE.Vector2(1, FOLIO_VISIBLE_WINDOW_H / FOLIO_CANVAS_H);
    const folioUvOffset = new THREE.Vector2(0, 1 - FOLIO_VISIBLE_WINDOW_H / FOLIO_CANVAS_H);
    let folioMaxScrollCanvasPx = FOLIO_CANVAS_H - FOLIO_VISIBLE_WINDOW_H;

    const FOLIO_CLOTH_COLS = 33;
    const FOLIO_CLOTH_ROWS = 44;
    const folioGeometry = new THREE.PlaneGeometry(
      FOLIO_PLANE_WIDTH,
      FOLIO_PLANE_HEIGHT,
      FOLIO_CLOTH_COLS - 1,
      FOLIO_CLOTH_ROWS - 1,
    );
    const folioCloth = new ClothSheet(
      FOLIO_PLANE_WIDTH,
      FOLIO_PLANE_HEIGHT,
      99,
      FOLIO_CLOTH_COLS,
      FOLIO_CLOTH_ROWS,
    );
    folioCloth.placeFlat(0, 0, 0);
    folioCloth.syncToGeometry(folioGeometry);

    const folioBgColor = new THREE.Color("#0A0A0A");
    const folioAccentColor = new THREE.Color("#EBE5DC");
    const folioMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: folioTexture },
        uUvScale: { value: folioUvScale },
        uUvOffset: { value: folioUvOffset },
        uAtmosphereColor: { value: atmosphereColor },
        uWeaveSheen: { value: DEFAULT_WEAVE_SHEEN * 0.85 },
        uOpacity: { value: 1 },
        uDim: { value: 0 },
        uIsFolio: { value: 1 },
        uCardShape: { value: 0 },
        uFolioBg: { value: folioBgColor },
        uFolioAccent: { value: folioAccentColor },
      },
      vertexShader: SILK_PLATE_VERTEX_SHADER,
      fragmentShader: SILK_PLATE_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: true,
    });

    const folioMesh = new THREE.Mesh(folioGeometry, folioMaterial);
    folioMesh.frustumCulled = false;
    folioMesh.visible = false;
    folioMesh.renderOrder = 4;

    const folioGroup = new THREE.Group();
    folioGroup.position.copy(folioWorldPos);
    folioGroup.add(folioMesh);
    scene.add(folioGroup);

    const cachedFolioFonts = resolveFolioFonts(root);
    const TITLE_CARD_Z = -120;
    const TITLE_COLS = 36;
    const TITLE_ROWS = 14;
    const createTitleCard = (
      word: string,
      anchorSide: 0 | 1,
      worldW: number,
      worldH: number,
      canvasW: number,
      entryOffsetX: number,
      seed: number,
    ): TitleCardRecord => {
      const c = document.createElement("canvas");
      c.width = canvasW;
      c.height = 200;
      const charPhases = new Float32Array(word.length);
      renderTitleCardCanvas(c, word, charPhases, cachedFolioFonts.display, anchorSide);

      const tex = new THREE.CanvasTexture(c);
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = maxAnisotropy;

      const geo = new THREE.PlaneGeometry(worldW, worldH, TITLE_COLS - 1, TITLE_ROWS - 1);
      const cloth = new ClothSheet(worldW, worldH, seed, TITLE_COLS, TITLE_ROWS);
      cloth.placeFlat(0, 0, 0);
      cloth.syncToGeometry(geo);

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTexture: { value: tex },
          uTime: { value: 0 },
          uAnchorSide: { value: anchorSide },
          uCardSize: { value: new THREE.Vector2(worldW, worldH) },
          uAspect: { value: worldW / worldH },
          uWaveAmp: { value: prefersReducedMotion ? 0 : 1 },
          uWaveBoost: { value: 0 },
          uCatchPhase: { value: -0.5 },
          uCatchAmp: { value: 0 },
          uEntryAlpha: { value: prefersReducedMotion ? 1 : 0 },
          uAtmosphereColor: { value: atmosphereColor },
          uWeaveSheen: { value: DEFAULT_WEAVE_SHEEN * 1.15 },
          uDim: { value: 0 },
        },
        vertexShader: TITLE_BANNER_VERTEX_SHADER,
        fragmentShader: TITLE_BANNER_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: true,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 1;

      const group = new THREE.Group();
      group.add(mesh);
      scene.add(group);

      return {
        word,
        anchorSide,
        canvas: c,
        texture: tex,
        geometry: geo,
        material: mat,
        mesh,
        group,
        cloth,
        width: worldW,
        height: worldH,
        homePos: new THREE.Vector3(0, 0, TITLE_CARD_Z),
        entryOffsetX,
        prevWorldX: 0,
        prevWorldY: 0,
        prevWorldZ: TITLE_CARD_Z,
        charPhases,
      };
    };

    const titleCards: TitleCardRecord[] = [
      createTitleCard("Silk", 0, 345, 122, 580, 0, 71),
      createTitleCard("Carousel", 1, 515, 122, 840, 0.11, 83),
    ];
    const titleCatchEuler = new THREE.Euler(0, 0, 0, "ZYX");
    let titleWaveBoost = 0;
    let activeTitleBrush: TitleCardRecord | null = null;

    let dockHalfH = 320;
    let dockHalfW = 560;
    let baseCameraZ = MARQUEE_CAMERA_Z;
    const syncFocusDock = () => {
      const aspect = viewportWidth / Math.max(viewportHeight, 1);
      const narrowPull = aspect < 1.15 ? (1.15 - aspect) * 580 : 0;
      baseCameraZ = MARQUEE_CAMERA_Z + narrowPull;
      const tanHalfFov = Math.tan((MARQUEE_CAMERA_FOV_DEG * Math.PI) / 360);

      // Anchor 3D WebGL Silk (lower-left) & Carousel (upper-right) cards cleanly inside viewport at z = -120
      const titleDist = Math.max(baseCameraZ - TITLE_CARD_Z, 500);
      const titleHalfH = titleDist * tanHalfFov;
      const titleHalfW = titleHalfH * aspect;
      const padEdgeX = Math.max(48, titleHalfW * 0.08);
      const padEdgeY = Math.max(44, titleHalfH * 0.14);
      titleCards[0].homePos.set(
        -titleHalfW + titleCards[0].width * 0.5 + padEdgeX,
        -titleHalfH + titleCards[0].height * 0.5 + padEdgeY,
        TITLE_CARD_Z,
      );
      titleCards[1].homePos.set(
        titleHalfW - titleCards[1].width * 0.5 - padEdgeX,
        titleHalfH - titleCards[1].height * 0.5 - padEdgeY * 1.15,
        TITLE_CARD_Z,
      );

      if (viewportWidth <= 640) {
        const dist = Math.max(baseCameraZ - (FOCUS_DOCK_Z - 160), 400);
        const halfH = dist * tanHalfFov;
        dockHalfH = halfH;
        dockHalfW = halfH * aspect;
        focusWorldPos.set(0, halfH * 0.24, FOCUS_DOCK_Z - 160);
        folioWorldPos.set(0, -halfH * 0.26, FOCUS_DOCK_Z - 160);
      } else {
        // Keep fixed non-overlapping side-by-side separation (440px center-to-center -> 50px gap)
        // and pull dock Z smoothly deeper on narrow split-pane docs view so both sheets scale cleanly together
        const minDistForPair = 468 / Math.max(aspect * tanHalfFov, 0.18);
        const dockZ = Math.min(FOCUS_DOCK_Z, baseCameraZ - minDistForPair);
        const dist = Math.max(baseCameraZ - dockZ, 400);
        const halfH = dist * tanHalfFov;
        dockHalfH = halfH;
        dockHalfW = halfH * aspect;
        focusWorldPos.set(-224, 0, dockZ);
        folioWorldPos.set(218, 0, dockZ);
      }
    };
    syncFocusDock();
    const slotBaseQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(0, MARQUEE_CARD_FACING_YAW_RAD, MARQUEE_ROLL_RAD, "ZYX"),
    );

    let animationFrameId = 0;
    let isVisible = true;
    let isDisposed = false;
    let lastFrameTime = 0;

    const startLoop = () => {
      if (isDisposed || !isVisible || document.hidden) return;
      if (!animationFrameId) {
        lastFrameTime = 0;
        animationFrameId = requestAnimationFrame(renderLoop);
      }
    };
    wakeLoopRef.current = startLoop;

    const currentSpreads = livePropsRef.current.spreads;
    const spreadCount = Math.max(currentSpreads.length, 1);
    const plateWidth = MARQUEE_PLATE_HEIGHT * (currentSpreads[0]?.aspectRatio ?? 0.76);
    let currentImageGap = livePropsRef.current.imageGap ?? MARQUEE_PLATE_GAP;
    const slotSpacing = plateWidth + currentImageGap;
    const initialProgress = 1;

    const textureCache = new Map<string, THREE.Texture>();
    const uniqueSrcCount = new Set(currentSpreads.map((s) => s.src)).size;
    let loadedTextureCount = 0;
    let texturesReadyAt = prefersReducedMotion ? 0 : -1;
    let titleRevealed = prefersReducedMotion;
    const mountTimeMs = performance.now();
    root.dataset.titleVisible = prefersReducedMotion ? "true" : "false";

    const records: MarqueePlateRecord[] = currentSpreads.map((spread, index) => {
      const itemHeight = MARQUEE_PLATE_HEIGHT;
      const itemWidth = itemHeight * spread.aspectRatio;
      const initialSlotX = wrapSigned(index - initialProgress, spreadCount) * slotSpacing;
      const [roomX, roomY, roomZ] = toRoom(initialSlotX);

      const plateGeometry = new THREE.PlaneGeometry(
        itemWidth,
        itemHeight,
        CLOTH_COLS - 1,
        CLOTH_ROWS - 1,
      );
      const cloth = new ClothSheet(itemWidth, itemHeight, index, CLOTH_COLS, CLOTH_ROWS);
      cloth.placeFlat(0, 0, 0);
      cloth.syncToGeometry(plateGeometry);

      const slotGroup = new THREE.Group();
      slotGroup.position.set(roomX, roomY, roomZ);
      slotGroup.quaternion.copy(slotBaseQuat);
      marqueeGroup.add(slotGroup);

      const uvScale = new THREE.Vector2(1, 1);
      const uvOffset = new THREE.Vector2(0, 0);

      let texture = textureCache.get(spread.src);
      if (!texture) {
        texture = textureLoader.load(spread.src, (loadedTex) => {
          if (isDisposed) return;
          const img = loadedTex.image as HTMLImageElement | undefined;
          if (img && img.naturalWidth > 0) {
            for (let r = 0; r < records.length; r++) {
              if (records[r].texture === loadedTex) {
                const uScale = records[r].plateMaterial.uniforms.uUvScale.value as THREE.Vector2;
                const uOffset = records[r].plateMaterial.uniforms.uUvOffset.value as THREE.Vector2;
                computeCoverUv(
                  img.naturalWidth,
                  img.naturalHeight,
                  records[r].width,
                  records[r].height,
                  uScale,
                  uOffset,
                );
              }
            }
          }
          renderer.initTexture(loadedTex);
          loadedTextureCount++;
          if (loadedTextureCount >= uniqueSrcCount && texturesReadyAt < 0) {
            texturesReadyAt = performance.now();
          }
          startLoop();
        });
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.anisotropy = maxAnisotropy;
        textureCache.set(spread.src, texture);
      }

      const plateMaterial = new THREE.ShaderMaterial({
        uniforms: {
          uTexture: { value: texture },
          uUvScale: { value: uvScale },
          uUvOffset: { value: uvOffset },
          uAtmosphereColor: { value: atmosphereColor },
          uWeaveSheen: { value: DEFAULT_WEAVE_SHEEN },
          uOpacity: { value: 1 },
          uDim: { value: 0 },
          uIsFolio: { value: 0 },
          uCardShape: { value: 0 },
          uFolioBg: { value: atmosphereColor },
          uFolioAccent: { value: atmosphereColor },
        },
        vertexShader: SILK_PLATE_VERTEX_SHADER,
        fragmentShader: SILK_PLATE_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: true,
      });

      const plateMesh = new THREE.Mesh(plateGeometry, plateMaterial);
      plateMesh.frustumCulled = false;
      slotGroup.add(plateMesh);

      return {
        index,
        slotGroup,
        plateMesh,
        plateGeometry,
        plateMaterial,
        texture,
        cloth,
        width: itemWidth,
        height: itemHeight,
        prevSlotX: initialSlotX,
        prevWorldX: roomX,
        prevWorldY: roomY,
        prevWorldZ: roomZ,
        wasHovered: false,
        prevUvX: 0.5,
        prevUvY: 0.5,
      };
    });

    // Continuous 4-channel Seamless Back-to-Front Domino -> Breath & Counter-Coil -> 3/4 Turn -> Silk Release (4.10s):
    //   Pre-roll: wait for all unique textures in VRAM + renderer.compile() + 180ms hydration settle
    //   Ch 1   [0.00..1.75s] Visible sheets rise back-to-front (78ms stagger, 1.15s glide) with organic air drift
    //   Ch 1.5 [1.58..2.18s] Forward breath (+24px Z) + subtle counter-yaw (-0.085 rad) anticipation coil
    //   Ch 2   [2.02..2.95s] Unwinds cleanly out of coil into 3/4 profile + camera inhales +55px
    //   Ch 3   [2.82..4.10s] Weighted bowstring release into final diagonal + camera exhales + title rises
    const INTRO_DOMINO_STAGGER = 0.078;
    const INTRO_RISE_DURATION = 1.15;
    const INTRO_BRIDGE_START = 1.58;
    const INTRO_BRIDGE_DURATION = 0.6;
    const INTRO_TURN_START = 2.02;
    const INTRO_TURN_DURATION = 0.93;
    const INTRO_EXPAND_START = 2.82;
    const INTRO_EXPAND_STAGGER = 0.028;
    const INTRO_EXPAND_DURATION = 1.04;
    const INTRO_FRONT_Z = 210;
    const INTRO_STACK_GAP_Z = 56;
    const introTurnQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(0, MARQUEE_CARD_FACING_YAW_RAD, -0.22, "ZYX"),
    );
    const introRiseEuler = new THREE.Euler(0, 0, 0, "YXZ");
    const introPreQuat = new THREE.Quaternion();
    let introElapsed = 0;
    let introDone = prefersReducedMotion;

    // Strictly unique monotonic rank matching final diagonal depth (rel=+5 front -> rel=-6 back) -> zero duplicate Z layers
    const introRanks = records.map((_, i) => {
      const rel = wrapSigned(i - initialProgress, spreadCount);
      return Math.round(5 - rel);
    });
    // Compact domino order strictly across visible sheets (excludes off-screen ends -> zero dead empty delay at t=0)
    const visibleIntroIndices = records
      .map((rec, i) => ({ i, rank: introRanks[i], slotX: rec.prevSlotX }))
      .filter((item) => item.slotX >= -2350 && item.slotX <= 1850)
      .sort((a, b) => b.rank - a.rank);
    const introRiseStarts = new Float32Array(records.length);
    for (let k = 0; k < visibleIntroIndices.length; k++) {
      introRiseStarts[visibleIntroIndices[k].i] = k * INTRO_DOMINO_STAGGER;
    }
    const maxIntroRank = Math.max(...introRanks);
    const maxIntroEnd =
      INTRO_EXPAND_START + maxIntroRank * INTRO_EXPAND_STAGGER + INTRO_EXPAND_DURATION + 0.05;

    if (!introDone) {
      for (let i = 0; i < records.length; i++) {
        const rec = records[i];
        const rank = introRanks[i];
        const startZ = INTRO_FRONT_Z - rank * INTRO_STACK_GAP_Z - 60;
        rec.slotGroup.position.set(0, -780, startZ);
        rec.slotGroup.quaternion.copy(focusTargetQuat);
        rec.prevWorldX = 0;
        rec.prevWorldY = -780;
        rec.prevWorldZ = startZ;
      }
    }

    let wallRibbonActive = false;
    let titleEntryElapsed = prefersReducedMotion ? 2.0 : 0;
    for (let tIdx = 0; tIdx < titleCards.length; tIdx++) {
      const tc = titleCards[tIdx];
      tc.group.position.set(tc.homePos.x, tc.homePos.y, tc.homePos.z);
      tc.prevWorldX = tc.homePos.x;
      tc.prevWorldY = tc.homePos.y;
      tc.prevWorldZ = tc.homePos.z;
    }

    let targetProgress = initialProgress;
    let currentProgress = initialProgress;
    let scrollVelocity = 0;
    let inertiaVelocity = 0;
    let dragVelocity = 0;
    let lastDragTime = 0;
    let focusedIndex: number | null = null;
    let lastFocusedIndex: number | null = null;
    let heroFocusT = 0;
    let folioFocusT = 0;
    const heroStartPos = new THREE.Vector3();
    const heroStartQuat = new THREE.Quaternion();
    const heroExitPos = new THREE.Vector3();
    const heroExitQuat = new THREE.Quaternion();
    let hasHeroStart = false;
    let isExitingFocus = false;
    let exitStartEased = 1;
    let shockwaveOriginIdx = -1;
    let shockwaveAge = 99;
    const shockwaveFired = new Uint8Array(spreadCount);
    let targetReadProgress = 0;
    let currentReadProgress = 0;
    let folioTargetPx = 0;
    let folioCurrentPx = 0;
    let prevFolioWorldX = 0;
    let prevFolioWorldY = 0;
    let prevFolioWorldZ = 0;
    let folioWasVisible = false;

    const paintFolioForIndex = (idx: number) => {
      const spread = currentSpreads[idx];
      const rec = records[idx];
      if (!spread) return;
      const img = rec?.texture.image as HTMLImageElement | undefined;
      const fonts = cachedFolioFonts;
      const { contentHeight, ground, accent, shapeId } = renderFolioCanvas(
        folioCanvas,
        spread,
        img,
        fonts,
        idx,
      );
      folioMaterial.uniforms.uCardShape.value = shapeId;
      folioBgColor.set(ground);
      folioAccentColor.set(accent);
      folioMaxScrollCanvasPx = Math.max(contentHeight - FOLIO_VISIBLE_WINDOW_H, 0);
      folioUvScale.set(1, FOLIO_VISIBLE_WINDOW_H / FOLIO_CANVAS_H);
      folioUvOffset.set(0, 1 - FOLIO_VISIBLE_WINDOW_H / FOLIO_CANVAS_H);
      folioTexture.needsUpdate = true;
    };

    if (typeof document !== "undefined" && document.fonts) {
      document.fonts.ready.then(() => {
        if (!isDisposed) {
          const freshFonts = resolveFolioFonts(root);
          cachedFolioFonts.display = freshFonts.display;
          cachedFolioFonts.body = freshFonts.body;
          cachedFolioFonts.mono = freshFonts.mono;
          for (let tIdx = 0; tIdx < titleCards.length; tIdx++) {
            const tc = titleCards[tIdx];
            renderTitleCardCanvas(
              tc.canvas,
              tc.word,
              tc.charPhases,
              cachedFolioFonts.display,
              tc.anchorSide,
            );
            tc.texture.needsUpdate = true;
          }
          if (focusedIndex !== null) {
            paintFolioForIndex(focusedIndex);
          }
          startLoop();
        }
      });
    }

    const resetFolioScroll = () => {
      folioTargetPx = 0;
      folioCurrentPx = 0;
      targetReadProgress = 0;
      currentReadProgress = 0;
      folioUvOffset.set(0, 1 - FOLIO_VISIBLE_WINDOW_H / FOLIO_CANVAS_H);
    };

    const setFocused = (nextIndex: number | null) => {
      if (nextIndex !== null) {
        lastFocusedIndex = nextIndex;
        paintFolioForIndex(nextIndex);
        folioCloth.placeFlat(0, 0, 0);
        folioCloth.wake();
      }
      if (focusedIndex !== nextIndex) {
        focusedIndex = nextIndex;
        // Only reset scroll when opening a plate — closing preserves exact scrolled position during roll-up
        if (nextIndex !== null) {
          resetFolioScroll();
        }
        livePropsRef.current.onFocusChange?.(nextIndex);
      }
    };

    const dismissFocus = () => {
      if (focusedIndex === null) return;
      const prev = focusedIndex;
      const rec = records[prev];
      if (rec) {
        heroExitPos.copy(rec.slotGroup.position);
        heroExitQuat.copy(rec.slotGroup.quaternion);
      }
      const curEased = cubicBezier(0.37, 0.0, 0.18, 1.0, heroFocusT);
      exitStartEased = Math.max(curEased, 0.01);
      isExitingFocus = true;
      setFocused(null);
      records[prev]?.cloth.wake();
      folioCloth.wake();
      startLoop();
    };

    const stepFocus = (delta: -1 | 1) => {
      if (focusedIndex === null) return;
      const prev = focusedIndex;
      const next = (prev + delta + spreadCount) % spreadCount;
      hasHeroStart = false;
      isExitingFocus = false;
      records[prev]?.cloth.wake();
      records[next]?.cloth.wake();
      setFocused(next);
      const diff = wrapSigned(next - targetProgress, spreadCount);
      targetProgress += diff;
      startLoop();
    };

    let rootLeft = 0;
    let rootTop = 0;
    let pointerInside = false;
    let hasPrevPointer = false;
    let pointerClientX = 0;
    let pointerClientY = 0;
    let prevPointerClientX = 0;
    let prevPointerClientY = 0;
    let activeBrushRecord: MarqueePlateRecord | null = null;
    let activeBrushLocalX = 0;
    let activeBrushLocalY = 0;
    let activeBrushVx = 0;
    let activeBrushVy = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let lastDragX = 0;
    let lastDragY = 0;

    const refreshRootBounds = () => {
      const rect = root.getBoundingClientRect();
      rootLeft = rect.left;
      rootTop = rect.top;
    };
    refreshRootBounds();

    const stopLoop = () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
    };

    const renderLoop = (now: number) => {
      if (isDisposed || !isVisible || document.hidden) {
        animationFrameId = 0;
        return;
      }

      const rawDt = lastFrameTime === 0 ? 1 / 60 : (now - lastFrameTime) / 1000;
      const dt = Math.min(rawDt, 0.05);
      lastFrameTime = now;

      const props = livePropsRef.current;
      const flowScale = Math.max(props.scrollSpeed, 0.35);
      const clothWaveScale = Math.max(props.clothWave, 0);
      const resolvedSoftness = DEFAULT_CLOTH_SOFTNESS * (0.7 + 0.3 * Math.min(clothWaveScale, 1.5));
      const targetImageGap = props.imageGap;
      currentImageGap +=
        (targetImageGap - currentImageGap) * (prefersReducedMotion ? 1 : 1 - Math.exp(-dt / 0.08));
      const liveSlotSpacing = plateWidth + currentImageGap;
      const liveTotalTrackLength = liveSlotSpacing * spreadCount;

      if (prefersReducedMotion) {
        inertiaVelocity = 0;
        scrollVelocity = 0;
        currentProgress = targetProgress;
      } else {
        if (!isDragging && Math.abs(inertiaVelocity) > 0.002) {
          targetProgress += inertiaVelocity * dt;
          inertiaVelocity *= Math.exp(-dt * DRAG_INERTIA_FRICTION);
          if (Math.abs(inertiaVelocity) <= 0.002) {
            inertiaVelocity = 0;
          }
        }
        // Critically damped 2nd-order silk glide: smooth acceleration ramp + weighted carry + feather-soft settle (never 1:1)
        const glideTau =
          (isDragging ? DRAG_FOLLOW_TAU_SECONDS : SCROLL_GLIDE_TAU_SECONDS) / flowScale;
        const omega = 2.0 / Math.max(glideTau, 0.04);
        const x = omega * dt;
        const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
        const change = currentProgress - targetProgress;
        const temp = (scrollVelocity + omega * change) * dt;
        scrollVelocity = (scrollVelocity - omega * temp) * exp;
        currentProgress = targetProgress + (change + temp) * exp;
        if (
          Math.abs(targetProgress - currentProgress) < SCROLL_SETTLE_EPSILON &&
          Math.abs(scrollVelocity) < 0.002
        ) {
          currentProgress = targetProgress;
          scrollVelocity = 0;
        }

        // Kinetic Ribbon Roll inside both 3D WebGL silk title card textures (0ms idle redraw cost)
        const targetStep = Math.round(currentProgress - initialProgress);
        wallRibbonActive = false;
        const displayFont = cachedFolioFonts.display;
        for (let tIdx = 0; tIdx < titleCards.length; tIdx++) {
          const tc = titleCards[tIdx];
          let cardDirty = false;
          for (let c = 0; c < tc.charPhases.length; c++) {
            const charTau = 0.22 + c * 0.048;
            const charAlpha = 1 - Math.exp(-dt / charTau);
            const prevP = tc.charPhases[c];
            let nextP = prevP + (targetStep - prevP) * charAlpha;
            if (Math.abs(targetStep - nextP) < 0.0012) {
              nextP = targetStep;
            } else {
              wallRibbonActive = true;
            }
            if (nextP !== prevP) {
              tc.charPhases[c] = nextP;
              cardDirty = true;
            }
          }
          if (cardDirty) {
            renderTitleCardCanvas(tc.canvas, tc.word, tc.charPhases, displayFont, tc.anchorSide);
            tc.texture.needsUpdate = true;
          }
        }
      }

      // True 2-Act staging: hero glides first into left dock, then scroll tube arrives & drops; clean reverse on close
      const targetFocus = focusedIndex !== null ? 1 : 0;
      if (prefersReducedMotion) {
        heroFocusT = targetFocus;
        folioFocusT = targetFocus;
      } else if (focusedIndex !== null) {
        heroFocusT = Math.min(1, heroFocusT + dt / FOCUS_HERO_ENTER_SECONDS);
        if (heroFocusT >= FOCUS_FOLIO_STAGGER_T) {
          folioFocusT = Math.min(1, folioFocusT + dt / FOCUS_FOLIO_ENTER_SECONDS);
        }
      } else {
        folioFocusT = Math.max(0, folioFocusT - dt / FOCUS_FOLIO_EXIT_SECONDS);
        if (folioFocusT <= 0.55) {
          heroFocusT = Math.max(0, heroFocusT - dt / FOCUS_HERO_EXIT_SECONDS);
        }
      }

      // Luxury editorial cubic-bezier: natural mass lift at start (zero magnet yank), lyrical glide, museum-soft landing
      const heroEased = cubicBezier(0.37, 0.0, 0.18, 1.0, heroFocusT);
      const folioEased = cubicBezier(0.28, 0.08, 0.22, 1.0, folioFocusT);

      // Subtle studio camera breath: inhales +58px during intro tension coil, exhales into diagonal; dollies on focus
      if (!prefersReducedMotion) {
        let introCamPull = 0;
        if (!introDone) {
          const turnCamT = Math.max(
            0,
            Math.min(1, (introElapsed - INTRO_TURN_START) / INTRO_TURN_DURATION),
          );
          const turnCamEased = cubicBezier(0.38, 0.0, 0.18, 1.0, turnCamT);
          const expandCamT = Math.max(
            0,
            Math.min(1, (introElapsed - INTRO_EXPAND_START) / (INTRO_EXPAND_DURATION + 0.18)),
          );
          const expandCamEased = cubicBezier(0.42, 0.0, 0.08, 1.0, expandCamT);
          introCamPull = turnCamEased * (1 - expandCamEased) * 55;
        }
        camera.position.set(
          -heroEased * 22,
          heroEased * 14,
          baseCameraZ - heroEased * 48 - introCamPull,
        );
        camera.lookAt(heroEased * 6, 0, 0);
      }

      // Propagate real air-pressure shockwave outward through neighboring diagonal cloth sheets
      if (!prefersReducedMotion && shockwaveOriginIdx >= 0 && shockwaveAge < 0.6) {
        shockwaveAge += dt;
        for (let i = 0; i < records.length; i++) {
          if (shockwaveFired[i] || i === shockwaveOriginIdx) continue;
          const signedDist = wrapSigned(i - shockwaveOriginIdx, spreadCount);
          const absDist = Math.abs(signedDist);
          if (absDist < 0.5 || absDist > 3.5) continue;
          const triggerAt = (absDist - 1) * 0.065;
          if (shockwaveAge >= triggerAt) {
            shockwaveFired[i] = 1;
            const neighbor = records[i];
            const dir = signedDist > 0 ? 1 : -1;
            const strength = 540 / (0.65 + absDist * 0.55);
            neighbor.cloth.wake();
            for (let p = 0; p < neighbor.cloth.count; p++) {
              const invM = neighbor.cloth.invMass[p];
              if (invM === 0) continue;
              const o = p * 3;
              const rx = neighbor.cloth.homeX[p];
              const ry = neighbor.cloth.homeY[p];
              const distFromCenter = Math.sqrt(rx * rx + ry * ry);
              const edgeWeight = Math.min(1, distFromCenter / (neighbor.height * 0.34));
              const facingWeight =
                0.55 + 0.45 * Math.max(-1, Math.min(1, (-dir * rx) / (neighbor.width * 0.5)));
              const impulse = strength * edgeWeight * facingWeight;
              neighbor.cloth.vel[o] += dir * impulse * 0.35;
              neighbor.cloth.vel[o + 2] -= impulse * 0.92;
            }
          }
        }
      }

      // Silky inertial UV scroll for the WebGL paper-cloth right folio (cleanly clamped, zero end-jerk)
      let folioScrollActive = false;
      let folioScrollDeltaPx = 0;
      if (focusedIndex !== null) {
        folioTargetPx = Math.max(0, Math.min(folioMaxScrollCanvasPx, folioTargetPx));

        const prevPx = folioCurrentPx;
        if (prefersReducedMotion) {
          folioCurrentPx = folioTargetPx;
        } else {
          const folioAlpha = 1 - Math.exp(-dt / 0.19);
          folioCurrentPx += (folioTargetPx - folioCurrentPx) * folioAlpha;
          if (Math.abs(folioTargetPx - folioCurrentPx) < 0.2) {
            folioCurrentPx = folioTargetPx;
          }
        }
        folioScrollDeltaPx = folioCurrentPx - prevPx;

        const maxUvShift = 1 - FOLIO_VISIBLE_WINDOW_H / FOLIO_CANVAS_H;
        const uvDownShift = folioCurrentPx / FOLIO_CANVAS_H;
        folioUvOffset.set(0, Math.max(0, Math.min(maxUvShift, maxUvShift - uvDownShift)));

        targetReadProgress =
          folioMaxScrollCanvasPx > 0 ? folioCurrentPx / folioMaxScrollCanvasPx : 0;

        folioScrollActive = Math.abs(folioTargetPx - folioCurrentPx) >= 0.2;
      }

      const readAlpha = prefersReducedMotion ? 1 : 1 - Math.exp(-dt / 0.12);
      const prevReadProgress = currentReadProgress;
      currentReadProgress += (targetReadProgress - currentReadProgress) * readAlpha;
      if (Math.abs(targetReadProgress - currentReadProgress) < 0.001) {
        currentReadProgress = targetReadProgress;
      }
      const readDelta = currentReadProgress - prevReadProgress;

      if (!introDone) {
        if (texturesReadyAt < 0 && now - mountTimeMs > 1200) {
          texturesReadyAt = now;
        }
        if (texturesReadyAt >= 0 && now - texturesReadyAt >= 180) {
          introElapsed += dt;
          if (!titleRevealed && introElapsed >= INTRO_EXPAND_START + 0.14) {
            titleRevealed = true;
            root.dataset.titleVisible = "true";
          }
          if (introElapsed >= maxIntroEnd) {
            introDone = true;
          }
        }
      }

      const scrollMoving =
        Math.abs(targetProgress - currentProgress) >= SCROLL_SETTLE_EPSILON ||
        Math.abs(scrollVelocity) > 0.002 ||
        Math.abs(inertiaVelocity) > 0.002 ||
        folioScrollActive ||
        Math.abs(targetReadProgress - currentReadProgress) >= 0.001;
      const focusTransitioning =
        Math.abs(targetFocus - heroFocusT) > 0.001 || Math.abs(targetFocus - folioFocusT) > 0.001;
      let anyNeedsAnimation =
        scrollMoving ||
        focusTransitioning ||
        !introDone ||
        wallRibbonActive ||
        !prefersReducedMotion;

      const cosTurn = Math.cos(MARQUEE_TURN_RAD);
      const sinTurn = Math.sin(MARQUEE_TURN_RAD);
      const activeFocusIdx = focusedIndex ?? (heroFocusT > 0.002 ? lastFocusedIndex : null);

      // Beat 1 — Neighbors stay calmly on diagonal rail & recede gently in Z; hero lifts along 3D parabolic arc
      const didWrapFlags: boolean[] = [];
      const deltaSlotXs: number[] = [];
      for (let i = 0; i < records.length; i++) {
        const record = records[i];
        const isHeroFocused = activeFocusIdx === i && heroFocusT > 0.001;
        const baseRel = wrapSigned(i - currentProgress, spreadCount);
        const slotX = baseRel * liveSlotSpacing;
        const deltaSlotX = slotX - record.prevSlotX;
        const didWrap = Math.abs(deltaSlotX) > liveTotalTrackLength * 0.4;
        record.prevSlotX = slotX;
        didWrapFlags[i] = didWrap;
        deltaSlotXs[i] = deltaSlotX;

        const [roomX, roomY, rawRoomZ] = toRoom(slotX);
        const recedeDepth = Math.max(220, 520 - focusWorldPos.z);
        const neighborRecedeZ = !isHeroFocused && heroEased > 0.001 ? -heroEased * recedeDepth : 0;
        const roomZ = rawRoomZ + neighborRecedeZ;

        if (isHeroFocused) {
          const readCentered = currentReadProgress - 0.5;
          focusTiltEuler.set(
            prefersReducedMotion ? 0 : readCentered * -0.075,
            prefersReducedMotion ? 0 : readCentered * 0.1,
            0,
          );
          focusTiltedQuat.copy(focusTargetQuat).multiply(invSlotQuat.setFromEuler(focusTiltEuler));

          const dockTargetY = focusWorldPos.y + readCentered * 14;
          if (!isExitingFocus && hasHeroStart) {
            // Detached 3D quadratic Bezier sweep from exact clicked pose directly to left dock
            const t = heroEased;
            const inv = 1 - t;
            const p0x = heroStartPos.x;
            const p0y = heroStartPos.y;
            const p0z = heroStartPos.z;
            const p2x = focusWorldPos.x;
            const p2y = dockTargetY;
            const p2z = focusWorldPos.z;
            const p1x = (p0x + p2x) * 0.5;
            const p1y = (p0y + p2y) * 0.5 + (prefersReducedMotion ? 0 : 96);
            const p1z = Math.max(p0z, p2z) + (prefersReducedMotion ? 0 : 210);

            record.slotGroup.position.set(
              inv * inv * p0x + 2 * inv * t * p1x + t * t * p2x,
              inv * inv * p0y + 2 * inv * t * p1y + t * t * p2y,
              inv * inv * p0z + 2 * inv * t * p1z + t * t * p2z,
            );
            record.slotGroup.quaternion.slerpQuaternions(heroStartQuat, focusTiltedQuat, t);
          } else if (isExitingFocus) {
            // Return smoothly along 3D Bezier arc from current docked/mid-air pose onto its centered rail slot
            const t = Math.min(1, heroEased / exitStartEased);
            const inv = 1 - t;
            const p0x = roomX;
            const p0y = roomY;
            const p0z = roomZ;
            const p2x = heroExitPos.x;
            const p2y = heroExitPos.y;
            const p2z = heroExitPos.z;
            const p1x = (p0x + p2x) * 0.5;
            const p1y = (p0y + p2y) * 0.5 + (prefersReducedMotion ? 0 : 68);
            const p1z = Math.max(p0z, p2z) + (prefersReducedMotion ? 0 : 165);

            record.slotGroup.position.set(
              inv * inv * p0x + 2 * inv * t * p1x + t * t * p2x,
              inv * inv * p0y + 2 * inv * t * p1y + t * t * p2y,
              inv * inv * p0z + 2 * inv * t * p1z + t * t * p2z,
            );
            record.slotGroup.quaternion.slerpQuaternions(slotBaseQuat, heroExitQuat, t);
          } else {
            const arcLift = prefersReducedMotion ? 0 : Math.sin(heroEased * Math.PI);
            record.slotGroup.position.set(
              roomX + (focusWorldPos.x - roomX) * heroEased,
              roomY + (dockTargetY - roomY) * heroEased + arcLift * 46,
              roomZ + (focusWorldPos.z - roomZ) * heroEased + arcLift * 92,
            );
            record.slotGroup.quaternion.slerpQuaternions(slotBaseQuat, focusTiltedQuat, heroEased);
          }
        } else if (!introDone) {
          const rank = introRanks[i];

          // Channel 1 [0.00..1.75s]: Calm back-to-front silk domino rise with subtle organic air-drift arc
          const riseStart = introRiseStarts[i];
          const riseT = Math.max(0, Math.min(1, (introElapsed - riseStart) / INTRO_RISE_DURATION));
          const riseEased = cubicBezier(0.28, 0.0, 0.14, 1.0, riseT);
          const riseRemain = 1 - riseEased;
          const airDriftSign = rank % 2 === 0 ? 1 : -1;
          const airDriftX = Math.sin(riseEased * Math.PI) * 14 * airDriftSign;

          // Channel 1.5 [1.58..2.18s]: Living forward breath (+24px Z) + subtle counter-yaw anticipation (-0.085 rad)
          const bridgeT = Math.max(
            0,
            Math.min(1, (introElapsed - INTRO_BRIDGE_START) / INTRO_BRIDGE_DURATION),
          );
          const bridgeWave = Math.sin(bridgeT * Math.PI);

          // Channel 2 [2.02..2.95s]: Unwinds seamlessly out of anticipation coil into 3/4 turn + bowstring gather
          const turnT = Math.max(
            0,
            Math.min(1, (introElapsed - INTRO_TURN_START) / INTRO_TURN_DURATION),
          );
          const turnEased = cubicBezier(0.38, 0.0, 0.18, 1.0, turnT);
          const coilT = Math.max(0, Math.min(1, (introElapsed - 2.46) / 0.48));
          const coilGather = Math.sin(coilT * Math.PI) * 8;

          const preX = -rank * 30 * turnEased + (rank > 0 ? coilGather * 0.4 : 0) + airDriftX;
          const preY = rank * 13 * turnEased - 780 * riseRemain;
          const preZ =
            INTRO_FRONT_Z -
            rank * INTRO_STACK_GAP_Z -
            60 * riseRemain +
            Math.sin(riseEased * Math.PI) * 20 +
            bridgeWave * 24;

          introPreQuat.slerpQuaternions(focusTargetQuat, introTurnQuat, turnEased);
          if (riseRemain > 0.001 || bridgeWave > 0.001) {
            introRiseEuler.set(
              -0.2 * riseRemain,
              -0.085 * bridgeWave,
              0.024 * airDriftSign * riseRemain,
            );
            introPreQuat.multiply(invSlotQuat.setFromEuler(introRiseEuler));
          }

          // Channel 3 [2.22..3.70s]: Overlaps peak tension — decisive bowstring release into final diagonal orientation
          const expandStart = INTRO_EXPAND_START + rank * INTRO_EXPAND_STAGGER;
          const expandT = Math.max(
            0,
            Math.min(1, (introElapsed - expandStart) / INTRO_EXPAND_DURATION),
          );
          const expandEased = cubicBezier(0.42, 0.0, 0.08, 1.0, expandT);
          const arcZ = Math.sin(expandEased * Math.PI) * 34;

          record.slotGroup.position.set(
            preX + (roomX - preX) * expandEased,
            preY + (roomY - preY) * expandEased,
            preZ + (roomZ - preZ) * expandEased + arcZ,
          );
          record.slotGroup.quaternion.slerpQuaternions(introPreQuat, slotBaseQuat, expandEased);
        } else {
          record.slotGroup.position.set(roomX, roomY, roomZ);
          record.slotGroup.quaternion.copy(slotBaseQuat);
        }
        record.slotGroup.updateMatrixWorld();
      }

      // Update the two firmly anchored 3D WebGL Atelier Silk Banners:
      // Pin-Catch Drop entrance (drops from behind/above, catches on punched eyelet pivot,
      // settles with one silky pendulum dip + traveling silk ripple out to the tip)
      const TITLE_DROP_DURATION = 0.72;
      const TITLE_TOTAL_DURATION = 1.68;
      if (titleRevealed && titleEntryElapsed < TITLE_TOTAL_DURATION + 0.2) {
        titleEntryElapsed = prefersReducedMotion
          ? TITLE_TOTAL_DURATION + 0.2
          : Math.min(TITLE_TOTAL_DURATION + 0.2, titleEntryElapsed + dt);
      }
      const timeSec = now * 0.001;
      const scrollGustTarget = Math.min(1.1, Math.abs(targetProgress - currentProgress) * 1.4);
      titleWaveBoost += (scrollGustTarget - titleWaveBoost) * (1 - Math.exp(-dt * 4.5));
      for (let tIdx = 0; tIdx < titleCards.length; tIdx++) {
        const tc = titleCards[tIdx];
        const localElapsed = Math.max(0, titleEntryElapsed - tc.entryOffsetX);
        tc.mesh.visible = prefersReducedMotion ? true : localElapsed > 0.002;
        if (!tc.mesh.visible) continue;

        const dropT = prefersReducedMotion ? 1 : Math.min(1, localElapsed / TITLE_DROP_DURATION);
        const dropEased = cubicBezier(0.22, 0.0, 0.14, 1.0, dropT);
        const dropRemain = 1 - dropEased;

        // Soft materialization from gallery depth across first 22% of drop (zero hard pop-in)
        const entryAlpha = prefersReducedMotion ? 1 : smoothstep(0.0, 0.26, dropT);

        // Eyelet catches at t = 0.56s; free tail dips gently below horizontal then glides back level
        const catchStart = TITLE_DROP_DURATION * 0.72;
        const catchElapsed = Math.max(0, localElapsed - catchStart);
        const catchNorm = Math.min(1, catchElapsed / (TITLE_TOTAL_DURATION - catchStart));

        const mirrorSign = tc.anchorSide === 0 ? 1 : -1;
        // Free tail trails slightly upward during drop, then dips downward on pin-catch & settles smoothly
        const airTrailZ = mirrorSign * 0.22 * Math.pow(dropRemain, 1.35);
        const pendulumDip =
          prefersReducedMotion || catchElapsed <= 0
            ? 0
            : -mirrorSign *
              0.135 *
              Math.exp(-4.6 * catchElapsed) *
              Math.sin(catchElapsed * 6.8) *
              (1 - smoothstep(0.78, 1.0, catchNorm));
        const rotZ = prefersReducedMotion ? 0 : airTrailZ + pendulumDip;
        const rotX = prefersReducedMotion ? 0 : -0.34 * dropRemain;

        // Pivot strictly around the punched eyelet coordinate so the hole catches & holds rock-steady!
        const eyeletLocalX =
          tc.anchorSide === 0
            ? -tc.width * 0.5 + tc.height * 0.3
            : tc.width * 0.5 - tc.height * 0.3;
        const pivotOffsetX = eyeletLocalX * (1 - Math.cos(rotZ));
        const pivotOffsetY = -eyeletLocalX * Math.sin(rotZ);

        const nextX = tc.homePos.x + pivotOffsetX;
        const nextY = tc.homePos.y + 135 * dropRemain + pivotOffsetY;
        const nextZ = tc.homePos.z - 210 * dropRemain - heroEased * 170;

        tc.group.position.set(nextX, nextY, nextZ);
        titleCatchEuler.set(rotX, 0, rotZ);
        tc.group.quaternion.setFromEuler(titleCatchEuler);
        tc.group.updateMatrixWorld();

        // Single traveling silk whip-wave pulse radiating out from punched eyelet to free tip on catch
        const catchPhase = -0.15 + catchNorm * 1.45;
        const catchAmp =
          prefersReducedMotion || catchElapsed <= 0
            ? 0
            : Math.sin(Math.min(1, catchNorm * 1.15) * Math.PI) * (1 - catchNorm * 0.55);

        tc.material.uniforms.uTime.value = timeSec;
        tc.material.uniforms.uWaveAmp.value = prefersReducedMotion
          ? 0
          : (1 - heroEased * 0.72) * Math.max(props.bannerWind, 0);
        tc.material.uniforms.uWaveBoost.value = titleWaveBoost;
        tc.material.uniforms.uCatchPhase.value = catchPhase;
        tc.material.uniforms.uCatchAmp.value = catchAmp;
        tc.material.uniforms.uEntryAlpha.value = entryAlpha;
        tc.material.uniforms.uDim.value = heroEased;
        tc.material.uniforms.uWeaveSheen.value = DEFAULT_WEAVE_SHEEN * 1.15;
      }

      // Beat 2 — Diagonal Top-Right Leaf Drift: sweeps in at ~45 deg from off-screen top-right corner
      const folioVisible = folioFocusT > 0.002;
      folioMesh.visible = folioVisible;
      if (folioVisible) {
        const startX = dockHalfW + FOLIO_PLANE_WIDTH * 0.68;
        const startY = dockHalfH + FOLIO_PLANE_HEIGHT * 0.76;
        const startZ = folioWorldPos.z - 150;
        const arcWave = prefersReducedMotion ? 0 : Math.sin(folioEased * Math.PI);

        const nextFolioX = startX + (folioWorldPos.x - startX) * folioEased;
        const nextFolioY = startY + (folioWorldPos.y - startY) * folioEased - arcWave * 28;
        const nextFolioZ = startZ + (folioWorldPos.z - startZ) * folioEased + arcWave * 54;

        folioGroup.position.set(nextFolioX, nextFolioY, nextFolioZ);
        folioTurnEuler.set(
          prefersReducedMotion ? 0 : -0.38 * (1 - folioEased),
          prefersReducedMotion ? 0 : 0.36 * (1 - folioEased),
          prefersReducedMotion ? 0 : -0.18 * (1 - folioEased),
        );
        folioGroup.quaternion
          .copy(focusTargetQuat)
          .multiply(folioInvQuat.setFromEuler(folioTurnEuler));
        folioGroup.updateMatrixWorld();

        if (!folioWasVisible) {
          folioCloth.placeFlat(0, 0, 0);
          prevFolioWorldX = nextFolioX;
          prevFolioWorldY = nextFolioY;
          prevFolioWorldZ = nextFolioZ;
        }

        // 100% solid archival rag paper — enters physically from off-screen top-right with zero fade-in
        folioMaterial.uniforms.uOpacity.value = 1;
        folioMaterial.uniforms.uWeaveSheen.value = DEFAULT_WEAVE_SHEEN * 0.85;
      }

      // Analytical flat-plane brush intersection (covers marquee plates, right folio cloth, AND 3D silk title cards)
      let folioBrushInput: SurfaceBrushInput | null = null;
      let hitTitleCard: TitleCardRecord | null = null;
      if (!pointerInside || isDragging || prefersReducedMotion) {
        activeBrushRecord = null;
        activeTitleBrush = null;
        activeBrushVx = 0;
        activeBrushVy = 0;
      } else if (
        hasPrevPointer &&
        (pointerClientX !== prevPointerClientX || pointerClientY !== prevPointerClientY)
      ) {
        pointerNdc.x = ((prevPointerClientX - rootLeft) / viewportWidth) * 2 - 1;
        pointerNdc.y = -((prevPointerClientY - rootTop) / viewportHeight) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        prevRay.copy(raycaster.ray);

        pointerNdc.x = ((pointerClientX - rootLeft) / viewportWidth) * 2 - 1;
        pointerNdc.y = -((pointerClientY - rootTop) / viewportHeight) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);

        let bestDistSq = Infinity;
        let hitRecord: MarqueePlateRecord | null = null;
        let hitFolio = false;
        let hitLocalX = 0;
        let hitLocalY = 0;
        let hitVx = 0;
        let hitVy = 0;

        for (let i = 0; i < records.length; i++) {
          const record = records[i];
          if (focusedIndex !== null && focusedIndex !== i) continue;

          planeNormal.set(0, 0, 1).applyQuaternion(record.slotGroup.quaternion);
          if (planeNormal.dot(raycaster.ray.direction) >= -0.05) continue;

          sheetPlane.setFromNormalAndCoplanarPoint(planeNormal, record.slotGroup.position);
          if (!raycaster.ray.intersectPlane(sheetPlane, worldHitCur)) continue;

          localHitCur.copy(worldHitCur);
          record.slotGroup.worldToLocal(localHitCur);
          const halfW = record.width * 0.5;
          const halfH = record.height * 0.5;
          if (Math.abs(localHitCur.x) > halfW || Math.abs(localHitCur.y) > halfH) continue;

          const distSq = raycaster.ray.origin.distanceToSquared(worldHitCur);
          if (distSq >= bestDistSq) continue;

          if (!prevRay.intersectPlane(sheetPlane, worldHitPrev)) continue;
          localHitPrev.copy(worldHitPrev);
          record.slotGroup.worldToLocal(localHitPrev);

          const rawVx = (localHitCur.x - localHitPrev.x) / dt;
          const rawVy = (localHitCur.y - localHitPrev.y) / dt;
          const rawSpeed = Math.sqrt(rawVx * rawVx + rawVy * rawVy);
          if (rawSpeed > 12) {
            const clampScale =
              rawSpeed > CLOTH_HOVER_MAX_SPEED ? CLOTH_HOVER_MAX_SPEED / rawSpeed : 1;
            bestDistSq = distSq;
            hitRecord = record;
            hitFolio = false;
            hitLocalX = localHitCur.x;
            hitLocalY = localHitCur.y;
            hitVx = rawVx * clampScale;
            hitVy = rawVy * clampScale;
          }
        }

        // Test right-hand WebGL paper-cloth folio independently when visible
        if (folioVisible && focusedIndex !== null) {
          planeNormal.set(0, 0, 1).applyQuaternion(folioGroup.quaternion);
          if (planeNormal.dot(raycaster.ray.direction) < -0.05) {
            sheetPlane.setFromNormalAndCoplanarPoint(planeNormal, folioGroup.position);
            if (raycaster.ray.intersectPlane(sheetPlane, worldHitCur)) {
              localHitCur.copy(worldHitCur);
              folioGroup.worldToLocal(localHitCur);
              if (
                Math.abs(localHitCur.x) <= FOLIO_PLANE_WIDTH * 0.5 &&
                Math.abs(localHitCur.y) <= FOLIO_PLANE_HEIGHT * 0.5
              ) {
                const distSq = raycaster.ray.origin.distanceToSquared(worldHitCur);
                if (distSq < bestDistSq && prevRay.intersectPlane(sheetPlane, worldHitPrev)) {
                  localHitPrev.copy(worldHitPrev);
                  folioGroup.worldToLocal(localHitPrev);
                  const rawVx = (localHitCur.x - localHitPrev.x) / dt;
                  const rawVy = (localHitCur.y - localHitPrev.y) / dt;
                  const rawSpeed = Math.sqrt(rawVx * rawVx + rawVy * rawVy);
                  if (rawSpeed > 12) {
                    const folioMaxBrush = 860;
                    const clampScale = rawSpeed > folioMaxBrush ? folioMaxBrush / rawSpeed : 1;
                    bestDistSq = distSq;
                    hitRecord = null;
                    hitFolio = true;
                    hitLocalX = localHitCur.x;
                    hitLocalY = localHitCur.y;
                    hitVx = rawVx * clampScale * 0.48;
                    hitVy = rawVy * clampScale * 0.48;
                  }
                }
              }
            }
          }
        }

        // Test 3D WebGL silk title cards when browsing (lets pointer ripple Silk & Carousel fabric directly)
        if (focusedIndex === null && titleEntryElapsed > 0.8) {
          for (let tIdx = 0; tIdx < titleCards.length; tIdx++) {
            const tc = titleCards[tIdx];
            if (!tc.mesh.visible) continue;
            planeNormal.set(0, 0, 1).applyQuaternion(tc.group.quaternion);
            if (planeNormal.dot(raycaster.ray.direction) >= -0.05) continue;
            sheetPlane.setFromNormalAndCoplanarPoint(planeNormal, tc.group.position);
            if (!raycaster.ray.intersectPlane(sheetPlane, worldHitCur)) continue;
            localHitCur.copy(worldHitCur);
            tc.group.worldToLocal(localHitCur);
            if (
              Math.abs(localHitCur.x) > tc.width * 0.5 ||
              Math.abs(localHitCur.y) > tc.height * 0.5
            ) {
              continue;
            }
            const distSq = raycaster.ray.origin.distanceToSquared(worldHitCur);
            if (distSq < bestDistSq && prevRay.intersectPlane(sheetPlane, worldHitPrev)) {
              localHitPrev.copy(worldHitPrev);
              tc.group.worldToLocal(localHitPrev);
              const rawVx = (localHitCur.x - localHitPrev.x) / dt;
              const rawVy = (localHitCur.y - localHitPrev.y) / dt;
              const rawSpeed = Math.sqrt(rawVx * rawVx + rawVy * rawVy);
              if (rawSpeed > 12) {
                const clampScale =
                  rawSpeed > CLOTH_HOVER_MAX_SPEED ? CLOTH_HOVER_MAX_SPEED / rawSpeed : 1;
                bestDistSq = distSq;
                hitRecord = null;
                hitFolio = false;
                hitTitleCard = tc;
                hitLocalX = localHitCur.x;
                hitLocalY = localHitCur.y;
                hitVx = rawVx * clampScale * 0.72;
                hitVy = rawVy * clampScale * 0.72;
              }
            }
          }
        }

        if (hitTitleCard) {
          activeBrushRecord = null;
          activeTitleBrush = hitTitleCard;
          activeBrushVx = activeBrushVx * 0.35 + hitVx * 0.65;
          activeBrushVy = activeBrushVy * 0.35 + hitVy * 0.65;
          activeBrushLocalX = hitLocalX;
          activeBrushLocalY = hitLocalY;
        } else if (hitFolio) {
          activeBrushRecord = null;
          activeTitleBrush = null;
          activeBrushVx = activeBrushVx * 0.35 + hitVx * 0.65;
          activeBrushVy = activeBrushVy * 0.35 + hitVy * 0.65;
          activeBrushLocalX = hitLocalX;
          activeBrushLocalY = hitLocalY;
          const fSpeed = Math.sqrt(activeBrushVx * activeBrushVx + activeBrushVy * activeBrushVy);
          if (fSpeed > 10) {
            folioBrushInput = {
              localX: activeBrushLocalX,
              localY: activeBrushLocalY,
              vx: activeBrushVx,
              vy: activeBrushVy,
              speed: fSpeed * 0.68,
              reach: FOLIO_PLANE_WIDTH * 0.36,
            };
          }
        } else if (hitRecord) {
          activeTitleBrush = null;
          if (activeBrushRecord === hitRecord) {
            activeBrushVx = activeBrushVx * 0.35 + hitVx * 0.65;
            activeBrushVy = activeBrushVy * 0.35 + hitVy * 0.65;
          } else {
            activeBrushRecord = hitRecord;
            activeBrushVx = hitVx;
            activeBrushVy = hitVy;
          }
          activeBrushLocalX = hitLocalX;
          activeBrushLocalY = hitLocalY;
        } else {
          activeBrushRecord = null;
          activeTitleBrush = null;
          activeBrushVx = 0;
          activeBrushVy = 0;
        }
      } else if (
        activeBrushRecord ||
        (folioVisible && (Math.abs(activeBrushVx) > 8 || Math.abs(activeBrushVy) > 8))
      ) {
        const decay = Math.exp(-dt * 24);
        activeBrushVx *= decay;
        activeBrushVy *= decay;
        if (Math.abs(activeBrushVx) < 8 && Math.abs(activeBrushVy) < 8) {
          activeBrushVx = 0;
          activeBrushVy = 0;
        } else if (!activeBrushRecord && folioVisible) {
          const fSpeed = Math.sqrt(activeBrushVx * activeBrushVx + activeBrushVy * activeBrushVy);
          folioBrushInput = {
            localX: activeBrushLocalX,
            localY: activeBrushLocalY,
            vx: activeBrushVx,
            vy: activeBrushVy,
            speed: fSpeed * 0.68,
            reach: FOLIO_PLANE_WIDTH * 0.24,
          };
        }
      }

      const activeBrushSpeed = Math.sqrt(
        activeBrushVx * activeBrushVx + activeBrushVy * activeBrushVy,
      );
      const brushedRecord = activeBrushSpeed > 10 ? activeBrushRecord : null;
      const brushedInput: SurfaceBrushInput | null = brushedRecord
        ? {
            localX: activeBrushLocalX,
            localY: activeBrushLocalY,
            vx: activeBrushVx,
            vy: activeBrushVy,
            speed: activeBrushSpeed,
            reach: brushedRecord.width * CLOTH_HOVER_RADIUS_RATIO,
          }
        : null;

      prevPointerClientX = pointerClientX;
      prevPointerClientY = pointerClientY;
      hasPrevPointer = pointerInside;

      // Bidirectional cloth-to-cloth graze deflection:
      // when the flying hero (opening or closing) sweeps near neighboring sheets, BOTH fabrics physically
      // curl and ripple away from each other in opposite Z directions rather than passing through rigidly.
      if (!prefersReducedMotion && focusTransitioning && activeFocusIdx !== null) {
        const heroRec = records[activeFocusIdx];
        const heroPos = heroRec.slotGroup.position;
        const hVx = (heroPos.x - heroRec.prevWorldX) / dt;
        const hVy = (heroPos.y - heroRec.prevWorldY) / dt;
        const hVz = (heroPos.z - heroRec.prevWorldZ) / dt;
        const heroSpeed = Math.sqrt(hVx * hVx + hVy * hVy + hVz * hVz);

        if (heroSpeed > 45) {
          const cappedSpeed = Math.min(heroSpeed, 1450);
          const speedScale = cappedSpeed / 850;
          const heroHalfH = heroRec.height * 0.5;
          const heroWakeSigma = heroRec.width * 0.62;
          const invTwoHeroSigmaSq = 1 / (2 * heroWakeSigma * heroWakeSigma);

          for (let j = 0; j < records.length; j++) {
            if (j === activeFocusIdx) continue;
            const other = records[j];
            if (!other.plateMesh.visible) continue;

            const dxW = heroPos.x - other.slotGroup.position.x;
            const dyW = heroPos.y - other.slotGroup.position.y;
            const dzW = heroPos.z - other.slotGroup.position.z;
            const xyDistSq = dxW * dxW + dyW * dyW;
            const proximityLimit = other.width * 1.45 + other.height * 0.45;
            if (xyDistSq > proximityLimit * proximityLimit) continue;
            if (Math.abs(dzW) > 460) continue;

            const zProximity = Math.max(0.28, 1 - Math.abs(dzW) / 460);
            const grazeGain = speedScale * zProximity * dt;

            // 1. Neighbor sheet yields backward (-Z) & trails hero slipstream
            localHitCur.copy(heroPos);
            other.slotGroup.worldToLocal(localHitCur);
            worldDeltaVec.set(hVx, hVy, hVz);
            invSlotQuat.copy(other.slotGroup.quaternion).invert();
            worldDeltaVec.applyQuaternion(invSlotQuat);

            const wakeSigma = other.width * 0.68;
            const invTwoSigmaSq = 1 / (2 * wakeSigma * wakeSigma);
            const halfH = other.height * 0.5;
            other.cloth.wake();

            for (let p = 0; p < other.cloth.count; p++) {
              if (other.cloth.invMass[p] === 0) continue;
              const rx = other.cloth.homeX[p];
              const ry = other.cloth.homeY[p];
              const ddx = rx - localHitCur.x;
              const ddy = ry - localHitCur.y;
              const falloff = Math.exp(-(ddx * ddx + ddy * ddy) * invTwoSigmaSq);
              if (falloff < 0.04) continue;

              const edgeFactor = Math.min(1, Math.sqrt(rx * rx + ry * ry) / (halfH * 0.68));
              const w = falloff * (0.35 + 0.65 * edgeFactor) * grazeGain;
              const o = p * 3;
              other.cloth.vel[o] += worldDeltaVec.x * w * 1.45;
              other.cloth.vel[o + 1] += worldDeltaVec.y * w * 1.45;
              other.cloth.vel[o + 2] -= 1650 * w;
            }

            // 2. Hero sheet's grazing edge curls forward (+Z) & deflects away from neighbor
            localHitPrev.copy(other.slotGroup.position);
            heroRec.slotGroup.worldToLocal(localHitPrev);
            heroRec.cloth.wake();

            for (let p = 0; p < heroRec.cloth.count; p++) {
              if (heroRec.cloth.invMass[p] === 0) continue;
              const rx = heroRec.cloth.homeX[p];
              const ry = heroRec.cloth.homeY[p];
              const ddx = rx - localHitPrev.x;
              const ddy = ry - localHitPrev.y;
              const falloff = Math.exp(-(ddx * ddx + ddy * ddy) * invTwoHeroSigmaSq);
              if (falloff < 0.05) continue;

              const edgeFactor = Math.min(1, Math.sqrt(rx * rx + ry * ry) / (heroHalfH * 0.64));
              const distSafe = Math.max(Math.sqrt(ddx * ddx + ddy * ddy), 40);
              const w = falloff * (0.28 + 0.72 * edgeFactor) * grazeGain;
              const o = p * 3;
              heroRec.cloth.vel[o] += (ddx / distSafe) * 520 * w;
              heroRec.cloth.vel[o + 1] += (ddy / distSafe) * 520 * w;
              heroRec.cloth.vel[o + 2] += 1480 * w;
            }
          }
        }
      }

      for (let i = 0; i < records.length; i++) {
        const record = records[i];
        const isHeroFocused = activeFocusIdx === i && heroFocusT > 0.001;
        const didWrap = didWrapFlags[i];
        const deltaSlotX = deltaSlotXs[i];
        const curWorldX = record.slotGroup.position.x;
        const curWorldY = record.slotGroup.position.y;
        const curWorldZ = record.slotGroup.position.z;
        const dWorldX = curWorldX - record.prevWorldX;
        const dWorldY = curWorldY - record.prevWorldY;
        const dWorldZ = curWorldZ - record.prevWorldZ;
        record.prevWorldX = curWorldX;
        record.prevWorldY = curWorldY;
        record.prevWorldZ = curWorldZ;

        const introRank = introRanks[i];
        const isIntroWaitingDomino =
          !introDone && !isHeroFocused && introElapsed < introRiseStarts[i];
        const isIntroMoving = !introDone && !isHeroFocused && !isIntroWaitingDomino;

        const isOffscreen =
          isIntroWaitingDomino ||
          (!isHeroFocused && (record.prevSlotX < -2350 || record.prevSlotX > 1850));
        record.plateMesh.visible = !isOffscreen;

        if (prefersReducedMotion || didWrap || isOffscreen) {
          if (didWrap || prefersReducedMotion) {
            record.cloth.placeFlat(0, 0, 0);
            record.cloth.syncToGeometry(record.plateGeometry);
          }
        } else {
          const wasAwake = record.cloth.awake;
          if (isHeroFocused || isIntroMoving) {
            if (Math.abs(dWorldX) + Math.abs(dWorldY) + Math.abs(dWorldZ) > 0.005) {
              worldDeltaVec.set(dWorldX, dWorldY, dWorldZ);
              invSlotQuat.copy(record.slotGroup.quaternion).invert();
              worldDeltaVec.applyQuaternion(invSlotQuat);
              // Alive silk billow during Ch 1 rise (capped safely within 56px Z-gap), restrained during Ch 2 turn, fuller on Ch 3 expand
              const isIntroExpanding = isIntroMoving && introElapsed >= INTRO_EXPAND_START;
              const riseStart = introRiseStarts[i];
              const riseLocalT = Math.max(
                0,
                Math.min(1, (introElapsed - riseStart) / INTRO_RISE_DURATION),
              );
              const isIntroRising = isIntroMoving && riseLocalT > 0.01 && riseLocalT < 0.99;
              const amp = isIntroMoving
                ? isIntroExpanding
                  ? 0.74
                  : isIntroRising
                    ? 0.62
                    : 0.34
                : 0.65;
              const localDx = worldDeltaVec.x * amp;
              const localDy = worldDeltaVec.y * amp;
              const localDz =
                worldDeltaVec.z *
                (isIntroMoving ? (isIntroExpanding ? 0.52 : isIntroRising ? 0.44 : 0.22) : 0.42);
              record.cloth.centerX -= localDx;
              record.cloth.centerY -= localDy;
              record.cloth.centerZ -= localDz;
              for (let p = 0; p < record.cloth.count; p++) {
                const o = p * 3;
                record.cloth.pos[o] -= localDx;
                record.cloth.pos[o + 1] -= localDy;
                record.cloth.pos[o + 2] -= localDz;
              }

              // Aerodynamic silk wave as each sheet rises through the air (catches studio highlights cleanly)
              if (isIntroRising) {
                const riseWave = Math.sin(riseLocalT * Math.PI);
                const halfW = record.width * 0.5;
                const halfH = record.height * 0.5;
                record.cloth.wake();
                for (let p = 0; p < record.cloth.count; p++) {
                  if (record.cloth.invMass[p] === 0) continue;
                  const nx = record.cloth.homeX[p] / halfW;
                  const ny = record.cloth.homeY[p] / halfH;
                  const bottomTrail = Math.max(0, (1 - ny) * 0.5);
                  const edgeFactor = Math.min(1, (nx * nx + ny * ny) * 0.62);
                  const ripple = Math.sin(riseLocalT * 9.0 + nx * 2.1 - ny * 2.5 + introRank * 0.7);
                  const o = p * 3;
                  record.cloth.vel[o + 2] +=
                    (bottomTrail * 290 + ripple * edgeFactor * 360) * riseWave * dt;
                }
              }
            }
            if (isHeroFocused && Math.abs(readDelta) > 0.0002) {
              const breezeDz = readDelta * 180;
              record.cloth.centerZ -= breezeDz;
              for (let p = 0; p < record.cloth.count; p++) {
                record.cloth.pos[p * 3 + 2] -= breezeDz;
              }
            }
          } else if (Math.abs(deltaSlotX) > 0.001) {
            const localDx = deltaSlotX * cosTurn;
            const localDz = -deltaSlotX * sinTurn * 0.42;
            record.cloth.centerX -= localDx;
            record.cloth.centerZ -= localDz;
            for (let p = 0; p < record.cloth.count; p++) {
              const o = p * 3;
              record.cloth.pos[o] -= localDx;
              record.cloth.pos[o + 2] -= localDz;
            }
          }

          const activeBrush = brushedRecord === record ? brushedInput : null;

          const stillAwake = record.cloth.step(
            dt,
            0,
            0,
            0,
            clothWaveScale,
            resolvedSoftness,
            activeBrush,
            isIntroMoving ? 2 : CLOTH_SUBSTEPS,
            true,
          );
          if (stillAwake || wasAwake) {
            record.cloth.syncToGeometry(record.plateGeometry);
          }
          if (stillAwake) {
            anyNeedsAnimation = true;
          }
        }

        const focusDim = isHeroFocused ? 0 : heroEased;
        record.plateMesh.renderOrder = isHeroFocused ? 5 : 2;
        record.plateMaterial.uniforms.uOpacity.value = 1;
        record.plateMaterial.uniforms.uDim.value = focusDim;
        record.plateMaterial.uniforms.uWeaveSheen.value = DEFAULT_WEAVE_SHEEN;
      }

      // Step interactive XPBD hover brush physics on both 3D title cards
      // (GPU vertex shader cleanly drives the Pin-Catch Drop whip-wave + continuous 3-harmonic silk banner wave)
      for (let tIdx = 0; tIdx < titleCards.length; tIdx++) {
        const tc = titleCards[tIdx];
        if (!tc.mesh.visible) continue;

        if (prefersReducedMotion) {
          tc.cloth.placeFlat(0, 0, 0);
          tc.cloth.syncToGeometry(tc.geometry);
        } else {
          const tWasAwake = tc.cloth.awake;
          const titleBrush: SurfaceBrushInput | null =
            activeTitleBrush === tc && activeBrushSpeed > 10
              ? {
                  localX: activeBrushLocalX,
                  localY: activeBrushLocalY,
                  vx: activeBrushVx,
                  vy: activeBrushVy,
                  speed: activeBrushSpeed,
                  reach: tc.width * 0.24,
                }
              : null;

          if (titleBrush) {
            tc.cloth.wake();
          }

          if (tc.cloth.awake || tWasAwake) {
            const tStillAwake = tc.cloth.step(
              dt,
              0,
              0,
              0,
              clothWaveScale * 0.85,
              resolvedSoftness * 0.82,
              titleBrush,
              2,
              true,
            );
            if (tStillAwake || tWasAwake) {
              tc.cloth.syncToGeometry(tc.geometry);
            }
          }
        }
      }

      // Step subtle paper-cloth XPBD physics on the right-hand WebGL folio (real 3D page-turn air billow)
      if (folioVisible) {
        const curFX = folioGroup.position.x;
        const curFY = folioGroup.position.y;
        const curFZ = folioGroup.position.z;
        const dFX = folioWasVisible ? curFX - prevFolioWorldX : 0;
        const dFY = folioWasVisible ? curFY - prevFolioWorldY : 0;
        const dFZ = folioWasVisible ? curFZ - prevFolioWorldZ : 0;
        prevFolioWorldX = curFX;
        prevFolioWorldY = curFY;
        prevFolioWorldZ = curFZ;
        folioWasVisible = true;

        if (prefersReducedMotion) {
          folioCloth.placeFlat(0, 0, 0);
          folioCloth.syncToGeometry(folioGeometry);
        } else {
          const folioWasAwake = folioCloth.awake;
          const folioInFlight = prefersReducedMotion ? 0 : Math.sin(folioFocusT * Math.PI);
          const moveSpeed = Math.sqrt(dFX * dFX + dFY * dFY + dFZ * dFZ) / Math.max(dt, 0.004);
          if (
            Math.abs(dFX) + Math.abs(dFY) + Math.abs(dFZ) > 0.005 ||
            Math.abs(folioScrollDeltaPx) > 0.01
          ) {
            folioWorldDelta.set(dFX, dFY, dFZ);
            folioInvQuat.copy(folioGroup.quaternion).invert();
            folioWorldDelta.applyQuaternion(folioInvQuat);
            const flightAmp = 1 + folioInFlight * 0.65;
            const localDx = folioWorldDelta.x * 0.64 * flightAmp;
            const localDy = folioWorldDelta.y * 0.62 * flightAmp + folioScrollDeltaPx * 0.14;
            const localDz = folioWorldDelta.z * 0.68 * flightAmp + folioScrollDeltaPx * 0.045;
            folioCloth.centerX -= localDx;
            folioCloth.centerY -= localDy;
            folioCloth.centerZ -= localDz;
            for (let p = 0; p < folioCloth.count; p++) {
              const o = p * 3;
              folioCloth.pos[o] -= localDx;
              folioCloth.pos[o + 1] -= localDy;
              folioCloth.pos[o + 2] -= localDz;
            }

            // Diagonal air-cushion cupping & trailing-edge whip during flight (settles to calm paper at rest)
            if (folioInFlight > 0.02 && moveSpeed > 30) {
              const halfW = FOLIO_PLANE_WIDTH * 0.5;
              const halfH = FOLIO_PLANE_HEIGHT * 0.5;
              const speedFactor = Math.min(moveSpeed / 950, 1.4) * folioInFlight;
              const dirSign = focusedIndex !== null ? 1 : -1;
              folioCloth.wake();
              for (let p = 0; p < folioCloth.count; p++) {
                if (folioCloth.invMass[p] === 0) continue;
                const nx = folioCloth.homeX[p] / halfW;
                const ny = folioCloth.homeY[p] / halfH;
                const edgeSq = Math.min(1, (nx * nx + ny * ny) * 0.55);
                // Trailing top-right corner lags behind & lifts; leading bottom-left cuts forward
                const diagBias = (nx + ny) * 0.5 * dirSign;
                const flutter = Math.sin(folioFocusT * 12.5 + nx * 1.8 - ny * 1.4) * 0.35;
                const o = p * 3;
                folioCloth.vel[o + 2] +=
                  (edgeSq * 420 + diagBias * 560 + flutter * edgeSq * 380) * speedFactor * dt;
              }
            }
          }

          const folioStillAwake = folioCloth.step(
            dt,
            0,
            0,
            0,
            clothWaveScale * (0.72 + folioInFlight * 0.88),
            resolvedSoftness * (0.56 + folioInFlight * 0.58),
            folioBrushInput,
            CLOTH_SUBSTEPS,
            true,
          );
          if (folioStillAwake || folioWasAwake) {
            folioCloth.syncToGeometry(folioGeometry);
          }
          if (folioStillAwake) {
            anyNeedsAnimation = true;
          }
        }
      } else {
        folioWasVisible = false;
      }

      renderer.render(scene, camera);
      if (!introDone) {
        startLoop();
      }

      if (anyNeedsAnimation) {
        animationFrameId = requestAnimationFrame(renderLoop);
      } else {
        animationFrameId = 0;
      }
    };

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (!introDone) {
        introDone = true;
        titleRevealed = true;
        root.dataset.titleVisible = "true";
      }
      if (focusedIndex !== null) {
        folioTargetPx = Math.max(
          0,
          Math.min(folioMaxScrollCanvasPx, folioTargetPx + event.deltaY * 2.3),
        );
        startLoop();
        return;
      }

      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      inertiaVelocity = 0;
      targetProgress += delta * WHEEL_TO_SPREAD_RATIO;
      startLoop();
    };

    const handlePointerEnter = () => {
      refreshRootBounds();
      pointerInside = true;
    };

    const handlePointerDown = (event: PointerEvent) => {
      refreshRootBounds();
      if (!introDone) {
        introDone = true;
        titleRevealed = true;
        root.dataset.titleVisible = "true";
      }
      isDragging = true;
      inertiaVelocity = 0;
      dragVelocity = 0;
      lastDragTime = performance.now();
      dragStartX = event.clientX;
      dragStartY = event.clientY;
      lastDragX = event.clientX;
      lastDragY = event.clientY;
      pointerClientX = event.clientX;
      pointerClientY = event.clientY;
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!pointerInside) {
        prevPointerClientX = event.clientX;
        prevPointerClientY = event.clientY;
        hasPrevPointer = true;
      }
      pointerInside = true;
      pointerClientX = event.clientX;
      pointerClientY = event.clientY;

      if (isDragging && focusedIndex === null) {
        const now = performance.now();
        const moveDt = Math.max((now - lastDragTime) / 1000, 0.004);
        lastDragTime = now;
        const dx = lastDragX - event.clientX;
        const dy = lastDragY - event.clientY;
        lastDragX = event.clientX;
        lastDragY = event.clientY;
        const dominant = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
        const deltaSpread = dominant * DRAG_TO_SPREAD_RATIO;
        targetProgress += deltaSpread;
        const instVel = Math.max(-10, Math.min(10, deltaSpread / moveDt));
        dragVelocity = dragVelocity * 0.65 + instVel * 0.35;
      }

      startLoop();
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;

      const travel = Math.hypot(event.clientX - dragStartX, event.clientY - dragStartY);
      if (travel > CLICK_MAX_DRAG_PX) {
        if (focusedIndex === null && performance.now() - lastDragTime < 90) {
          inertiaVelocity = dragVelocity * DRAG_INERTIA_GAIN;
        }
        dragVelocity = 0;
        startLoop();
        return;
      }

      pointerNdc.x = ((event.clientX - rootLeft) / viewportWidth) * 2 - 1;
      pointerNdc.y = -((event.clientY - rootTop) / viewportHeight) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      let clickedRecord: MarqueePlateRecord | null = null;
      let bestClickDistSq = Infinity;

      for (let i = 0; i < records.length; i++) {
        const record = records[i];
        if (!record.plateMesh.visible) continue;
        if (focusedIndex !== null && focusedIndex !== i) continue;

        record.slotGroup.updateMatrixWorld();
        planeNormal.set(0, 0, 1).applyQuaternion(record.slotGroup.quaternion);
        if (planeNormal.dot(raycaster.ray.direction) >= -0.05) continue;

        sheetPlane.setFromNormalAndCoplanarPoint(planeNormal, record.slotGroup.position);
        if (!raycaster.ray.intersectPlane(sheetPlane, worldHitCur)) continue;

        localHitPoint.copy(worldHitCur);
        record.slotGroup.worldToLocal(localHitPoint);
        if (
          Math.abs(localHitPoint.x) > record.width * 0.5 ||
          Math.abs(localHitPoint.y) > record.height * 0.5
        ) {
          continue;
        }

        const distSq = raycaster.ray.origin.distanceToSquared(worldHitCur);
        if (distSq < bestClickDistSq) {
          bestClickDistSq = distSq;
          clickedRecord = record;
        }
      }

      if (focusedIndex !== null) {
        let clickedFolio = false;
        if (folioMesh.visible) {
          folioGroup.updateMatrixWorld();
          planeNormal.set(0, 0, 1).applyQuaternion(folioGroup.quaternion);
          if (planeNormal.dot(raycaster.ray.direction) < -0.05) {
            sheetPlane.setFromNormalAndCoplanarPoint(planeNormal, folioGroup.position);
            if (raycaster.ray.intersectPlane(sheetPlane, worldHitCur)) {
              localHitPoint.copy(worldHitCur);
              folioGroup.worldToLocal(localHitPoint);
              if (
                Math.abs(localHitPoint.x) <= FOLIO_PLANE_WIDTH * 0.5 &&
                Math.abs(localHitPoint.y) <= FOLIO_PLANE_HEIGHT * 0.5
              ) {
                clickedFolio = true;
              }
            }
          }
        }
        // Pure gesture exit: clicking empty limestone outside BOTH sheets releases focus
        if (!clickedRecord && !clickedFolio) {
          dismissFocus();
        }
        return;
      }

      if (clickedRecord) {
        // Freeze rail in place, fire air-pressure shockwave through neighbors, and launch hero along 3D Bezier arc
        inertiaVelocity = 0;
        targetProgress = currentProgress;
        heroStartPos.copy(clickedRecord.slotGroup.position);
        heroStartQuat.copy(clickedRecord.slotGroup.quaternion);
        hasHeroStart = true;
        isExitingFocus = false;
        shockwaveOriginIdx = clickedRecord.index;
        shockwaveAge = 0;
        shockwaveFired.fill(0);
        clickedRecord.cloth.wake();
        setFocused(clickedRecord.index);
        startLoop();
      }
    };

    const handlePointerLeave = () => {
      pointerInside = false;
      hasPrevPointer = false;
      isDragging = false;
      startLoop();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && focusedIndex !== null) {
        dismissFocus();
      } else if (
        event.key === "ArrowRight" ||
        event.key === "ArrowDown" ||
        event.key === "PageDown"
      ) {
        if (focusedIndex !== null) {
          stepFocus(1);
        } else {
          targetProgress = Math.round(targetProgress) + 1;
          startLoop();
        }
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp" || event.key === "PageUp") {
        if (focusedIndex !== null) {
          stepFocus(-1);
        } else {
          targetProgress = Math.round(targetProgress) - 1;
          startLoop();
        }
      }
    };

    root.addEventListener("wheel", handleWheel, { passive: false });
    root.addEventListener("pointerenter", handlePointerEnter, { passive: true });
    root.addEventListener("pointerdown", handlePointerDown, { passive: true });
    root.addEventListener("pointermove", handlePointerMove, { passive: true });
    root.addEventListener("pointerup", handlePointerUp, { passive: true });
    root.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("keydown", handleKeyDown);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const nextVisible = entries[0]?.isIntersecting ?? true;
          if (nextVisible !== isVisible) {
            isVisible = nextVisible;
            if (isVisible) {
              startLoop();
            } else {
              stopLoop();
            }
          }
        },
        { threshold: 0.01 },
      );
      observer.observe(root);
    }

    let resizeCommitTimer: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      const next = getContainerSize();
      if (next.width === viewportWidth && next.height === viewportHeight) return;
      viewportWidth = next.width;
      viewportHeight = next.height;
      refreshRootBounds();
      syncCamera();
      syncFocusDock();
      startLoop();

      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      resizeCommitTimer = window.setTimeout(() => {
        resizeCommitTimer = null;
        if (isDisposed) return;
        renderer.setSize(viewportWidth, viewportHeight, false);
        renderer.setPixelRatio(getResolvedDpr());
        renderer.render(scene, camera);
      }, RESIZE_COMMIT_DELAY_MS);
    });
    resizeObserver.observe(root);

    // Pre-compile GLSL shaders & VAOs during calm limestone pre-roll so Frame 1 of Channel 1 has 0ms compile stall
    renderer.compile(scene, camera);
    renderer.render(scene, camera);
    if (!introDone) {
      startLoop();
    }

    return () => {
      isDisposed = true;
      wakeLoopRef.current = () => {};
      stopLoop();
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);

      root.removeEventListener("wheel", handleWheel);
      root.removeEventListener("pointerenter", handlePointerEnter);
      root.removeEventListener("pointerdown", handlePointerDown);
      root.removeEventListener("pointermove", handlePointerMove);
      root.removeEventListener("pointerup", handlePointerUp);
      root.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      observer?.disconnect();
      resizeObserver.disconnect();

      records.forEach((record) => {
        record.slotGroup.remove(record.plateMesh);
        marqueeGroup.remove(record.slotGroup);
        record.plateGeometry.dispose();
        record.plateMaterial.dispose();
      });
      textureCache.forEach((tex) => tex.dispose());
      textureCache.clear();

      titleCards.forEach((tc) => {
        tc.group.remove(tc.mesh);
        scene.remove(tc.group);
        tc.geometry.dispose();
        tc.material.dispose();
        tc.texture.dispose();
      });

      folioGroup.remove(folioMesh);
      scene.remove(folioGroup);
      folioGeometry.dispose();
      folioMaterial.dispose();
      folioTexture.dispose();

      const gl = renderer.getContext();
      renderer.dispose();
      if (root.contains(canvas)) {
        root.removeChild(canvas);
      }
      if (!canvas.isConnected) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }, [rootRef, spreadKey]);
}
