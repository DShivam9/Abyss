"use client";

import React from "react";

import { GITHUB_REPO_URL } from "@/lib/constants";
import { COMPONENT_DETAILS } from "@/lib/registry/generated-meta";
import { ActionButton } from "@/site/ui/ActionButton";
import { GitHubIcon } from "@/site/ui/GitHubIcon";

const TOTAL_COMPONENTS = Object.keys(COMPONENT_DETAILS).length;

const UPCOMING_SPACES = [
  {
    title: "Drops",
    desc: "Experimental pieces released in small batches.",
  },
  {
    title: "Contribute",
    desc: "Submit components and help shape the library.",
  },
  {
    title: "Join Abyss",
    desc: "A space for builders sharing motion and craft.",
  },
] as const;

interface DockMorePanelProps {
  isActive: boolean;
  onBrowseCollection: () => void;
}

export function DockMorePanel({ isActive, onBrowseCollection }: DockMorePanelProps) {
  const tabIndex = isActive ? 0 : -1;

  return (
    <>
      <div className="drawer-impact-column drawer-releases-anchor">
        <div className="drawer-releases-intro">
          <h3 className="drawer-impact-heading">What&apos;s next</h3>
          <p className="drawer-summary-copy">
            New spaces we&apos;re building next. Browse the library or follow along on GitHub in the
            meantime.
          </p>
        </div>

        <div className="drawer-more-actions">
          <ActionButton
            href="/collection"
            arc={{ left: "Browse", right: "Collection" }}
            count={TOTAL_COMPONENTS}
            tabIndex={tabIndex}
            onClick={onBrowseCollection}
          />

          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="drawer-github-icon-btn"
            aria-label="Abyss on GitHub"
            title="GitHub"
            tabIndex={tabIndex}
            onClick={onBrowseCollection}
          >
            <GitHubIcon size={20} />
          </a>
        </div>
      </div>

      <div className="drawer-more-cards">
        {UPCOMING_SPACES.map((space) => (
          <div key={space.title} className="drawer-more-card">
            <div className="drawer-more-card-head">
              <span className="drawer-more-card-title">{space.title}</span>
              <span className="drawer-soon-tag">Soon</span>
            </div>
            <p className="drawer-more-card-desc">{space.desc}</p>
          </div>
        ))}
      </div>
    </>
  );
}
