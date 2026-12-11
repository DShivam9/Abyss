"use client";

import { MutableRefObject, RefObject, useEffect, useRef } from "react";
import * as THREE from "three";

import { GALLERY_IMAGES, MeshData } from "./config";
import { buildStructureMeshes, createCenterText, loadCoverTextures } from "./scene";

import styles from "./styles.module.css";

export interface ShatterInteractionRefs {
  isDraggingPosRef: MutableRefObject<boolean>;
  isRotatingRef: MutableRefObject<boolean>;
  mouseNDCRef: MutableRefObject<{ x: number; y: number }>;
  posRef: MutableRefObject<{ x: number; y: number }>;
  posVelRef: MutableRefObject<{ x: number; y: number }>;
  rotAngleRef: MutableRefObject<{ x: number; y: number }>;
  rotVelRef: MutableRefObject<{ x: number; y: number }>;
  momentumTiltRef: MutableRefObject<{ x: number; z: number }>;
  isShatteredRef: MutableRefObject<boolean>;
  shatterProgressRef: MutableRefObject<number>;
  updateTextRef: MutableRefObject<(() => void) | null>;
}

export interface UseShatterSphereParams {
  containerRef: RefObject<HTMLDivElement | null>;
  interaction: ShatterInteractionRefs;
  sphereRadius: number;
  shatterForce: number;
  cardScale: number;
  autoRotateSpeed: number;
  itemCount: number;
  shapeMode: "sphere" | "cuboid" | "cuboid-grid";
  showCenterText: boolean;
  autoShatterDelay: number;
  dpr?: number;
}

