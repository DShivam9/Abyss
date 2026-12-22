"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";

import {
  CARD_GAP,
  CARD_WIDTH,
  INTRO_GLIDE_DURATION,
  LAMBDA_BLUR,
  LAMBDA_BLUR_FADE,
  LAMBDA_CORE,
  LAMBDA_DRIP_IN,
  LAMBDA_DRIP_OUT,
  LAMBDA_HEAD,
  LAMBDA_LENS_APPROACH,
  LAMBDA_LENS_LEAVE,
  LAMBDA_PARALLAX,
  LAMBDA_TAIL,
  LAMBDA_VELOCITY,
  TRACK_PADDING_LEFT,
  type CardController,
  type PlateItem,
} from "./config";

const CARD_BASE_HEIGHT = 720;
const CHROME_VERTICAL_RESERVE_PX = 160;
const MIN_CARD_SCALE = 0.52;

const DRIP_CONFIGS = [
  { cx: 75, sag: 1.0, phase: 0 },
  { cx: 165, sag: 1.45, phase: 1.9 },
  { cx: 275, sag: 0.95, phase: 3.5 },
  { cx: 365, sag: 1.35, phase: 5.1 },
] as const;

interface EngineParams {
  wrapperRef: React.RefObject<HTMLDivElement | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  trackRef: React.RefObject<HTMLDivElement | null>;
  uiTopRef: React.RefObject<HTMLElement | null>;
  uiBottomRef: React.RefObject<HTMLElement | null>;
  plates: PlateItem[];
  scrollSpeed: number;
  parallaxIntensity: number;
  autoDrift?: boolean;
  autoDriftSpeed?: number;
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void;
}

interface DecayFactors {
  parallax: number;
  lensApproach: number;
  lensLeave: number;
  velBlend: number;
  head: number;
  core: number;
  tail: number;
  blur: number;
  blurFade: number;
  dripIn: number;
  dripOut: number;
}

function finalizeCardIntro(controllers: CardController[]) {
  for (let i = 0; i < controllers.length; i++) {
    const ctrl = controllers[i];
    ctrl.textEl.setAttribute("opacity", "1");
    ctrl.topRect.setAttribute("height", ctrl.yTop.toString());
    ctrl.botRect.setAttribute("y", ctrl.yBottom.toString());
    ctrl.botRect.setAttribute("height", (CARD_BASE_HEIGHT - ctrl.yBottom).toString());
    ctrl.tendrils.forEach((tendril) => {
      tendril.setAttribute("rx", "0");
      tendril.setAttribute("ry", "0");
    });
    ctrl.blurEl.setAttribute("stdDeviation", "0");
    ctrl.currentBlur = 0;
    ctrl.lensRadius = 0;
    ctrl.dripProgress = 0;
    ctrl.drips.forEach((drip) => drip.setAttribute("r", "0"));
  }
}

