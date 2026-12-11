"use client";

import { useEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import * as THREE from "three";

import {
  CAMERA_Z,
  CASCADE_CONSTANTS,
  COMPRESSED_GAP_BASE,
  HERO_EXPAND_SCALE,
  HERO_LIFT_HEIGHT,
  HERO_TARGET_Z,
  HOVER_DRIFT_MULTIPLIER,
  PHOTO_CAPTIONS,
} from "./config";
import { disposeCascadeScene, loadCardsAndTextures, type CardObject } from "./scene";

import styles from "./styles.module.css";

export interface UseCascadeGalleryParams {
  containerRef: RefObject<HTMLDivElement | null>;
  monthRef: RefObject<HTMLSpanElement | null>;
  dayYearRef: RefObject<HTMLSpanElement | null>;
  phraseLeftRef: RefObject<HTMLDivElement | null>;
  phraseRightRef: RefObject<HTMLDivElement | null>;
  hoursRef: RefObject<HTMLSpanElement | null>;
  minsRef: RefObject<HTMLSpanElement | null>;
  secsRef: RefObject<HTMLSpanElement | null>;
  images: string[];
  ambientDriftSpeed: number;
  scrollSensitivity: number;
  stepDist: number;
  hoverLiftMultiplier: number;
  dominoLean: number;
  dpr?: number;
}

export function useCascadeGallery({
  containerRef,
  monthRef,
  dayYearRef,
  phraseLeftRef,
  phraseRightRef,
  hoursRef,
  minsRef,
  secsRef,
  images,
  ambientDriftSpeed,
  scrollSensitivity,
  stepDist,
  hoverLiftMultiplier,
  dominoLean,
  dpr,
}: UseCascadeGalleryParams) {
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  const resolvedDpr =
    typeof window !== "undefined" ? Math.min(dpr ?? window.devicePixelRatio ?? 1, 2) : 1;
  const reducedMotion =
    typeof window !== "undefined"
      ? (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
      : false;

  const latestRef = useRef({
    dpr: resolvedDpr,
    reducedMotion,
    ambientDriftSpeed,
    scrollSensitivity,
    stepDist,
    hoverLiftMultiplier,
    dominoLean,
  });
  latestRef.current = {
    dpr: resolvedDpr,
    reducedMotion,
    ambientDriftSpeed,
    scrollSensitivity,
    stepDist,
    hoverLiftMultiplier,
    dominoLean,
  };

  // Update renderer pixel ratio immediately when DPR prop changes
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setPixelRatio(resolvedDpr);
    }
  }, [resolvedDpr]);

  // Mount WebGL diagonal conveyor, hero GSAP choreography, input listeners, and live clock
  useEffect(() => {
    const container = containerRef.current;
    const phraseLeftElement = phraseLeftRef.current;
    const phraseRightElement = phraseRightRef.current;
    if (typeof window === "undefined" || !container) return;

    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    container.appendChild(canvas);

    const getSize = () => ({
      width: Math.max(container.clientWidth, 1),
      height: Math.max(container.clientHeight, 1),
    });

    const { width, height } = getSize();

    let isDisposed = false;
    let animationFrameId = 0;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      precision: "highp",
    });
    renderer.setPixelRatio(latestRef.current.dpr);
    renderer.setSize(width, height, false);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(17, width / height, 0.1, 200);
    camera.position.set(0, 0, CAMERA_Z);

    const { cardWidth, cardHeight, dirX, dirY, dirZ, totalCards } = CASCADE_CONSTANTS;
    const cardGeometry = new THREE.PlaneGeometry(cardWidth, cardHeight);
    cardGeometry.translate(0, cardHeight / 2, 0);

    const proxyGeometry = new THREE.PlaneGeometry(cardWidth * 1.05, cardHeight * 1.15);
    proxyGeometry.translate(0, cardHeight / 2, 0);
    const hitProxies: THREE.Mesh[] = [];
    const cards: CardObject[] = [];

    const introBloom = { fade: 0.0, blur: 6.0 };
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2(-1000, -1000);
    let selectedHoverIndex: number | null = null;

    let activeHeroIndex: number | null = null;
    let isHeroActive = false;
    let isHeroClosing = false;
    let onHeroCloseCallback: (() => void) | null = null;
    let heroTimeline: gsap.core.Timeline | null = null;

    const heroAnim = {
      gapOpening: 0,
      liftY: 0,
      flyProgress: 0,
      expandScale: 0,
    };

    let targetProgress = 0;
    let currentProgress = 0;
    let userScrollVelocity = 0;

    function openHero(index: number) {
      if (heroTimeline) heroTimeline.kill();
      activeHeroIndex = index;
      isHeroActive = true;
      isHeroClosing = false;
      onHeroCloseCallback = null;

      const caption = PHOTO_CAPTIONS[index % PHOTO_CAPTIONS.length];
      if (phraseLeftElement) phraseLeftElement.textContent = caption.left;
      if (phraseRightElement) phraseRightElement.textContent = caption.right;

      const half = totalCards / 2;
      let offset = index - currentProgress;
      offset = ((((offset + half) % totalCards) + totalCards) % totalCards) - half;

      const absOffset = Math.abs(offset);
      const scrollDuration = THREE.MathUtils.clamp(0.75 + absOffset * 0.04, 0.75, 1.6);

      heroTimeline = gsap.timeline();
      heroAnim.gapOpening = 0;
      heroAnim.liftY = 0;
      heroAnim.flyProgress = 0;
      heroAnim.expandScale = 0;

      const scrollProxy = { progress: currentProgress };
      heroTimeline.to(
        scrollProxy,
        {
          progress: currentProgress + offset,
          duration: scrollDuration,
          ease: "power2.inOut",
          onUpdate: () => {
            currentProgress = scrollProxy.progress;
            targetProgress = scrollProxy.progress;
          },
        },
        0,
      );

      const arriveTime = scrollDuration;
      heroTimeline.to(
        heroAnim,
        { gapOpening: 0.5, duration: 0.85, ease: "power2.out" },
        arriveTime,
      );
      heroTimeline.to(
        heroAnim,
        { liftY: HERO_LIFT_HEIGHT, duration: 0.55, ease: "power1.out" },
        arriveTime,
      );
      heroTimeline.to(
        heroAnim,
        { liftY: 0.0, duration: 0.55, ease: "power2.inOut" },
        arriveTime + 0.55,
      );
      heroTimeline.to(
        heroAnim,
        { flyProgress: 1.0, duration: 0.95, ease: "power2.out" },
        arriveTime,
      );

      const bloomTime = arriveTime + 0.9;
      heroTimeline.to(heroAnim, { expandScale: 1.0, duration: 0.7, ease: "power2.out" }, bloomTime);
      heroTimeline.to(heroAnim, { gapOpening: 1.0, duration: 0.7, ease: "power2.out" }, bloomTime);

      if (phraseLeftElement && phraseRightElement) {
        heroTimeline.fromTo(
          [phraseLeftElement, phraseRightElement],
          { opacity: 0 },
          { opacity: 0.9, duration: 0.95, ease: "power2.out" },
          bloomTime + 0.05,
        );
        heroTimeline.fromTo(
          phraseLeftElement,
          { x: -36 },
          { x: 0, duration: 0.95, ease: "power2.out" },
          bloomTime + 0.05,
        );
        heroTimeline.fromTo(
          phraseRightElement,
          { x: 36 },
          { x: 0, duration: 0.95, ease: "power2.out" },
          bloomTime + 0.05,
        );
      }
    }

    function closeHero(onCompleteCallback?: () => void) {
      if (isHeroClosing) {
        if (onCompleteCallback) onHeroCloseCallback = onCompleteCallback;
        return;
      }

      if (!isHeroActive && activeHeroIndex === null) {
        onCompleteCallback?.();
        return;
      }

      if (heroTimeline) heroTimeline.kill();
      isHeroActive = false;
      isHeroClosing = true;
      onHeroCloseCallback = onCompleteCallback || null;

      heroTimeline = gsap.timeline({
        onComplete: () => {
          heroAnim.gapOpening = 0;
          heroAnim.liftY = 0;
          heroAnim.flyProgress = 0;
          heroAnim.expandScale = 0;
          if (activeHeroIndex !== null && cards[activeHeroIndex]) {
            cards[activeHeroIndex].hoverLift = 0;
            cards[activeHeroIndex].mesh.position.set(0, 0, 0);
            cards[activeHeroIndex].mesh.scale.setScalar(1.0);
            cards[activeHeroIndex].mat.depthTest = true;
          }
          activeHeroIndex = null;
          isHeroClosing = false;
          const callback = onHeroCloseCallback;
          onHeroCloseCallback = null;
          callback?.();
        },
      });

      if (phraseLeftElement && phraseRightElement) {
        heroTimeline.to(
          [phraseLeftElement, phraseRightElement],
          { opacity: 0, duration: 0.22, ease: "power2.in" },
          0,
        );
        heroTimeline.to(phraseLeftElement, { x: -20, duration: 0.22, ease: "power2.in" }, 0);
        heroTimeline.to(phraseRightElement, { x: 20, duration: 0.22, ease: "power2.in" }, 0);
      }

      heroTimeline.to(heroAnim, { expandScale: 0.0, duration: 0.38, ease: "power2.inOut" }, 0);
      heroTimeline.to(heroAnim, { liftY: 2.5, duration: 0.3, ease: "power2.out" }, 0.2);
      heroTimeline.to(heroAnim, { flyProgress: 0.0, duration: 0.58, ease: "power2.inOut" }, 0.25);
      heroTimeline.to(heroAnim, { liftY: 0.0, duration: 0.35, ease: "power2.in" }, 0.8);
      heroTimeline.to(heroAnim, { gapOpening: 0.0, duration: 0.45, ease: "power2.out" }, 1.05);
    }

    function switchHero(newIndex: number) {
      closeHero(() => openHero(newIndex));
    }

    const handlePointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerLeave = () => {
      mouse.set(-1000, -1000);
      selectedHoverIndex = null;
      container.style.cursor = "default";
    };

    const handleClick = () => {
      if (selectedHoverIndex !== null) {
        if (isHeroClosing) switchHero(selectedHoverIndex);
        else if (!isHeroActive) openHero(selectedHoverIndex);
        else if (selectedHoverIndex === activeHeroIndex) closeHero();
        else switchHero(selectedHoverIndex);
      } else if (isHeroActive || isHeroClosing) {
        closeHero();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && (isHeroActive || isHeroClosing)) {
        closeHero();
      } else if (event.key === "ArrowRight" && !isHeroActive && !isHeroClosing) {
        targetProgress += 1.8;
        userScrollVelocity += 35;
      } else if (event.key === "ArrowLeft" && !isHeroActive && !isHeroClosing) {
        targetProgress -= 1.8;
        userScrollVelocity += 35;
      } else if (event.key === " " && !isHeroActive && !isHeroClosing) {
        event.preventDefault();
        targetProgress += 2.5;
        userScrollVelocity += 45;
      }
    };

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (isHeroActive || isHeroClosing) return;
      const delta = THREE.MathUtils.clamp(
        event.deltaY * latestRef.current.scrollSensitivity,
        -4.0,
        4.0,
      );
      targetProgress += delta;
      userScrollVelocity += delta * 18;
    };

    container.addEventListener("pointermove", handlePointerMove, { passive: true });
    container.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    container.addEventListener("click", handleClick);
    container.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("keydown", handleKeyDown);

    const updateRealTime = () => {
      const now = new Date();
      if (monthRef.current) {
        monthRef.current.textContent = now.toLocaleDateString("en-US", { month: "long" });
      }
      if (dayYearRef.current) {
        dayYearRef.current.textContent = `${String(now.getDate()).padStart(2, "0")}, ${now.getFullYear()}`;
      }
      if (hoursRef.current) hoursRef.current.textContent = String(now.getHours()).padStart(2, "0");
      if (minsRef.current) minsRef.current.textContent = String(now.getMinutes()).padStart(2, "0");
      if (secsRef.current) secsRef.current.textContent = String(now.getSeconds()).padStart(2, "0");
    };
    updateRealTime();
    const clockInterval = setInterval(updateRealTime, 1000);

    let lastTime = performance.now();
    let isVisible = true;
    let isReady = false;

    const stopLoop = () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
    };

    const startLoop = () => {
      if (isDisposed || !isVisible || !isReady || document.hidden) return;
      lastTime = performance.now();
      if (!animationFrameId) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        userScrollVelocity = 0;
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        const nextVisible = entry ? entry.isIntersecting : true;
        if (nextVisible !== isVisible) {
          isVisible = nextVisible;
          if (isVisible) startLoop();
          else stopLoop();
        }
      },
      { threshold: 0 },
    );
    visibilityObserver.observe(container);

    let resizeCommitTimer: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      const next = getSize();
      camera.aspect = next.width / next.height;
      camera.updateProjectionMatrix();
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      resizeCommitTimer = window.setTimeout(() => {
        resizeCommitTimer = null;
        if (isDisposed) return;
        renderer.setSize(next.width, next.height, false);
        renderer.render(scene, camera);
      }, 120);
    });
    resizeObserver.observe(container);

    const animate = () => {
      if (isDisposed || !isVisible || document.hidden) {
        animationFrameId = 0;
        return;
      }
      animationFrameId = requestAnimationFrame(animate);

      const now = performance.now();
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;
      const dtRatio = dt * 60;
      const latest = latestRef.current;

      if (!isHeroActive && !latest.reducedMotion) {
        const driftMultiplier = selectedHoverIndex !== null ? HOVER_DRIFT_MULTIPLIER : 1.0;
        targetProgress += latest.ambientDriftSpeed * driftMultiplier * dtRatio;
      }

      const damp = 1 - Math.pow(1 - 0.16, dtRatio);
      currentProgress += (targetProgress - currentProgress) * damp;

      const velocityDamp = 1 - Math.pow(1 - 0.14, dtRatio);
      userScrollVelocity += (0 - userScrollVelocity) * velocityDamp;

      const targetDominoBend = latest.reducedMotion
        ? 0
        : THREE.MathUtils.clamp(-userScrollVelocity * 0.025 * latest.dominoLean, -0.16, 0.16);

      if (mouse.x > -900) {
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(hitProxies);
        selectedHoverIndex =
          intersects.length > 0 ? (intersects[0].object as THREE.Mesh).userData.cardIndex : null;
      } else {
        selectedHoverIndex = null;
      }

      container.style.cursor = selectedHoverIndex !== null || isHeroActive ? "pointer" : "default";

      const half = totalCards / 2;

      for (let cardIndex = 0; cardIndex < totalCards; cardIndex++) {
        const card = cards[cardIndex];
        if (!card) continue;
        let offset = cardIndex - currentProgress - (card.introOffset || 0);
        offset = ((((offset + half) % totalCards) + totalCards) % totalCards) - half;

        const isThisHero = cardIndex === activeHeroIndex;
        card.group.visible = true;

        card.localPitch += (targetDominoBend - card.localPitch) * (1 - Math.pow(1 - 0.2, dtRatio));
        card.mesh.rotation.x = card.localPitch + (card.introPitch || 0);

        if (isThisHero && activeHeroIndex !== null) {
          const flyProgress = heroAnim.flyProgress;
          const currentScale = THREE.MathUtils.lerp(1.0, HERO_EXPAND_SCALE, heroAnim.expandScale);

          const slotX = offset * latest.stepDist * dirX;
          const slotY = offset * latest.stepDist * dirY + heroAnim.liftY;
          const slotZ = offset * latest.stepDist * dirZ;

          const targetHeroY = -(cardHeight * currentScale) / 2;
          card.group.position.set(
            THREE.MathUtils.lerp(slotX, 0, flyProgress),
            THREE.MathUtils.lerp(slotY, targetHeroY, flyProgress),
            THREE.MathUtils.lerp(slotZ, HERO_TARGET_Z, flyProgress),
          );

          card.group.rotation.set(
            THREE.MathUtils.lerp(0.14, 0, flyProgress),
            THREE.MathUtils.lerp(-0.84, 0, flyProgress),
            THREE.MathUtils.lerp(-0.15, 0, flyProgress),
          );

          card.mesh.scale.setScalar(currentScale);
          card.mesh.position.set(0, 0, 0);

          if (card.mat?.uniforms) {
            if (card.mat.uniforms.uBlur) {
              card.mat.uniforms.uBlur.value = THREE.MathUtils.lerp(1.0, 0.0, flyProgress);
            }
            if (card.mat.uniforms.uIntroFade) card.mat.uniforms.uIntroFade.value = 1.0;
          }

          card.group.renderOrder = 10000;
          card.mat.depthTest = heroAnim.liftY < 0.05 && flyProgress < 0.05;
        } else {
          if (card.mat?.uniforms) {
            if (card.mat.uniforms.uBlur) card.mat.uniforms.uBlur.value = introBloom.blur;
            if (card.mat.uniforms.uIntroFade) {
              card.mat.uniforms.uIntroFade.value =
                card.introFade !== undefined ? card.introFade : 1.0;
            }
            if (card.mat.uniforms.uThermalNeg) {
              card.mat.uniforms.uThermalNeg.value =
                card.introThermal !== undefined ? card.introThermal : 0.0;
            }
          }

          const isThisHovered = cardIndex === selectedHoverIndex && cardIndex !== activeHeroIndex;
          card.hoverLift +=
            ((isThisHovered ? 1.0 : 0.0) - card.hoverLift) * (1 - Math.pow(1 - 0.08, dtRatio));

          const normalDistance = offset * latest.stepDist;
          let compressedDistance = normalDistance;
          if (activeHeroIndex !== null) {
            const absOffset = Math.abs(offset);
            compressedDistance =
              offset >= 0
                ? COMPRESSED_GAP_BASE + absOffset * 0.12
                : -COMPRESSED_GAP_BASE - absOffset * 0.12;
          }

          const finalDistance = THREE.MathUtils.lerp(
            normalDistance,
            compressedDistance,
            heroAnim.gapOpening,
          );
          card.group.position.set(finalDistance * dirX, finalDistance * dirY, finalDistance * dirZ);
          card.group.rotation.set(0.14, -0.84, -0.15);

          card.mesh.position.set(
            card.hoverLift * latest.hoverLiftMultiplier,
            card.hoverLift * 0.4,
            card.hoverLift * 0.2,
          );
          card.mesh.scale.setScalar(1.0);
          card.group.renderOrder =
            card.hoverLift > 0.02
              ? 2000 + Math.round(card.hoverLift * 500)
              : Math.round(1000 - offset * 10);
          card.mat.depthTest = true;
        }
      }

      renderer.render(scene, camera);
    };

    const cancelLoader = loadCardsAndTextures(
      images,
      cardGeometry,
      proxyGeometry,
      scene,
      camera,
      hitProxies,
      cards,
      introBloom,
      () => {
        if (isDisposed) return;
        isReady = true;
        canvas.style.opacity = "1";
        startLoop();
      },
    );

    return () => {
      isDisposed = true;
      heroTimeline?.kill();
      stopLoop();
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      cancelLoader();
      clearInterval(clockInterval);

      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      container.removeEventListener("click", handleClick);
      container.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKeyDown);

      if (container.contains(canvas)) {
        container.removeChild(canvas);
      }
      disposeCascadeScene(cardGeometry, proxyGeometry, hitProxies, cards, renderer);
      rendererRef.current = null;
      container.style.cursor = "default";
    };
  }, [
    containerRef,
    monthRef,
    dayYearRef,
    phraseLeftRef,
    phraseRightRef,
    hoursRef,
    minsRef,
    secsRef,
    images,
  ]);
}
