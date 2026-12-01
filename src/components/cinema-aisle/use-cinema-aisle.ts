"use client";

import { useEffect, useRef, RefObject } from "react";
import * as THREE from "three";
import { DEFAULT_VIDEOS, CORRIDOR_CONFIG } from "./constants";
import {
  setupVideoStreams,
  buildCorridor,
  disposeCorridor,
  wrap,
  pickDistinctVideo,
} from "./scene";
import styles from "./styles.module.css";

function dampedLerp(current: number, target: number, dampFactor = 0.08, dt = 0.016): number {
  return current + (target - current) * (1 - Math.pow(1 - dampFactor, dt * 60));
}

function expDamp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1.0 - Math.exp(-rate * dt));
}

export interface UseCinemaAisleParams {
  containerRef: RefObject<HTMLDivElement | null>;
  headerRef: RefObject<HTMLHeadingElement | null>;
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
  headerRef,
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

  const dprRef = useRef(resolvedDpr);
  dprRef.current = resolvedDpr;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const flareRef = useRef(curveFlare);
  flareRef.current = curveFlare;
  const speedRef = useRef(scrollSpeed);
  speedRef.current = scrollSpeed;
  const sheenRef = useRef(reflectionSheen);
  sheenRef.current = reflectionSheen;
  const widthRef = useRef(corridorWidth);
  widthRef.current = corridorWidth;
  const driftRef = useRef(driftSpeed);
  driftRef.current = driftSpeed;

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setPixelRatio(resolvedDpr);
    }
  }, [resolvedDpr]);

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
    renderer.setSize(width, height);
    renderer.setPixelRatio(dprRef.current);
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    const activeVideoSources = videos && videos.length > 0 ? videos : DEFAULT_VIDEOS;
    const { videoElements, videoTextures } = setupVideoStreams(
      activeVideoSources,
      renderer,
      container,
    );

    const { items, primaryPickMeshes, floorGlassMaterial } = buildCorridor(
      scene,
      videoTextures,
      flareRef.current,
      sheenRef.current,
    );

    const { TOTAL_COLUMNS, Z_STEP, FRONT_WRAP } = CORRIDOR_CONFIG;
    const TOTAL_DEPTH = TOTAL_COLUMNS * Z_STEP;
    const BACK_WRAP = FRONT_WRAP - TOTAL_DEPTH;
    const WRAP_RANGE = FRONT_WRAP - BACK_WRAP;

    let isMounted = true;
    let titleTimer: ReturnType<typeof setTimeout> | null = null;
    async function initTitleReveal() {
      try {
        await document.fonts.ready;
      } catch {
        // Ignore font readiness errors
      }
      if (!isMounted) return;
      titleTimer = setTimeout(
        () => {
          if (isMounted && headerRef.current) {
            headerRef.current.classList.add(styles.brandHeaderVisible);
          }
        },
        reducedMotionRef.current ? 50 : 450,
      );
    }
    initTitleReveal();

    const raycaster = new THREE.Raycaster();
    const mousePointer = new THREE.Vector2(-999, -999);

    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let pointerDirty = true;

    let targetScroll = 0;
    let currentScroll = 0;
    let scrollVel = 0;
    let isDown = false;
    let startY = 0;
    let introActive = !reducedMotionRef.current;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetMouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetMouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      mousePointer.x = targetMouseX;
      mousePointer.y = targetMouseY;
      pointerDirty = true;

      if (isDown && !introActive) {
        const delta = e.clientY - startY;
        const dragStep = delta * 0.024 * speedRef.current;
        targetScroll -= dragStep;
        currentScroll -= dragStep;
        scrollVel = 0;
        startY = e.clientY;
      }
    };

    const onPointerLeave = () => {
      mousePointer.set(-999, -999);
      pointerDirty = true;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (introActive) return;

      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 18;
      else if (e.deltaMode === 2) dy *= 80;

      const normalizedDelta =
        (Math.sign(dy) * Math.min(Math.abs(dy), 100) * 0.0022 + dy * 0.0008) * speedRef.current;
      targetScroll += normalizedDelta;
      scrollVel = scrollVel * 0.45 + normalizedDelta * 28.0;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (introActive) return;
      isDown = true;
      startY = e.clientY;
    };

    const onPointerUp = () => {
      isDown = false;
    };

    container.addEventListener("pointermove", onPointerMove, { passive: true });
    container.addEventListener("pointerleave", onPointerLeave, { passive: true });
    container.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      const next = getSize();
      camera.aspect = next.width / next.height;
      camera.updateProjectionMatrix();
      renderer.setSize(next.width, next.height);
    });
    resizeObserver.observe(container);

    const INTRO_DURATION = CORRIDOR_CONFIG.INTRO_DURATION;
    let appStartTime: number | null = null;
    let hoveredIndex = -1;
    let hoveredIsLeft = false;
    let lastRenderTimestamp = 0;
    let animId = 0;
    let isVisible = true;

    const pauseVideos = () => {
      videoElements.forEach((vid) => vid.pause());
    };

    const resumeVideos = () => {
      videoElements.forEach((vid) => {
        vid.play().catch(() => {});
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
        isDown = false;
        stopLoop();
        pauseVideos();
      } else {
        scrollVel = 0;
        isDown = false;
        lastRenderTimestamp = 0;
        resumeVideos();
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const canvasEl = renderer.domElement;
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      stopLoop();
    };
    const handleContextRestored = () => {
      lastRenderTimestamp = 0;
      resumeVideos();
      startLoop();
    };
    canvasEl.addEventListener("webglcontextlost", handleContextLost, false);
    canvasEl.addEventListener("webglcontextrestored", handleContextRestored, false);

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

      const dtSec =
        lastRenderTimestamp === 0
          ? 0.016
          : Math.min(0.05, Math.max(0.001, (timestamp - lastRenderTimestamp) / 1000));
      lastRenderTimestamp = timestamp;
      const dtRatio = dtSec * 60;

      if (!appStartTime) appStartTime = timestamp;
      const totalElapsed = timestamp - appStartTime;

      let surgeProgress = 1.0;
      if (introActive) {
        surgeProgress = Math.min(1.0, totalElapsed / INTRO_DURATION);
        if (surgeProgress >= 1.0) {
          introActive = false;
          targetScroll = 0;
          currentScroll = 0;
          scrollVel = 0;
        }
      }

      const surgeEase = 1.0 - Math.pow(1.0 - surgeProgress, 4);

      if (!introActive && !isDown && !reducedMotionRef.current) {
        const driftMultiplier = hoveredIndex !== -1 ? 0.3 : 1.0;
        targetScroll += 0.0035 * speedRef.current * driftMultiplier * driftRef.current * dtRatio;
      }

      if (!introActive && !isDown) {
        targetScroll += scrollVel * dtSec;
        scrollVel *= Math.exp(-3.8 * dtSec);
        if (Math.abs(scrollVel) < 0.0001) scrollVel = 0;
      }

      currentScroll = expDamp(currentScroll, targetScroll, 4.8, dtSec);
      const mouseDamp = 1 - Math.pow(1 - 0.055, dtRatio);
      currentMouseX += (targetMouseX - currentMouseX) * mouseDamp;
      currentMouseY += (targetMouseY - currentMouseY) * mouseDamp;

      const introDashOffset = introActive ? (surgeEase - 1.0) * 43.0 : 0.0;
      floorGlassMaterial.uniforms.uScroll.value = currentScroll + introDashOffset;
      floorGlassMaterial.uniforms.uIntroEase.value = introActive ? surgeEase : 1.0;

      const isMotionActive =
        Math.abs(scrollVel) > 0.0005 || Math.abs(targetScroll - currentScroll) > 0.0005;
      if (pointerDirty || isMotionActive) {
        if (!isDown && mousePointer.x > -900) {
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
          container.style.cursor = isDown ? "grabbing" : "default";
        }
        pointerDirty = false;
      }

      const hasHover = hoveredIndex !== -1;
      const totalVideos = videoTextures.length;
      const activeFlare = flareRef.current;
      const activeSheen = sheenRef.current;
      const baseWallX = widthRef.current;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const isHoverL = hasHover && hoveredIndex === i && hoveredIsLeft;
        const isHoverR = hasHover && hoveredIndex === i && !hoveredIsLeft;

        item.focusL = dampedLerp(item.focusL, isHoverL ? 1.1 : hasHover ? 0.94 : 1.0, 0.09, dtSec);
        item.focusR = dampedLerp(item.focusR, isHoverR ? 1.1 : hasHover ? 0.94 : 1.0, 0.09, dtSec);
        item.hoverPopL = dampedLerp(item.hoverPopL, isHoverL ? 1.0 : 0.0, 0.1, dtSec);
        item.hoverPopR = dampedLerp(item.hoverPopR, isHoverR ? 1.0 : 0.0, 0.1, dtSec);

        const matL = item.meshL.material as THREE.ShaderMaterial;
        const matLRefl = item.meshL_refl.material as THREE.ShaderMaterial;
        const matR = item.meshR.material as THREE.ShaderMaterial;
        const matRRefl = item.meshR_refl.material as THREE.ShaderMaterial;

        matL.uniforms.uFocus.value = item.focusL;
        matLRefl.uniforms.uFocus.value = item.focusL;
        matR.uniforms.uFocus.value = item.focusR;
        matRRefl.uniforms.uFocus.value = item.focusR;

        let z: number;
        if (introActive) {
          const targetZ = item.restingZ + currentScroll;
          z = item.initialZ + (targetZ - item.initialZ) * surgeEase;
        } else {
          const rawZ = item.restingZ + currentScroll;
          z = wrap(rawZ, BACK_WRAP, FRONT_WRAP);
          const currentWrap = Math.floor((rawZ - BACK_WRAP) / WRAP_RANGE);
          if (item.lastWrapCount !== currentWrap) {
            item.lastWrapCount = currentWrap;
            item.idxL = pickDistinctVideo(i, true, items, TOTAL_COLUMNS, totalVideos);
            const texL = videoTextures[item.idxL];
            matL.uniforms.map.value = texL;
            matLRefl.uniforms.map.value = texL;

            item.idxR = pickDistinctVideo(i, false, items, TOTAL_COLUMNS, totalVideos);
            const texR = videoTextures[item.idxR];
            matR.uniforms.map.value = texR;
            matRRefl.uniforms.map.value = texR;

            item.lY = -0.55 + Math.random() * 1.4;
            item.rY = -0.55 + Math.random() * 1.4;
            item.lOffset = (Math.random() - 0.5) * 0.16;
            item.rOffset = (Math.random() - 0.5) * 0.16;
            item.baseScaleL = 0.88 + Math.random() * 0.28;
            item.baseScaleR = 0.88 + Math.random() * 0.28;
          }
        }

        const inFrustum = z >= -44.0 && z <= 4.5;
        item.meshL.visible = inFrustum;
        item.meshL_refl.visible = inFrustum;
        item.meshR.visible = inFrustum;
        item.meshR_refl.visible = inFrustum;
        item.meshL_hit.visible = inFrustum;
        item.meshR_hit.visible = inFrustum;
        if (!inFrustum) continue;

        const curScaleL = item.baseScaleL * (1.0 + item.hoverPopL * 0.03);
        item.meshL.scale.set(curScaleL, curScaleL, 1);
        item.meshL_refl.scale.set(curScaleL, curScaleL, 1);
        item.meshL_hit.scale.set(curScaleL, curScaleL, 1);

        const curScaleR = item.baseScaleR * (1.0 + item.hoverPopR * 0.03);
        item.meshR.scale.set(curScaleR, curScaleR, 1);
        item.meshR_refl.scale.set(curScaleR, curScaleR, 1);
        item.meshR_hit.scale.set(curScaleR, curScaleR, 1);

        const depthWeight = Math.max(0.12, 1.0 - Math.min(1.0, Math.abs(z - 1.5) / 18.0));
        const slideX = currentMouseX * 0.12 * depthWeight;
        const slideY = currentMouseY * 0.1 * depthWeight;

        matL.uniforms.uCurvePower.value = activeFlare;
        matLRefl.uniforms.uCurvePower.value = activeFlare;
        matR.uniforms.uCurvePower.value = activeFlare;
        matRRefl.uniforms.uCurvePower.value = activeFlare;
        matLRefl.uniforms.uSheen.value = activeSheen;
        matRRefl.uniforms.uSheen.value = activeSheen;

        const flareT = Math.max(0.0, Math.min(1.0, (z + 7.5) / 14.5));
        const curveFlareVal = Math.pow(flareT, 2.1) * activeFlare;

        const primaryX_L = -(baseWallX + item.lOffset) - slideX + item.hoverPopL * 0.15;
        const primaryY_L = item.lY + slideY + item.hoverPopL * 0.09;
        item.meshL.position.set(primaryX_L, primaryY_L, z);
        item.meshL_hit.position.set(primaryX_L - curveFlareVal, primaryY_L, z);
        item.meshL_hit.rotation.y = Math.PI / 2;
        item.meshL_refl.position.set(primaryX_L, 2.0 * CORRIDOR_CONFIG.FLOOR_Y - primaryY_L, z);

        const primaryX_R = +(baseWallX - item.rOffset) + slideX - item.hoverPopR * 0.15;
        const primaryY_R = item.rY + slideY + item.hoverPopR * 0.09;
        item.meshR.position.set(primaryX_R, primaryY_R, z);
        item.meshR_hit.position.set(primaryX_R + curveFlareVal, primaryY_R, z);
        item.meshR_hit.rotation.y = -Math.PI / 2;
        item.meshR_refl.position.set(primaryX_R, 2.0 * CORRIDOR_CONFIG.FLOOR_Y - primaryY_R, z);
      }

      renderer.render(scene, camera);
    }

    startLoop();

    return () => {
      isMounted = false;
      stopLoop();
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvasEl.removeEventListener("webglcontextlost", handleContextLost);
      canvasEl.removeEventListener("webglcontextrestored", handleContextRestored);
      if (titleTimer) clearTimeout(titleTimer);

      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      container.style.cursor = "";

      disposeCorridor(scene, renderer, videoElements, videoTextures, container);
      rendererRef.current = null;
    };
  }, [containerRef, headerRef, videos]);
}
