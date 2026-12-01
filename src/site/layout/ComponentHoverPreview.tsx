"use client";

import React, {
  forwardRef,
  useImperativeHandle,
  useRef,
  useEffect,
  useCallback,
  useState,
} from "react";
import Image from "next/image";
import { COMPONENT_DETAILS } from "@/lib/registry";

const PREVIEW_MEDIA_BY_SLUG = new Map<string, { imageSrc: string; videoSrc?: string }>(
  Object.values(COMPONENT_DETAILS).map((detail) => {
    const raw = detail.posterSrc ?? detail.filename;
    const imageSrc = raw.startsWith("http") || raw.startsWith("/") ? raw : `/${raw}`;
    return [detail.slug, { imageSrc, videoSrc: detail.videoSrc }];
  }),
);

export interface ComponentHoverPreviewHandle {
  show: (slug: string) => void;
  hide: () => void;
}

interface ComponentHoverPreviewProps {
  active?: boolean;
}

export const ComponentHoverPreview = forwardRef<
  ComponentHoverPreviewHandle,
  ComponentHoverPreviewProps
>(function ComponentHoverPreview({ active = false }, ref) {
  const windowRef = useRef<HTMLDivElement>(null);
  const [activeMedia, setActiveMedia] = useState<{ imageSrc: string; videoSrc?: string } | null>(
    null,
  );
  const mousePos = useRef({ x: -999, y: -999, curX: -999, curY: -999 });
  const viewportWidthRef = useRef(0);
  const isVisibleRef = useRef(false);
  const animFrameRef = useRef<number | null>(null);

  const stopLoop = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);

  const startLoop = useCallback(() => {
    if (animFrameRef.current !== null) return;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.033);
      lastTime = now;

      let settled = true;
      if (windowRef.current) {
        const { x, y, curX, curY } = mousePos.current;
        if (x > 0) {
          const cardW = 236;
          const cardH = 148;
          let targetX = x + 14;
          let targetY = y - cardH - 6;

          if (targetX + cardW > viewportWidthRef.current - 16) {
            targetX = x - cardW - 14;
          }
          if (targetY < 16) {
            targetY = y + 16;
          }

          if (curX === -999) {
            mousePos.current.curX = targetX;
            mousePos.current.curY = targetY;
          } else {
            const dx = targetX - curX;
            const dy = targetY - curY;
            if (Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) {
              mousePos.current.curX = targetX;
              mousePos.current.curY = targetY;
            } else {
              const cursorBlend = 1 - Math.exp(-18 * dt);
              mousePos.current.curX += dx * cursorBlend;
              mousePos.current.curY += dy * cursorBlend;
              settled = false;
            }
          }

          windowRef.current.style.transform = `translate3d(${Math.round(
            mousePos.current.curX,
          )}px, ${Math.round(mousePos.current.curY)}px, 0) scale(1)`;
        }
      }

      if (isVisibleRef.current && !settled) {
        animFrameRef.current = requestAnimationFrame(loop);
      } else {
        animFrameRef.current = null;
      }
    };

    animFrameRef.current = requestAnimationFrame(loop);
  }, []);

  const hide = useCallback(() => {
    windowRef.current?.classList.remove("is-active");
    isVisibleRef.current = false;
    stopLoop();
  }, [stopLoop]);

  const show = useCallback(
    (slug: string) => {
      const nextMedia = PREVIEW_MEDIA_BY_SLUG.get(slug);
      if (!nextMedia) {
        hide();
        return;
      }

      setActiveMedia((prev) =>
        prev?.imageSrc === nextMedia.imageSrc && prev?.videoSrc === nextMedia.videoSrc
          ? prev
          : nextMedia,
      );
      windowRef.current?.classList.add("is-active");
      isVisibleRef.current = true;
      startLoop();
    },
    [hide, startLoop],
  );

  useImperativeHandle(ref, () => ({ show, hide }), [show, hide]);

  useEffect(() => {
    if (!active) {
      hide();
      return;
    }

    const syncViewportWidth = () => {
      viewportWidthRef.current = window.innerWidth;
    };
    const onMouseMove = (e: MouseEvent) => {
      mousePos.current.x = e.clientX;
      mousePos.current.y = e.clientY;
      if (isVisibleRef.current && animFrameRef.current === null) {
        startLoop();
      }
    };

    syncViewportWidth();
    window.addEventListener("resize", syncViewportWidth, { passive: true });
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    return () => {
      window.removeEventListener("resize", syncViewportWidth);
      window.removeEventListener("mousemove", onMouseMove);
      stopLoop();
    };
  }, [active, hide, startLoop, stopLoop]);

  return (
    <div
      ref={windowRef}
      id="cursorPreviewWindow"
      className="cursor-preview-window"
      aria-hidden="true"
    >
      <div className="preview-media-container">
        {activeMedia &&
          (activeMedia.videoSrc ? (
            <video
              key={activeMedia.videoSrc}
              src={activeMedia.videoSrc}
              poster={activeMedia.imageSrc}
              autoPlay
              muted
              loop
              playsInline
              className="preview-media-img is-visible"
            />
          ) : (
            <Image
              src={activeMedia.imageSrc}
              alt=""
              fill
              sizes="236px"
              className="preview-media-img is-visible"
            />
          ))}
      </div>
    </div>
  );
});
