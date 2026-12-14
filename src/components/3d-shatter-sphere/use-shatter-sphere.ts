"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";

import {
  EMOJI_ITEMS,
  GALLERY_ITEMS,
  MOTION_CONFIG,
  type AtlasItem,
  type OrbitalAtlasVariant,
  type SphereTile,
} from "./config";
import {
  buildEmojiCluster,
  buildSphereTiles,
  createArmillaryCage,
  createEmojiTextures,
  loadCoverTextures,
  type ArmillaryCage,
} from "./scene";

import styles from "./styles.module.css";

export interface UseShatterSphereParams {
  containerRef: RefObject<HTMLDivElement | null>;
  variant: OrbitalAtlasVariant;
  images?: (string | AtlasItem)[];
  domeRadius: number;
  autoRotateSpeed: number;
  dragSensitivity: number;
  outlineOpacity: number;
  emojiScale: number;
  dpr?: number;
  onSelectIndex?: (index: number | null) => void;
  onActiveItemChange?: (item: AtlasItem | null) => void;
}

const BASE_REFERENCE_RADIUS = 520;
const SETTLE_EPSILON = 0.0002;
const DEFAULT_DT = 1 / 60;
const MAX_DT = 0.05;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function easeInOutQuart(u: number): number {
  const t = clamp(u, 0, 1);
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(Math.max(0, -2 * t + 2), 4) / 2;
}

function easeOutExpo(u: number): number {
  const t = clamp(u, 0, 1);
  return t >= 1 ? 1 : 1 - Math.pow(2, -9 * t);
}

