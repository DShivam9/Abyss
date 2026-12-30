import {
  BASE_RECALL_DURATION_SECONDS,
  BASE_RECALL_STEP_SECONDS,
  BUMP_SPRING_DAMPING,
  BUMP_SPRING_STIFFNESS,
  DEAL_BLOOM_DURATION_SECONDS,
  DEAL_FADE_IN_SECONDS,
  DEAL_GLIDE_TAU_SECONDS,
  DEAL_START_SCALE,
  DEAL_TILT_SETTLE_TAU_SECONDS,
  HEAD_ABSORB_DURATION_SECONDS,
  HEAD_SQUARE_HOLD_SECONDS,
  MAX_DEAL_GLIDE_PX_PER_SEC,
  MAX_DEAL_TILT_DEG,
  MAX_REST_TILT_DEG,
  MIN_RECALL_STEP_SECONDS,
  RECEPTION_BUMP_VELOCITY,
  type DeckCard,
} from "./config";

export interface StepDeckTrailParams {
  pool: DeckCard[];
  frameRefs: (HTMLDivElement | null)[];
  pointerPositionRef: { current: { x: number; y: number } };
  dwellDuration: number;
  recallSpeed: number;
  prefersReducedMotion: boolean;
  elapsedSeconds: number;
  nextRecallTimeRef: { current: number };
  dtSeconds: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function easeOutCubic(progress: number): number {
  const remaining = 1 - clamp(progress, 0, 1);
  return 1 - remaining * remaining * remaining;
}

function easeInOutQuart(progress: number): number {
  const clamped = clamp(progress, 0, 1);
  return clamped < 0.5
    ? 8 * clamped * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 4) / 2;
}

function easeInQuart(progress: number): number {
  const clamped = clamp(progress, 0, 1);
  return clamped * clamped * clamped * clamped;
}

function deactivateCard(card: DeckCard, frameElement: HTMLDivElement | null): void {
  card.isActive = false;
  card.lastOpacity = 0;

  if (!frameElement) return;
  frameElement.style.visibility = "hidden";
  frameElement.style.opacity = "0";
  frameElement.style.willChange = "auto";
  frameElement.style.transform = "translate3d(-9999px, -9999px, 0px)";
}

function integrateBumpSpring(
  card: DeckCard,
  dtSeconds: number,
  prefersReducedMotion: boolean,
): void {
  const isSettled =
    prefersReducedMotion ||
    (Math.abs(card.bumpScale) <= 0.0005 && Math.abs(card.bumpVelocity) <= 0.001);

  if (isSettled) {
    card.bumpScale = 0;
    card.bumpVelocity = 0;
    return;
  }

  const springForce =
    -BUMP_SPRING_STIFFNESS * card.bumpScale - BUMP_SPRING_DAMPING * card.bumpVelocity;
  card.bumpVelocity += springForce * dtSeconds;
  card.bumpScale += card.bumpVelocity * dtSeconds;
}

export function createInitialPool(poolSize: number, initialImages: string[]): DeckCard[] {
  return Array.from({ length: poolSize }, (_, index) => ({
    isActive: false,
    state: "dealt",
    spawnOrder: 0,
    src: initialImages.length > 0 ? initialImages[index % initialImages.length] : "",
    x: -9999,
    y: -9999,
    velocityX: 0,
    velocityY: 0,
    rotationDeg: 0,
    restRotationDeg: 0,
    bumpScale: 0,
    bumpVelocity: 0,
    widthPx: 0,
    heightPx: 0,
    lastOpacity: 0,
    ageSeconds: 0,
    phaseElapsedSeconds: 0,
    recallStartX: 0,
    recallStartY: 0,
    recallStartRotationDeg: 0,
    lastTargetX: 0,
    lastTargetY: 0,
    lastTargetRotationDeg: 0,
    targetSlotIdx: -1,
    zIndex: 1,
  }));
}

/**
 * Deals a pooled print onto the table with stroke momentum and subtle hand-dealt tilt.
 */
