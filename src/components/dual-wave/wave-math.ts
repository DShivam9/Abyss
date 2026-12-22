import {
  BAKED_CORNER_ALIGNMENT,
  BAKED_HORIZON_CURVATURE,
  BAKED_VELOCITY_SQUEEZE,
  ENTRANCE_DURATION_MS,
  ENTRANCE_EASE_POWER,
  HOVER_RADIUS_PX,
  HOVER_Z_LIFT,
  ITEM_HEIGHT,
  MOUSE_PARALLAX_PX,
  OFFSCREEN_CULL_MARGIN,
  RIGHT_COLUMN_DELAY_MS,
  SPIN_DISTANCE,
} from "./config";

export function computeCenterImageWidth(containerWidth: number, isFullscreen: boolean): number {
  return isFullscreen
    ? Math.min(420, Math.max(280, Math.round(containerWidth * 0.28)))
    : Math.min(330, Math.max(240, Math.round(containerWidth * 0.24)));
}

export interface WaveFrameParams {
  now: number;
  entranceElapsedMs: number;
  containerWidth: number;
  containerHeight: number;
  isFullscreen: boolean;
  waveRange: number;
  spacing: number;
  wavePattern: "barrel" | "horizon";
  maxRotation: number;
  reducedMotion: boolean;
  smoothOffsetLeft: number;
  smoothOffsetRight: number;
  scrollVelocity: number;
  smoothMouseX: number;
  smoothMouseY: number;
  displayCount: number;
  leftColumnCount: number;
  rightColumnCount: number;
  activeIdx: number;
  itemElements: (HTMLDivElement | null)[];
  centerImageFrame: HTMLDivElement | null;
}

export interface WaveFrameResult {
  closestIdx: number;
  minCenterDistance: number;
  entranceProgress: number;
}

