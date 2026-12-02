"use client";

import React from "react";
import { DocsActionButton } from "./DocsActionButton";
import { ReleaseUpdatesForm } from "@/site/ui/ReleaseUpdatesForm";

export function DocsRightRail() {
  return (
    <div className="docs-right-stack">
      {/* CTA to Components Collection */}
      <div className="docs-rail-card">
        <p className="docs-rail-card-title">The collection</p>
        <p className="docs-rail-card-desc">
          Browse all interactive pieces with live previews, controls, and copy-ready code.
        </p>
        <div className="mt-3.5">
          <DocsActionButton
            label="Browse components"
            href="/collection"
            arrow="up-right"
            variant="solid"
            fullWidth
          />
        </div>
      </div>

      {/* Email Updates Signup */}
      <div className="docs-rail-card">
        <p className="docs-rail-card-title">Release updates</p>
        <p className="docs-rail-card-desc">
          Get notified when new components, shaders, and motion updates ship.
        </p>
        <ReleaseUpdatesForm variant="stacked" />
      </div>
    </div>
  );
}