export function spawnDeckCard(
  card: DeckCard,
  frameElement: HTMLDivElement | null,
  imageElement: HTMLImageElement | null,
  localX: number,
  localY: number,
  deltaX: number,
  deltaY: number,
  cardSizePx: number,
  aspectRatio: number,
  src: string,
  spawnOrder: number,
  prefersReducedMotion: boolean,
): void {
  const safeAspect = aspectRatio > 0 ? aspectRatio : 0.8;
  const sqrtAspect = Math.sqrt(safeAspect);
  const widthPx = Math.round(cardSizePx * sqrtAspect);
  const heightPx = Math.round(cardSizePx / sqrtAspect);
  const didSizeChange = card.widthPx !== widthPx || card.heightPx !== heightPx;

  const dealTilt = clamp(deltaX * 0.11, -MAX_DEAL_TILT_DEG, MAX_DEAL_TILT_DEG);
  // Deterministic resting angle so adjacent prints feel hand-dealt without random jitter
  const restTilt = (((spawnOrder * 37) % 11) / 10 - 0.5) * 2 * MAX_REST_TILT_DEG;

  card.isActive = true;
  card.state = "dealt";
  card.spawnOrder = spawnOrder;
  card.src = src;
  card.widthPx = widthPx;
  card.heightPx = heightPx;
  card.lastOpacity = prefersReducedMotion ? 1 : 0;
  card.x = localX - widthPx * 0.5;
  card.y = localY - heightPx * 0.5;
  card.ageSeconds = 0;
  card.phaseElapsedSeconds = 0;
  card.bumpScale = 0;
  card.bumpVelocity = 0;
  card.targetSlotIdx = -1;
  card.zIndex = 10 + spawnOrder;

  if (prefersReducedMotion) {
    card.velocityX = 0;
    card.velocityY = 0;
    card.rotationDeg = 0;
    card.restRotationDeg = 0;
  } else {
    card.velocityX = clamp(deltaX * 1.35, -MAX_DEAL_GLIDE_PX_PER_SEC, MAX_DEAL_GLIDE_PX_PER_SEC);
    card.velocityY = clamp(deltaY * 1.35, -MAX_DEAL_GLIDE_PX_PER_SEC, MAX_DEAL_GLIDE_PX_PER_SEC);
    card.rotationDeg = dealTilt;
    card.restRotationDeg = restTilt;
  }

  if (imageElement && imageElement.getAttribute("src") !== src) {
    imageElement.src = src;
  }

  if (frameElement) {
    const startScale = prefersReducedMotion ? 1 : DEAL_START_SCALE;
    if (didSizeChange) {
      frameElement.style.width = `${widthPx}px`;
      frameElement.style.height = `${heightPx}px`;
    }
    frameElement.style.zIndex = String(card.zIndex);
    frameElement.style.willChange = "transform, opacity";
    frameElement.style.visibility = "visible";
    frameElement.style.opacity = prefersReducedMotion ? "1" : "0";
    frameElement.style.transform = `translate3d(${card.x.toFixed(1)}px, ${card.y.toFixed(1)}px, 0px) rotate(${card.rotationDeg.toFixed(2)}deg) scale(${startScale.toFixed(3)})`;
  }
}

/**
 * Triggers tail-first card recall so each trailing print glides forward underneath the next print,
 * squaring the entire spread into the head card before it absorbs cleanly into the pointer tip.
 */