export function applyWaveFrame(params: WaveFrameParams): WaveFrameResult {
  const {
    now,
    entranceElapsedMs,
    containerWidth,
    containerHeight,
    isFullscreen,
    waveRange,
    spacing,
    wavePattern,
    maxRotation,
    reducedMotion,
    smoothOffsetLeft,
    smoothOffsetRight,
    scrollVelocity,
    smoothMouseX,
    smoothMouseY,
    displayCount,
    leftColumnCount,
    rightColumnCount,
    activeIdx,
    itemElements,
    centerImageFrame,
  } = params;

  const mouseOffsetX = smoothMouseX * MOUSE_PARALLAX_PX;
  const mouseOffsetY = smoothMouseY * MOUSE_PARALLAX_PX;

  const entranceElapsed = Math.max(0, entranceElapsedMs);
  const entranceProgress = reducedMotion
    ? 1.0
    : Math.min(1.0, entranceElapsed / ENTRANCE_DURATION_MS);
  const spinEase = 1 - Math.pow(1 - entranceProgress, ENTRANCE_EASE_POWER);
  const rollIn = 1.0 - spinEase;

  const rightElapsed = Math.max(0, entranceElapsed - RIGHT_COLUMN_DELAY_MS);
  const rightProgress = reducedMotion ? 1.0 : Math.min(1.0, rightElapsed / ENTRANCE_DURATION_MS);
  const rightRollIn = 1.0 - (1 - Math.pow(1 - rightProgress, ENTRANCE_EASE_POWER));

  const instantSpinSpeed =
    rollIn > 0.001
      ? (SPIN_DISTANCE *
          ENTRANCE_EASE_POWER *
          Math.pow(rollIn, (ENTRANCE_EASE_POWER - 1) / ENTRANCE_EASE_POWER)) /
        (ENTRANCE_DURATION_MS / 1000)
      : 0;

  const shutterInsetY = (rollIn * 40).toFixed(1);
  const cardOpacity = Math.min(1.0, entranceProgress * 2.2).toFixed(3);
  const entranceScale = 0.93 + 0.07 * spinEase;
  const entranceFade = Math.min(1.0, entranceProgress * 2.8);

  const velocityMagnitude = Math.min(
    1.0,
    (Math.abs(scrollVelocity) + instantSpinSpeed * 0.45) / 2500,
  );
  const velocityScale = (1.0 - velocityMagnitude * 0.035 * BAKED_VELOCITY_SQUEEZE) * entranceScale;

  if (centerImageFrame) {
    centerImageFrame.style.opacity = cardOpacity;
    centerImageFrame.style.clipPath =
      entranceProgress < 1.0 ? `inset(${shutterInsetY}% 0% ${shutterInsetY}% 0%)` : "none";
    centerImageFrame.style.transform = `translate3d(calc(-50% + ${mouseOffsetX.toFixed(1)}px), calc(-50% + ${mouseOffsetY.toFixed(1)}px), 0) scale(${velocityScale.toFixed(4)})`;
  }

  const imageWidth = computeCenterImageWidth(containerWidth, isFullscreen);
  const gapFromImage = isFullscreen ? 56 : 52;
  const pinchX = imageWidth / 2 + gapFromImage;
  const computedWaveRange =
    (170 + (Math.max(170, containerWidth / 2 - pinchX - 120) - 170) * BAKED_CORNER_ALIGNMENT) *
    (waveRange / 100);

  const ambientDrift = reducedMotion ? 0 : Math.sin(now * 0.0018) * 1.8;
  const mouseContainerX = (smoothMouseX * containerWidth) / 2 + containerWidth / 2;
  const mouseContainerY = (smoothMouseY * containerHeight) / 2 + containerHeight / 2;

  let closestIdx = activeIdx;
  let minCenterDistance = Infinity;

  for (let originalIdx = 0; originalIdx < displayCount; originalIdx += 1) {
    const element = itemElements[originalIdx];
    if (!element) continue;

    const isLeft = originalIdx % 2 === 0;
    const columnIndex = Math.floor(originalIdx / 2);
    const totalSpan = (isLeft ? leftColumnCount : rightColumnCount) * spacing;

    const baseOffset = isLeft
      ? columnIndex * spacing - smoothOffsetLeft
      : columnIndex * spacing + smoothOffsetRight;

    const activeRollIn = isLeft ? rollIn : rightRollIn;
    const entranceTravel = isLeft ? activeRollIn * SPIN_DISTANCE : -activeRollIn * SPIN_DISTANCE;

    const offsetWithSpin = baseOffset + entranceTravel;
    const wrappedOffset =
      ((((offsetWithSpin + totalSpan / 2) % totalSpan) + totalSpan) % totalSpan) - totalSpan / 2;

    let itemY = containerHeight / 2 - ITEM_HEIGHT / 2 + wrappedOffset;
    if (itemY < -OFFSCREEN_CULL_MARGIN || itemY > containerHeight + OFFSCREEN_CULL_MARGIN) {
      if (element.style.visibility !== "hidden") element.style.visibility = "hidden";
      continue;
    }
    if (element.style.visibility !== "visible") element.style.visibility = "visible";

    const centerY = containerHeight / 2;
    const itemCenterY = itemY + ITEM_HEIGHT / 2;
    const distanceToCenter = Math.abs(itemCenterY - centerY);
    const normalizedDistance = Math.min(1.0, distanceToCenter / (centerY || 1));

    if (distanceToCenter < minCenterDistance) {
      minCenterDistance = distanceToCenter;
      closestIdx = originalIdx;
    }

    const normalizedY = (itemY - centerY) / (centerY || 1);
    let baseHorizontalOffset = 0;
    let baseAngle = 0;
    let itemZ = 0;
    let pitchX = 0;

    if (wavePattern === "horizon") {
      const leftSlope = (1.0 - normalizedY) * BAKED_HORIZON_CURVATURE * 0.5;
      const rightSlope = (1.0 + normalizedY) * BAKED_HORIZON_CURVATURE * 0.5;
      baseHorizontalOffset = pinchX + (isLeft ? leftSlope : rightSlope) * computedWaveRange * 0.9;
      baseAngle = (isLeft ? -1 : 1) * normalizedY * maxRotation * 0.8;
    } else {
      const cylinderRadius = Math.max(480, containerHeight * 0.72);
      const theta = wrappedOffset / cylinderRadius;
      itemY = centerY - ITEM_HEIGHT / 2 + Math.sin(theta) * cylinderRadius;
      itemZ = (Math.cos(theta) - 1.0) * cylinderRadius * 0.75;
      pitchX = ((-theta * 180) / Math.PI) * (maxRotation / 8.5);
      const barrelFlare = (1.0 - Math.cos(theta)) * (waveRange * 0.55);
      baseHorizontalOffset = pinchX + barrelFlare;
      baseAngle = Math.sin(theta) * maxRotation * (isLeft ? -0.3 : 0.3);
    }

    const centerFocus = Math.exp(-Math.pow(distanceToCenter / 45, 2));
    const edgeFade =
      normalizedDistance > 0.95 ? Math.max(0, (1.0 - normalizedDistance) / 0.05) : 1.0;
    const opacity = Math.min(1.0, (0.35 + centerFocus * 0.65) * edgeFade);

    const effectiveVelocity =
      scrollVelocity + (isLeft ? instantSpinSpeed * 0.4 : -instantSpinSpeed * 0.4);
    const velocityShear = reducedMotion ? 0 : (effectiveVelocity / 2000) * (isLeft ? -1 : 1);
    const cappedSkew = Math.max(-5, Math.min(5, velocityShear * 6));
    const finalPitchX = reducedMotion ? 0 : pitchX;
    const finalBaseAngle = reducedMotion ? 0 : baseAngle;

    const itemX = isLeft
      ? containerWidth / 2 - baseHorizontalOffset
      : containerWidth / 2 + baseHorizontalOffset;
    const deltaX = mouseContainerX - itemX;
    const deltaY = mouseContainerY - (itemY + ITEM_HEIGHT / 2);
    const distanceToMouseSq = deltaX * deltaX + deltaY * deltaY;
    const hoverProximity = reducedMotion
      ? 0
      : Math.exp(-distanceToMouseSq / (2 * HOVER_RADIUS_PX * HOVER_RADIUS_PX));
    const effectiveZ = itemZ + hoverProximity * HOVER_Z_LIFT;

    const renderedY = itemY + ambientDrift;
    element.style.transform = isLeft
      ? `translate3d(calc(-100% - ${baseHorizontalOffset.toFixed(1)}px), ${renderedY.toFixed(1)}px, ${effectiveZ.toFixed(1)}px) rotateX(${finalPitchX.toFixed(2)}deg) rotate(${finalBaseAngle.toFixed(1)}deg) skewY(${cappedSkew.toFixed(2)}deg)`
      : `translate3d(${baseHorizontalOffset.toFixed(1)}px, ${renderedY.toFixed(1)}px, ${effectiveZ.toFixed(1)}px) rotateX(${finalPitchX.toFixed(2)}deg) rotate(${finalBaseAngle.toFixed(1)}deg) skewY(${cappedSkew.toFixed(2)}deg)`;

    element.style.opacity = Math.min(1.0, (opacity + hoverProximity * 0.25) * entranceFade).toFixed(
      3,
    );

    const textSpan = element.firstElementChild as HTMLElement | null;
    if (textSpan) {
      const textLuma = Math.min(255, Math.round(135 + centerFocus * 120 + hoverProximity * 40));
      textSpan.style.color = `rgb(${textLuma}, ${textLuma}, ${textLuma})`;
    }
  }

  return { closestIdx, minCenterDistance, entranceProgress };
}
