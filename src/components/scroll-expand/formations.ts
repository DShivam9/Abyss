import type { RefObject } from "react";

import { SCROLL_EXPAND_MOTION, type ScrollExpandVariant } from "./config";

export interface MatteRectRefs {
  topLeft: RefObject<SVGRectElement | null>;
  topRight: RefObject<SVGRectElement | null>;
  midLeft: RefObject<SVGRectElement | null>;
  hero: RefObject<SVGRectElement | null>;
  midRight: RefObject<SVGRectElement | null>;
  bottomLeft: RefObject<SVGRectElement | null>;
  bottomRight: RefObject<SVGRectElement | null>;
}

export interface FormationRenderContext {
  variant: ScrollExpandVariant;
  stageWidth: number;
  stageHeight: number;
  baseGapPx: number;
  heroSpanPercent: number;
  parallaxDepth: number;
  introProgress: number;
  expandRawProgress: number;
  expandEasedProgress: number;
  matteRects: MatteRectRefs;
  archPathElement: SVGPathElement | null;
}

// C2-continuous smootherstep for velvety acceleration and settle
export function smootherstep(value: number): number {
  const clamped = Math.max(0, Math.min(1, value));
  return clamped * clamped * clamped * (clamped * (clamped * 6 - 15) + 10);
}

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function setRectGeometry(
  rect: SVGRectElement | null,
  x: number,
  y: number,
  width: number,
  height: number,
  cornerRadius: number,
) {
  if (!rect) return;
  rect.setAttribute("x", x.toFixed(1));
  rect.setAttribute("y", y.toFixed(1));
  rect.setAttribute("width", Math.max(0, width).toFixed(1));
  rect.setAttribute("height", Math.max(0, height).toFixed(1));
  rect.setAttribute("rx", cornerRadius.toFixed(1));
  rect.setAttribute("ry", cornerRadius.toFixed(1));
}

function hideRect(rect: SVGRectElement | null) {
  if (!rect) return;
  if (rect.getAttribute("width") === "0") return;
  rect.setAttribute("width", "0");
  rect.setAttribute("height", "0");
}

function hideAllRects(matteRects: MatteRectRefs) {
  hideRect(matteRects.topLeft.current);
  hideRect(matteRects.topRight.current);
  hideRect(matteRects.midLeft.current);
  hideRect(matteRects.hero.current);
  hideRect(matteRects.midRight.current);
  hideRect(matteRects.bottomLeft.current);
  hideRect(matteRects.bottomRight.current);
}

// Semicircular-top museum arch that smoothly flattens into a full-bleed rectangle
function buildArchPath(
  originX: number,
  originY: number,
  width: number,
  height: number,
  topCurveRadius: number,
  bottomCornerRadius: number,
): string {
  const safeWidth = Math.max(0, width);
  const safeHeight = Math.max(0, height);
  if (safeWidth <= 0 || safeHeight <= 0) return "";

  const topRadius = Math.max(0, Math.min(topCurveRadius, safeWidth / 2, safeHeight));
  const bottomRadius = Math.max(
    0,
    Math.min(bottomCornerRadius, safeWidth / 2, Math.max(0, safeHeight - topRadius)),
  );

  const left = originX.toFixed(1);
  const right = (originX + safeWidth).toFixed(1);
  const top = originY.toFixed(1);
  const bottom = (originY + safeHeight).toFixed(1);
  const topRad = topRadius.toFixed(1);
  const botRad = bottomRadius.toFixed(1);

  const topArcLeft =
    topRadius > 0.1
      ? `A ${topRad} ${topRad} 0 0 1 ${(originX + topRadius).toFixed(1)} ${top}`
      : `L ${left} ${top}`;
  const topArcRight =
    topRadius > 0.1
      ? `A ${topRad} ${topRad} 0 0 1 ${right} ${(originY + topRadius).toFixed(1)}`
      : `L ${right} ${top}`;
  const bottomArcRight =
    bottomRadius > 0.1
      ? `A ${botRad} ${botRad} 0 0 1 ${(originX + safeWidth - bottomRadius).toFixed(1)} ${bottom}`
      : `L ${right} ${bottom}`;
  const bottomArcLeft =
    bottomRadius > 0.1
      ? `A ${botRad} ${botRad} 0 0 1 ${left} ${(originY + safeHeight - bottomRadius).toFixed(1)}`
      : `L ${left} ${bottom}`;

  return `M ${left} ${(originY + topRadius).toFixed(1)} ${topArcLeft} L ${(originX + safeWidth - topRadius).toFixed(1)} ${top} ${topArcRight} L ${right} ${(originY + safeHeight - bottomRadius).toFixed(1)} ${bottomArcRight} L ${(originX + bottomRadius).toFixed(1)} ${bottom} ${bottomArcLeft} Z`;
}

