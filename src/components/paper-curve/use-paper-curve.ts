"use client";

import { RefObject, useEffect, useRef } from "react";
import Lenis from "lenis";
import * as THREE from "three";

import { POST_FRAGMENT_SHADER, POST_VERTEX_SHADER } from "./shaders";

import styles from "./styles.module.css";

interface CardMeshItem {
  element: HTMLElement;
  mediaElement: HTMLElement;
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  texture: THREE.Texture;
  aspectRatio: number;
  top: number;
  left: number;
  width: number;
  height: number;
  parallaxFactor: number;
  videoElement?: HTMLVideoElement;
  videoPlaying: boolean;
  loadOpacity: number;
  loaded: boolean;
}

type LifecycleState = "idle" | "discovery" | "buildUp" | "peak" | "recovery";

const CAMERA_DISTANCE = 800;
const BASE_PARALLAX_TRAVEL = 110;
const MAX_DPR = 1.5;

export interface UsePaperCurveParams {
  rootRef: RefObject<HTMLDivElement | null>;
  scrollViewportRef: RefObject<HTMLDivElement | null>;
  contentRef: RefObject<HTMLElement | null>;
  curvature: number;
  distance: number;
  momentumFlex: number;
  spanCamber: number;
  exitCurl: number;
  blurIntensity: number;
  depthParallax: number;
  dpr?: number;
  onLifecycleChange?: (state: LifecycleState) => void;
}

