import React from "react";
import { SmoothScrollProvider } from "@/site/providers/SmoothScrollProvider";
import { DockNavbar } from "@/site/layout/DockNavbar";
import { ThemeTransition } from "@/site/layout/ThemeTransition";

export default function BrowseLayout({ children }: { children: React.ReactNode }) {
  return (
    <SmoothScrollProvider>
      <DockNavbar />
      <ThemeTransition />
      {children}
    </SmoothScrollProvider>
  );
}