function updateCardIntro(controllers: CardController[], elapsed: number) {
  if (elapsed < 80) return;

  for (let i = 0; i < controllers.length; i++) {
    const ctrl = controllers[i];
    const cardStart = 80 + ctrl.cardIdx * 75;
    const progress = Math.max(0, Math.min(1.0, (elapsed - cardStart) / 1050));
    if (progress <= 0) continue;

    if (progress <= 0.32) {
      const emergeNorm = progress / 0.32;
      ctrl.textEl.setAttribute("opacity", emergeNorm.toFixed(2));
      ctrl.blurEl.setAttribute("stdDeviation", (6.2 * emergeNorm).toFixed(1));
      const rx = (15 * emergeNorm).toFixed(1);
      const ry = (9 * emergeNorm).toFixed(1);
      ctrl.tendrils.forEach((tendril) => {
        tendril.setAttribute("rx", rx);
        tendril.setAttribute("ry", ry);
      });
      ctrl.topRect.setAttribute("height", "0");
      ctrl.botRect.setAttribute("y", String(CARD_BASE_HEIGHT));
      ctrl.botRect.setAttribute("height", "0");
    } else if (progress <= 0.78) {
      ctrl.textEl.setAttribute("opacity", "1");
      const tearNorm = (progress - 0.32) / 0.46;
      const tearEase = 1.0 - Math.pow(1.0 - tearNorm, 2.6);

      const currentTopH = ctrl.yTop * tearEase;
      const currentBotY = CARD_BASE_HEIGHT - (CARD_BASE_HEIGHT - ctrl.yBottom) * tearEase;
      const currentBotH = CARD_BASE_HEIGHT - currentBotY;

      ctrl.topRect.setAttribute("height", currentTopH.toFixed(1));
      ctrl.botRect.setAttribute("y", currentBotY.toFixed(1));
      ctrl.botRect.setAttribute("height", currentBotH.toFixed(1));

      const stretch = 1.0 - Math.pow(tearNorm, 1.4);
      const tendrilRx = Math.max(0, 16 * stretch).toFixed(1);
      const tendrilRy = Math.max(0, 26 * stretch).toFixed(1);
      ctrl.tendrils.forEach((tendril) => {
        tendril.setAttribute("rx", tendrilRx);
        tendril.setAttribute("ry", tendrilRy);
      });
      ctrl.blurEl.setAttribute("stdDeviation", "6.2");
    } else {
      ctrl.textEl.setAttribute("opacity", "1");
      const snapNorm = (progress - 0.78) / 0.22;

      ctrl.topRect.setAttribute("height", ctrl.yTop.toString());
      ctrl.botRect.setAttribute("y", ctrl.yBottom.toString());
      ctrl.botRect.setAttribute("height", (CARD_BASE_HEIGHT - ctrl.yBottom).toString());

      ctrl.tendrils.forEach((tendril) => {
        tendril.setAttribute("rx", "0");
        tendril.setAttribute("ry", "0");
      });

      const remainingBlur = 6.2 * (1.0 - Math.pow(snapNorm, 2.0));
      ctrl.blurEl.setAttribute("stdDeviation", Math.max(0, remainingBlur).toFixed(2));
    }
  }
}

