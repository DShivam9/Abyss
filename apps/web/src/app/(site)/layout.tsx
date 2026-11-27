import React from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";

export default function SiteGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <SiteFooter />
    </>
  );
}