function advanceDeckRecall(
  pool: DeckCard[],
  dwellDuration: number,
  recallSpeed: number,
  elapsedSeconds: number,
  nextRecallTimeRef: { current: number },
): void {
  if (elapsedSeconds < nextRecallTimeRef.current) return;

  let dealtCount = 0;
  let recallingCount = 0;
  let squaringIndex = -1;
  let tailIndex = -1;
  let nextIndex = -1;

  for (let index = 0; index < pool.length; index++) {
    const card = pool[index];
    if (!card.isActive) continue;

    if (card.state === "recalling") {
      recallingCount += 1;
      continue;
    }

    if (card.state === "squaring") {
      squaringIndex = index;
      continue;
    }

    if (card.state !== "dealt") continue;
    dealtCount += 1;

    if (tailIndex === -1 || card.spawnOrder < pool[tailIndex].spawnOrder) {
      nextIndex = tailIndex;
      tailIndex = index;
    } else if (nextIndex === -1 || card.spawnOrder < pool[nextIndex].spawnOrder) {
      nextIndex = index;
    }
  }

  // Promote a squaring head card back into the spread only when new cards are dealt
  if (squaringIndex !== -1 && dealtCount > 0) {
    const squaringCard = pool[squaringIndex];
    squaringCard.state = "dealt";
    squaringCard.phaseElapsedSeconds = 0;
    dealtCount += 1;

    if (tailIndex === -1 || squaringCard.spawnOrder < pool[tailIndex].spawnOrder) {
      nextIndex = tailIndex;
      tailIndex = squaringIndex;
    } else if (nextIndex === -1 || squaringCard.spawnOrder < pool[nextIndex].spawnOrder) {
      nextIndex = squaringIndex;
    }
  }

  if (tailIndex === -1) return;

  const tailCard = pool[tailIndex];
  const safeSpeed = Math.max(0.4, recallSpeed);

  if (nextIndex !== -1) {
    if (tailCard.ageSeconds < dwellDuration) return;

    const targetCard = pool[nextIndex];
    tailCard.state = "recalling";
    tailCard.phaseElapsedSeconds = 0;
    tailCard.targetSlotIdx = nextIndex;
    tailCard.recallStartX = tailCard.x;
    tailCard.recallStartY = tailCard.y;
    tailCard.recallStartRotationDeg = tailCard.rotationDeg;
    tailCard.lastTargetX = targetCard.x;
    tailCard.lastTargetY = targetCard.y;
    tailCard.lastTargetRotationDeg = targetCard.rotationDeg;

    const dynamicStep =
      Math.max(MIN_RECALL_STEP_SECONDS, BASE_RECALL_STEP_SECONDS * (9 / Math.max(9, dealtCount))) /
      safeSpeed;
    nextRecallTimeRef.current = elapsedSeconds + dynamicStep;
  } else if (recallingCount === 0 && tailCard.ageSeconds >= dwellDuration) {
    // All trailing cards have seated underneath the head card: trigger crisp square-up snap
    tailCard.state = "squaring";
    tailCard.phaseElapsedSeconds = 0;
    tailCard.restRotationDeg = 0;
    tailCard.bumpVelocity += RECEPTION_BUMP_VELOCITY * 0.7;
  }
}

/**
 * Steps all dealt, recalling, squaring, and absorbing prints by dtSeconds (frame-rate independent).
 * Returns true while any print remains active on the stage.
 */
