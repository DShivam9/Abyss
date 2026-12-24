"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import gsap from "gsap";

import { COMPONENT_DETAILS } from "@/lib/registry/generated-meta";

import "./cursor-video-preview.css";

interface PreviewMedia {
  slug: string;
  imageSrc: string;
  videoSrc?: string;
}

interface PreviewLayer extends PreviewMedia {
  id: number;
  animateIn: boolean;
}

const PREVIEW_MEDIA_BY_SLUG = new Map<string, PreviewMedia>(
  Object.values(COMPONENT_DETAILS).map((detail) => {
    const raw = detail.posterSrc ?? detail.filename;
    const imageSrc = raw.startsWith("http") || raw.startsWith("/") ? raw : `/${raw}`;
    return [detail.slug, { slug: detail.slug, imageSrc, videoSrc: detail.videoSrc }];
  }),
);

const VIEWPORT_MARGIN = 16;
const CURSOR_OFFSET_X = 22;
const ABOVE_CURSOR_GAP = 18;
// 1 unclipped base layer + up to 6 active domino clip curtains (only top layer decodes video)
const MAX_TOTAL_LAYERS = 7;

export interface CursorVideoPreviewHandle {
  show: (slug: string) => void;
  hide: () => void;
}

export interface CursorVideoPreviewProps {
  active?: boolean;
  width: number;
  height: number;
  id?: string;
  className: string;
  frameClassName: string;
}

