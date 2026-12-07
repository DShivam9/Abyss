"use client";

import React from "react";

interface GalleryShowcaseLayoutProps {
  children: React.ReactNode;
}

export function GalleryShowcaseLayout({ children }: GalleryShowcaseLayoutProps) {
  return (
    <div
      className="h-full w-full overflow-y-auto overflow-x-hidden bg-transparent"
      data-lenis-prevent
    >
      {children}
    </div>
  );
}
