import React from "react";
import { DockNavbar } from "@/components/layout/DockNavbar";
import { LegalSidebarNav } from "@/components/legal/LegalSidebarNav";
import { LegalDatePill } from "@/components/legal/LegalDatePill";
import "@/components/legal/legal.css";

interface LegalDocumentLayoutProps {
  title: string;
  lastUpdatedValue: string;
  lastUpdatedDateTime: string;
  activeNav: "terms" | "privacy" | "cookies";
  children: React.ReactNode;
}

export function LegalDocumentLayout({
  title,
  lastUpdatedValue,
  lastUpdatedDateTime,
  activeNav,
  children,
}: LegalDocumentLayoutProps) {
  return (
    <div className="legal-doc-shell">
      <DockNavbar />

      <div className="legal-doc-wrap">
        <header className="legal-doc-hero">
          <h1 className="legal-doc-title">{title}</h1>
          <LegalDatePill
            label="Last Updated"
            value={lastUpdatedValue}
            dateTime={lastUpdatedDateTime}
          />
        </header>

        <main id="main-content" className="legal-doc-grid">
          <LegalSidebarNav active={activeNav} />
          <div className="legal-doc-content">{children}</div>
        </main>
      </div>
    </div>
  );
}