function updateCardVisuals(
  ctrl: CardController,
  cardLeft: number,
  cardRight: number,
  cardTop: number,
  cardBottom: number,
  cardScale: number,
  screenCenter: number,
  visibleRange: number,
  mouseLocalX: number,
  mouseLocalY: number,
  globalNormX: number,
  globalNormY: number,
  isDragging: boolean,
  parallaxIntensity: number,
  dt: number,
  decay: DecayFactors,
) {
  const cardCenterX = (cardLeft + cardRight) * 0.5;
  const hoverMargin = 40 * cardScale;

  // 1. Gooey seam lens (convert pointer to 440x720 SVG viewBox coordinates)
  let targetRadius = 0;
  let lensTargetX = ctrl.coreX;
  let lensTargetY = ctrl.coreY;

  if (
    !isDragging &&
    mouseLocalX >= cardLeft - hoverMargin &&
    mouseLocalX <= cardRight + hoverMargin
  ) {
    const svgX = (mouseLocalX - cardLeft) / cardScale;
    const svgY = (mouseLocalY - cardTop) / cardScale;
    const seamHalfSpan = (ctrl.yBottom - ctrl.yTop) * 0.5 + 46;
    const distY = Math.abs(svgY - ctrl.yMid);

    if (distY < seamHalfSpan && svgX >= 10 && svgX <= 430) {
      const normY = distY / seamHalfSpan;
      const vertEnvelope = 0.5 + 0.5 * Math.cos(normY * Math.PI);
      const edgeDistX = Math.min(svgX - 10, 430 - svgX);
      const horizEnvelope = Math.min(1.0, Math.max(0.0, edgeDistX / 36));
      targetRadius = 50 * Math.pow(vertEnvelope * horizEnvelope, 1.3);
      lensTargetX = Math.max(25, Math.min(415, svgX));
      lensTargetY = Math.max(ctrl.yTop - 12, Math.min(ctrl.yBottom + 12, svgY));
    }
  }

  const radiusDecay = targetRadius > ctrl.lensRadius ? decay.lensApproach : decay.lensLeave;
  ctrl.lensRadius += (targetRadius - ctrl.lensRadius) * radiusDecay;

  if (ctrl.lensRadius > 0.15) {
    ctrl.vx += (lensTargetX - ctrl.lastX - ctrl.vx) * decay.velBlend;
    ctrl.vy += (lensTargetY - ctrl.lastY - ctrl.vy) * decay.velBlend;
    ctrl.lastX = lensTargetX;
    ctrl.lastY = lensTargetY;

    const speed = Math.hypot(ctrl.vx, ctrl.vy);
    ctrl.headX += (lensTargetX - ctrl.headX) * decay.head;
    ctrl.headY += (lensTargetY - ctrl.headY) * decay.head;
    ctrl.coreX += (lensTargetX - ctrl.coreX) * decay.core;
    ctrl.coreY += (lensTargetY - ctrl.coreY) * decay.core;
    ctrl.tailX += (ctrl.coreX - ctrl.tailX) * decay.tail;
    ctrl.tailY += (ctrl.coreY - ctrl.tailY) * decay.tail;

    ctrl.wobblePhase += dt * 3.5;
    const wobble = Math.sin(ctrl.wobblePhase) * 1.5;
    const stretch = Math.min(1.35, 1.0 + speed * 0.03);
    const headR = Math.max(0, (ctrl.lensRadius * 0.72 + wobble * 0.4) / stretch);
    const coreR = Math.max(0, ctrl.lensRadius + wobble);
    const tailR = Math.max(0, (ctrl.lensRadius * 0.58 - wobble * 0.3) * stretch);

    const targetBlur = Math.min(6.2, (ctrl.lensRadius / 50) * 6.2);
    ctrl.currentBlur += (targetBlur - ctrl.currentBlur) * decay.blur;

    ctrl.lensHead.setAttribute("cx", ctrl.headX.toFixed(1));
    ctrl.lensHead.setAttribute("cy", ctrl.headY.toFixed(1));
    ctrl.lensHead.setAttribute("r", headR.toFixed(1));

    ctrl.lensCore.setAttribute("cx", ctrl.coreX.toFixed(1));
    ctrl.lensCore.setAttribute("cy", ctrl.coreY.toFixed(1));
    ctrl.lensCore.setAttribute("r", coreR.toFixed(1));

    ctrl.lensTail.setAttribute("cx", ctrl.tailX.toFixed(1));
    ctrl.lensTail.setAttribute("cy", ctrl.tailY.toFixed(1));
    ctrl.lensTail.setAttribute("r", tailR.toFixed(1));

    ctrl.wasLensActive = true;
  } else if (ctrl.wasLensActive) {
    ctrl.currentBlur += (0 - ctrl.currentBlur) * decay.blurFade;
    if (ctrl.currentBlur < 0.06) {
      ctrl.lensRadius = 0;
      ctrl.currentBlur = 0;
      ctrl.lensHead.setAttribute("r", "0");
      ctrl.lensCore.setAttribute("r", "0");
      ctrl.lensTail.setAttribute("r", "0");
      ctrl.wasLensActive = false;
    } else {
      const fadeR = Math.max(0, (ctrl.currentBlur / 6.2) * 5.0);
      ctrl.lensCore.setAttribute("r", fadeR.toFixed(1));
    }
  }

  // 2. Border drips on card hover
  const isCardHovered =
    !isDragging &&
    mouseLocalX >= cardLeft &&
    mouseLocalX <= cardRight &&
    mouseLocalY >= cardTop &&
    mouseLocalY <= cardBottom;

  const dripDecay = isCardHovered ? decay.dripIn : decay.dripOut;
  ctrl.dripProgress += ((isCardHovered ? 1.0 : 0.0) - ctrl.dripProgress) * dripDecay;

  if (ctrl.dripProgress > 0.015) {
    ctrl.dripTimer += dt;
    for (let j = 0; j < DRIP_CONFIGS.length; j++) {
      const cfg = DRIP_CONFIGS[j];
      const wobble = Math.sin(ctrl.dripTimer * 2.2 + cfg.phase) * 2.2;
      const dripY = ctrl.dripEdgeY + ctrl.dripProgress * 22.0 * cfg.sag + wobble;
      const dripR = Math.max(0, ctrl.dripProgress * (8.5 + cfg.sag * 2.5));
      ctrl.drips[j].setAttribute("cx", cfg.cx.toString());
      ctrl.drips[j].setAttribute("cy", dripY.toFixed(1));
      ctrl.drips[j].setAttribute("r", dripR.toFixed(1));
    }
  } else if (ctrl.drips[0]?.getAttribute("r") !== "0") {
    ctrl.drips.forEach((drip) => drip.setAttribute("r", "0"));
  }

  const targetGooBlur = Math.max(ctrl.currentBlur, ctrl.dripProgress * 5.6);
  if (targetGooBlur > 0.05) {
    ctrl.blurEl.setAttribute("stdDeviation", targetGooBlur.toFixed(2));
  } else if (ctrl.blurEl.getAttribute("stdDeviation") !== "0") {
    ctrl.blurEl.setAttribute("stdDeviation", "0");
  }

  // 3. Mouse + scroll parallax inside card frame
  let targetMousePX = 0;
  let targetMousePY = 0;
  if (!isDragging && mouseLocalX > -500) {
    const distToCard = Math.abs(mouseLocalX - cardCenterX);
    const focus = Math.max(0.7, 1.0 - Math.min(1.0, distToCard / 700) * 0.3);
    targetMousePX = globalNormX * 14.0 * focus;
    targetMousePY = globalNormY * 14.0 * focus;
  }

  ctrl.mouseParallaxX += (targetMousePX - ctrl.mouseParallaxX) * decay.parallax;
  ctrl.mouseParallaxY += (targetMousePY - ctrl.mouseParallaxY) * decay.parallax;

  const distFromCenter = cardCenterX - screenCenter;
  let scrollShiftX = 0;
  if (Math.abs(distFromCenter) < visibleRange && parallaxIntensity > 0) {
    scrollShiftX = (-distFromCenter / screenCenter) * parallaxIntensity;
  }

  const totalX = Math.round((scrollShiftX + ctrl.mouseParallaxX) * 10) / 10;
  const totalY = Math.round(ctrl.mouseParallaxY * 10) / 10;
  ctrl.parallaxLayer.style.transform = `translate3d(${totalX}px, ${totalY}px, 0)`;
}

