import React from "react";

import { SiteFooter } from "@/site/layout/footer/SiteFooter";

export default function SiteGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <SiteFooter />
    </>
  );
}
