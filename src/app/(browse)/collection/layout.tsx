import React from "react";
import type { Metadata } from "next";

import { SiteFooter } from "@/site/layout/footer/SiteFooter";

export const metadata: Metadata = {
  title: "Collection",
  description: "Standalone interactive React motion components ready to inspect and install.",
};

export default function CollectionLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <SiteFooter />
    </>
  );
}