export function usePaperCurve({
  rootRef,
  scrollViewportRef,
  contentRef,
  curvature,
  distance,
  momentumFlex,
  spanCamber,
  exitCurl,
  blurIntensity,
  depthParallax,
  dpr,
  onLifecycleChange,
}: UsePaperCurveParams) {
  const curvatureRef = useRef(curvature);
  curvatureRef.current = curvature;
  const distanceRef = useRef(distance);
  distanceRef.current = distance;
  const momentumFlexRef = useRef(momentumFlex);
  momentumFlexRef.current = momentumFlex;
  const spanCamberRef = useRef(spanCamber);
  spanCamberRef.current = spanCamber;
  const exitCurlRef = useRef(exitCurl);
  exitCurlRef.current = exitCurl;
  const blurIntensityRef = useRef(blurIntensity);
  blurIntensityRef.current = blurIntensity;
  const depthParallaxRef = useRef(depthParallax);
  depthParallaxRef.current = depthParallax;
  const dprPropRef = useRef(dpr);
  dprPropRef.current = dpr;
  const onLifecycleChangeRef = useRef(onLifecycleChange);
  onLifecycleChangeRef.current = onLifecycleChange;

  useEffect(() => {
    const root = rootRef.current;
    const scroller = scrollViewportRef.current;
    const content = contentRef.current;
    if (typeof window === "undefined" || !root || !scroller || !content) return;

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    onLifecycleChangeRef.current?.("discovery");

    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    root.appendChild(canvas);

    const lenis = new Lenis({
      wrapper: scroller,
      content,
      duration: prefersReducedMotion ? 0.01 : 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !prefersReducedMotion,
      autoRaf: false,
    });

    const getContainerSize = () => ({
      width: Math.max(root.clientWidth, 1),
      height: Math.max(root.clientHeight, 1),
    });

    const getResolvedDpr = () =>
      Math.min(dprPropRef.current ?? window.devicePixelRatio ?? 1, MAX_DPR);

    let { width: viewportWidth, height: viewportHeight } = getContainerSize();
    const initialDpr = getResolvedDpr();

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(viewportWidth, viewportHeight, false);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    renderer.setPixelRatio(initialDpr);
    renderer.setClearColor(0x000000, 0.0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, viewportWidth / viewportHeight, 1, 2000);
    camera.position.z = CAMERA_DISTANCE;

    const updateCameraFov = () => {
      camera.fov = 2 * Math.atan(viewportHeight / 2 / CAMERA_DISTANCE) * (180 / Math.PI);
      camera.aspect = viewportWidth / viewportHeight;
      camera.updateProjectionMatrix();
    };
    updateCameraFov();

    const renderTarget = new THREE.WebGLRenderTarget(
      Math.floor(viewportWidth * initialDpr),
      Math.floor(viewportHeight * initialDpr),
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
      },
    );

    const postScene = new THREE.Scene();
    const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const postMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: renderTarget.texture },
        uStrength: { value: prefersReducedMotion ? 0 : curvatureRef.current },
        uDistance: { value: distanceRef.current },
        uSpanCamber: { value: prefersReducedMotion ? 0 : spanCamberRef.current },
        uExitArc: { value: prefersReducedMotion ? 0 : exitCurlRef.current },
        uBlurStrength: { value: 0.0 },
      },
      vertexShader: POST_VERTEX_SHADER,
      fragmentShader: POST_FRAGMENT_SHADER,
      transparent: true,
    });

    const postQuadGeometry = new THREE.PlaneGeometry(2, 2);
    const postQuad = new THREE.Mesh(postQuadGeometry, postMaterial);
    postScene.add(postQuad);

    const cardElements = Array.from(content.querySelectorAll<HTMLElement>(`.${styles.card}`));
    const textureLoader = new THREE.TextureLoader();
    const sharedPlaneGeometry = new THREE.PlaneGeometry(1, 1);
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const createdVideos: HTMLVideoElement[] = [];

    const cardItems: CardMeshItem[] = cardElements.map((el, index) => {
      const src = el.getAttribute("data-src") || "";
      const isVideo = el.getAttribute("data-type") === "video";
      const aspectAttr = parseFloat(el.getAttribute("data-aspect") || "0");
      const mediaElement = el.querySelector<HTMLElement>("img, video") || el;

      let texture: THREE.Texture;
      let activeVideo: HTMLVideoElement | undefined;

      if (isVideo) {
        const domVideo = el.querySelector<HTMLVideoElement>("video");
        if (domVideo) {
          activeVideo = domVideo;
          texture = new THREE.VideoTexture(domVideo);
          domVideo.play().catch(() => {});
        } else {
          const vid = document.createElement("video");
          vid.src = src;
          vid.muted = true;
          vid.loop = true;
          vid.playsInline = true;
          vid.autoplay = true;
          vid.play().catch(() => {});
          activeVideo = vid;
          createdVideos.push(vid);
          texture = new THREE.VideoTexture(vid);
        }
      } else {
        texture = textureLoader.load(src);
      }

      texture.anisotropy = Math.min(maxAnisotropy, 4);
      texture.generateMipmaps = false;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;

      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0,
      });

      const mesh = new THREE.Mesh(sharedPlaneGeometry, material);
      scene.add(mesh);

      const rawParallax = el.getAttribute("data-parallax");
      let parallaxFactor = 0;
      if (rawParallax !== null && rawParallax !== "") {
        parallaxFactor = parseFloat(rawParallax) || 0;
      } else {
        parallaxFactor = index % 3 === 0 ? 0.28 : index % 2 === 0 ? -0.28 : 0.15;
      }

      return {
        element: el,
        mediaElement,
        mesh,
        material,
        texture,
        aspectRatio: aspectAttr,
        top: 0,
        left: 0,
        width: 0,
        height: 0,
        parallaxFactor,
        videoElement: activeVideo,
        videoPlaying: false,
        loadOpacity: 0,
        loaded: false,
      };
    });

    // Cache card bounds relative to root container (zero reflows in rAF)
    const updateCardBounds = () => {
      const cornerTouchContainers = content.querySelectorAll<HTMLElement>(`.${styles.cornerTouch}`);
      cornerTouchContainers.forEach((container) => {
        const cards = container.querySelectorAll<HTMLElement>(`.${styles.card}`);
        if (cards.length >= 2) {
          const leftCard = cards[0];
          const rightCard = cards[1];
          const rightMedia = rightCard.querySelector("img, video") || rightCard;
          const rightRect = rightMedia.getBoundingClientRect();
          if (rightRect.height > 0) {
            leftCard.style.marginTop = `${Math.round(rightRect.height)}px`;
          }
        }
      });

      const rootRect = root.getBoundingClientRect();
      const scrollY = scroller.scrollTop;
      for (let i = 0; i < cardItems.length; i++) {
        const item = cardItems[i];
        const rect = item.mediaElement.getBoundingClientRect();
        item.top = rect.top - rootRect.top + scrollY;
        item.left = rect.left - rootRect.left;
        item.width = rect.width;
        item.height = rect.height;
      }
    };

    updateCardBounds();
    window.addEventListener("load", updateCardBounds);

    const mediaNodes = content.querySelectorAll("img, video");
    mediaNodes.forEach((media) => {
      media.addEventListener("load", updateCardBounds);
      media.addEventListener("loadedmetadata", updateCardBounds);
    });

    let fluidVelocity = 0;
    let lastTime = 0;
    let animationFrameId = 0;
    let isVisible = true;
    let isDisposed = false;

    const pauseActiveVideos = () => {
      for (let i = 0; i < cardItems.length; i++) {
        const item = cardItems[i];
        if (item.videoElement && item.videoPlaying) {
          item.videoElement.pause();
          item.videoPlaying = false;
        }
      }
    };

    const stopLoop = () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
    };

    const startLoop = () => {
      if (isDisposed || !isVisible || document.hidden) return;
      lastTime = 0;
      if (!animationFrameId) {
        animationFrameId = requestAnimationFrame(renderLoop);
      }
    };

    const renderLoop = (time: number) => {
      if (isDisposed || !isVisible || document.hidden) {
        animationFrameId = 0;
        return;
      }
      animationFrameId = requestAnimationFrame(renderLoop);

      lenis.raf(time);

      const dt = lastTime === 0 ? 0.016 : Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;

      const rawVelocity = prefersReducedMotion ? 0 : lenis.velocity || 0;
      const scrollY = prefersReducedMotion
        ? scroller.scrollTop
        : lenis.scroll || scroller.scrollTop;

      const dampRate = 1 - Math.pow(1 - 0.085, dt * 60);
      fluidVelocity += (rawVelocity - fluidVelocity) * dampRate;

      const dynamicStrength = prefersReducedMotion
        ? 0
        : curvatureRef.current + Math.abs(fluidVelocity) * momentumFlexRef.current;

      const vh = viewportHeight;
      const vw = viewportWidth;

      for (let i = 0; i < cardItems.length; i++) {
        const item = cardItems[i];
        const currentTop = item.top - scrollY;
        const currentBottom = currentTop + item.height;

        if (currentBottom < -120 || currentTop > vh + 120) {
          item.mesh.visible = false;
          if (item.videoElement && item.videoPlaying) {
            item.videoElement.pause();
            item.videoPlaying = false;
          }
          continue;
        }

        item.mesh.visible = true;
        if (item.videoElement && !item.videoPlaying) {
          item.videoElement.play().catch(() => {});
          item.videoPlaying = true;
        }

        if (!item.loaded) {
          const isReady = item.videoElement
            ? item.videoElement.readyState >= 2
            : item.texture.image && (item.texture.image as HTMLImageElement).complete !== false;
          if (isReady) {
            item.loadOpacity = prefersReducedMotion
              ? 1.0
              : Math.min(item.loadOpacity + dt * 2.8, 1.0);
            if (item.loadOpacity >= 1.0) item.loaded = true;
          }
        }

        const rawEnter = Math.min(Math.max((vh - currentTop) / (vh * 0.22), 0), 1);
        const enterProgress = rawEnter * rawEnter * (3 - 2 * rawEnter);
        const rawExit = Math.min(Math.max(currentBottom / (vh * 0.22), 0), 1);
        const exitProgress = rawExit * rawExit * (3 - 2 * rawExit);
        item.material.opacity = item.loadOpacity * enterProgress * exitProgress;

        let renderWidth = item.width;
        const renderHeight = item.height;
        if (item.aspectRatio > 0 && renderHeight > 0) {
          const naturalWidth = renderHeight * item.aspectRatio;
          if (Math.abs(renderWidth - naturalWidth) > 1.5) {
            renderWidth = naturalWidth;
          }
        }

        const viewportCenterProgress = (currentTop + item.height / 2 - vh / 2) / (vh / 2);
        const parallaxOffsetY = prefersReducedMotion
          ? 0
          : viewportCenterProgress *
            item.parallaxFactor *
            BASE_PARALLAX_TRAVEL *
            depthParallaxRef.current;

        item.mesh.position.x = item.left + item.width / 2 - vw / 2;
        item.mesh.position.y = -(currentTop + parallaxOffsetY + item.height / 2 - vh / 2);
        item.mesh.position.z = prefersReducedMotion ? 0 : item.parallaxFactor * 40;
        item.mesh.scale.x = renderWidth;
        item.mesh.scale.y = renderHeight;
      }

      renderer.setRenderTarget(renderTarget);
      renderer.clear();
      renderer.render(scene, camera);

      renderer.setRenderTarget(null);
      postMaterial.uniforms.uStrength.value = dynamicStrength;
      postMaterial.uniforms.uDistance.value = distanceRef.current;
      postMaterial.uniforms.uSpanCamber.value = prefersReducedMotion ? 0 : spanCamberRef.current;
      postMaterial.uniforms.uExitArc.value = prefersReducedMotion ? 0 : exitCurlRef.current;
      const rawBlur = prefersReducedMotion ? 0 : fluidVelocity * blurIntensityRef.current;
      postMaterial.uniforms.uBlurStrength.value =
        Math.sign(rawBlur) * Math.min(Math.abs(rawBlur), 0.025);
      renderer.render(postScene, postCamera);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
        pauseActiveVideos();
      } else {
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const nextVisible = entries[0]?.isIntersecting ?? true;
          if (nextVisible !== isVisible) {
            isVisible = nextVisible;
            if (isVisible) {
              startLoop();
            } else {
              stopLoop();
              pauseActiveVideos();
            }
          }
        },
        { threshold: 0 },
      );
      observer.observe(root);
    }

    let resizeCommitTimer: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      const next = getContainerSize();
      viewportWidth = next.width;
      viewportHeight = next.height;

      updateCameraFov();
      updateCardBounds();

      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      resizeCommitTimer = window.setTimeout(() => {
        resizeCommitTimer = null;
        if (isDisposed) return;
        const currentDpr = getResolvedDpr();
        renderer.setSize(viewportWidth, viewportHeight, false);
        renderer.setPixelRatio(currentDpr);
        renderTarget.setSize(
          Math.floor(viewportWidth * currentDpr),
          Math.floor(viewportHeight * currentDpr),
        );
        renderer.setRenderTarget(renderTarget);
        renderer.clear();
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        renderer.render(postScene, postCamera);
      }, 120);
    });
    resizeObserver.observe(root);

    startLoop();
    onLifecycleChangeRef.current?.("idle");

    return () => {
      isDisposed = true;
      stopLoop();
      pauseActiveVideos();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      observer?.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("load", updateCardBounds);

      mediaNodes.forEach((media) => {
        media.removeEventListener("load", updateCardBounds);
        media.removeEventListener("loadedmetadata", updateCardBounds);
      });

      createdVideos.forEach((vid) => {
        vid.pause();
        vid.removeAttribute("src");
        vid.load();
      });

      lenis.destroy();

      cardItems.forEach((item) => {
        scene.remove(item.mesh);
        item.material.dispose();
        item.texture.dispose();
      });

      sharedPlaneGeometry.dispose();
      postQuadGeometry.dispose();
      postMaterial.dispose();
      renderTarget.dispose();
      const gl = renderer.getContext();
      renderer.dispose();
      if (root.contains(canvas)) {
        root.removeChild(canvas);
      }
      if (!canvas.isConnected) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }, [rootRef, scrollViewportRef, contentRef]);
}