// Formation 1: Seven-frame surround opening horizontally to widescreen, then vertically to full-bleed
function renderCenterFormation(
  context: FormationRenderContext,
  gutterPx: number,
  cornerRadius: number,
) {
  const { stageWidth, stageHeight, heroSpanPercent, expandRawProgress, matteRects } = context;

  const horizontalExpand = smootherstep(clampUnit(expandRawProgress / 0.78));
  const verticalExpand = smootherstep(clampUnit((expandRawProgress - 0.24) / 0.76));

  const startHeroWidth = stageWidth * (heroSpanPercent / 100);
  const startHeroHeight = stageHeight * SCROLL_EXPAND_MOTION.ROW_MID_START_HEIGHT_RATIO;

  const heroWidth = startHeroWidth + (stageWidth - startHeroWidth) * horizontalExpand;
  const heroHeight = startHeroHeight + (stageHeight - startHeroHeight) * verticalExpand;
  const heroX = (stageWidth - heroWidth) / 2;
  const heroY = (stageHeight - heroHeight) / 2;

  const halfStageWidth = stageWidth / 2;
  const halfGutter = gutterPx / 2;
  const topRowHeight = Math.max(0, heroY - gutterPx);
  const bottomRowY = heroY + heroHeight + gutterPx;
  const bottomRowHeight = Math.max(0, stageHeight - bottomRowY);
  const leftSideWidth = Math.max(0, heroX - gutterPx);
  const rightSideX = heroX + heroWidth + gutterPx;
  const rightSideWidth = Math.max(0, stageWidth - rightSideX);

  setRectGeometry(matteRects.hero.current, heroX, heroY, heroWidth, heroHeight, cornerRadius);
  setRectGeometry(
    matteRects.midLeft.current,
    -cornerRadius,
    heroY,
    leftSideWidth + cornerRadius,
    heroHeight,
    cornerRadius,
  );
  setRectGeometry(
    matteRects.midRight.current,
    rightSideX,
    heroY,
    rightSideWidth + cornerRadius,
    heroHeight,
    cornerRadius,
  );
  setRectGeometry(
    matteRects.topLeft.current,
    -cornerRadius,
    -cornerRadius,
    halfStageWidth - halfGutter + cornerRadius,
    topRowHeight + cornerRadius,
    cornerRadius,
  );
  setRectGeometry(
    matteRects.topRight.current,
    halfStageWidth + halfGutter,
    -cornerRadius,
    halfStageWidth - halfGutter + cornerRadius,
    topRowHeight + cornerRadius,
    cornerRadius,
  );
  setRectGeometry(
    matteRects.bottomLeft.current,
    -cornerRadius,
    bottomRowY,
    halfStageWidth - halfGutter + cornerRadius,
    bottomRowHeight + cornerRadius,
    cornerRadius,
  );
  setRectGeometry(
    matteRects.bottomRight.current,
    halfStageWidth + halfGutter,
    bottomRowY,
    halfStageWidth - halfGutter + cornerRadius,
    bottomRowHeight + cornerRadius,
    cornerRadius,
  );
}

