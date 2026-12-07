"use client";

import React, { useEffect, useState } from "react";

interface ScrollShowcaseLayoutProps {
  children: React.ReactNode;
  accentColor?: string;
  runwayHeight?: string;
  injectScrollProgress?: boolean;
}

export function ScrollShowcaseLayout({
  children,
  runwayHeight = "500vh",
  injectScrollProgress = false,
}: ScrollShowcaseLayoutProps) {
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    if (!injectScrollProgress) return;

    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (totalScroll > 0) {
        setScrollProgress(Math.min(1, Math.max(0, window.scrollY / totalScroll)));
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [injectScrollProgress]);

  const content = injectScrollProgress
    ? React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(child, { scrollProgress } as React.Attributes & {
              scrollProgress?: number;
            })
          : child,
      )
    : children;

  return (
    <div className="relative w-full" style={{ height: runwayHeight }}>
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-transparent">{content}</div>
    </div>
  );
}
