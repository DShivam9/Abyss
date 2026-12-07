import * as THREE from "three";

import {
  DEPTH_LAYERS,
  DESATURATED_PHOTO_GREY,
  DESATURATED_SVG_GREY,
  PURE_WHITE,
  SpawnedCard,
  STARK_SVG_PALETTE,
} from "./config";

export interface CursorFallSceneProps {
  spawnDistance: number;
  spawnInterval: number;
  imageSize: number;
  lifespan: number;
  fallSpeed: number;
  cameraParallax: number;
  spinSpeed: number;
  spawnFilter: "images-only" | "shapes-only";
  dpr?: number;
}

const POOL_CAPACITY = 160;
const BASE_CAMERA_Z = 18;

/**
 * Initializes and manages the Three.js scene, card pooling, wake/sleep rAF loop, and cleanup.
 */
export function createCursorFallScene(
  container: HTMLDivElement,
  canvas: HTMLCanvasElement,
  rawPool: string[],
  propsRef: React.MutableRefObject<CursorFallSceneProps>,
  activePoolRef: React.MutableRefObject<string[]>,
  onLifecycleChange?: (state: "idle" | "discovery" | "buildUp" | "peak" | "recovery") => void,
): () => void {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

  const getSize = () => ({
    width: Math.max(container.clientWidth, 1),
    height: Math.max(container.clientHeight, 1),
  });
  const getDpr = () => Math.min(propsRef.current.dpr ?? window.devicePixelRatio ?? 1, 2);

  let { width, height } = getSize();

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070709, 0.032);

  const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 100);
  camera.position.set(0, 0, BASE_CAMERA_Z);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(getDpr());
  renderer.setSize(width, height, false);
  canvas.style.width = "100%";
  canvas.style.height = "100%";

  let isDisposed = false;

  const textureMap = new Map<string, THREE.Texture>();
  const textureLoader = new THREE.TextureLoader();

  rawPool.forEach((src: string) => {
    if (src.toLowerCase().endsWith(".svg")) {
      fetch(src)
        .then((res) => res.text())
        .then((svgText) => {
          if (isDisposed) return;
          const whiteSvg = svgText
            .replace(/fill="[^"]*"/g, 'fill="#ffffff"')
            .replace(/stroke="[^"]*"/g, 'stroke="#ffffff"');
          const blob = new Blob([whiteSvg], { type: "image/svg+xml;charset=utf-8" });
          const blobUrl = URL.createObjectURL(blob);
          textureLoader.load(blobUrl, (tex) => {
            URL.revokeObjectURL(blobUrl);
            if (isDisposed) {
              tex.dispose();
              return;
            }
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.generateMipmaps = true;
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            textureMap.set(src, tex);
          });
        })
        .catch(() => {
          if (isDisposed) return;
          const fallbackTex = textureLoader.load(src);
          textureMap.set(src, fallbackTex);
        });
    } else {
      const tex = textureLoader.load(src);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      textureMap.set(src, tex);
    }
  });

  const planeGeo = new THREE.PlaneGeometry(0.78, 1.0);
  const cardPool: SpawnedCard[] = [];

  for (let i = 0; i < POOL_CAPACITY; i++) {
    const mat = new THREE.MeshBasicMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
      opacity: 0,
    });

    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.visible = false;
    scene.add(mesh);

    cardPool.push({
      mesh,
      active: false,
      spawnTime: 0,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      vRotX: 0,
      vRotY: 0,
      vRotZ: 0,
      baseScale: 1.0,
      initialColor: new THREE.Color(1, 1, 1),
      isSvg: false,
      speedMag: 0,
      perpX: 0,
      perpY: 0,
      cutAngle: 0,
    });
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(0, 0);
  const prevPointer = new THREE.Vector2(0, 0);
  const pointerVel = new THREE.Vector2(0, 0);
  const rayPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const target3D = new THREE.Vector3(0, 0, 0);

  let lastScreenPos = { x: -9999, y: -9999 };
  let lastSpawnTime = 0;
  let poolIndex = 0;
  let textureCounter = 0;
  let colorCounter = 0;
  let layerCounter = 0;
  let hasStarted = false;
  let targetZoomZ = BASE_CAMERA_Z;

  let animFrameId = 0;
  let lastFrameTime = 0;
  let simTimeSec = 0;
  let isVisible = true;

  const stopLoop = () => {
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = 0;
    }
  };

  const wakeLoop = () => {
    if (isDisposed || !isVisible || document.hidden) return;
    lastFrameTime = 0;
    if (!animFrameId) {
      animFrameId = requestAnimationFrame(updateLoop);
    }
  };

  const spawnCardAt3D = (worldX: number, worldY: number, dX = 0, dY = 0, moveMag = 1.0) => {
    if (isDisposed) return;

    let slotIndex = -1;
    for (let k = 0; k < POOL_CAPACITY; k++) {
      const checkIdx = (poolIndex + k) % POOL_CAPACITY;
      if (!cardPool[checkIdx].active) {
        slotIndex = checkIdx;
        break;
      }
    }
    if (slotIndex === -1) slotIndex = poolIndex;
    poolIndex = (slotIndex + 1) % POOL_CAPACITY;

    const card = cardPool[slotIndex];
    const { spinSpeed: curSpin } = propsRef.current;

    card.active = true;
    card.spawnTime = simTimeSec;
    card.speedMag = moveMag;

    const layerZ = DEPTH_LAYERS[layerCounter % DEPTH_LAYERS.length];
    layerCounter++;

    card.x = worldX + (Math.random() - 0.5) * 0.3;
    card.y = worldY + (Math.random() - 0.5) * 0.3;
    card.z = layerZ + 0.4;
    card.baseScale = 1.0;

    const normX = dX !== 0 || dY !== 0 ? dX / (Math.hypot(dX, dY) || 1) : 0;
    const normY = dX !== 0 || dY !== 0 ? -dY / (Math.hypot(dX, dY) || 1) : 0;

    card.perpX = -normY;
    card.perpY = normX;

    const swipeAngle = Math.atan2(normY, normX);
    card.cutAngle = swipeAngle;

    if (prefersReducedMotion) {
      card.vx = 0;
      card.vy = 0;
      card.vz = 0;
      card.rotX = 0;
      card.rotY = 0;
      card.rotZ = 0;
      card.vRotX = 0;
      card.vRotY = 0;
      card.vRotZ = 0;
    } else {
      card.vx = normX * moveMag * 2.8 + (Math.random() - 0.5) * 0.3;
      card.vy = normY * moveMag * 2.8 + (Math.random() - 0.5) * 0.3 + 0.25;
      card.vz = -0.4;

      card.rotZ = swipeAngle;
      card.rotX = -normY * 0.45 + (Math.random() - 0.5) * 0.15;
      card.rotY = normX * 0.45 + (Math.random() - 0.5) * 0.15;

      card.vRotX = (Math.random() - 0.5) * curSpin * 1.5;
      card.vRotY = (Math.random() - 0.5) * curSpin * 1.5;
      card.vRotZ = (Math.random() - 0.5) * curSpin * 0.9;
    }

    const pool = activePoolRef.current;
    const srcUrl = pool[textureCounter % pool.length];
    textureCounter++;

    const tex = textureMap.get(srcUrl);
    if (tex) {
      card.mesh.material.map = tex;
    }

    const isSvg = srcUrl.toLowerCase().endsWith(".svg");
    card.isSvg = isSvg;

    if (isSvg) {
      const neonHex = STARK_SVG_PALETTE[colorCounter % STARK_SVG_PALETTE.length];
      colorCounter++;
      card.initialColor.setHex(neonHex);
    } else {
      card.initialColor.setRGB(1.0, 1.0, 1.0);
    }

    card.mesh.material.color.copy(card.initialColor);
    card.mesh.material.needsUpdate = true;
    card.mesh.visible = true;
    wakeLoop();
  };

  const handlePointerMove = (e: PointerEvent) => {
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    prevPointer.copy(pointer);
    pointer.x = (clientX / rect.width) * 2 - 1;
    pointer.y = -(clientY / rect.height) * 2 + 1;

    pointerVel.x = pointer.x - prevPointer.x;
    pointerVel.y = pointer.y - prevPointer.y;

    raycaster.setFromCamera(pointer, camera);
    raycaster.ray.intersectPlane(rayPlane, target3D);

    const nowMs = performance.now();
    const distMoved = Math.hypot(clientX - lastScreenPos.x, clientY - lastScreenPos.y);
    const timeSinceLastSpawn = nowMs - lastSpawnTime;

    const { spawnDistance: curDist, spawnInterval: curInterval } = propsRef.current;

    if (distMoved > curDist && timeSinceLastSpawn >= curInterval) {
      const dX = lastScreenPos.x === -9999 ? 0 : clientX - lastScreenPos.x;
      const dY = lastScreenPos.y === -9999 ? 0 : clientY - lastScreenPos.y;
      const moveMag = Math.min(2.2, Math.max(0.6, distMoved / 30));

      lastScreenPos = { x: clientX, y: clientY };
      lastSpawnTime = nowMs;
      spawnCardAt3D(target3D.x, target3D.y, dX, dY, moveMag);

      if (!hasStarted) {
        hasStarted = true;
        onLifecycleChange?.("discovery");
        onLifecycleChange?.("buildUp");
      }
    } else {
      wakeLoop();
    }
  };

  const handleWheel = (e: WheelEvent) => {
    e.preventDefault();
    targetZoomZ = Math.max(10, Math.min(28, targetZoomZ + e.deltaY * 0.008));
    wakeLoop();
  };

  container.addEventListener("wheel", handleWheel, { passive: false });
  window.addEventListener("pointermove", handlePointerMove, { passive: true });

  let resizeCommitTimer: number | null = null;
  const resizeObserver = new ResizeObserver(() => {
    const next = getSize();
    width = next.width;
    height = next.height;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
    resizeCommitTimer = window.setTimeout(() => {
      resizeCommitTimer = null;
      if (isDisposed) return;
      renderer.setPixelRatio(getDpr());
      renderer.setSize(width, height, false);
      renderer.render(scene, camera);
    }, 120);
  });
  resizeObserver.observe(container);

  const ambientTimers = [
    setTimeout(() => spawnCardAt3D(0, 0), 150),
    setTimeout(() => spawnCardAt3D(0.6, 0.4), 250),
    setTimeout(() => spawnCardAt3D(-0.6, -0.4), 350),
  ];

  const updateLoop = (now: number) => {
    animFrameId = 0;
    if (isDisposed || !isVisible || document.hidden) return;

    const dt = lastFrameTime === 0 ? 0.016 : Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;
    simTimeSec += dt;

    const {
      imageSize: curSize,
      lifespan: curLifespan,
      fallSpeed: curFallSpeed,
      cameraParallax: curCamParallax,
    } = propsRef.current;

    const dt60 = dt * 60;
    const lerpFactor = 1 - Math.pow(0.92, dt60);
    const speedMag = Math.hypot(pointerVel.x, pointerVel.y);

    const targetCamX = prefersReducedMotion ? 0 : pointer.x * curCamParallax * 0.7;
    const targetCamY = prefersReducedMotion ? 0 : pointer.y * curCamParallax * 0.5;
    const targetCamZ = prefersReducedMotion
      ? targetZoomZ
      : targetZoomZ + speedMag * 2.0 - Math.hypot(pointer.x, pointer.y) * 0.5;

    camera.position.x += (targetCamX - camera.position.x) * lerpFactor;
    camera.position.y += (targetCamY - camera.position.y) * lerpFactor;
    camera.position.z += (targetCamZ - camera.position.z) * lerpFactor;

    const lookTargetX = prefersReducedMotion ? 0 : Math.max(-2.5, Math.min(2.5, target3D.x * 0.2));
    const lookTargetY = prefersReducedMotion ? 0 : Math.max(-2.5, Math.min(2.5, target3D.y * 0.2));
    camera.lookAt(lookTargetX, lookTargetY, -2.0);

    const rawRoll = prefersReducedMotion ? 0 : -pointerVel.x * 4.0 - pointer.x * 0.08;
    const targetRoll = Math.max(-0.18, Math.min(0.18, rawRoll));
    camera.rotation.z += (targetRoll - camera.rotation.z) * lerpFactor;

    pointerVel.multiplyScalar(Math.pow(0.85, dt60));

    const velDamp = Math.pow(0.96, dt60);
    let hasActiveCard = false;

    for (let i = 0; i < POOL_CAPACITY; i++) {
      const card = cardPool[i];
      if (!card.active) continue;

      const age = simTimeSec - card.spawnTime;
      const progress = age / curLifespan;

      if (progress >= 1.0) {
        card.active = false;
        card.mesh.visible = false;
        continue;
      }

      hasActiveCard = true;

      if (!prefersReducedMotion) {
        card.vx *= velDamp;
        card.vy *= velDamp;

        const gravityFactor = 1.0 + progress * 2.2;
        const voidPlungeZ = -curFallSpeed * (1.4 + progress * 2.6);
        const voidGravityY = -curFallSpeed * 0.45 * gravityFactor;

        card.x += card.vx * dt;
        card.y += (card.vy + voidGravityY) * dt;
        card.z += voidPlungeZ * dt;

        card.rotX += card.vRotX * dt;
        card.rotY += card.vRotY * dt;
        card.rotZ += card.vRotZ * dt;
      }

      const desaturateProgress = Math.max(0, (progress - 0.3) / 0.7);
      if (card.isSvg) {
        card.mesh.material.color.lerpColors(
          card.initialColor,
          DESATURATED_SVG_GREY,
          desaturateProgress,
        );
      } else {
        card.mesh.material.color.lerpColors(PURE_WHITE, DESATURATED_PHOTO_GREY, desaturateProgress);
      }

      const emergeProgress = prefersReducedMotion ? 1.0 : Math.min(1.0, age / 0.22);
      const unslit = 1.0 - emergeProgress;
      const unslitEase = unslit * unslit;

      const slideOffset = unslitEase * 0.48 * card.baseScale;
      const renderX = card.x - card.perpX * slideOffset;
      const renderY = card.y - card.perpY * slideOffset;

      const bladeTilt = unslitEase * 0.6;
      const currentRotX = card.rotX - card.perpY * bladeTilt;
      const currentRotY = card.rotY + card.perpX * bladeTilt;

      const slitExpansion = 1.0 - unslit * 0.75;
      const scaleX = curSize * card.baseScale * slitExpansion;
      const scaleY = curSize * card.baseScale * (1.0 + unslitEase * 0.15);

      const fadeIn = Math.min(1.0, age / 0.04);
      const fadeOut = progress > 0.8 ? Math.max(0, (1.0 - progress) / 0.2) : 1.0;

      card.mesh.position.set(renderX, renderY, card.z);
      card.mesh.rotation.set(currentRotX, currentRotY, card.rotZ);
      card.mesh.scale.set(scaleX, scaleY, 1);
      card.mesh.material.opacity = fadeIn * fadeOut;
    }

    renderer.render(scene, camera);

    const cameraMoving =
      Math.abs(targetCamX - camera.position.x) > 0.005 ||
      Math.abs(targetCamY - camera.position.y) > 0.005 ||
      Math.abs(targetCamZ - camera.position.z) > 0.005 ||
      Math.abs(targetRoll - camera.rotation.z) > 0.002;

    if (hasActiveCard || cameraMoving) {
      animFrameId = requestAnimationFrame(updateLoop);
    }
  };

  const handleVisibilityChange = () => {
    if (document.hidden) stopLoop();
    else wakeLoop();
  };
  document.addEventListener("visibilitychange", handleVisibilityChange);

  let observer: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== "undefined") {
    observer = new IntersectionObserver(
      (entries) => {
        const nextVisible = entries[0]?.isIntersecting ?? true;
        if (nextVisible !== isVisible) {
          isVisible = nextVisible;
          if (isVisible) wakeLoop();
          else stopLoop();
        }
      },
      { threshold: 0 },
    );
    observer.observe(container);
  }

  return () => {
    isDisposed = true;
    ambientTimers.forEach(clearTimeout);
    stopLoop();
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
    observer?.disconnect();
    resizeObserver.disconnect();
    window.removeEventListener("pointermove", handlePointerMove);
    container.removeEventListener("wheel", handleWheel);

    planeGeo.dispose();
    cardPool.forEach((c) => {
      c.mesh.material.dispose();
    });
    textureMap.forEach((t) => t.dispose());
    const gl = renderer.getContext();
    renderer.dispose();
    if (container.contains(canvas)) {
      container.removeChild(canvas);
    }
    if (!canvas.isConnected) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  };
}