export const CursorVideoPreview = forwardRef<CursorVideoPreviewHandle, CursorVideoPreviewProps>(
  function CursorVideoPreview(
    { active = false, width, height, id, className, frameClassName },
    ref,
  ) {
    // Unified keyed stack: layers[0] is ALWAYS unclipped base; promoting never remounts <video>
    const [layers, setLayers] = useState<PreviewLayer[]>([]);
    const [isVisible, setIsVisible] = useState(false);

    const shellRef = useRef<HTMLDivElement | null>(null);
    const frameRef = useRef<HTMLDivElement | null>(null);
    const quickXRef = useRef<gsap.QuickToFunc | null>(null);
    const quickYRef = useRef<gsap.QuickToFunc | null>(null);
    const pointerRef = useRef({ x: 0, y: 0, hasMoved: false });
    const viewportRef = useRef({ w: 0, h: 0 });
    const reducedMotionRef = useRef(false);
    const isVisibleRef = useRef(false);
    const activeSlugRef = useRef<string | null>(null);
    const layerIdRef = useRef(0);
    const animatedIdsRef = useRef<Set<number>>(new Set());
    const activeTimelinesRef = useRef<Map<number, gsap.core.Timeline>>(new Map());

    const killLayerTimeline = useCallback((layerId: number) => {
      const tl = activeTimelinesRef.current.get(layerId);
      if (tl) {
        tl.kill();
        activeTimelinesRef.current.delete(layerId);
      }
      animatedIdsRef.current.delete(layerId);
    }, []);

    // Continuous top-right of cursor, clamped using cached viewport dimensions (zero DOM reads)
    const moveToPointer = useCallback(
      (instant: boolean) => {
        const shell = shellRef.current;
        if (!shell || !pointerRef.current.hasMoved) return;

        const { w: vw, h: vh } = viewportRef.current;
        const tx = Math.max(
          VIEWPORT_MARGIN,
          Math.min(vw - width - VIEWPORT_MARGIN, pointerRef.current.x + CURSOR_OFFSET_X),
        );
        const ty = Math.max(
          VIEWPORT_MARGIN,
          Math.min(vh - height - VIEWPORT_MARGIN, pointerRef.current.y - height - ABOVE_CURSOR_GAP),
        );

        if (instant || reducedMotionRef.current || !quickXRef.current || !quickYRef.current) {
          gsap.set(shell, { x: tx, y: ty });
          return;
        }

        quickXRef.current(tx);
        quickYRef.current(ty);
      },
      [width, height],
    );

    // Cache viewport size + reduced-motion preference + GSAP quickTo once per mount
    useEffect(() => {
      const shell = shellRef.current;
      if (!shell) return;

      reducedMotionRef.current =
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

      const syncViewport = () => {
        viewportRef.current.w = window.innerWidth;
        viewportRef.current.h = window.innerHeight;
      };
      syncViewport();
      window.addEventListener("resize", syncViewport, { passive: true });

      quickXRef.current = gsap.quickTo(shell, "x", { duration: 0.34, ease: "power3.out" });
      quickYRef.current = gsap.quickTo(shell, "y", { duration: 0.34, ease: "power3.out" });

      return () => {
        window.removeEventListener("resize", syncViewport);
        gsap.killTweensOf(shell);
        quickXRef.current = null;
        quickYRef.current = null;
      };
    }, []);

    // Clean up any running layer timelines on unmount
    useEffect(() => {
      const timelines = activeTimelinesRef.current;
      return () => {
        timelines.forEach((tl) => tl.kill());
        timelines.clear();
      };
    }, []);

    const hide = useCallback(() => {
      isVisibleRef.current = false;
      setIsVisible(false);
    }, []);

    const show = useCallback(
      (nextSlug: string) => {
        const nextMedia = PREVIEW_MEDIA_BY_SLUG.get(nextSlug);
        if (!nextMedia) {
          hide();
          return;
        }

        const wasHidden = !isVisibleRef.current;
        isVisibleRef.current = true;
        setIsVisible(true);

        if (activeSlugRef.current !== nextSlug) {
          activeSlugRef.current = nextSlug;
          const nextId = ++layerIdRef.current;

          if (wasHidden) {
            activeTimelinesRef.current.forEach((tl) => tl.kill());
            activeTimelinesRef.current.clear();
            animatedIdsRef.current.clear();
            setLayers([{ id: nextId, ...nextMedia, animateIn: false }]);
          } else {
            const nextLayer: PreviewLayer = { id: nextId, ...nextMedia, animateIn: true };
            setLayers((prev) => {
              if (prev.length === 0) return [{ ...nextLayer, animateIn: false }];
              if (prev.length < MAX_TOTAL_LAYERS) return [...prev, nextLayer];

              // Always preserve prev[0] (unclipped base) and evict oldest middle curtain
              const evicted = prev[1];
              if (evicted) killLayerTimeline(evicted.id);
              return [prev[0], ...prev.slice(2), nextLayer];
            });
          }
        }

        moveToPointer(wasHidden);
      },
      [hide, killLayerTimeline, moveToPointer],
    );

    useImperativeHandle(ref, () => ({ show, hide }), [show, hide]);

    // Pause buried videos so only the topmost layer actively decodes frames
    useEffect(() => {
      const frameEl = frameRef.current;
      if (!frameEl || layers.length === 0) return;

      const topId = layers[layers.length - 1].id;
      const videos = frameEl.querySelectorAll<HTMLVideoElement>("video");

      videos.forEach((video) => {
        const layerId = Number(video.dataset.layerId);
        if (!isVisible || layerId !== topId) {
          if (!video.paused) video.pause();
        } else if (video.paused) {
          video.play().catch(() => {});
        }
      });
    }, [layers, isVisible]);

    // GPU compositor fast-path center square clip-path (axis-aligned inset, zero round() repaints)
    useLayoutEffect(() => {
      const frameEl = frameRef.current;
      if (!frameEl || layers.length === 0) return;

      for (const layer of layers) {
        if (!layer.animateIn || animatedIdsRef.current.has(layer.id)) continue;
        animatedIdsRef.current.add(layer.id);

        if (reducedMotionRef.current) {
          setLayers((prev) => prev.filter((item) => item.id >= layer.id));
          continue;
        }

        const layerEl = frameEl.querySelector<HTMLElement>(`[data-layer-id="${layer.id}"]`);
        const innerEl = layerEl?.querySelector<HTMLElement>(".cursor-preview-inner");
        if (!layerEl) continue;

        // Gently accelerate older buried curtains so fast sweeps ripple cleanly as a domino cascade
        activeTimelinesRef.current.forEach((olderTl, olderId) => {
          if (olderId < layer.id) {
            olderTl.timeScale(1.8);
          }
        });

        const tl = gsap.timeline();

        tl.fromTo(
          layerEl,
          { clipPath: "inset(50% 50% 50% 50%)" },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 0.54,
            ease: "power2.inOut",
            clearProps: "clipPath",
            onComplete: () => {
              // Promote this exact mounted node to base (zero <video> remount/restart)
              setLayers((prev) => {
                for (const item of prev) {
                  if (item.id < layer.id) killLayerTimeline(item.id);
                }
                return prev
                  .filter((item) => item.id >= layer.id)
                  .map((item) => (item.id === layer.id ? { ...item, animateIn: false } : item));
              });
              activeTimelinesRef.current.delete(layer.id);
            },
          },
          0,
        );

        if (innerEl) {
          tl.fromTo(
            innerEl,
            { scale: 1.09 },
            {
              scale: 1,
              duration: 0.66,
              ease: "power3.out",
              clearProps: "transform",
            },
            0,
          );
        }

        activeTimelinesRef.current.set(layer.id, tl);
      }
    }, [layers, killLayerTimeline]);

    // Track pointer only while active on fine-pointer devices
    useEffect(() => {
      if (!active) {
        hide();
        return;
      }

      const finePointer =
        window.matchMedia?.("(hover: hover) and (pointer: fine)").matches ?? false;
      if (!finePointer) return;

      const onPointerMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const firstMove = !pointerRef.current.hasMoved;
        pointerRef.current.x = event.clientX;
        pointerRef.current.y = event.clientY;
        pointerRef.current.hasMoved = true;

        if (isVisibleRef.current || firstMove) {
          moveToPointer(firstMove);
        }
      };

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      return () => {
        window.removeEventListener("pointermove", onPointerMove);
      };
    }, [active, hide, moveToPointer]);

    return (
      <div
        ref={shellRef}
        id={id}
        className={`${className}${isVisible && layers.length > 0 ? " is-active" : ""}`}
        aria-hidden="true"
      >
        <div ref={frameRef} className={frameClassName}>
          {layers.map((layer, idx) => (
            <div
              key={layer.id}
              data-layer-id={layer.id}
              className="cursor-preview-layer"
              style={{
                zIndex: idx + 1,
                clipPath: layer.animateIn ? "inset(50% 50% 50% 50%)" : undefined,
              }}
            >
              <div className="cursor-preview-inner">
                {layer.videoSrc ? (
                  <video
                    data-layer-id={layer.id}
                    src={layer.videoSrc}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="auto"
                    className="preview-media-img is-visible"
                  />
                ) : (
                  <Image
                    src={layer.imageSrc}
                    alt=""
                    fill
                    sizes={`${width}px`}
                    unoptimized
                    className="preview-media-img is-visible"
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  },
);
