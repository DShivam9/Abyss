"use client";

import { useEffect, useRef, RefObject } from "react";
import * as THREE from "three";
import { CARD_TITLES, TIER_CONFIGS, GIMBAL_LAYOUT } from "./constants";
import { setupGimbalScene, disposeGimbalScene } from "./scene";
import styles from "./styles.module.css";

function expDamp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1.0 - Math.exp(-rate * dt));
}

export interface UseGimbalStreamParams {
  containerRef: RefObject<HTMLDivElement | null>;
  textContainerRef: RefObject<HTMLDivElement | null>;
  leftTextRef: RefObject<HTMLDivElement | null>;
  rightTextRef: RefObject<HTMLDivElement | null>;
  pillRef: RefObject<HTMLDivElement | null>;
  pillTextRef: RefObject<HTMLSpanElement | null>;
  gridVariant: "plus" | "ghost" | "hex";
  autoRotateSpeed: number;
  scrollSpeed: number;
  waveBrightness: number;
  waveSpeed: number;
  dpr?: number;
}

export function useGimbalStream({
  containerRef,
  textContainerRef,
  leftTextRef,
  rightTextRef,
  pillRef,
  pillTextRef,
  gridVariant,
  autoRotateSpeed,
  scrollSpeed,
  waveBrightness,
  waveSpeed,
  dpr,
}: UseGimbalStreamParams) {
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  const resolvedDpr =
    typeof window !== "undefined" ? Math.min(dpr ?? window.devicePixelRatio ?? 1, 2) : 1;
  const reducedMotion =
    typeof window !== "undefined"
      ? (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
      : false;

  const targetWeightsRef = useRef(new THREE.Vector3(1.0, 0.0, 0.0));
  const settingsRef = useRef({
    dpr: resolvedDpr,
    reducedMotion,
    autoRotateSpeed,
    scrollSpeed,
    waveBrightness,
    waveSpeed,
  });
  settingsRef.current = {
    dpr: resolvedDpr,
    reducedMotion,
    autoRotateSpeed,
    scrollSpeed,
    waveBrightness,
    waveSpeed,
  };

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setPixelRatio(resolvedDpr);
    }
  }, [resolvedDpr]);

  useEffect(() => {
    if (gridVariant === "plus") targetWeightsRef.current.set(1.0, 0.0, 0.0);
    else if (gridVariant === "ghost") targetWeightsRef.current.set(0.0, 1.0, 0.0);
    else if (gridVariant === "hex") targetWeightsRef.current.set(0.0, 0.0, 1.0);
  }, [gridVariant]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    canvas.style.opacity = "0";
    if (textContainerRef.current && container.contains(textContainerRef.current)) {
      container.insertBefore(canvas, textContainerRef.current);
    } else {
      container.appendChild(canvas);
    }

    let isDisposed = false;
    const getSize = () => ({
      width: Math.max(container.clientWidth, 1),
      height: Math.max(container.clientHeight, 1),
    });

    let { width: cachedWidth, height: cachedHeight } = getSize();

    const markReady = () => {
      if (!isDisposed) {
        canvas.style.opacity = "1";
      }
    };

    const readyTimer = setTimeout(markReady, 350);

    const {
      scene,
      camera,
      renderer,
      backGlow,
      logoMount,
      logoSpinner,
      chamberMat,
      customUniforms,
      voyageRoot,
      tiers,
      allCardMeshes,
      sharedMaterials,
    } = setupGimbalScene(
      canvas,
      cachedWidth,
      cachedHeight,
      "high",
      settingsRef.current.dpr,
      markReady,
    );
    rendererRef.current = renderer;

    const totalVoyageHeight = GIMBAL_LAYOUT.tierSpacingY * TIER_CONFIGS.length;

    let targetScrollY = 0;
    let currentScrollY = 0;
    let lastTouchY = 0;
    let accumulatedAutoTime = 0;
    let accumulatedWaveTime = 0;
    let elapsedTime = 0;
    let hasFullyUnlocked = false;
    let lastUserScrollTime = 0;
    let autoDriftWeight = 0.0;
    let lastScroll = 0;
    let scrollEnergy = 0.0;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      lastUserScrollTime = performance.now();
      const normalizedDelta = THREE.MathUtils.clamp(e.deltaY, -80, 80) * 0.12 + e.deltaY * 0.018;
      if (!hasFullyUnlocked) targetScrollY = Math.max(0.0, targetScrollY + normalizedDelta);
      else targetScrollY += normalizedDelta;
    };

    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    const pointerNDC = new THREE.Vector2(-999, -999);
    let localMouseX = -999;
    let localMouseY = -999;
    let currentPillX = -999;
    let currentPillY = -999;
    let isPillVisible = false;
    let hoveredMesh: THREE.Mesh | null = null;
    const raycaster = new THREE.Raycaster();

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;
      targetMouseX = (relX / rect.width - 0.5) * 2.0;
      targetMouseY = (relY / rect.height - 0.5) * 2.0;
      pointerNDC.x = targetMouseX;
      pointerNDC.y = -targetMouseY;
      localMouseX = relX;
      localMouseY = relY;
    };

    const onPointerLeave = () => {
      targetMouseX = 0;
      targetMouseY = 0;
      pointerNDC.set(-999, -999);
      isPillVisible = false;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) lastTouchY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        lastUserScrollTime = performance.now();
        const deltaY = (e.touches[0].clientY - lastTouchY) * 0.25;
        if (!hasFullyUnlocked) targetScrollY = Math.max(0.0, targetScrollY - deltaY);
        else targetScrollY -= deltaY;
        lastTouchY = e.touches[0].clientY;
      }
    };

    container.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener("pointermove", onPointerMove, { passive: true });
    container.addEventListener("pointerleave", onPointerLeave, { passive: true });
    container.addEventListener("touchstart", onTouchStart, { passive: true });
    container.addEventListener("touchmove", onTouchMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      const next = getSize();
      cachedWidth = next.width;
      cachedHeight = next.height;
      camera.aspect = cachedWidth / cachedHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(cachedWidth, cachedHeight);
    });
    resizeObserver.observe(container);

    let lastNow = 0;
    const halfHeight = totalVoyageHeight * 0.5;
    let currentExplodeProg = 0.0;
    const currentWeights = new THREE.Vector3(1.0, 0.0, 0.0);
    let animId = 0;
    let isVisible = true;

    const stopLoop = () => {
      if (animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      }
    };

    const startLoop = () => {
      if (isDisposed || !isVisible || document.hidden) return;
      lastNow = 0;
      if (!animId) animId = requestAnimationFrame(animate);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        scrollEnergy = 0;
        lastNow = 0;
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      stopLoop();
    };
    const handleContextRestored = () => {
      lastNow = 0;
      startLoop();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    canvas.addEventListener("webglcontextrestored", handleContextRestored, false);

    const animate = (now: number) => {
      if (isDisposed || !isVisible || document.hidden) {
        animId = 0;
        return;
      }
      animId = requestAnimationFrame(animate);

      const delta =
        lastNow === 0 ? 0.016 : Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;
      elapsedTime += delta;
      const t = elapsedTime;
      const settings = settingsRef.current;

      const isUserActive = now - lastUserScrollTime < 1200;
      const targetAutoDrift =
        !isUserActive && hasFullyUnlocked && !settings.reducedMotion ? 1.0 : 0.0;
      autoDriftWeight = THREE.MathUtils.lerp(
        autoDriftWeight,
        targetAutoDrift,
        1.0 - Math.exp(-2.5 * delta),
      );
      if (autoDriftWeight > 0.001) {
        targetScrollY += 14.0 * delta * autoDriftWeight;
      }

      accumulatedAutoTime += delta * settings.autoRotateSpeed * 2.0;
      currentScrollY = expDamp(currentScrollY, targetScrollY, 1.65, delta);

      const scrollVelocity = Math.abs(currentScrollY - lastScroll);
      lastScroll = currentScrollY;
      const targetEnergy = Math.min(1.0, (scrollVelocity / Math.max(delta, 0.001)) * 0.0018);
      scrollEnergy = expDamp(scrollEnergy, targetEnergy, 3.2, delta);

      currentWeights.lerp(targetWeightsRef.current, 1 - Math.pow(0.92, delta * 60));

      if (!hasFullyUnlocked && currentScrollY >= GIMBAL_LAYOUT.explodeThreshold) {
        hasFullyUnlocked = true;
      }

      if (hasFullyUnlocked) {
        currentExplodeProg = 1.0;
      } else {
        const rawP = THREE.MathUtils.clamp(
          currentScrollY / GIMBAL_LAYOUT.explodeThreshold,
          0.0,
          1.0,
        );
        currentExplodeProg = THREE.MathUtils.smoothstep(rawP, 0.0, 1.0);
      }

      const currentZ = THREE.MathUtils.lerp(-310.0, -180.0, currentExplodeProg);
      voyageRoot.position.z = currentZ;
      logoMount.position.set(0, 0, currentZ);
      backGlow.position.set(0, 0, currentZ - 80.0);

      const currentCoreScale = THREE.MathUtils.lerp(8.0, 22.0, currentExplodeProg);
      logoMount.scale.set(currentCoreScale, currentCoreScale, currentCoreScale);

      currentMouseX = expDamp(currentMouseX, targetMouseX, 3.2, delta);
      currentMouseY = expDamp(currentMouseY, targetMouseY, 3.2, delta);

      camera.position.x = currentMouseX * 8.0;
      camera.position.y = -currentMouseY * 10.0;
      camera.position.z = 0.0;
      camera.rotation.y = -currentMouseX * 0.015;
      camera.rotation.x = currentMouseY * 0.014;
      camera.rotation.z = 0.0;

      voyageRoot.rotation.x = currentMouseY * 0.025;
      voyageRoot.rotation.y = currentMouseX * 0.03;

      const energyPitch = Math.sin(t * 2.4) * 0.12 * scrollEnergy;
      const energyRoll = Math.cos(t * 2.1) * 0.14 * scrollEnergy;

      const autoPitch =
        0.22 +
        Math.sin(t * 0.58) * 0.28 +
        Math.cos(t * 0.31) * 0.18 +
        Math.sin(currentScrollY * 0.005) * 0.15;
      const autoRoll =
        0.38 +
        Math.cos(t * 0.47) * 0.24 +
        Math.sin(t * 0.23) * 0.15 +
        Math.sin(currentScrollY * 0.003) * 0.1;
      logoMount.rotation.set(
        autoPitch + currentMouseY * 0.05 + energyPitch,
        currentMouseX * 0.05,
        autoRoll + energyRoll,
      );
      logoSpinner.rotation.y = -(t * 0.32) + Math.sin(t * 0.42) * 0.35 - currentScrollY * 0.007;

      const baseRadius = THREE.MathUtils.lerp(
        GIMBAL_LAYOUT.closedRadius,
        GIMBAL_LAYOUT.openRadius,
        currentExplodeProg,
      );
      const corridorScroll = hasFullyUnlocked
        ? currentScrollY - GIMBAL_LAYOUT.explodeThreshold
        : 0.0;

      for (let i = 0; i < tiers.length; i++) {
        const { config, axis, cards } = tiers[i];
        const unboxedBaseY = THREE.MathUtils.lerp(config.startY, config.baseY, currentExplodeProg);
        const rawY = unboxedBaseY + corridorScroll;
        const wrappedY =
          ((((rawY + halfHeight) % totalVoyageHeight) + totalVoyageHeight) % totalVoyageHeight) -
          halfHeight;
        axis.position.y = wrappedY;

        const tidalPhase = t * 0.45 + i * 0.85;
        const radialBreath = Math.sin(tidalPhase) * 0.055;
        const tierRadius = baseRadius * (1.0 + radialBreath);

        const tidalTiltX = Math.sin(t * 0.55 + i * 1.1) * 0.035;
        const tidalTiltZ = Math.cos(t * 0.48 + i * 0.95) * 0.03;
        const tiltProgress = Math.max(0.0, (currentExplodeProg - 0.1) / 0.9);
        axis.rotation.x = config.tiltX * tiltProgress + currentMouseY * 0.02 + tidalTiltX;
        axis.rotation.z = config.tiltZ * tiltProgress + currentMouseX * 0.02 + tidalTiltZ;

        const driftFactor = 1.0 + Math.sin(i * 1.6 + t * 0.07) * 0.035;
        const orbitAngle =
          accumulatedAutoTime * config.direction * driftFactor +
          currentScrollY * config.speedMultiplier * settings.scrollSpeed;

        for (let j = 0; j < cards.length; j++) {
          const card = cards[j];
          const theta = card.userData.baseAngle + orbitAngle;
          card.position.set(Math.cos(theta) * tierRadius, 0, Math.sin(theta) * tierRadius);
          card.rotation.y = -theta + Math.PI / 2;
        }
      }

      accumulatedWaveTime += delta * settings.waveSpeed * (1.0 + scrollEnergy * 3.8);

      customUniforms.uTime.value = t;
      chamberMat.uniforms.uTime.value = accumulatedWaveTime;
      chamberMat.uniforms.uScrollY.value = currentScrollY * 0.0035;
      chamberMat.uniforms.uScrollEnergy.value = scrollEnergy;
      chamberMat.uniforms.uChamberAwake.value = currentExplodeProg;
      chamberMat.uniforms.uMorphWeights.value.copy(currentWeights);

      const reactiveWaveBoost = 1.0 + scrollEnergy * 0.7;
      chamberMat.uniforms.uWaveBrightness.value = settings.waveBrightness * reactiveWaveBoost;
      backGlow.intensity =
        (THREE.MathUtils.lerp(0.6, 2.2, currentExplodeProg) + scrollEnergy * 1.4) *
        settings.waveBrightness;

      const easedProg = Math.pow(currentExplodeProg, 1.6);
      const maxSlide = cachedWidth * 0.75 + 300;
      const textSlide = easedProg * maxSlide;

      const dynamicYaw = 36.0 + currentExplodeProg * 22.0;
      const dynamicZ = -currentExplodeProg * 140.0;
      const dynamicPitch = 6.0 - currentExplodeProg * 4.0;
      const dynamicRoll = 3.0 + currentExplodeProg * 5.0;
      const dynamicTracking = 0.04 + currentExplodeProg * 0.08;

      const leftYaw = dynamicYaw + currentMouseX * 14.0;
      const leftZ = dynamicZ - currentMouseX * 30.0;
      const leftOutwardX = -textSlide - Math.max(0, -currentMouseX) * 24.0;

      const rightYaw = -dynamicYaw + currentMouseX * 14.0;
      const rightZ = dynamicZ + currentMouseX * 30.0;
      const rightOutwardX = textSlide + Math.max(0, currentMouseX) * 24.0;

      if (leftTextRef.current) {
        leftTextRef.current.style.transform = `perspective(1100px) rotateY(${leftYaw}deg) rotateX(${dynamicPitch + currentMouseY * 4.0}deg) rotateZ(${-dynamicRoll + currentMouseX * 2.0}deg) translate3d(${leftOutwardX}px, calc(-50% + ${-currentMouseY * 8}px), ${leftZ}px)`;
        leftTextRef.current.style.letterSpacing = `${dynamicTracking}em`;
      }
      if (rightTextRef.current) {
        rightTextRef.current.style.transform = `perspective(1100px) rotateY(${rightYaw}deg) rotateX(${dynamicPitch + currentMouseY * 4.0}deg) rotateZ(${dynamicRoll + currentMouseX * 2.0}deg) translate3d(${rightOutwardX}px, calc(-50% + ${-currentMouseY * 8}px), ${rightZ}px)`;
        rightTextRef.current.style.letterSpacing = `${dynamicTracking}em`;
      }

      raycaster.setFromCamera(pointerNDC, camera);
      const intersects = raycaster.intersectObjects(allCardMeshes);

      if (intersects.length > 0) {
        const hit = intersects[0].object as THREE.Mesh;
        hoveredMesh = hit;
        const idx = hit.userData.imageIdx ?? 0;
        if (pillTextRef.current) {
          pillTextRef.current.textContent = CARD_TITLES[idx] || "STREAM";
        }
        isPillVisible = true;
      } else {
        hoveredMesh = null;
        isPillVisible = false;
      }

      if (localMouseX > 0 && localMouseY > 0) {
        if (currentPillX < 0) {
          currentPillX = localMouseX + 16;
          currentPillY = localMouseY + 16;
        } else {
          currentPillX = expDamp(currentPillX, localMouseX + 18, 12.0, delta);
          currentPillY = expDamp(currentPillY, localMouseY + 18, 12.0, delta);
        }
      }

      if (pillRef.current) {
        pillRef.current.style.transform = `translate3d(${currentPillX}px, ${currentPillY}px, 0)`;
        pillRef.current.style.opacity = isPillVisible ? "1" : "0";
      }

      for (let k = 0; k < allCardMeshes.length; k++) {
        const mesh = allCardMeshes[k];
        const targetScale = mesh === hoveredMesh ? 1.08 : 1.0;
        mesh.userData.hoverScale = expDamp(mesh.userData.hoverScale || 1.0, targetScale, 8.0, delta);
        const s = mesh.userData.hoverScale;
        mesh.scale.set(s, s, s);
      }

      renderer.render(scene, camera);

      if (textContainerRef.current && textContainerRef.current.style.opacity !== "1") {
        textContainerRef.current.style.opacity = "1";
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry ? entry.isIntersecting : true;
        if (visible !== isVisible) {
          isVisible = visible;
          if (isVisible) startLoop();
          else stopLoop();
        }
      },
      { threshold: 0 },
    );
    observer.observe(container);

    startLoop();

    return () => {
      isDisposed = true;
      observer.disconnect();
      resizeObserver.disconnect();
      stopLoop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      clearTimeout(readyTimer);

      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      container.removeEventListener("touchstart", onTouchStart);
      container.removeEventListener("touchmove", onTouchMove);

      disposeGimbalScene(scene, renderer, sharedMaterials, container);
      rendererRef.current = null;
    };
  }, [containerRef, textContainerRef, leftTextRef, rightTextRef, pillRef, pillTextRef]);
}
