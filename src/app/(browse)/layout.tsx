import React from "react";

import { DockNavbar } from "@/site/layout/navbar/DockNavbar";
import { ThemeTransition } from "@/site/layout/theme/ThemeTransition";
import { SmoothScrollProvider } from "@/site/providers/SmoothScrollProvider";

export default function BrowseLayout({ children }: { children: React.ReactNode }) {
  return (
    <SmoothScrollProvider>
      <DockNavbar />
      <ThemeTransition />
      {children}
    </SmoothScrollProvider>
  );
}