export function useShatterSphere({
  containerRef,
  interaction,
  sphereRadius,
  shatterForce,
  cardScale,
  autoRotateSpeed,
  itemCount,
  shapeMode,
  showCenterText,
  autoShatterDelay,
  dpr,
}: UseShatterSphereParams) {
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const mountTimeRef = useRef<number>(typeof performance !== "undefined" ? performance.now() : 0);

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

  const sphereRadiusRef = useRef(sphereRadius);
  sphereRadiusRef.current = sphereRadius;
  const shatterForceRef = useRef(shatterForce);
  shatterForceRef.current = shatterForce;
  const cardScaleRef = useRef(cardScale);
  cardScaleRef.current = cardScale;
  const autoRotateSpeedRef = useRef(autoRotateSpeed);
  autoRotateSpeedRef.current = autoRotateSpeed;
  const itemCountRef = useRef(itemCount);
  itemCountRef.current = itemCount;
  const shapeModeRef = useRef(shapeMode);
  shapeModeRef.current = shapeMode;
  const autoShatterDelayRef = useRef(autoShatterDelay);
  autoShatterDelayRef.current = autoShatterDelay;

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setPixelRatio(resolvedDpr);
    }
  }, [resolvedDpr]);

  useEffect(() => {
    const container = containerRef.current;
    if (typeof window === "undefined" || !container) return;

    mountTimeRef.current = performance.now();

    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    container.appendChild(canvas);

    const getSize = () => ({
      width: Math.max(container.clientWidth, 1),
      height: Math.max(container.clientHeight, 1),
    });

    const { width, height } = getSize();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 12000);
    camera.position.set(0, 0, 1900);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      precision: "highp",
    });
    renderer.setSize(width, height, false);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    renderer.setPixelRatio(dprRef.current);
    rendererRef.current = renderer;

    const structureGroup = new THREE.Group();
    scene.add(structureGroup);

    const centerText = createCenterText(structureGroup, showCenterText);

    const refreshCenterText = () => {
      const mode = shapeModeRef.current;
      const title = interaction.isShatteredRef.current
        ? "SHATTERED"
        : mode === "cuboid"
          ? "MONOLITH CUBE"
          : mode === "cuboid-grid"
            ? "SHATTER CUBOID"
            : "SHATTER SPHERE";
      const subtext = `LEFT DRAG TO MOVE · RIGHT DRAG TO ROTATE · CLICK TO ${
        interaction.isShatteredRef.current ? "REASSEMBLE" : "EXPLODE"
      }`;
      centerText.updateCenterText(title, subtext);
    };

    refreshCenterText();
    interaction.updateTextRef.current = refreshCenterText;

    const textures = loadCoverTextures(GALLERY_IMAGES);
    const defaultPlaneGeo = new THREE.PlaneGeometry(120, 155);
    let meshesData: MeshData[] = [];
    let activeShapeMode = shapeModeRef.current;
    let activeItemCount = itemCountRef.current;

    const disposeMeshes = () => {
      meshesData.forEach((d) => {
        structureGroup.remove(d.mesh);
        if (d.mesh.geometry !== defaultPlaneGeo) {
          d.mesh.geometry.dispose();
        }
        d.material.dispose();
      });
    };

    const rebuildMeshes = () => {
      disposeMeshes();
      meshesData = buildStructureMeshes({
        mode: shapeModeRef.current,
        count: itemCountRef.current,
        radius: sphereRadiusRef.current,
        textures,
        structureGroup,
        isLowTier: false,
        defaultPlaneGeo,
      });
    };

    rebuildMeshes();

    // Hoisted scratch vectors (zero per-frame GC allocation)
    const tempWorldPos = new THREE.Vector3();
    const tempNDC = new THREE.Vector3();

    let animId = 0;
    let lastTime = performance.now();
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
      if (!animId) animId = requestAnimationFrame(animate);
    };

    let resizeCommitTimer: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      const next = getSize();
      camera.aspect = next.width / next.height;
      camera.updateProjectionMatrix();
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      resizeCommitTimer = window.setTimeout(() => {
        resizeCommitTimer = null;
        renderer.setSize(next.width, next.height, false);
        renderer.render(scene, camera);
      }, 120);
    });
    resizeObserver.observe(container);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        interaction.posVelRef.current = { x: 0, y: 0 };
        interaction.rotVelRef.current = { x: 0, y: 0 };
        interaction.mouseNDCRef.current = { x: 9999, y: 9999 };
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

    const animate = (time: number) => {
      if (isDisposed || !isVisible || document.hidden) {
        animId = 0;
        return;
      }

      const rawDt = (time - lastTime) / 1000;
      lastTime = time;

      if (rawDt > 0.08) {
        interaction.posVelRef.current.x = 0;
        interaction.posVelRef.current.y = 0;
        interaction.rotVelRef.current.x = 0;
        interaction.rotVelRef.current.y = 0;
      }
      const dt = Math.min(Math.max(rawDt, 0.001), 0.033);
      const dtRatio = dt * 60;

      if (shapeModeRef.current !== activeShapeMode || itemCountRef.current !== activeItemCount) {
        activeShapeMode = shapeModeRef.current;
        activeItemCount = itemCountRef.current;
        rebuildMeshes();
        interaction.updateTextRef.current?.();
      }

      if (!interaction.isDraggingPosRef.current) {
        interaction.posRef.current.x += interaction.posVelRef.current.x;
        interaction.posRef.current.y += interaction.posVelRef.current.y;
        const posDecay = Math.pow(0.92, dtRatio);
        interaction.posVelRef.current.x *= posDecay;
        interaction.posVelRef.current.y *= posDecay;
      }

      interaction.posRef.current.x = Math.max(-1600, Math.min(1600, interaction.posRef.current.x));
      interaction.posRef.current.y = Math.max(-1100, Math.min(1100, interaction.posRef.current.y));

      const isMotionReduced = reducedMotionRef.current;
      const bioFloatX = isMotionReduced
        ? 0
        : Math.sin(time * 0.00072) * 18 + Math.cos(time * 0.00038) * 12;
      const bioFloatY = isMotionReduced
        ? 0
        : Math.sin(time * 0.00095) * 36 + Math.cos(time * 0.00052) * 20;
      const bioFloatZ = isMotionReduced
        ? 0
        : Math.sin(time * 0.00082) * 28 + Math.cos(time * 0.00044) * 14;
      const bioRoll = isMotionReduced ? 0 : Math.sin(time * 0.00065) * 0.04;
      const bioPitch = isMotionReduced ? 0 : Math.cos(time * 0.00058) * 0.035;

      const prevX = structureGroup.position.x;
      const prevY = structureGroup.position.y;

      const targetX = interaction.posRef.current.x + bioFloatX;
      const targetY = interaction.posRef.current.y + bioFloatY;
      const posBlend = 1 - Math.exp(-10.0 * dt);
      structureGroup.position.x += (targetX - structureGroup.position.x) * posBlend;
      structureGroup.position.y += (targetY - structureGroup.position.y) * posBlend;

      const moveVx = (structureGroup.position.x - prevX) / dt;
      const moveVy = (structureGroup.position.y - prevY) / dt;
      const speedMag = Math.hypot(moveVx, moveVy);
      const rotSpeedMag = Math.hypot(
        interaction.rotVelRef.current.x,
        interaction.rotVelRef.current.y,
      );

      const stretchAmount = isMotionReduced ? 0 : Math.min(0.28, speedMag * 0.00016);
      const squashAmount = stretchAmount * 0.46;
      const moveAngle = Math.atan2(moveVy, moveVx);

      const spinStretch = isMotionReduced ? 0 : Math.min(0.18, rotSpeedMag * 14.0);
      const spinBulgeX =
        spinStretch * (Math.abs(interaction.rotVelRef.current.y) / (rotSpeedMag || 1));
      const spinBulgeY =
        spinStretch * (Math.abs(interaction.rotVelRef.current.x) / (rotSpeedMag || 1));

      const targetScaleX =
        1.0 +
        stretchAmount * Math.abs(Math.cos(moveAngle)) -
        squashAmount * Math.abs(Math.sin(moveAngle)) +
        spinBulgeX * 0.75;
      const targetScaleY =
        1.0 +
        stretchAmount * Math.abs(Math.sin(moveAngle)) -
        squashAmount * Math.abs(Math.cos(moveAngle)) +
        spinBulgeY * 0.75;
      const targetScaleZ = 1.0 - (stretchAmount - squashAmount) * 0.5 - spinStretch * 0.6;

      const scaleBlend = 1 - Math.exp(-8.5 * dt);
      structureGroup.scale.x += (targetScaleX - structureGroup.scale.x) * scaleBlend;
      structureGroup.scale.y += (targetScaleY - structureGroup.scale.y) * scaleBlend;
      structureGroup.scale.z += (targetScaleZ - structureGroup.scale.z) * scaleBlend;

      const targetTiltZ = isMotionReduced ? 0 : -moveVx * 0.00009;
      const targetTiltX = isMotionReduced ? 0 : moveVy * 0.00009;
      const tiltBlend = 1 - Math.exp(-8.0 * dt);
      interaction.momentumTiltRef.current.z +=
        (targetTiltZ - interaction.momentumTiltRef.current.z) * tiltBlend;
      interaction.momentumTiltRef.current.x +=
        (targetTiltX - interaction.momentumTiltRef.current.x) * tiltBlend;

      const speed = isMotionReduced ? 0 : autoRotateSpeedRef.current;
      if (!interaction.isRotatingRef.current) {
        const decay = Math.pow(0.94, dtRatio);
        interaction.rotVelRef.current.x *= decay;
        interaction.rotVelRef.current.y *= decay;
        interaction.rotAngleRef.current.y += speed * 0.45 * dt + interaction.rotVelRef.current.y;
        interaction.rotAngleRef.current.x += interaction.rotVelRef.current.x;
      } else {
        interaction.rotAngleRef.current.y += interaction.rotVelRef.current.y;
        interaction.rotAngleRef.current.x += interaction.rotVelRef.current.x;
        const dragDecay = Math.pow(0.8, dtRatio);
        interaction.rotVelRef.current.x *= dragDecay;
        interaction.rotVelRef.current.y *= dragDecay;
      }

      const spinTorsion = isMotionReduced ? 0 : Math.sin(time * 0.015) * rotSpeedMag * 0.35;
      structureGroup.rotation.x =
        interaction.rotAngleRef.current.x + interaction.momentumTiltRef.current.x + bioPitch;
      structureGroup.rotation.y = interaction.rotAngleRef.current.y;
      structureGroup.rotation.z = interaction.momentumTiltRef.current.z + spinTorsion + bioRoll;

      const targetPosZ = (interaction.isDraggingPosRef.current ? -100 : 0) + bioFloatZ;
      structureGroup.position.z +=
        (targetPosZ - structureGroup.position.z) * (1 - Math.exp(-5.5 * dt));

      const targetShatter = interaction.isShatteredRef.current ? 1 : 0;
      interaction.shatterProgressRef.current +=
        (targetShatter - interaction.shatterProgressRef.current) * (1 - Math.exp(-6.5 * dt));
      const shatterProgress = interaction.shatterProgressRef.current;

      const currentRadius = sphereRadiusRef.current;
      const currentShatterForce = shatterForceRef.current;
      const currentCardScale = cardScaleRef.current;
      const layoutMultiplier = Math.max(1.0, 0.5 + currentCardScale * 0.5);
      const effectiveDistance = currentRadius * layoutMultiplier;

      const targetCameraZ = Math.max(
        1900,
        effectiveDistance * (1 + shatterProgress * currentShatterForce * 0.7) * 1.5,
      );
      camera.position.z += (targetCameraZ - camera.position.z) * (1 - Math.exp(-8 * dt));

      const totalItems = Math.max(1, meshesData.length - 1);
      const mouseNDC = interaction.mouseNDCRef.current;
      const elapsedSec = (time - mountTimeRef.current) / 1000;
      const delayMs = autoShatterDelayRef.current;

      for (let i = 0; i < meshesData.length; i++) {
        const data = meshesData[i];
        const staggerRatio = i / totalItems;
        const tileSP = Math.max(0, Math.min(1, (shatterProgress - staggerRatio * 0.12) / 0.88));
        const progress = tileSP + Math.sin(tileSP * Math.PI) * 0.05;

        const staggerDelay = (i / totalItems) * 1.1;
        const tileElapsed = Math.max(0, elapsedSec - staggerDelay);
        const rawBuildProgress = isMotionReduced ? 1 : Math.min(1, tileElapsed / 1.2);
        const buildProgress = 1 - Math.pow(1 - rawBuildProgress, 3);
        const buildDisplacement = (1 - buildProgress) * 2.2;
        let buildScale = currentCardScale * (0.3 + buildProgress * 0.7);
        const buildOpacity = Math.min(1, buildProgress * 1.5);

        let anticipationDisplace = 0;
        if (delayMs > 0 && !interaction.isShatteredRef.current && !isMotionReduced) {
          const shatterTimeSec = delayMs / 1000;
          const anticipStart = shatterTimeSec - 0.75;
          if (elapsedSec >= anticipStart && elapsedSec < shatterTimeSec) {
            const ratio = (elapsedSec - anticipStart) / 0.75;
            anticipationDisplace = Math.sin(time * 0.045 + i * 1.5) * ratio * 0.05;
            buildScale *= 1.0 - Math.sin(ratio * Math.PI) * 0.07;
          }
        }

        const pushMultiplier =
          activeShapeMode === "cuboid" ? 1.25 : activeShapeMode === "cuboid-grid" ? 1.1 : 0.85;
        const pushDist =
          1 +
          buildDisplacement +
          anticipationDisplace +
          progress * currentShatterForce * pushMultiplier;
        let dist = effectiveDistance * pushDist;

        tempWorldPos
          .copy(data.unitPos)
          .multiplyScalar(dist)
          .applyMatrix4(structureGroup.matrixWorld);
        tempNDC.copy(tempWorldPos).project(camera);

        let targetProx = 0;
        if (!isMotionReduced && tempNDC.z > 0 && tempNDC.z < 1.0) {
          const distScreen = Math.hypot(tempNDC.x - mouseNDC.x, tempNDC.y - mouseNDC.y);
          if (distScreen < 0.44) {
            const t = 1 - distScreen / 0.44;
            targetProx = t * t * (3 - 2 * t);
          }
        }

        data.currentProx =
          (data.currentProx ?? 0) +
          (targetProx - (data.currentProx ?? 0)) * (1 - Math.exp(-7.5 * dt));
        const proximity = data.currentProx;

        dist += proximity * 48;
        buildScale *= 1.0 + proximity * 0.12;
        const proxTiltX = (mouseNDC.y - tempNDC.y) * proximity * 0.22;
        const proxTiltY = (mouseNDC.x - tempNDC.x) * proximity * 0.22;

        data.mesh.position.set(data.unitPos.x * dist, data.unitPos.y * dist, data.unitPos.z * dist);
        const finalOpacity = Math.min(1.0, buildOpacity + proximity * 0.18);

        if (activeShapeMode === "cuboid") {
          const hAngle = progress * 0.65 * (i % 2 === 0 ? 1 : -1);
          data.mesh.rotation.set(
            data.baseRot.x + proxTiltX + hAngle,
            data.baseRot.y + proxTiltY + hAngle * 0.5,
            data.baseRot.z,
          );
        } else if (activeShapeMode === "cuboid-grid") {
          const zSpin = progress * Math.PI * (i % 2 === 0 ? 0.4 : -0.4);
          data.mesh.rotation.set(
            data.baseRot.x + proxTiltX,
            data.baseRot.y + proxTiltY,
            data.baseRot.z + zSpin,
          );
        } else {
          data.mesh.rotation.set(
            data.baseRot.x + proxTiltX,
            data.baseRot.y + proxTiltY,
            data.baseRot.z,
          );
        }

        data.material.opacity = finalOpacity;
        data.mesh.scale.set(buildScale, buildScale, buildScale);
      }

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    startLoop();

    return () => {
      isDisposed = true;
      stopLoop();
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      interaction.updateTextRef.current = null;
      rendererRef.current = null;

      disposeMeshes();
      defaultPlaneGeo.dispose();
      centerText.textGeo.dispose();
      centerText.textMat.dispose();
      centerText.textTexture.dispose();
      textures.forEach((t) => t.dispose());

      const gl = renderer.getContext();
      renderer.dispose();
      if (container.contains(canvas)) {
        container.removeChild(canvas);
      }
      if (!canvas.isConnected) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }, [containerRef, interaction, showCenterText]);
}
