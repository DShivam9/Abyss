"use client";

import React from "react";

import { SITE_URL } from "@/lib/constants";
import type { DocPageId } from "@/site/docs/docs-data";
import { ActionButton } from "@/site/ui/ActionButton";
import { ArcHoverLink } from "@/site/ui/ArcHoverLink";
import { CodeBlock, type CodeTabOption } from "@/site/ui/CodeBlock";

const QUICK_INSTALL_TABS: readonly CodeTabOption[] = [
  {
    id: "npm",
    label: "npm",
    code: `npx shadcn@latest add ${SITE_URL}/r/logo-folio.json`,
  },
  {
    id: "pnpm",
    label: "pnpm",
    code: `pnpm dlx shadcn@latest add ${SITE_URL}/r/logo-folio.json`,
  },
  {
    id: "bun",
    label: "bun",
    code: `bunx --bun shadcn@latest add ${SITE_URL}/r/logo-folio.json`,
  },
];

const FEATURED_GUIDES: readonly {
  id: DocPageId;
  label?: string;
  left?: string;
  right?: string;
}[] = [
  { id: "quick-start", left: "Quick", right: "Start" },
  { id: "installation", label: "Installation" },
  { id: "ai-agents", left: "AI", right: "Agents" },
];

interface DockDocsPanelProps {
  isActive: boolean;
  onNavigate: (e?: React.MouseEvent<HTMLElement>) => void;
}

export function DockDocsPanel({ isActive, onNavigate }: DockDocsPanelProps) {
  const tabIndex = isActive ? 0 : -1;

  return (
    <>
      <div className="drawer-impact-column drawer-releases-anchor">
        <div className="drawer-releases-intro">
          <h3 className="drawer-impact-heading">Documentation</h3>
          <p className="drawer-summary-copy">
            Install a component in one command, or jump straight to the guides.
          </p>
        </div>

        <ActionButton
          href="/docs"
          arc={{ left: "Open", right: "docs" }}
          tabIndex={tabIndex}
          onClick={() => onNavigate()}
        />
      </div>

      <div className="drawer-docs-grid">
        <div className="drawer-link-group drawer-docs-guides-col">
          <span className="drawer-group-label">Start here</span>
          <div className="drawer-category-list">
            {FEATURED_GUIDES.map((guide) => (
              <ArcHoverLink
                key={guide.id}
                href={`/docs?section=${guide.id}`}
                label={guide.label}
                left={guide.left}
                right={guide.right}
                pill
                tabIndex={tabIndex}
                onClick={onNavigate}
              />
            ))}
          </div>
        </div>

        <CodeBlock
          tabs={QUICK_INSTALL_TABS}
          variant="compact"
          note="Copies source directly into your repo."
          tabIndex={tabIndex}
        />
      </div>
    </>
  );
}