// Formation 2: Five-pane rotational pinwheel whose four interlocking arms unwind clockwise
function renderPinwheelFormation(
  context: FormationRenderContext,
  gutterPx: number,
  cornerRadius: number,
) {
  const { stageWidth, stageHeight, heroSpanPercent, expandRawProgress, matteRects } = context;

  const heroExpandX = smootherstep(clampUnit(expandRawProgress / 0.88));
  const heroExpandY = smootherstep(clampUnit((expandRawProgress - 0.09) / 0.91));

  const startHeroWidth = stageWidth * (heroSpanPercent / 100);
  const startHeroHeight = stageHeight * 0.56;
  const heroWidth = startHeroWidth + (stageWidth - startHeroWidth) * heroExpandX;
  const heroHeight = startHeroHeight + (stageHeight - startHeroHeight) * heroExpandY;
  const heroX = (stageWidth - heroWidth) / 2;
  const heroY = (stageHeight - heroHeight) / 2;

  // Clockwise tangential retract: Top -> Right -> Bottom -> Left
  const topArmEase = smootherstep(clampUnit(expandRawProgress / 0.78));
  const rightArmEase = smootherstep(clampUnit((expandRawProgress - 0.05) / 0.8));
  const bottomArmEase = smootherstep(clampUnit((expandRawProgress - 0.1) / 0.82));
  const leftArmEase = smootherstep(clampUnit((expandRawProgress - 0.15) / 0.85));

  const topArmX = -cornerRadius + topArmEase * (stageWidth * 0.24);
  const topArmWidth = Math.max(0, heroX + heroWidth - topArmX);
  const topArmHeight = Math.max(
    0,
    heroY - gutterPx - topArmEase * (stageHeight * 0.14) + cornerRadius,
  );

  const rightArmX = heroX + heroWidth + gutterPx + rightArmEase * (stageWidth * 0.14);
  const rightArmY = -cornerRadius + rightArmEase * (stageHeight * 0.24);
  const rightArmWidth = Math.max(0, stageWidth - rightArmX + cornerRadius);
  const rightArmHeight = Math.max(0, heroY + heroHeight - rightArmY);

  const bottomArmY = heroY + heroHeight + gutterPx + bottomArmEase * (stageHeight * 0.14);
  const bottomArmWidth = Math.max(
    0,
    stageWidth - heroX - bottomArmEase * (stageWidth * 0.24) + cornerRadius,
  );
  const bottomArmHeight = Math.max(0, stageHeight - bottomArmY + cornerRadius);

  const leftArmWidth = Math.max(
    0,
    heroX - gutterPx - leftArmEase * (stageWidth * 0.14) + cornerRadius,
  );
  const leftArmHeight = Math.max(
    0,
    stageHeight - heroY - leftArmEase * (stageHeight * 0.24) + cornerRadius,
  );

  setRectGeometry(matteRects.hero.current, heroX, heroY, heroWidth, heroHeight, cornerRadius);
  setRectGeometry(
    matteRects.topLeft.current,
    topArmX,
    -cornerRadius,
    topArmWidth,
    topArmHeight,
    cornerRadius,
  );
  setRectGeometry(
    matteRects.midRight.current,
    rightArmX,
    rightArmY,
    rightArmWidth,
    rightArmHeight,
    cornerRadius,
  );
  setRectGeometry(
    matteRects.bottomRight.current,
    heroX,
    bottomArmY,
    bottomArmWidth,
    bottomArmHeight,
    cornerRadius,
  );
  setRectGeometry(
    matteRects.midLeft.current,
    -cornerRadius,
    heroY,
    leftArmWidth,
    leftArmHeight,
    cornerRadius,
  );
  hideRect(matteRects.topRight.current);
  hideRect(matteRects.bottomLeft.current);
}

