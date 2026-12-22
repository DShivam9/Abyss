import * as THREE from "three";

import {
  CARD_SIZE,
  CELL_SIZE,
  COLS,
  FRAME_SIZE,
  ROWS,
  SEED_ORDER,
  SPRING_D,
  SPRING_K,
  TOTAL_H,
  TOTAL_W,
  type AssetMetadata,
  type CardObject,
  type MediaDef,
  type MediaPoolItem,
} from "./config";
import { bgFrag, bgVert, cardFrag, cardVert, labelFrag, labelVert } from "./shaders";

export interface CycloramaMatrixSceneOptions {
  canvas: HTMLCanvasElement;
  container: HTMLDivElement;
  fogVeil: HTMLDivElement | null;
  media: MediaDef[];
  metadata: AssetMetadata[];
  radiusX: number;
  radiusY: number;
  baseCamZ: number;
  zoomCamZ: number;
  friction: number;
  onCardClick?: (index: number, meta: AssetMetadata) => void;
  tier?: "low" | "medium" | "high";
  dpr?: number;
  reducedMotion?: boolean;
}

export interface CycloramaMatrixSceneHandle {
  updateProps: (props: {
    radiusX?: number;
    radiusY?: number;
    baseCamZ?: number;
    zoomCamZ?: number;
    friction?: number;
    onCardClick?: (index: number, meta: AssetMetadata) => void;
    reducedMotion?: boolean;
  }) => void;
  updateDpr: (dpr: number) => void;
  cards: CardObject[];
  dispose: () => void;
}