function easeOutBack(u: number): number {
  const t = clamp(u, 0, 1);
  const c1 = 1.65;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function useShatterSphere({
  containerRef,
  variant,
  images,
  domeRadius,
  autoRotateSpeed,
  dragSensitivity,
  outlineOpacity,
  emojiScale,
  dpr,
  onSelectIndex,
  onActiveItemChange,
}: UseShatterSphereParams) {
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const wakeLoopRef = useRef<(() => void) | null>(null);

  const resolvedDpr =
    typeof window !== "undefined" ? Math.min(dpr ?? window.devicePixelRatio ?? 1, 2) : 1;
  const reducedMotion =
    typeof window !== "undefined"
      ? (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
      : false;

  const latestRef = useRef({
    variant,
    domeRadius,
    autoRotateSpeed,
    dragSensitivity,
    outlineOpacity,
    emojiScale,
    dpr: resolvedDpr,
    reducedMotion,
    onSelectIndex,
    onActiveItemChange,
  });
  latestRef.current = {
    variant,
    domeRadius,
    autoRotateSpeed,
    dragSensitivity,
    outlineOpacity,
    emojiScale,
    dpr: resolvedDpr,
    reducedMotion,
    onSelectIndex,
    onActiveItemChange,
  };

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setPixelRatio(resolvedDpr);
    }
    wakeLoopRef.current?.();
  }, [
    resolvedDpr,
    variant,
    domeRadius,
    autoRotateSpeed,
    dragSensitivity,
    outlineOpacity,
    emojiScale,
  ]);

  // Mount Three.js scene, lazy-loaded variant assets, cached bounds, and dormant rAF loop
  useEffect(() => {
    const container = containerRef.current;
    if (typeof window === "undefined" || !container) return;

    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    container.appendChild(canvas);

    // Cached layout metrics updated strictly on mount & ResizeObserver (zero reflows in pointermove)
    let cachedRect = container.getBoundingClientRect();
    const readSize = () => ({
      width: Math.max(container.clientWidth, 1),
      height: Math.max(container.clientHeight, 1),
    });

    const initialSize = readSize();
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      MOTION_CONFIG.FOV_DEGREES,
      initialSize.width / initialSize.height,
      1,
      8000,
    );
    camera.rotation.order = "YXZ";

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      precision: "highp",
    });
    renderer.setSize(initialSize.width, initialSize.height, false);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    renderer.setPixelRatio(latestRef.current.dpr);
    rendererRef.current = renderer;

    const sphereGroup = new THREE.Group();
    scene.add(sphereGroup);

    const resolvedItems: AtlasItem[] =
      images && images.length > 0
        ? images.map((entry, idx) =>
            typeof entry === "string"
              ? { src: entry, title: GALLERY_ITEMS[idx % GALLERY_ITEMS.length].title }
              : entry,
          )
        : GALLERY_ITEMS;

    // Lazy texture pools: only load the active variant's textures until user switches
    let photoTextures: THREE.Texture[] | null = null;
    let emojiTextures: THREE.Texture[] | null = null;

    const getPhotoTextures = () => {
      if (!photoTextures) {
        photoTextures = loadCoverTextures(resolvedItems.map((item) => item.src));
      }
      return photoTextures;
    };

    const getEmojiTextures = () => {
      if (!emojiTextures) {
        emojiTextures = createEmojiTextures(EMOJI_ITEMS);
      }
      return emojiTextures;
    };

    let activeVariant: OrbitalAtlasVariant = latestRef.current.variant;
    let builtTiles =
      activeVariant === "emoji"
        ? buildEmojiCluster(sphereGroup, getEmojiTextures(), EMOJI_ITEMS, BASE_REFERENCE_RADIUS)
        : buildSphereTiles(sphereGroup, getPhotoTextures(), resolvedItems, BASE_REFERENCE_RADIUS);
    let tiles: SphereTile[] = builtTiles.tiles;
    let tileMeshes: THREE.Object3D[] = tiles.map((t) => t.mesh);
    let armillary: ArmillaryCage | null =
      activeVariant === "atlas" ? createArmillaryCage(sphereGroup, BASE_REFERENCE_RADIUS) : null;

    // Anchor camera to reference radius so Globe Size slider scales smoothly at 120fps
    let baseCameraZ = BASE_REFERENCE_RADIUS * MOTION_CONFIG.CAMERA_DISTANCE_RATIO;
    let baseCameraX = BASE_REFERENCE_RADIUS * MOTION_CONFIG.DESKTOP_OFFSET_X_RATIO;
    let baseCameraY = 0;

    const syncCamera = (width: number, height: number) => {
      const aspect = width / height;
      const isWideStage = width >= 960 && aspect >= 1.18;
      const isCompactSplit = !isWideStage && aspect >= 0.72;

      if (isWideStage) {
        baseCameraZ = BASE_REFERENCE_RADIUS * MOTION_CONFIG.CAMERA_DISTANCE_RATIO;
        baseCameraX = BASE_REFERENCE_RADIUS * MOTION_CONFIG.DESKTOP_OFFSET_X_RATIO;
        baseCameraY = 0;
      } else if (isCompactSplit) {
        // Split-pane / square stage: pull camera back & down-left so globe sits cleanly upper-right
        baseCameraZ = BASE_REFERENCE_RADIUS * 3.72;
        baseCameraX = BASE_REFERENCE_RADIUS * -0.18;
        baseCameraY = BASE_REFERENCE_RADIUS * -0.22;
      } else {
        // Tall / narrow mobile stage: globe centered cleanly in upper half above bottom rail
        baseCameraZ = BASE_REFERENCE_RADIUS * MOTION_CONFIG.MOBILE_CAMERA_DISTANCE_RATIO;
        baseCameraX = 0;
        baseCameraY = BASE_REFERENCE_RADIUS * -0.32;
      }

      camera.aspect = aspect;
      camera.position.set(baseCameraX, baseCameraY, baseCameraZ);
      camera.rotation.set(0, 0, 0);
      camera.updateProjectionMatrix();
    };
    syncCamera(initialSize.width, initialSize.height);

    const disposeStructure = () => {
      for (const tile of tiles) {
        sphereGroup.remove(tile.mesh);
        tile.material.dispose();
      }
      for (const geo of builtTiles.geometries) {
        geo.dispose();
      }
      if (armillary) {
        sphereGroup.remove(armillary.lines);
        armillary.geometry.dispose();
        armillary.material.dispose();
        armillary = null;
      }
      tiles = [];
      tileMeshes = [];
    };

    const rebuildVariant = (nextVariant: OrbitalAtlasVariant) => {
      disposeStructure();
      activeVariant = nextVariant;
      builtTiles =
        nextVariant === "emoji"
          ? buildEmojiCluster(sphereGroup, getEmojiTextures(), EMOJI_ITEMS, BASE_REFERENCE_RADIUS)
          : buildSphereTiles(sphereGroup, getPhotoTextures(), resolvedItems, BASE_REFERENCE_RADIUS);
      tiles = builtTiles.tiles;
      tileMeshes = tiles.map((t) => t.mesh);
      armillary =
        nextVariant === "atlas" ? createArmillaryCage(sphereGroup, BASE_REFERENCE_RADIUS) : null;
      introSettled = false;
    };

    // Quaternion orbit state (tilted diagonal spin + gimbal-lock-free trackball drag)
    const diagonalSpinAxis = new THREE.Vector3(-0.36, 0.91, 0.18).normalize();
    const worldAxisY = new THREE.Vector3(0, 1, 0);
    const worldAxisX = new THREE.Vector3(1, 0, 0);
    const frontAxisZ = new THREE.Vector3(0, 0, 1);
    const currentQuat = new THREE.Quaternion();
    const targetQuat = new THREE.Quaternion();
    const deltaQuat = new THREE.Quaternion();

    // Selection, hover, and intro state
    let selectedTileIndex: number | null = null;
    let revealedTileIndex: number | null = null;
    let hoveredTileIndex: number | null = null;
    let hoverRaycastPending = false;
    let dimProgress = 0;
    let isGlidingToSelection = false;
    let selectGlideProgress = 1;
    let introElapsed = latestRef.current.reducedMotion
      ? MOTION_CONFIG.INTRO_DURATION_SECONDS + 1
      : 0;
    let introSettled = latestRef.current.reducedMotion;
    let currentFov: number = MOTION_CONFIG.FOV_DEGREES;
    let lastAppliedEmojiScale = -1;

    const selectStartQuat = new THREE.Quaternion();
    const selectEndQuat = new THREE.Quaternion();

    // Pre-allocated scratch math objects (zero per-frame GC)
    const tileWorldDir = new THREE.Vector3();
    const tileUpWorld = new THREE.Vector3();
    const spiralPos = new THREE.Vector3();
    const alignQuat = new THREE.Quaternion();
    const rollQuat = new THREE.Quaternion();
    const pointerNDC = new THREE.Vector2();
    const hoverPointerNDC = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();

    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let pointerDownTime = 0;

    let rafId = 0;
    let lastTime = 0;
    let isVisible = true;
    let isDisposed = false;

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const wakeLoop = () => {
      if (isDisposed || !isVisible || document.hidden) return;
      if (!rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    };
    wakeLoopRef.current = wakeLoop;

    const selectTile = (nextIndex: number | null) => {
      if (selectedTileIndex === nextIndex) return;
      selectedTileIndex = nextIndex;
      latestRef.current.onSelectIndex?.(nextIndex);

      if (nextIndex !== null && tiles[nextIndex]) {
        const tile = tiles[nextIndex];
        selectStartQuat.copy(currentQuat);
        tileWorldDir.copy(tile.localDirection).applyQuaternion(currentQuat).normalize();
        alignQuat.setFromUnitVectors(tileWorldDir, frontAxisZ);
        selectEndQuat.copy(currentQuat).premultiply(alignQuat).normalize();

        if (activeVariant === "atlas") {
          tileUpWorld.copy(tile.localUp).applyQuaternion(selectEndQuat);
          const rollAngle = Math.atan2(tileUpWorld.x, tileUpWorld.y);
          if (Number.isFinite(rollAngle)) {
            rollQuat.setFromAxisAngle(frontAxisZ, rollAngle);
            selectEndQuat.premultiply(rollQuat).normalize();
          }
        }

        targetQuat.copy(selectEndQuat);
        if (latestRef.current.reducedMotion) {
          currentQuat.copy(selectEndQuat);
          isGlidingToSelection = false;
          selectGlideProgress = 1;
          revealedTileIndex = nextIndex;
          latestRef.current.onActiveItemChange?.({ src: tile.imageSrc, title: tile.title });
        } else {
          selectGlideProgress = 0;
          isGlidingToSelection = true;
        }
      } else {
        isGlidingToSelection = false;
        targetQuat.copy(currentQuat);
        if (revealedTileIndex !== null) {
          revealedTileIndex = null;
          latestRef.current.onActiveItemChange?.(null);
        }
      }
      wakeLoop();
    };

    const resetDrag = () => {
      isDragging = false;
      hoveredTileIndex = null;
      hoverRaycastPending = false;
    };

    const handlePointerLeave = () => {
      hoverRaycastPending = false;
      if (hoveredTileIndex !== null) {
        hoveredTileIndex = null;
        wakeLoop();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      cachedRect = container.getBoundingClientRect();
      canvas.setPointerCapture?.(event.pointerId);
      isDragging = true;
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
      pointerDownX = event.clientX;
      pointerDownY = event.clientY;
      pointerDownTime = performance.now();
      wakeLoop();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isDragging) {
        // Defer Emoji Earth hover raycast to rAF using cached bounds (zero layout thrash)
        if (activeVariant === "emoji" && cachedRect.width > 0 && cachedRect.height > 0) {
          const nx = ((event.clientX - cachedRect.left) / cachedRect.width) * 2 - 1;
          const ny = -(((event.clientY - cachedRect.top) / cachedRect.height) * 2 - 1);
          if (Math.abs(nx) <= 1 && Math.abs(ny) <= 1) {
            hoverPointerNDC.set(nx, ny);
            hoverRaycastPending = true;
            wakeLoop();
          }
        }
        return;
      }

      const dx = clamp(
        event.clientX - lastPointerX,
        -MOTION_CONFIG.MAX_DELTA_PIXELS,
        MOTION_CONFIG.MAX_DELTA_PIXELS,
      );
      const dy = clamp(
        event.clientY - lastPointerY,
        -MOTION_CONFIG.MAX_DELTA_PIXELS,
        MOTION_CONFIG.MAX_DELTA_PIXELS,
      );
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;

      if (
        selectedTileIndex !== null &&
        Math.hypot(event.clientX - pointerDownX, event.clientY - pointerDownY) >
          MOTION_CONFIG.CLICK_MAX_DISTANCE_PX
      ) {
        selectTile(null);
      }

      const scale = MOTION_CONFIG.DRAG_PIXEL_TO_RADIAN * latestRef.current.dragSensitivity;
      if (dx !== 0) {
        deltaQuat.setFromAxisAngle(worldAxisY, dx * scale);
        targetQuat.premultiply(deltaQuat);
      }
      if (dy !== 0) {
        deltaQuat.setFromAxisAngle(worldAxisX, dy * scale);
        targetQuat.premultiply(deltaQuat);
      }
      targetQuat.normalize();
      wakeLoop();
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (event.button !== 0 || !isDragging) return;
      isDragging = false;
      if (canvas.hasPointerCapture?.(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }

      const dist = Math.hypot(event.clientX - pointerDownX, event.clientY - pointerDownY);
      const elapsed = performance.now() - pointerDownTime;
      if (
        activeVariant === "emoji" ||
        dist >= MOTION_CONFIG.CLICK_MAX_DISTANCE_PX ||
        elapsed >= MOTION_CONFIG.CLICK_MAX_DURATION_MS
      ) {
        return;
      }

      if (cachedRect.width <= 0 || cachedRect.height <= 0) return;
      pointerNDC.set(
        ((event.clientX - cachedRect.left) / cachedRect.width) * 2 - 1,
        -(((event.clientY - cachedRect.top) / cachedRect.height) * 2 - 1),
      );
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(tileMeshes, false);

      if (hits.length > 0) {
        const hitIndex = hits[0].object.userData.tileIndex as number;
        selectTile(selectedTileIndex === hitIndex ? null : hitIndex);
      } else if (selectedTileIndex !== null) {
        selectTile(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (activeVariant === "emoji") return;
      if (event.key === "Escape" && selectedTileIndex !== null) {
        selectTile(null);
      } else if (event.key === "ArrowRight" && selectedTileIndex !== null) {
        selectTile((selectedTileIndex + 1) % tiles.length);
      } else if (event.key === "ArrowLeft" && selectedTileIndex !== null) {
        selectTile((selectedTileIndex - 1 + tiles.length) % tiles.length);
      }
    };

    let resizeCommitTimer: number | null = null;
    const handleContainerResize = () => {
      if (isDisposed) return;
      const next = readSize();
      cachedRect = container.getBoundingClientRect();
      syncCamera(next.width, next.height);
      // Re-render immediately so aspect stays 1:1 even when rAF loop is dormant or mid-transition
      renderer.render(scene, camera);

      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      resizeCommitTimer = window.setTimeout(() => {
        resizeCommitTimer = null;
        if (isDisposed) return;
        const settled = readSize();
        cachedRect = container.getBoundingClientRect();
        syncCamera(settled.width, settled.height);
        renderer.setSize(settled.width, settled.height, false);
        renderer.render(scene, camera);
      }, MOTION_CONFIG.RESIZE_DEBOUNCE_MS);
    };

    const resizeObserver = new ResizeObserver(handleContainerResize);
    resizeObserver.observe(container);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        resetDrag();
        stopLoop();
      } else {
        resetDrag();
        lastTime = 0;
        wakeLoop();
      }
    };

    const handleWindowFocus = () => {
      resetDrag();
      lastTime = 0;
      wakeLoop();
    };

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        const nextVisible = entry ? entry.isIntersecting : true;
        if (nextVisible !== isVisible) {
          isVisible = nextVisible;
          if (isVisible) wakeLoop();
          else stopLoop();
        }
      },
      { threshold: 0.01 },
    );
    visibilityObserver.observe(container);

    const tick = (now: number) => {
      if (isDisposed || !isVisible || document.hidden) {
        rafId = 0;
        return;
      }

      const rawDt = lastTime === 0 ? DEFAULT_DT : (now - lastTime) / 1000;
      lastTime = now;
      const dt = clamp(rawDt, 0.001, MAX_DT);

      const {
        variant: desiredVariant,
        domeRadius: desiredRadius,
        autoRotateSpeed: idleSpeed,
        outlineOpacity: desiredOutline,
        emojiScale: desiredEmojiScale,
        reducedMotion: isReduced,
      } = latestRef.current;

      if (desiredVariant !== activeVariant) {
        selectTile(null);
        hoveredTileIndex = null;
        hoverRaycastPending = false;
        lastAppliedEmojiScale = -1;
        introElapsed = isReduced ? MOTION_CONFIG.INTRO_DURATION_SECONDS + 1 : 0;
        rebuildVariant(desiredVariant);
      }

      sphereGroup.scale.setScalar(desiredRadius / BASE_REFERENCE_RADIUS);

      // 1. Advance 3-beat Orbital Calibration entrance
      const introActive = !isReduced && introElapsed < MOTION_CONFIG.INTRO_DURATION_SECONDS;
      if (introActive) {
        introElapsed += dt;
      }
      const introCamEase = isReduced ? 1 : easeOutExpo(clamp(introElapsed / 1.35, 0, 1));
      const desiredCamZ =
        baseCameraZ * (1 + (MOTION_CONFIG.INTRO_CAMERA_PULLBACK_MULT - 1) * (1 - introCamEase));
      camera.position.set(baseCameraX, baseCameraY, desiredCamZ);

      const desiredFov =
        MOTION_CONFIG.FOV_DEGREES +
        (MOTION_CONFIG.INTRO_START_FOV_DEGREES - MOTION_CONFIG.FOV_DEGREES) * (1 - introCamEase);
      if (Math.abs(desiredFov - currentFov) > 0.01) {
        currentFov = desiredFov;
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
      }

      // 2. Rotation (tilted diagonal idle spin, drag trackball, or timed easeInOutQuart select glide)
      const shouldIdle = !isDragging && selectedTileIndex === null && !isReduced && idleSpeed > 0;
      const introSpinBoost =
        !isDragging && selectedTileIndex === null && introActive
          ? Math.exp(-introElapsed * 2.4) * MOTION_CONFIG.INTRO_INITIAL_SPIN_BOOST
          : 0;
      if (shouldIdle || introSpinBoost > 0.002) {
        deltaQuat.setFromAxisAngle(diagonalSpinAxis, (idleSpeed + introSpinBoost) * dt);
        targetQuat.premultiply(deltaQuat).normalize();
      }

      if (isGlidingToSelection && !isDragging) {
        selectGlideProgress = Math.min(
          1,
          selectGlideProgress + dt / MOTION_CONFIG.SELECT_GLIDE_DURATION_SECONDS,
        );
        currentQuat.slerpQuaternions(
          selectStartQuat,
          selectEndQuat,
          easeInOutQuart(selectGlideProgress),
        );

        // Reveal left monograph preview & title in lockstep with globe arrival
        if (
          selectGlideProgress >= 0.62 &&
          selectedTileIndex !== null &&
          revealedTileIndex !== selectedTileIndex &&
          tiles[selectedTileIndex]
        ) {
          revealedTileIndex = selectedTileIndex;
          const arrivedTile = tiles[selectedTileIndex];
          latestRef.current.onActiveItemChange?.({
            src: arrivedTile.imageSrc,
            title: arrivedTile.title,
          });
        }

        if (selectGlideProgress >= 1) {
          isGlidingToSelection = false;
          targetQuat.copy(selectEndQuat);
        }
      } else {
        const orbitTau = isDragging
          ? MOTION_CONFIG.DRAG_RESPONSE_TAU
          : MOTION_CONFIG.COAST_DAMPING_TAU;
        const orbitAlpha = isReduced ? 1 : 1 - Math.exp(-dt / orbitTau);
        currentQuat.slerp(targetQuat, orbitAlpha);
      }
      sphereGroup.quaternion.copy(currentQuat);

      // Process deferred Emoji Earth hover raycast at most once per animation frame
      if (hoverRaycastPending && activeVariant === "emoji") {
        hoverRaycastPending = false;
        raycaster.setFromCamera(hoverPointerNDC, camera);
        const hit = raycaster.intersectObjects(tileMeshes, false)[0];
        hoveredTileIndex = hit ? (hit.object.userData.tileIndex as number) : null;
      }

      // 3. Armillary reveal sweep & per-tile transforms/depth fade
      const targetDim = selectedTileIndex !== null ? 1 : 0;
      const dimAlpha = isReduced ? 1 : 1 - Math.exp(-dt / MOTION_CONFIG.SELECT_DIM_TAU);
      dimProgress += (targetDim - dimProgress) * dimAlpha;
      if (armillary) {
        armillary.uniforms.uDim.value = (1 - dimProgress * 0.35) * (desiredOutline / 0.55);
        armillary.uniforms.uReveal.value = isReduced
          ? 1
          : 1 - Math.pow(Math.max(0, 1 - clamp(introElapsed / 0.9, 0, 1)), 3);
      }

      const hoverAlpha = isReduced ? 1 : 1 - Math.exp(-dt / 0.1);
      const emojiScaleChanged = Math.abs(desiredEmojiScale - lastAppliedEmojiScale) > 0.001;
      const needsFinalIntroSnap = !introActive && !introSettled;
      let anyTileAnimating = introActive || Math.abs(targetDim - dimProgress) > SETTLE_EPSILON;

      for (let i = 0; i < tiles.length; i++) {
        const tile = tiles[i];
        tileWorldDir.copy(tile.localDirection).applyQuaternion(currentQuat);

        const frontMix = clamp((tileWorldDir.z + 0.12) / 0.36, 0, 1);
        const depthOpacity = 0.1 + frontMix * frontMix * (3 - 2 * frontMix) * 0.9;

        const isSelected = selectedTileIndex === i;
        const selectionMult =
          selectedTileIndex === null || isSelected ? 1 : MOTION_CONFIG.SELECT_DIMMED_TILE_OPACITY;

        let introOpacity = 1;
        if (activeVariant === "atlas") {
          if (introActive) {
            const tileStart = 0.16 + tile.introOrder * 0.62;
            const p = clamp((introElapsed - tileStart) / 0.82, 0, 1);
            const eased = easeOutExpo(p);
            const radialMult = 1 + MOTION_CONFIG.INTRO_SPIRAL_RADIUS_OFFSET * (1 - eased);
            const twist = MOTION_CONFIG.INTRO_SPIRAL_TWIST_RAD * (1 - eased);
            const cosT = Math.cos(twist);
            const sinT = Math.sin(twist);
            const lx = tile.localDirection.x * BASE_REFERENCE_RADIUS * radialMult;
            const ly = tile.localDirection.y * BASE_REFERENCE_RADIUS * radialMult;
            const lz = tile.localDirection.z * BASE_REFERENCE_RADIUS * radialMult;
            spiralPos.set(lx * cosT + lz * sinT, ly, -lx * sinT + lz * cosT);
            tile.mesh.position.copy(spiralPos);
            tile.mesh.rotation.y = tile.baseYaw + twist;
            const scaleVal = 0.78 + 0.22 * eased;
            tile.mesh.scale.set(scaleVal, scaleVal, scaleVal);
            introOpacity = smoothstep(0, 0.28, p);
          } else if (needsFinalIntroSnap) {
            tile.mesh.position.copy(tile.localDirection).multiplyScalar(BASE_REFERENCE_RADIUS);
            tile.mesh.rotation.y = tile.baseYaw;
            tile.mesh.scale.set(1, 1, 1);
          }
        } else {
          const targetPop = hoveredTileIndex === i ? 0.22 : 0;
          const prevPop = tile.hoverPop;
          tile.hoverPop += (targetPop - tile.hoverPop) * hoverAlpha;
          const popChanged = Math.abs(tile.hoverPop - prevPop) > 0.0005;
          if (Math.abs(targetPop - tile.hoverPop) > 0.002) {
            anyTileAnimating = true;
          }

          if (introActive) {
            const tileStart = 0.12 + tile.introOrder * 0.98;
            const p = clamp((introElapsed - tileStart) / 0.52, 0, 1);
            const popScale = p <= 0 ? 0.0001 : Math.max(0.0001, easeOutBack(p));
            const radialMult = 0.96 + 0.14 * (1 - easeOutExpo(p));
            tile.mesh.position
              .copy(tile.localDirection)
              .multiplyScalar(BASE_REFERENCE_RADIUS * radialMult);
            const s = tile.baseScale * desiredEmojiScale * (1 + tile.hoverPop) * popScale;
            tile.mesh.scale.set(s, s, 1);
            introOpacity = smoothstep(0, 0.22, p);
          } else if (needsFinalIntroSnap || emojiScaleChanged || popChanged) {
            if (needsFinalIntroSnap) {
              tile.mesh.position
                .copy(tile.localDirection)
                .multiplyScalar(BASE_REFERENCE_RADIUS * 0.96);
            }
            const s = tile.baseScale * desiredEmojiScale * (1 + tile.hoverPop);
            tile.mesh.scale.set(s, s, 1);
          }
        }

        const targetOpacity = (isSelected ? 1 : depthOpacity * selectionMult) * introOpacity;
        const nextOpacity = introActive
          ? targetOpacity
          : tile.material.opacity +
            (targetOpacity - tile.material.opacity) * Math.max(dimAlpha, 0.18);
        if (Math.abs(targetOpacity - nextOpacity) > 0.004) {
          anyTileAnimating = true;
        }
        tile.material.opacity = nextOpacity;
        if (activeVariant === "atlas") {
          tile.material.depthWrite = nextOpacity > 0.88;
        }
        tile.mesh.renderOrder = isSelected ? 2 : tileWorldDir.z > 0 ? 1 : 0;
      }

      if (needsFinalIntroSnap) {
        introSettled = true;
      }
      if (activeVariant === "emoji") {
        lastAppliedEmojiScale = desiredEmojiScale;
      }

      renderer.render(scene, camera);

      const settled =
        !isGlidingToSelection && Math.abs(currentQuat.dot(targetQuat)) > 1 - SETTLE_EPSILON * 0.05;
      if (!shouldIdle && !isDragging && !anyTileAnimating && settled) {
        rafId = 0;
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointercancel", resetDrag);
    canvas.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("blur", resetDrag);
    window.addEventListener("focus", handleWindowFocus);
    window.addEventListener("resize", handleContainerResize, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);

    wakeLoop();

    return () => {
      isDisposed = true;
      wakeLoopRef.current = null;
      stopLoop();
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);

      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointercancel", resetDrag);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("blur", resetDrag);
      window.removeEventListener("focus", handleWindowFocus);
      window.removeEventListener("resize", handleContainerResize);
      document.removeEventListener("visibilitychange", handleVisibilityChange);

      rendererRef.current = null;
      disposeStructure();
      if (photoTextures) {
        for (const texture of photoTextures) texture.dispose();
      }
      if (emojiTextures) {
        for (const texture of emojiTextures) texture.dispose();
      }

      const gl = renderer.getContext();
      renderer.dispose();
      if (container.contains(canvas)) {
        container.removeChild(canvas);
      }
      if (!canvas.isConnected) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }, [containerRef, images]);
}