// Formation 3: Five rising diagonal columns that ripple level, then draw vertical seams shut
function renderCascadeFormation(context: FormationRenderContext, gutterPx: number) {
  const { stageWidth, stageHeight, expandRawProgress, matteRects } = context;

  const columnRects = [
    matteRects.topLeft.current,
    matteRects.midLeft.current,
    matteRects.hero.current,
    matteRects.midRight.current,
    matteRects.bottomRight.current,
  ];

  const seamFuseEase = smootherstep(clampUnit((expandRawProgress - 0.52) / 0.48));
  const columnGap = gutterPx * (1 - seamFuseEase);
  const outerMargin = gutterPx * (1 - seamFuseEase);
  const columnWidth = Math.max(0, (stageWidth - outerMargin * 2 - columnGap * 4) / 5);

  const startColumnHeight = stageHeight * 0.54;
  const staircaseSpan = stageHeight * 0.3;
  const columnStagger = 0.055;
  const levelWindow = 0.5;
  const columnRadius = SCROLL_EXPAND_MOTION.CORNER_RADIUS_PX * (1 - seamFuseEase * seamFuseEase);

  for (let idx = 0; idx < columnRects.length; idx++) {
    const levelEase = smootherstep(
      clampUnit((expandRawProgress - idx * columnStagger) / levelWindow),
    );
    const diagonalOffset = ((2 - idx) / 2) * (staircaseSpan / 2);
    const startY = (stageHeight - startColumnHeight) / 2 + diagonalOffset;

    const columnX = outerMargin + idx * (columnWidth + columnGap);
    const columnY = startY * (1 - levelEase);
    const columnHeight = startColumnHeight + (stageHeight - startColumnHeight) * levelEase;

    setRectGeometry(
      columnRects[idx],
      columnX,
      columnY,
      columnWidth + 0.6,
      columnHeight,
      columnRadius,
    );
  }

  hideRect(matteRects.topRight.current);
  hideRect(matteRects.bottomLeft.current);
}

// Formation 4: Single semicircular museum arch that widens and flattens cleanly into full-bleed
function renderArchFormation(context: FormationRenderContext, cornerRadius: number) {
  const {
    stageWidth,
    stageHeight,
    heroSpanPercent,
    expandRawProgress,
    matteRects,
    archPathElement,
  } = context;

  const widthExpand = smootherstep(clampUnit(expandRawProgress / 0.92));
  const heightExpand = smootherstep(clampUnit((expandRawProgress - 0.06) / 0.94));
  const curveFlatten = smootherstep(expandRawProgress);

  const maxStartWidth = stageHeight * 0.68;
  const startWidth = Math.min(
    maxStartWidth,
    stageWidth * Math.max(0.28, (heroSpanPercent - 8) / 100),
  );
  const startHeight = stageHeight * 0.78;

  const archWidth = startWidth + (stageWidth - startWidth) * widthExpand;
  const archHeight = startHeight + (stageHeight - startHeight) * heightExpand;
  const archX = (stageWidth - archWidth) / 2;
  const archY = (stageHeight - archHeight) / 2;
  const topCurveRadius = (archWidth / 2) * (1 - curveFlatten);

  if (archPathElement) {
    archPathElement.setAttribute(
      "d",
      buildArchPath(archX, archY, archWidth, archHeight, topCurveRadius, cornerRadius),
    );
  }

  hideAllRects(matteRects);
}

// Dispatch active formation geometry with cohesive entry gap tension
export function renderFormationMask(context: FormationRenderContext) {
  const { variant, baseGapPx, parallaxDepth, introProgress, expandEasedProgress, archPathElement } =
    context;

  const entryGapBreath = (1 - smootherstep(introProgress)) * parallaxDepth;
  const gutterPx = baseGapPx + SCROLL_EXPAND_MOTION.ENTRY_GAP_BREATH_PX * entryGapBreath;
  const cornerRadius =
    SCROLL_EXPAND_MOTION.CORNER_RADIUS_PX * (1 - expandEasedProgress * expandEasedProgress);

  if (variant !== "arch" && archPathElement && archPathElement.getAttribute("d")) {
    archPathElement.setAttribute("d", "");
  }

  if (variant === "arch") {
    renderArchFormation(context, cornerRadius);
  } else if (variant === "pinwheel") {
    renderPinwheelFormation(context, gutterPx, cornerRadius);
  } else if (variant === "cascade") {
    renderCascadeFormation(context, gutterPx);
  } else {
    renderCenterFormation(context, gutterPx, cornerRadius);
  }
}