export function stepDeckTrail({
  pool,
  frameRefs,
  pointerPositionRef,
  dwellDuration,
  recallSpeed,
  prefersReducedMotion,
  elapsedSeconds,
  nextRecallTimeRef,
  dtSeconds,
}: StepDeckTrailParams): boolean {
  advanceDeckRecall(pool, dwellDuration, recallSpeed, elapsedSeconds, nextRecallTimeRef);

  const safeSpeed = Math.max(0.4, recallSpeed);
  const recallDuration = BASE_RECALL_DURATION_SECONDS / safeSpeed;
  const absorbDuration = HEAD_ABSORB_DURATION_SECONDS / safeSpeed;

  // Frame-rate independent exponential damping for deal glide and tilt settle
  const glideDecay = Math.exp(-dtSeconds / DEAL_GLIDE_TAU_SECONDS);
  const tiltAlpha = 1 - Math.exp(-dtSeconds / DEAL_TILT_SETTLE_TAU_SECONDS);
  const squareTiltAlpha = 1 - Math.exp(-dtSeconds / 0.14);

  let hasActiveCard = false;

  for (let index = 0; index < pool.length; index++) {
    const card = pool[index];
    if (!card.isActive) continue;

    card.ageSeconds += dtSeconds;
    const frameElement = frameRefs[index];

    integrateBumpSpring(card, dtSeconds, prefersReducedMotion);

    let scale = 1 + card.bumpScale;
    let opacity = 1;

    if (card.state === "dealt") {
      if (!prefersReducedMotion) {
        card.x += card.velocityX * dtSeconds;
        card.y += card.velocityY * dtSeconds;
        card.velocityX *= glideDecay;
        card.velocityY *= glideDecay;
        card.rotationDeg += (card.restRotationDeg - card.rotationDeg) * tiltAlpha;

        const bloomProgress = clamp(card.ageSeconds / DEAL_BLOOM_DURATION_SECONDS, 0, 1);
        scale =
          DEAL_START_SCALE + (1 - DEAL_START_SCALE) * easeOutCubic(bloomProgress) + card.bumpScale;
        opacity = clamp(card.ageSeconds / DEAL_FADE_IN_SECONDS, 0, 1);
      }
    } else if (card.state === "recalling") {
      card.phaseElapsedSeconds += dtSeconds;
      const recallProgress = clamp(card.phaseElapsedSeconds / recallDuration, 0, 1);
      const target = card.targetSlotIdx >= 0 ? pool[card.targetSlotIdx] : null;

      if (recallProgress >= 1) {
        if (target && target.isActive && !prefersReducedMotion) {
          target.bumpVelocity = Math.min(target.bumpVelocity + RECEPTION_BUMP_VELOCITY, 0.72);
        }
        deactivateCard(card, frameElement);
        continue;
      }

      if (!prefersReducedMotion) {
        if (target && target.isActive) {
          card.lastTargetX = target.x;
          card.lastTargetY = target.y;
          card.lastTargetRotationDeg = target.rotationDeg;
        }

        const eased = easeInOutQuart(recallProgress);
        card.x = card.recallStartX + (card.lastTargetX - card.recallStartX) * eased;
        card.y = card.recallStartY + (card.lastTargetY - card.recallStartY) * eased;
        card.rotationDeg =
          card.recallStartRotationDeg +
          (card.lastTargetRotationDeg - card.recallStartRotationDeg) * eased;

        // Slight tuck scale keeps trailing card 100% solid as it slides underneath the card ahead
        scale = 1 - 0.08 * eased;
        opacity = 1;
      } else {
        opacity = 1 - recallProgress;
      }
    } else if (card.state === "squaring") {
      card.phaseElapsedSeconds += dtSeconds;

      if (!prefersReducedMotion) {
        card.x += card.velocityX * dtSeconds;
        card.y += card.velocityY * dtSeconds;
        card.velocityX *= glideDecay;
        card.velocityY *= glideDecay;
        card.rotationDeg += (0 - card.rotationDeg) * squareTiltAlpha;
      }

      if (card.phaseElapsedSeconds >= HEAD_SQUARE_HOLD_SECONDS) {
        card.state = "absorbing";
        card.phaseElapsedSeconds = 0;
        card.recallStartX = card.x;
        card.recallStartY = card.y;
        card.recallStartRotationDeg = card.rotationDeg;
      }
    } else if (card.state === "absorbing") {
      // Final planar absorb: squared deck glides straight into the pointer tip and scales cleanly to 0
      card.phaseElapsedSeconds += dtSeconds;
      const absorbProgress = clamp(card.phaseElapsedSeconds / absorbDuration, 0, 1);

      if (absorbProgress >= 1) {
        deactivateCard(card, frameElement);
        continue;
      }

      if (!prefersReducedMotion) {
        const eased = easeInQuart(absorbProgress);
        const targetX = pointerPositionRef.current.x - card.widthPx * 0.5;
        const targetY = pointerPositionRef.current.y - card.heightPx * 0.5;

        card.x = card.recallStartX + (targetX - card.recallStartX) * eased;
        card.y = card.recallStartY + (targetY - card.recallStartY) * eased;
        card.rotationDeg = card.recallStartRotationDeg * (1 - eased);
        scale = Math.max(0, 1 - eased);
        opacity = absorbProgress > 0.86 ? 1 - (absorbProgress - 0.86) / 0.14 : 1;
      } else {
        opacity = 1 - absorbProgress;
      }
    }

    hasActiveCard = true;

    if (frameElement) {
      frameElement.style.transform = `translate3d(${card.x.toFixed(1)}px, ${card.y.toFixed(1)}px, 0px) rotate(${card.rotationDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      if (Math.abs(opacity - card.lastOpacity) > 0.002) {
        card.lastOpacity = opacity;
        frameElement.style.opacity = opacity.toFixed(3);
      }
    }
  }

  return hasActiveCard;
}