export function useGooeyLoopEngine({
  wrapperRef,
  containerRef,
  trackRef,
  uiTopRef,
  uiBottomRef,
  plates,
  scrollSpeed,
  parallaxIntensity,
  autoDrift = true,
  autoDriftSpeed = 55,
  onLifecycleChange,
}: EngineParams) {
  const scrollSpeedRef = useRef(scrollSpeed);
  scrollSpeedRef.current = scrollSpeed;
  const parallaxIntensityRef = useRef(parallaxIntensity);
  parallaxIntensityRef.current = parallaxIntensity;
  const autoDriftRef = useRef(autoDrift);
  autoDriftRef.current = autoDrift;
  const autoDriftSpeedRef = useRef(autoDriftSpeed);
  autoDriftSpeedRef.current = autoDriftSpeed;
  const onLifecycleChangeRef = useRef(onLifecycleChange);
  onLifecycleChangeRef.current = onLifecycleChange;

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const container = containerRef.current;
    const track = trackRef.current;
    if (typeof window === "undefined" || !wrapper || !container || !track) return;

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    onLifecycleChangeRef.current?.("discovery");

    // Responsive container metrics (keeps 1:1 desktop look, scales cleanly on laptops)
    let containerWidth = Math.max(container.clientWidth, 1);
    let containerHeight = Math.max(container.clientHeight, 1);
    let cardScale = 1;
    let scaledCardWidth = CARD_WIDTH;
    let scaledCardHeight = CARD_BASE_HEIGHT;
    let scaledPitch = CARD_WIDTH + CARD_GAP;
    let scaledPaddingLeft = TRACK_PADDING_LEFT;
    let cycleWidth = plates.length * scaledPitch;
    let cardTop = (containerHeight - scaledCardHeight) * 0.5;
    let cardBottom = cardTop + scaledCardHeight;

    const syncMetrics = () => {
      const prevCycleWidth = cycleWidth;
      containerWidth = Math.max(container.clientWidth, 1);
      containerHeight = Math.max(container.clientHeight, 1);
      cardScale = Math.min(
        1,
        Math.max(MIN_CARD_SCALE, (containerHeight - CHROME_VERTICAL_RESERVE_PX) / CARD_BASE_HEIGHT),
      );
      wrapper.style.setProperty("--gooey-scale", cardScale.toFixed(4));

      scaledCardWidth = CARD_WIDTH * cardScale;
      scaledCardHeight = CARD_BASE_HEIGHT * cardScale;
      scaledPitch = (CARD_WIDTH + CARD_GAP) * cardScale;
      scaledPaddingLeft = TRACK_PADDING_LEFT * cardScale;
      cycleWidth = plates.length * scaledPitch;
      cardTop = (containerHeight - scaledCardHeight) * 0.5;
      cardBottom = cardTop + scaledCardHeight;

      if (prevCycleWidth > 0 && prevCycleWidth !== cycleWidth && !isIntroActive) {
        const ratio = cycleWidth / prevCycleWidth;
        currentX *= ratio;
        targetX *= ratio;
        dragStartX *= ratio;
      }
    };

    const revealChrome = () => {
      if (uiTopRef.current) {
        uiTopRef.current.classList.add("visible");
        uiTopRef.current.setAttribute("data-visible", "true");
        uiTopRef.current.style.opacity = "1";
      }
      if (uiBottomRef.current) {
        uiBottomRef.current.classList.add("visible");
        uiBottomRef.current.setAttribute("data-visible", "true");
        uiBottomRef.current.style.opacity = "1";
      }
    };

    let isIntroActive = !prefersReducedMotion;
    let introElapsedMs = 0;
    let introWarmupFrames = 0;
    let uiRevealed = false;
    let currentX = 0;
    let targetX = 0;
    let isDragging = false;
    let startX = 0;
    let dragStartX = 0;
    let autoDriftWeight = 0.0;
    let lastUserInteractionTime = 0;

    syncMetrics();

    const introStartX = containerWidth + 60;
    if (prefersReducedMotion) {
      currentX = -cycleWidth;
      targetX = -cycleWidth;
      dragStartX = -cycleWidth;
    } else {
      currentX = introStartX;
      targetX = 0;
    }

    wrapper.style.setProperty("--bg-canvas", "#faf9f7");
    wrapper.style.backgroundColor = "#faf9f7";

    const cardElements = Array.from(track.children) as HTMLDivElement[];
    const allControllers: CardController[] = cardElements.map((card, index) => {
      const cardIdx = index % plates.length;
      const item = plates[cardIdx];
      return {
        card,
        cardIdx,
        parallaxLayer: card.querySelector<SVGGElement>(".parallaxLayer, g[mask] > g")!,
        mouseParallaxX: 0,
        mouseParallaxY: 0,
        topRect: card.querySelector<SVGRectElement>(".m-top")!,
        botRect: card.querySelector<SVGRectElement>(".m-bot")!,
        textEl: card.querySelector<SVGTextElement>(".m-txt")!,
        tendrils: Array.from(card.querySelectorAll<SVGEllipseElement>(".m-t")),
        blurEl: card.querySelector<SVGFEGaussianBlurElement>(".m-blur")!,
        maskGroup: card.querySelector<SVGGElement>(".m-group")!,
        lensHead: card.querySelector<SVGCircleElement>(".m-lens-head")!,
        lensCore: card.querySelector<SVGCircleElement>(".m-lens-core")!,
        lensTail: card.querySelector<SVGCircleElement>(".m-lens-tail")!,
        lensRadius: 0,
        currentBlur: 0,
        headX: 220,
        headY: item.yMid,
        coreX: 220,
        coreY: item.yMid,
        tailX: 220,
        tailY: item.yMid,
        lastX: 220,
        lastY: item.yMid,
        vx: 0,
        vy: 0,
        wobblePhase: Math.random() * Math.PI * 2,
        wasLensActive: false,
        drips: Array.from(card.querySelectorAll<SVGCircleElement>(".m-drip")),
        dripProgress: 0,
        dripTimer: Math.random() * 10,
        dripEdgeY: item.yTop > 0 ? item.yTop : item.yBottom,
        yTop: item.yTop,
        yBottom: item.yBottom,
        yMid: item.yMid,
      };
    });

    if (prefersReducedMotion) {
      finalizeCardIntro(allControllers);
      revealChrome();
      uiRevealed = true;
      onLifecycleChangeRef.current?.("idle");
    }

    // Scoped container pointer tracking
    let mouseLocalX = -9999;
    let mouseLocalY = -9999;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseLocalX = e.clientX - rect.left;
      mouseLocalY = e.clientY - rect.top;
    };
    const handleMouseLeave = () => {
      mouseLocalX = -9999;
      mouseLocalY = -9999;
    };
    container.addEventListener("mousemove", handleMouseMove, { passive: true });
    container.addEventListener("mouseleave", handleMouseLeave, { passive: true });

    // Scoped Lenis virtual scroll on container
    const lenis = new Lenis({
      eventsTarget: container,
      lerp: 0.03,
      wheelMultiplier: 1.0,
      smoothWheel: true,
      autoRaf: false,
    });

    lenis.on("virtual-scroll", (e: { deltaX: number; deltaY: number }) => {
      if (isIntroActive || isDragging) return;
      lastUserInteractionTime = performance.now();
      autoDriftWeight = 0;
      const delta =
        (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * scrollSpeedRef.current;
      targetX -= delta;
    });

    const handleMouseDown = (e: MouseEvent) => {
      if (isIntroActive) return;
      isDragging = true;
      lastUserInteractionTime = performance.now();
      autoDriftWeight = 0;
      startX = e.clientX;
      dragStartX = currentX;
      targetX = currentX;
    };
    const handleDragMove = (e: MouseEvent) => {
      if (isIntroActive || !isDragging) return;
      lastUserInteractionTime = performance.now();
      targetX = dragStartX + (e.clientX - startX);
    };
    const handleMouseUp = () => {
      if (isDragging) lastUserInteractionTime = performance.now();
      isDragging = false;
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (isIntroActive || e.touches.length === 0) return;
      isDragging = true;
      lastUserInteractionTime = performance.now();
      autoDriftWeight = 0;
      startX = e.touches[0].clientX;
      dragStartX = currentX;
      targetX = currentX;
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (isIntroActive || !isDragging || e.touches.length === 0) return;
      lastUserInteractionTime = performance.now();
      targetX = dragStartX + (e.touches[0].clientX - startX);
    };
    const handleTouchEnd = () => {
      if (isDragging) lastUserInteractionTime = performance.now();
      isDragging = false;
    };

    container.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mousemove", handleDragMove, { passive: true });
    window.addEventListener("mouseup", handleMouseUp);
    container.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd);

    const resizeObserver = new ResizeObserver(syncMetrics);
    resizeObserver.observe(container);

    let lastTime = performance.now();
    let lastRenderedX: number | null = null;
    let animId = 0;
    let isVisible = true;
    let isDisposed = false;

    const stopLoop = () => {
      if (animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      }
    };

    const startLoop = () => {
      if (isDisposed || !isVisible || document.hidden) return;
      lastTime = performance.now();
      if (!animId) animId = requestAnimationFrame(render);
    };

    const render = (time: number) => {
      if (isDisposed || !isVisible || document.hidden) {
        animId = 0;
        return;
      }

      const dt = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      lenis.raf(time);

      if (isIntroActive) {
        // Hold intro at frame 0 for 2 settle frames so mount/image decode never skips early glide.
        if (introWarmupFrames < 2) {
          introWarmupFrames += 1;
        } else {
          introElapsedMs += dt * 1000;
        }
        const elapsed = introElapsedMs;
        const glideProgress = Math.min(1.0, elapsed / INTRO_GLIDE_DURATION);
        const ease = 1.0 - Math.pow(1.0 - glideProgress, 4.4);
        currentX = introStartX * (1.0 - ease);
        targetX = currentX;

        if (elapsed > 900 && !uiRevealed) {
          uiRevealed = true;
          revealChrome();
        }

        updateCardIntro(allControllers, elapsed);

        if (elapsed >= INTRO_GLIDE_DURATION) {
          isIntroActive = false;
          finalizeCardIntro(allControllers);
          currentX -= cycleWidth;
          targetX = currentX;
          dragStartX = currentX;
          if (!uiRevealed) {
            uiRevealed = true;
            revealChrome();
          }
          onLifecycleChangeRef.current?.("idle");
        }
      } else {
        if (autoDriftRef.current && !prefersReducedMotion) {
          const isUserInteracting = isDragging || time - lastUserInteractionTime < 800;
          if (isUserInteracting) {
            autoDriftWeight = 0.0;
          } else {
            autoDriftWeight += (1.0 - autoDriftWeight) * (1.0 - Math.exp(-2.2 * dt));
          }
          if (!isDragging && autoDriftWeight > 0.001) {
            targetX -= autoDriftSpeedRef.current * dt * autoDriftWeight;
          }
        } else {
          autoDriftWeight = 0.0;
        }

        const dist = targetX - currentX;
        const absDist = Math.abs(dist);
        if (prefersReducedMotion || (absDist < 0.04 && !isDragging)) {
          currentX = targetX;
        } else {
          const lerpFactor = 1.0 - Math.exp(-3.0 * dt);
          const ease =
            absDist < 0.8 ? Math.min(1.0, lerpFactor * (1.0 + (0.8 - absDist) * 1.5)) : lerpFactor;
          currentX += dist * ease;
        }

        if (currentX < -cycleWidth * 2) {
          currentX += cycleWidth;
          targetX += cycleWidth;
          dragStartX += cycleWidth;
        } else if (currentX > -cycleWidth) {
          currentX -= cycleWidth;
          targetX -= cycleWidth;
          dragStartX -= cycleWidth;
        }
      }

      const roundedX = Math.round(currentX * 10) / 10;
      if (roundedX !== lastRenderedX) {
        lastRenderedX = roundedX;
        track.style.transform = `translate3d(${roundedX}px, 0, 0)`;
      }

      if (!prefersReducedMotion) {
        const screenCenter = containerWidth * 0.5;
        const screenCenterY = containerHeight * 0.5;
        const visibleRange = containerWidth * 0.95;

        const decay: DecayFactors = {
          parallax: 1.0 - Math.exp(-LAMBDA_PARALLAX * dt),
          lensApproach: 1.0 - Math.exp(-LAMBDA_LENS_APPROACH * dt),
          lensLeave: 1.0 - Math.exp(-LAMBDA_LENS_LEAVE * dt),
          velBlend: 1.0 - Math.exp(-LAMBDA_VELOCITY * dt),
          head: 1.0 - Math.exp(-LAMBDA_HEAD * dt),
          core: 1.0 - Math.exp(-LAMBDA_CORE * dt),
          tail: 1.0 - Math.exp(-LAMBDA_TAIL * dt),
          blur: 1.0 - Math.exp(-LAMBDA_BLUR * dt),
          blurFade: 1.0 - Math.exp(-LAMBDA_BLUR_FADE * dt),
          dripIn: 1.0 - Math.exp(-LAMBDA_DRIP_IN * dt),
          dripOut: 1.0 - Math.exp(-LAMBDA_DRIP_OUT * dt),
        };

        let globalNormX = 0;
        let globalNormY = 0;
        if (!isDragging && mouseLocalX > -500 && mouseLocalY > -500) {
          const clampedX = Math.max(
            -1.0,
            Math.min(1.0, (mouseLocalX - screenCenter) / screenCenter),
          );
          const clampedY = Math.max(
            -1.0,
            Math.min(1.0, (mouseLocalY - screenCenterY) / screenCenterY),
          );
          globalNormX = Math.sign(clampedX) * Math.pow(Math.abs(clampedX), 1.25);
          globalNormY = Math.sign(clampedY) * Math.pow(Math.abs(clampedY), 1.25);
        }

        const activeParallax = parallaxIntensityRef.current;

        for (let i = 0; i < allControllers.length; i++) {
          const cardLeft = scaledPaddingLeft + i * scaledPitch + currentX;
          const cardRight = cardLeft + scaledCardWidth;
          if (cardRight < -60 || cardLeft > containerWidth + 60) continue;

          updateCardVisuals(
            allControllers[i],
            cardLeft,
            cardRight,
            cardTop,
            cardBottom,
            cardScale,
            screenCenter,
            visibleRange,
            mouseLocalX,
            mouseLocalY,
            globalNormX,
            globalNormY,
            isDragging,
            activeParallax,
            dt,
            decay,
          );
        }
      }

      animId = requestAnimationFrame(render);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const nextVisible = entries[0]?.isIntersecting ?? true;
          if (nextVisible !== isVisible) {
            isVisible = nextVisible;
            if (isVisible) startLoop();
            else stopLoop();
          }
        },
        { threshold: 0 },
      );
      observer.observe(wrapper);
    }

    startLoop();

    return () => {
      isDisposed = true;
      stopLoop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      observer?.disconnect();
      resizeObserver.disconnect();
      lenis.destroy();
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseleave", handleMouseLeave);
      container.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mousemove", handleDragMove);
      window.removeEventListener("mouseup", handleMouseUp);
      container.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [wrapperRef, containerRef, trackRef, uiTopRef, uiBottomRef, plates]);
}
