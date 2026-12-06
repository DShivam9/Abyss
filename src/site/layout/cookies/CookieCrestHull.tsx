import React from "react";

import { BrandLogo } from "../BrandLogo";

const CREST_HEIGHT = 32;
const CORNER_RADIUS = 22;
const SKIRT_HALF = 68;

export const DEFAULT_SHEET_SIZE = { width: 740, height: 399 };

export function buildCrestSheetPath(width: number, height: number): string {
  const pad = 0.5;
  const r = CORNER_RADIUS;
  const topY = CREST_HEIGHT + pad;
  const leftX = pad;
  const rightX = Math.max(leftX + 2 * r + 40, width - pad);
  const bottomY = Math.max(topY + 2 * r + 40, height - pad);
  const cx = width / 2;
  const skirt = Math.min(SKIRT_HALF, Math.max(32, (rightX - leftX - 2 * r) / 2 - 4));
  const leftShoulder = cx - skirt;
  const rightShoulder = cx + skirt;

  return [
    `M ${leftX} ${topY + r}`,
    `A ${r} ${r} 0 0 1 ${leftX + r} ${topY}`,
    `L ${leftShoulder} ${topY}`,
    `C ${leftShoulder + skirt * 0.5} ${topY} ${cx - skirt * 0.42} ${pad} ${cx} ${pad}`,
    `C ${cx + skirt * 0.42} ${pad} ${rightShoulder - skirt * 0.5} ${topY} ${rightShoulder} ${topY}`,
    `L ${rightX - r} ${topY}`,
    `A ${r} ${r} 0 0 1 ${rightX} ${topY + r}`,
    `L ${rightX} ${bottomY - r}`,
    `A ${r} ${r} 0 0 1 ${rightX - r} ${bottomY}`,
    `L ${leftX + r} ${bottomY}`,
    `A ${r} ${r} 0 0 1 ${leftX} ${bottomY - r}`,
    "Z",
  ].join(" ");
}

export function applySheetHullGeometry(
  svgEl: SVGSVGElement | null,
  pathEl: SVGPathElement | null,
  width: number,
  height: number,
): void {
  if (!svgEl || !pathEl || width <= 0 || height <= 0) {
    return;
  }
  const w = Math.round(width);
  const h = Math.round(height);
  svgEl.setAttribute("width", String(w));
  svgEl.setAttribute("height", String(h));
  svgEl.setAttribute("viewBox", `0 0 ${w} ${h}`);
  pathEl.setAttribute("d", buildCrestSheetPath(w, h));
}

export function CrestMark() {
  return (
    <div className="cookie-sheet-crest-mark" aria-hidden="true">
      <BrandLogo size={20} />
    </div>
  );
}