export function createCycloramaMatrixScene(
  options: CycloramaMatrixSceneOptions,
): CycloramaMatrixSceneHandle {
  const { canvas, container, fogVeil, media, metadata } = options;

  let radiusX = options.radiusX;
  let radiusY = options.radiusY;
  let baseCamZ = options.baseCamZ;
  let zoomCamZ = options.zoomCamZ;
  let friction = options.friction;
  let onCardClick = options.onCardClick;
  let reducedMotion = options.reducedMotion ?? false;

  let animId = 0;
  let isDestroyed = false;

  const getSize = () => ({
    width: Math.max(container.clientWidth, 1),
    height: Math.max(container.clientHeight, 1),
  });

  const initialSize = getSize();
  let cachedW = initialSize.width;
  let cachedH = initialSize.height;

  const isLow = options.tier === "low";
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isLow,
    powerPreference: "high-performance",
    precision: isLow ? "mediump" : "highp",
  });
  renderer.setPixelRatio(options.dpr ?? window.devicePixelRatio ?? 1);
  renderer.setSize(cachedW, cachedH, false);
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  renderer.setClearColor(0x030305, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(54, cachedW / cachedH, 0.1, 100);
  camera.position.set(0, 0, baseCamZ);
  camera.lookAt(0, 0, 0);

  const textureLoader = new THREE.TextureLoader();
  const MAX_ACTIVE_VIDEOS = 5;

  // Keep video elements attached to DOM so Chromium does not throttle requestVideoFrameCallback
  const videoHost = document.createElement("div");
  videoHost.setAttribute("aria-hidden", "true");
  videoHost.style.cssText =
    "position:fixed;bottom:0;right:0;width:1px;height:1px;opacity:0.001;pointer-events:none;overflow:hidden;z-index:-1;";
  container.appendChild(videoHost);

  const mediaPool: MediaPoolItem[] = media.map((item) => {
    const cardW = item.aspect >= 1.0 ? CARD_SIZE : CARD_SIZE * item.aspect;
    const cardH = item.aspect >= 1.0 ? CARD_SIZE / item.aspect : CARD_SIZE;
    const segs = isLow ? 8 : 12;
    const geom = new THREE.PlaneGeometry(cardW, cardH, segs, segs);
    const path = `/components/cyclorama-matrix/${item.file}`;

    let texture: THREE.Texture;
    let vid: HTMLVideoElement | null = null;

    if (item.type === "video") {
      vid = document.createElement("video");
      vid.src = path;
      vid.crossOrigin = "anonymous";
      vid.loop = true;
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = "auto";
      vid.setAttribute("playsinline", "");
      vid.setAttribute("webkit-playsinline", "");
      vid.setAttribute("muted", "");
      videoHost.appendChild(vid);

      const videoTex = new THREE.VideoTexture(vid);
      videoTex.minFilter = THREE.LinearFilter;
      videoTex.magFilter = THREE.LinearFilter;
      videoTex.generateMipmaps = false;

      // Paint first decoded frame even when tile starts paused outside center cap
      vid.addEventListener(
        "loadeddata",
        () => {
          videoTex.needsUpdate = true;
        },
        { once: true },
      );

      texture = videoTex;
    } else {
      texture = textureLoader.load(path);
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
    }
    return { geom, texture, vid, aspect: item.aspect, path, type: item.type };
  });

  const activeVideoSet = new Set<number>();
  const videoIndices: number[] = [];
  for (let i = 0; i < mediaPool.length; i++) {
    if (mediaPool[i].vid) videoIndices.push(i);
  }
  const minDistSqByMedia = new Float32Array(mediaPool.length);

  const resumeVideos = () => {
    if (reducedMotion) return;
    activeVideoSet.forEach((idx) => {
      const vid = mediaPool[idx]?.vid;
      if (vid && vid.paused) vid.play().catch(() => {});
    });
  };
  const pauseVideos = () => {
    mediaPool.forEach((m) => m.vid && !m.vid.paused && m.vid.pause());
  };
  container.addEventListener("pointerdown", resumeVideos, { once: true, passive: true });
  container.addEventListener("touchstart", resumeVideos, { once: true, passive: true });

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const labelTextures = metadata.map((meta) => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d");
    if (!ctx) return new THREE.CanvasTexture(c);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, 512, 512);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    const titleY = 38;
    ctx.font = '600 19px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
    ctx.fillText(meta.title, 34, titleY);

    const pillText = meta.pill;
    ctx.font = '700 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const pW = ctx.measureText(pillText).width + 16;
    const pH = 22;
    const pX = 512 - 34 - pW;
    const pY = 474 - pH / 2;

    ctx.beginPath();
    ctx.roundRect(pX, pY, pW, pH, 11);
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.fill();
    ctx.lineWidth = 1.0;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
    ctx.textAlign = "center";
    ctx.fillText(pillText, pX + pW / 2, 474);

    const tex = new THREE.CanvasTexture(c);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = maxAniso;
    tex.needsUpdate = true;
    return tex;
  });

  const bgSegs = isLow ? 8 : 12;
  const bgGeom = new THREE.PlaneGeometry(FRAME_SIZE, FRAME_SIZE, bgSegs, bgSegs);
  const bgGroup = new THREE.Group();
  const cardGroup = new THREE.Group();
  const labelGroup = new THREE.Group();
  scene.add(bgGroup, cardGroup, labelGroup);

  const cards: CardObject[] = [];
  let cardLagX = 0;
  let cardLagY = 0;

  const camZUniform = { value: baseCamZ };
  const introUniform = { value: 0.0 };

  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const rowTier = ((r % 3) + 3) % 3;
      const colShift = (c + Math.floor(r / 3) * 3) % 8;
      const mediaIndex = SEED_ORDER[rowTier * 8 + colShift];
      const mediaItem = mediaPool[mediaIndex];

      const bgMat = new THREE.ShaderMaterial({
        vertexShader: bgVert,
        fragmentShader: bgFrag,
        uniforms: {
          uTexture: { value: mediaItem.texture },
          uCellCenter: { value: new THREE.Vector2() },
          uRadiusX: { value: radiusX },
          uRadiusY: { value: radiusY },
          uHover: { value: 0.0 },
          uAspect: { value: mediaItem.aspect },
          uCamZ: camZUniform,
          uIntro: introUniform,
        },
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
      });
      const bgMesh = new THREE.Mesh(bgGeom, bgMat);
      bgMesh.renderOrder = 1;
      bgGroup.add(bgMesh);

      const mat = new THREE.ShaderMaterial({
        vertexShader: cardVert,
        fragmentShader: cardFrag,
        uniforms: {
          uTexture: { value: mediaItem.texture },
          uCellCenter: { value: new THREE.Vector2() },
          uRadiusX: { value: radiusX },
          uRadiusY: { value: radiusY },
          uHover: { value: 0.0 },
          uCamZ: camZUniform,
          uIntro: introUniform,
        },
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
      });
      const mesh = new THREE.Mesh(mediaItem.geom, mat);
      mesh.renderOrder = 2;
      cardGroup.add(mesh);

      const labelMat = new THREE.ShaderMaterial({
        vertexShader: labelVert,
        fragmentShader: labelFrag,
        uniforms: {
          uTexture: { value: labelTextures[mediaIndex] },
          uCellCenter: { value: new THREE.Vector2() },
          uRadiusX: { value: radiusX },
          uRadiusY: { value: radiusY },
          uHover: { value: 0.0 },
          uCamZ: camZUniform,
          uIntro: introUniform,
        },
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
      });
      const labelMesh = new THREE.Mesh(bgGeom, labelMat);
      labelMesh.renderOrder = 4;
      labelGroup.add(labelMesh);

      cards.push({
        mat,
        bgMat,
        labelMat,
        mesh,
        bgMesh,
        labelMesh,
        mediaIndex,
        baseX: (c - COLS / 2) * CELL_SIZE,
        baseY: (r - ROWS / 2) * CELL_SIZE,
        currentHover: 0.0,
      });
    }
  }

  // Frame-Rate Independent Drag & Wheel Physics
  let targetPanX = 0;
  let targetPanY = 0;
  let panX = 0;
  let panY = 0.9;
  let velX = 0;
  let velY = 0;
  let isDragging = false;
  let pointerDownX = 0;
  let pointerDownY = 0;
  let lastClientX = 0;
  let lastClientY = 0;

  const onPointerDown = (e: PointerEvent) => {
    if (introActive) finishIntro();
    isDragging = true;
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    lastClientX = e.clientX;
    lastClientY = e.clientY;
    container.style.cursor = "grabbing";
  };

  let mouseX = -9999;
  let mouseY = -9999;
  let hasMouse = false;

  const onPointerMove = (e: PointerEvent) => {
    const rect = container.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
    hasMouse = mouseX >= 0 && mouseX <= rect.width && mouseY >= 0 && mouseY <= rect.height;

    if (introActive) return;

    if (isDragging) {
      const moveX = e.clientX - lastClientX;
      const moveY = e.clientY - lastClientY;
      lastClientX = e.clientX;
      lastClientY = e.clientY;

      targetPanX += moveX * 0.0078;
      targetPanY -= moveY * 0.0078;
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (isDragging) {
      isDragging = false;
      container.style.cursor = introActive ? "default" : "grab";

      // Detect click if minimal drag movement
      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (dist < 6 && hoveredCard && onCardClick) {
        onCardClick(hoveredCard.mediaIndex, metadata[hoveredCard.mediaIndex]);
      }
    }
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    if (introActive) finishIntro();
    let dx = e.deltaX;
    let dy = e.deltaY;
    if (e.deltaMode === 1) {
      dx *= 18;
      dy *= 18;
    } else if (e.deltaMode === 2) {
      dx *= 80;
      dy *= 80;
    }

    const wheelSens = 0.0032;
    targetPanX -= dx * wheelSens;
    targetPanY += dy * wheelSens;

    velX = velX * 0.5 - dx * wheelSens * 33.0;
    velY = velY * 0.5 + dy * wheelSens * 33.0;
  };

  container.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  container.addEventListener("wheel", onWheel, { passive: false });

  let resizeCommitTimer: number | null = null;
  const resizeObserver = new ResizeObserver(() => {
    const next = getSize();
    cachedW = next.width;
    cachedH = next.height;
    camera.aspect = cachedW / cachedH;
    camera.updateProjectionMatrix();
    if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
    resizeCommitTimer = window.setTimeout(() => {
      resizeCommitTimer = null;
      if (isDestroyed) return;
      renderer.setSize(cachedW, cachedH, false);
      renderer.render(scene, camera);
    }, 120);
  });
  resizeObserver.observe(container);

  let currentCamZ = reducedMotion ? baseCamZ : baseCamZ + 3.8;
  let camZVel = 0;
  let hoveredCard: CardObject | null = null;

  function projectPoint(x: number, y: number): [number, number, number] {
    const rx = radiusX;
    const ry = radiusY;
    const theta = x / rx;
    const phi = y / ry;
    return [
      Math.sin(theta) * rx,
      Math.sin(phi) * ry,
      rx * (1.0 - Math.cos(theta)) + ry * (1.0 - Math.cos(phi)) + (theta * theta + phi * phi) * 1.1,
    ];
  }

  const projVec = new THREE.Vector3();
  let lastFrame = performance.now();
  let introElapsed = 0.0;
  let introWarmupFrames = 0;
  const INTRO_DELAY = 0.14;
  const INTRO_DURATION = 2.4;
  let introActive = !reducedMotion;

  const finishIntro = () => {
    introActive = false;
    introUniform.value = 1.0;
    currentCamZ = baseCamZ;
    camera.position.z = baseCamZ;
    camZUniform.value = baseCamZ;
    panY = 0.0;
    targetPanY = 0.0;
    container.style.cursor = "grab";
    if (fogVeil) {
      fogVeil.style.opacity = "0";
      fogVeil.style.display = "none";
    }
  };

  if (reducedMotion) {
    finishIntro();
  }

  let isVisible = true;
  const stopLoop = () => {
    if (animId) {
      cancelAnimationFrame(animId);
      animId = 0;
    }
  };

  const startLoop = () => {
    if (isDestroyed || !isVisible || document.hidden) return;
    lastFrame = performance.now();
    if (!animId) {
      animId = requestAnimationFrame(animate);
    }
  };

  const handleVisibilityChange = () => {
    if (document.hidden) {
      isDragging = false;
      stopLoop();
      pauseVideos();
    } else {
      isDragging = false;
      velX = 0;
      velY = 0;
      camZVel = 0;
      resumeVideos();
      startLoop();
    }
  };
  document.addEventListener("visibilitychange", handleVisibilityChange);

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    stopLoop();
  };
  const handleContextRestored = () => {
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

  function animate() {
    if (isDestroyed || !isVisible || document.hidden) {
      animId = 0;
      return;
    }
    animId = requestAnimationFrame(animate);

    const now = performance.now();
    const dtSec = Math.min(0.033, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;

    if (introActive) {
      if (introWarmupFrames < 2) {
        introWarmupFrames += 1;
      } else {
        introElapsed += dtSec;
      }
      if (introElapsed > INTRO_DELAY) {
        const t = Math.min(1.0, (introElapsed - INTRO_DELAY) / INTRO_DURATION);
        const ease = 1.0 - Math.pow(1.0 - t, 4.0);

        introUniform.value = ease;

        currentCamZ = THREE.MathUtils.lerp(baseCamZ + 4.2, baseCamZ, ease);
        camera.position.z = currentCamZ;
        camZUniform.value = currentCamZ;

        panY = THREE.MathUtils.lerp(0.95, 0.0, ease);

        if (fogVeil) {
          const veilOpacity = Math.max(0, 1.0 - ease * 2.2);
          fogVeil.style.opacity = veilOpacity.toString();
        }

        if (t >= 1.0) {
          finishIntro();
        }
      } else {
        currentCamZ = baseCamZ + 4.2;
        camera.position.z = currentCamZ;
        camZUniform.value = currentCamZ;
        panY = 0.95;
        introUniform.value = 0.0;
        if (fogVeil) {
          fogVeil.style.opacity = "1";
        }
      }
    } else {
      const targetCamZ = isDragging ? zoomCamZ : baseCamZ;
      const springAcc = (targetCamZ - currentCamZ) * SPRING_K - camZVel * SPRING_D;
      camZVel += springAcc * dtSec;
      currentCamZ += camZVel * dtSec;
      camera.position.z = currentCamZ;
      camZUniform.value = currentCamZ;
    }

    if (isDragging) {
      const followRate = 1.0 - Math.exp(-22.0 * dtSec);
      const prevPanX = panX;
      const prevPanY = panY;
      panX += (targetPanX - panX) * followRate;
      panY += (targetPanY - panY) * followRate;

      const instVelX = (panX - prevPanX) / dtSec;
      const instVelY = (panY - prevPanY) / dtSec;
      const velBlend = 1.0 - Math.exp(-18.0 * dtSec);
      velX += (instVelX - velX) * velBlend;
      velY += (instVelY - velY) * velBlend;
    } else {
      if (!introActive) {
        targetPanX += velX * dtSec;
        targetPanY += velY * dtSec;
        const followRate = 1.0 - Math.exp(-24.0 * dtSec);
        panX += (targetPanX - panX) * followRate;
        panY += (targetPanY - panY) * followRate;

        const decay = Math.exp(-friction * dtSec);
        velX *= decay;
        velY *= decay;
        if (Math.abs(velX) < 0.001) velX = 0;
        if (Math.abs(velY) < 0.001) velY = 0;
      }
    }

    let hoverCardX = 0;
    let hoverCardY = 0;
    const curW = cachedW;
    const curH = cachedH;

    if (hasMouse && !isDragging && !reducedMotion) {
      const nx = (mouseX / curW - 0.5) * 2.0;
      const ny = (mouseY / curH - 0.5) * 2.0;
      hoverCardX = -nx * 0.08;
      hoverCardY = ny * 0.08;
    }
    const targetLagX = Math.max(-0.24, Math.min(0.24, -velX * 0.026 + hoverCardX));
    const targetLagY = Math.max(-0.24, Math.min(0.24, -velY * 0.026 + hoverCardY));
    const lagBlend = 1.0 - Math.exp(-9.0 * dtSec);
    cardLagX += (targetLagX - cardLagX) * lagBlend;
    cardLagY += (targetLagY - cardLagY) * lagBlend;

    hoveredCard = null;
    if (!introActive && hasMouse && !isDragging) {
      const tanHalfFov = Math.tan((camera.fov * Math.PI) / 360);
      let closestDist = Infinity;

      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        const x = ((((card.baseX + panX) % TOTAL_W) + TOTAL_W) % TOTAL_W) - TOTAL_W / 2;
        const y = ((((card.baseY + panY) % TOTAL_H) + TOTAL_H) % TOTAL_H) - TOTAL_H / 2;

        if (Math.abs(x) > 13.0 || Math.abs(y) > 9.0) continue;

        const p = projectPoint(x + cardLagX, y + cardLagY);
        projVec.set(p[0], p[1], p[2]).project(camera);
        if (projVec.z < -1.0 || projVec.z > 1.0) continue;

        const screenX = (projVec.x * 0.5 + 0.5) * curW;
        const screenY = (-projVec.y * 0.5 + 0.5) * curH;
        const dX = Math.abs(mouseX - screenX);
        const dY = Math.abs(mouseY - screenY);

        const depthDist = Math.max(0.1, currentCamZ - p[2]);
        const cellScreen = ((curH * 0.5) / (tanHalfFov * depthDist)) * CELL_SIZE;

        if (dX <= cellScreen * 0.5 && dY <= cellScreen * 0.5) {
          const d = dX * dX + dY * dY;
          if (d < closestDist) {
            closestDist = d;
            hoveredCard = card;
          }
        }
      }
    }

    activeVideoSet.clear();
    minDistSqByMedia.fill(Infinity);
    const zoomScale = Math.max(1.0, currentCamZ / baseCamZ);
    const limitX = 19.5 * zoomScale;
    const limitY = 12.5 * zoomScale;

    cards.forEach((card) => {
      const x = ((((card.baseX + panX) % TOTAL_W) + TOTAL_W) % TOTAL_W) - TOTAL_W / 2;
      const y = ((((card.baseY + panY) % TOTAL_H) + TOTAL_H) % TOTAL_H) - TOTAL_H / 2;

      const isVisible = Math.abs(x) <= limitX && Math.abs(y) <= limitY;
      card.mesh.visible = isVisible;
      card.bgMesh.visible = isVisible;
      card.labelMesh.visible = isVisible;

      if (isVisible) {
        const targetHover = card === hoveredCard ? 1.0 : 0.0;
        const rate = targetHover > card.currentHover ? 2.4 : 5.0;
        card.currentHover += (targetHover - card.currentHover) * (1.0 - Math.exp(-rate * dtSec));
        if (card.currentHover < 0.0005) card.currentHover = 0.0;

        card.mat.uniforms.uCellCenter.value.set(x + cardLagX, y + cardLagY);
        card.mat.uniforms.uHover.value = card.currentHover;

        card.bgMat.uniforms.uCellCenter.value.set(x + cardLagX * 0.35, y + cardLagY * 0.35);
        card.bgMat.uniforms.uHover.value = card.currentHover;

        card.labelMat.uniforms.uCellCenter.value.set(x, y);
        card.labelMat.uniforms.uHover.value = card.currentHover;

        if (mediaPool[card.mediaIndex].vid) {
          const distSq = x * x + y * y;
          if (distSq < minDistSqByMedia[card.mediaIndex]) {
            minDistSqByMedia[card.mediaIndex] = distSq;
          }
        }
      }
    });

    if (!reducedMotion) {
      videoIndices.sort((a, b) => minDistSqByMedia[a] - minDistSqByMedia[b]);
      for (let k = 0; k < videoIndices.length && activeVideoSet.size < MAX_ACTIVE_VIDEOS; k++) {
        const idx = videoIndices[k];
        if (minDistSqByMedia[idx] < Infinity) {
          activeVideoSet.add(idx);
        }
      }
    }

    for (let i = 0; i < videoIndices.length; i++) {
      const idx = videoIndices[i];
      const vid = mediaPool[idx].vid;
      if (!vid) continue;
      const shouldPlay = activeVideoSet.has(idx);
      if (shouldPlay && vid.paused) {
        vid.play().catch(() => {});
      } else if (!shouldPlay && !vid.paused) {
        vid.pause();
      }
    }

    renderer.render(scene, camera);
  }

  startLoop();

  return {
    cards,
    updateDpr(dpr: number) {
      renderer.setPixelRatio(dpr);
    },
    updateProps(newProps) {
      if (newProps.radiusX !== undefined) radiusX = newProps.radiusX;
      if (newProps.radiusY !== undefined) radiusY = newProps.radiusY;
      if (newProps.baseCamZ !== undefined) baseCamZ = newProps.baseCamZ;
      if (newProps.zoomCamZ !== undefined) zoomCamZ = newProps.zoomCamZ;
      if (newProps.friction !== undefined) friction = newProps.friction;
      if (newProps.onCardClick !== undefined) onCardClick = newProps.onCardClick;
      if (newProps.reducedMotion !== undefined) reducedMotion = newProps.reducedMotion;

      cards.forEach((card) => {
        card.mat.uniforms.uRadiusX.value = radiusX;
        card.mat.uniforms.uRadiusY.value = radiusY;
        card.bgMat.uniforms.uRadiusX.value = radiusX;
        card.bgMat.uniforms.uRadiusY.value = radiusY;
        card.labelMat.uniforms.uRadiusX.value = radiusX;
        card.labelMat.uniforms.uRadiusY.value = radiusY;
      });
    },
    dispose() {
      isDestroyed = true;
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      stopLoop();

      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);

      container.removeEventListener("pointerdown", resumeVideos);
      container.removeEventListener("touchstart", resumeVideos);

      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      container.removeEventListener("wheel", onWheel);
      container.style.cursor = "";

      mediaPool.forEach((m) => {
        if (m.vid) {
          m.vid.pause();
          m.vid.removeAttribute("src");
          m.vid.load();
        }
        m.geom.dispose();
        m.texture.dispose();
      });
      if (container.contains(videoHost)) {
        container.removeChild(videoHost);
      }

      labelTextures.forEach((t) => t.dispose());
      bgGeom.dispose();

      cards.forEach((c) => {
        c.mat.dispose();
        c.bgMat.dispose();
        c.labelMat.dispose();
      });

      const gl = renderer.getContext();
      renderer.dispose();
      if (container.contains(canvas)) {
        container.removeChild(canvas);
      }
      if (!canvas.isConnected) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    },
  };
}
