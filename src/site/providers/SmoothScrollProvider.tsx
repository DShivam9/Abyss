"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ReactLenis, useLenis, type LenisRef } from "lenis/react";

import {
  clearCollectionReturnSnapshot,
  peekCollectionReturnSnapshot,
} from "@/site/collection/collection-return-state";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const LENIS_OPTIONS = {
  lerp: 0.11,
  smoothWheel: true,
  wheelMultiplier: 1.0,
  autoResize: true,
  allowNestedScroll: true,
  stopInertiaOnNavigate: true,
  autoRaf: false,
} as const;

function LenisScrollTriggerSync() {
  const pathname = usePathname();
  const lenis = useLenis(() => {
    ScrollTrigger.update();
  });

  useEffect(() => {
    if (!lenis) return;

    const returnSnapshot = pathname === "/collection" ? peekCollectionReturnSnapshot() : null;

    if (pathname !== "/collection") {
      clearCollectionReturnSnapshot();
    }

    if (returnSnapshot) {
      // Restore saved collection scroll position immediately without resetting to top
      lenis.resize();
      lenis.scrollTo(returnSnapshot.scrollY, { immediate: true, force: true });
      ScrollTrigger.refresh();

      let rafTwo = 0;
      const rafOne = requestAnimationFrame(() => {
        rafTwo = requestAnimationFrame(() => {
          clearCollectionReturnSnapshot();
        });
      });

      return () => {
        cancelAnimationFrame(rafOne);
        cancelAnimationFrame(rafTwo);
      };
    }

    lenis.scrollTo(0, { immediate: true, force: true });
    lenis.resize();
    ScrollTrigger.refresh();
  }, [pathname, lenis]);

  return null;
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (prefersReduced) return;

    const update = (time: number) => {
      lenisRef.current?.lenis?.raf(time * 1000);
    };

    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(update);
    };
  }, [prefersReduced]);

  if (prefersReduced) {
    return <>{children}</>;
  }

  return (
    <ReactLenis root ref={lenisRef} autoRaf={false} options={LENIS_OPTIONS}>
      <LenisScrollTriggerSync />
      {children}
    </ReactLenis>
  );
}
