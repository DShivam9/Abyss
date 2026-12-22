"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";

import {
  AUTO_DRIFT_BASE_STEP,
  CORRIDOR_CONFIG,
  DEFAULT_VIDEOS,
  FRUSTUM_MAX_Z,
  FRUSTUM_MIN_Z,
  HOVER_DRIFT_MULTIPLIER,
  HOVER_FOCUS_ACTIVE,
  HOVER_FOCUS_DIMMED,
  SCROLL_DAMPING_RATE,
  VELOCITY_DECAY_RATE,
} from "./config";
import {
  buildCorridor,
  disposeCorridor,
  pickDistinctVideo,
  setupVideoStreams,
  wrap,
} from "./scene";

function dampedLerp(current: number, target: number, dampFactor = 0.08, dt = 0.016): number {
  return current + (target - current) * (1 - Math.pow(1 - dampFactor, dt * 60));
}

function expDamp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1.0 - Math.exp(-rate * dt));
}

export interface UseCinemaAisleParams {
  containerRef: RefObject<HTMLDivElement | null>;
  videos: string[];
  curveFlare: number;
  scrollSpeed: number;
  reflectionSheen: number;
  corridorWidth: number;
  driftSpeed: number;
  dpr?: number;
}

export function useCinemaAisle({
  containerRef,
  videos,
  curveFlare,
  scrollSpeed,
  reflectionSheen,
  corridorWidth,
  driftSpeed,
  dpr,
}: UseCinemaAisleParams) {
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
    curveFlare,
    scrollSpeed,
    reflectionSheen,
    corridorWidth,
    driftSpeed,
  });
  latestRef.current = {
    dpr: resolvedDpr,
    reducedMotion,
    curveFlare,
    scrollSpeed,
    reflectionSheen,
    corridorWidth,
    driftSpeed,
  };

  // Update renderer pixel ratio immediately when DPR prop changes
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setPixelRatio(resolvedDpr);
    }
  }, [resolvedDpr]);

  // Mount WebGL video corridor, scoped wheel/drag listeners, observers, and render loop
  useEffect(() => {
    const rawContainer = containerRef.current;
    if (typeof window === "undefined" || !rawContainer) return;
    const container: HTMLDivElement = rawContainer;

    const getSize = () => ({
      width: Math.max(container.clientWidth, 1),
      height: Math.max(container.clientHeight, 1),
    });

    const { width, height } = getSize();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, CORRIDOR_CONFIG.FOG_DENSITY);

    const camera = new THREE.PerspectiveCamera(65, width / height, 0.1, 100);
    camera.position.set(0, 0, 4);
    camera.lookAt(0, 0, -12);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      precision: "highp",
    });
    renderer.setPixelRatio(latestRef.current.dpr);
    renderer.setSize(width, height, false);
    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    rendererRef.current = renderer;
    container.appendChild(canvas);

    const activeVideoSources = videos && videos.length > 0 ? videos : DEFAULT_VIDEOS;
    const { videoElements, videoTextures } = setupVideoStreams(
      activeVideoSources,
      renderer,
      container,
    );

    const { items, primaryPickMeshes, floorGlassMaterial } = buildCorridor(
      scene,
      videoTextures,
      latestRef.current.curveFlare,
      latestRef.current.reflectionSheen,
    );

    const { TOTAL_COLUMNS, Z_STEP, FRONT_WRAP } = CORRIDOR_CONFIG;
    const totalDepth = TOTAL_COLUMNS * Z_STEP;
    const backWrap = FRONT_WRAP - totalDepth;
    const wrapRange = FRONT_WRAP - backWrap;

    let isMounted = true;

    const raycaster = new THREE.Raycaster();
    const mousePointer = new THREE.Vector2(-999, -999);

    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let pointerDirty = true;

    let targetScroll = 0;
    let currentScroll = 0;
    let scrollVelocity = 0;
    let isDragging = false;
    let dragStartY = 0;
    let introActive = !latestRef.current.reducedMotion;

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetMouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      targetMouseY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      mousePointer.x = targetMouseX;
      mousePointer.y = targetMouseY;
      pointerDirty = true;

      if (isDragging && !introActive) {
        const delta = event.clientY - dragStartY;
        const dragStep = delta * 0.024 * latestRef.current.scrollSpeed;
        targetScroll -= dragStep;
        currentScroll -= dragStep;
        scrollVelocity = 0;
        dragStartY = event.clientY;
      }
    };

    const onPointerLeave = () => {
      mousePointer.set(-999, -999);
      pointerDirty = true;
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (introActive) return;

      let deltaY = event.deltaY;
      if (event.deltaMode === 1) deltaY *= 18;
      else if (event.deltaMode === 2) deltaY *= 80;

      const normalizedDelta =
        (Math.sign(deltaY) * Math.min(Math.abs(deltaY), 100) * 0.0022 + deltaY * 0.0008) *
        latestRef.current.scrollSpeed;
      targetScroll += normalizedDelta;
      scrollVelocity = scrollVelocity * 0.45 + normalizedDelta * 28.0;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (introActive) return;
      isDragging = true;
      dragStartY = event.clientY;
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    container.addEventListener("pointermove", onPointerMove, { passive: true });
    container.addEventListener("pointerleave", onPointerLeave, { passive: true });
    container.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);

    let resizeCommitTimer: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      const next = getSize();
      camera.aspect = next.width / next.height;
      camera.updateProjectionMatrix();
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      resizeCommitTimer = window.setTimeout(() => {
        resizeCommitTimer = null;
        if (!isMounted) return;
        renderer.setSize(next.width, next.height, false);
        renderer.render(scene, camera);
      }, 120);
    });
    resizeObserver.observe(container);

    const introDuration = CORRIDOR_CONFIG.INTRO_DURATION;
    let introElapsedMs = 0;
    let introWarmupFrames = 0;
    let hoveredIndex = -1;
    let hoveredIsLeft = false;
    let lastRenderTimestamp = 0;
    let animId = 0;
    let isVisible = true;

    const pauseVideos = () => {
      videoElements.forEach((video) => video.pause());
    };

    const resumeVideos = () => {
      videoElements.forEach((video) => {
        video.play().catch(() => {});
      });
    };

    const stopLoop = () => {
      if (animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      }
    };

    const startLoop = () => {
      if (!isMounted || !isVisible || document.hidden) return;
      lastRenderTimestamp = 0;
      if (!animId) animId = requestAnimationFrame(animate);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        isDragging = false;
        stopLoop();
        pauseVideos();
      } else {
        scrollVelocity = 0;
        isDragging = false;
        lastRenderTimestamp = 0;
        resumeVideos();
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      stopLoop();
    };
    const handleContextRestored = () => {
      lastRenderTimestamp = 0;
      resumeVideos();
      startLoop();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    canvas.addEventListener("webglcontextrestored", handleContextRestored, false);

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        const nextVisible = entry ? entry.isIntersecting : true;
        if (nextVisible !== isVisible) {
          isVisible = nextVisible;
          if (isVisible) {
            resumeVideos();
            startLoop();
          } else {
            stopLoop();
            pauseVideos();
          }
        }
      },
      { threshold: 0 },
    );
    visibilityObserver.observe(container);

    function animate(timestamp: number) {
      if (!isVisible || !isMounted || document.hidden) {
        animId = 0;
        return;
      }
      animId = requestAnimationFrame(animate);

      const dt =
        lastRenderTimestamp === 0
          ? 0.016
          : Math.min(0.05, Math.max(0.001, (timestamp - lastRenderTimestamp) / 1000));
      lastRenderTimestamp = timestamp;
      const dtRatio = dt * 60;
      const latest = latestRef.current;

      let surgeProgress = 1.0;
      if (introActive) {
        // Advance intro via clamped dt after 2 settle frames so WebGL compile never skips surge.
        if (introWarmupFrames < 2) {
          introWarmupFrames += 1;
        } else {
          introElapsedMs += dt * 1000;
        }
        surgeProgress = Math.min(1.0, introElapsedMs / introDuration);
        if (surgeProgress >= 1.0) {
          introActive = false;
          targetScroll = 0;
          currentScroll = 0;
          scrollVelocity = 0;
        }
      }

      const surgeEase = 1.0 - Math.pow(1.0 - surgeProgress, 4);

      if (!introActive && !isDragging && !latest.reducedMotion) {
        const driftMultiplier = hoveredIndex !== -1 ? HOVER_DRIFT_MULTIPLIER : 1.0;
        targetScroll +=
          AUTO_DRIFT_BASE_STEP * latest.scrollSpeed * driftMultiplier * latest.driftSpeed * dtRatio;
      }

      if (!introActive && !isDragging) {
        targetScroll += scrollVelocity * dt;
        scrollVelocity *= Math.exp(-VELOCITY_DECAY_RATE * dt);
        if (Math.abs(scrollVelocity) < 0.0001) scrollVelocity = 0;
      }

      currentScroll = expDamp(currentScroll, targetScroll, SCROLL_DAMPING_RATE, dt);
      const mouseDamp = 1 - Math.pow(1 - 0.055, dtRatio);
      currentMouseX += (targetMouseX - currentMouseX) * mouseDamp;
      currentMouseY += (targetMouseY - currentMouseY) * mouseDamp;

      const introDashOffset = introActive ? (surgeEase - 1.0) * 43.0 : 0.0;
      floorGlassMaterial.uniforms.uScroll.value = currentScroll + introDashOffset;
      floorGlassMaterial.uniforms.uIntroEase.value = introActive ? surgeEase : 1.0;

      const isMotionActive =
        Math.abs(scrollVelocity) > 0.0005 || Math.abs(targetScroll - currentScroll) > 0.0005;
      if (pointerDirty || isMotionActive) {
        if (!isDragging && mousePointer.x > -900) {
          raycaster.setFromCamera(mousePointer, camera);
          const hits = raycaster.intersectObjects(primaryPickMeshes);
          if (hits.length > 0) {
            hoveredIndex = hits[0].object.userData.colIndex;
            hoveredIsLeft = hits[0].object.userData.isLeft;
            container.style.cursor = "pointer";
          } else {
            hoveredIndex = -1;
            container.style.cursor = "default";
          }
        } else {
          hoveredIndex = -1;
          container.style.cursor = isDragging ? "grabbing" : "default";
        }
        pointerDirty = false;
      }

      const hasHover = hoveredIndex !== -1;
      const totalVideos = videoTextures.length;
      const activeFlare = latest.curveFlare;
      const activeSheen = latest.reflectionSheen;
      const baseWallX = latest.corridorWidth;

      for (let columnIndex = 0; columnIndex < items.length; columnIndex++) {
        const item = items[columnIndex];
        const isHoverLeft = hasHover && hoveredIndex === columnIndex && hoveredIsLeft;
        const isHoverRight = hasHover && hoveredIndex === columnIndex && !hoveredIsLeft;

        item.focusL = dampedLerp(
          item.focusL,
          isHoverLeft ? HOVER_FOCUS_ACTIVE : hasHover ? HOVER_FOCUS_DIMMED : 1.0,
          0.09,
          dt,
        );
        item.focusR = dampedLerp(
          item.focusR,
          isHoverRight ? HOVER_FOCUS_ACTIVE : hasHover ? HOVER_FOCUS_DIMMED : 1.0,
          0.09,
          dt,
        );
        item.hoverPopL = dampedLerp(item.hoverPopL, isHoverLeft ? 1.0 : 0.0, 0.1, dt);
        item.hoverPopR = dampedLerp(item.hoverPopR, isHoverRight ? 1.0 : 0.0, 0.1, dt);

        const leftMaterial = item.meshL.material as THREE.ShaderMaterial;
        const leftReflMaterial = item.meshL_refl.material as THREE.ShaderMaterial;
        const rightMaterial = item.meshR.material as THREE.ShaderMaterial;
        const rightReflMaterial = item.meshR_refl.material as THREE.ShaderMaterial;

        leftMaterial.uniforms.uFocus.value = item.focusL;
        leftReflMaterial.uniforms.uFocus.value = item.focusL;
        rightMaterial.uniforms.uFocus.value = item.focusR;
        rightReflMaterial.uniforms.uFocus.value = item.focusR;

        let z: number;
        if (introActive) {
          const targetZ = item.restingZ + currentScroll;
          z = item.initialZ + (targetZ - item.initialZ) * surgeEase;
        } else {
          const rawZ = item.restingZ + currentScroll;
          z = wrap(rawZ, backWrap, FRONT_WRAP);
          const currentWrap = Math.floor((rawZ - backWrap) / wrapRange);
          if (item.lastWrapCount !== currentWrap) {
            item.lastWrapCount = currentWrap;
            item.idxL = pickDistinctVideo(columnIndex, true, items, TOTAL_COLUMNS, totalVideos);
            const leftTexture = videoTextures[item.idxL];
            leftMaterial.uniforms.map.value = leftTexture;
            leftReflMaterial.uniforms.map.value = leftTexture;

            item.idxR = pickDistinctVideo(columnIndex, false, items, TOTAL_COLUMNS, totalVideos);
            const rightTexture = videoTextures[item.idxR];
            rightMaterial.uniforms.map.value = rightTexture;
            rightReflMaterial.uniforms.map.value = rightTexture;

            item.lY = -0.55 + Math.random() * 1.4;
            item.rY = -0.55 + Math.random() * 1.4;
            item.lOffset = (Math.random() - 0.5) * 0.16;
            item.rOffset = (Math.random() - 0.5) * 0.16;
            item.baseScaleL = 0.88 + Math.random() * 0.28;
            item.baseScaleR = 0.88 + Math.random() * 0.28;
          }
        }

        const inFrustum = z >= FRUSTUM_MIN_Z && z <= FRUSTUM_MAX_Z;
        item.meshL.visible = inFrustum;
        item.meshL_refl.visible = inFrustum;
        item.meshR.visible = inFrustum;
        item.meshR_refl.visible = inFrustum;
        item.meshL_hit.visible = inFrustum;
        item.meshR_hit.visible = inFrustum;
        if (!inFrustum) continue;

        const leftScale = item.baseScaleL * (1.0 + item.hoverPopL * 0.03);
        item.meshL.scale.set(leftScale, leftScale, 1);
        item.meshL_refl.scale.set(leftScale, leftScale, 1);
        item.meshL_hit.scale.set(leftScale, leftScale, 1);

        const rightScale = item.baseScaleR * (1.0 + item.hoverPopR * 0.03);
        item.meshR.scale.set(rightScale, rightScale, 1);
        item.meshR_refl.scale.set(rightScale, rightScale, 1);
        item.meshR_hit.scale.set(rightScale, rightScale, 1);

        const depthWeight = Math.max(0.12, 1.0 - Math.min(1.0, Math.abs(z - 1.5) / 18.0));
        const slideX = currentMouseX * 0.12 * depthWeight;
        const slideY = currentMouseY * 0.1 * depthWeight;

        leftMaterial.uniforms.uCurvePower.value = activeFlare;
        leftReflMaterial.uniforms.uCurvePower.value = activeFlare;
        rightMaterial.uniforms.uCurvePower.value = activeFlare;
        rightReflMaterial.uniforms.uCurvePower.value = activeFlare;
        leftReflMaterial.uniforms.uSheen.value = activeSheen;
        rightReflMaterial.uniforms.uSheen.value = activeSheen;

        const flareProgress = Math.max(0.0, Math.min(1.0, (z + 7.5) / 14.5));
        const curveFlareOffset = Math.pow(flareProgress, 2.1) * activeFlare;

        const leftX = -(baseWallX + item.lOffset) - slideX + item.hoverPopL * 0.15;
        const leftY = item.lY + slideY + item.hoverPopL * 0.09;
        item.meshL.position.set(leftX, leftY, z);
        item.meshL_hit.position.set(leftX - curveFlareOffset, leftY, z);
        item.meshL_hit.rotation.y = Math.PI / 2;
        item.meshL_refl.position.set(leftX, 2.0 * CORRIDOR_CONFIG.FLOOR_Y - leftY, z);

        const rightX = +(baseWallX - item.rOffset) + slideX - item.hoverPopR * 0.15;
        const rightY = item.rY + slideY + item.hoverPopR * 0.09;
        item.meshR.position.set(rightX, rightY, z);
        item.meshR_hit.position.set(rightX + curveFlareOffset, rightY, z);
        item.meshR_hit.rotation.y = -Math.PI / 2;
        item.meshR_refl.position.set(rightX, 2.0 * CORRIDOR_CONFIG.FLOOR_Y - rightY, z);
      }

      renderer.render(scene, camera);
    }

    startLoop();

    return () => {
      isMounted = false;
      stopLoop();
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);

      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      container.style.cursor = "";

      disposeCorridor(scene, renderer, videoElements, videoTextures, container);
      rendererRef.current = null;
    };
  }, [containerRef, videos]);
}
