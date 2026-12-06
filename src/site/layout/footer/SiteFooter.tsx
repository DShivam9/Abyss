"use client";

import React from "react";
import Link from "next/link";

import { useTrackPointerMovement } from "@/lib/arc-hover";
import { GITHUB_REPO_URL } from "@/lib/constants";
import { openCookieSettings } from "@/lib/cookie-preferences";
import { BrandLogo } from "@/site/layout/BrandLogo";
import { ActionButton } from "@/site/ui/ActionButton";
import { ArcHoverIcon, ArcHoverLink } from "@/site/ui/ArcHoverLink";
import { GitHubIcon } from "@/site/ui/GitHubIcon";
import { ReleaseUpdatesForm } from "@/site/ui/ReleaseUpdatesForm";

import "./footer.css";

export function SiteFooter() {
  useTrackPointerMovement();

  return (
    <footer id="site-stage-footer" className="site-footer" aria-label="Site footer">
      <div className="site-footer-card">
        <div className="site-footer-top">
          {/* Top-Left: Brand + Impact Line + Email Updates + Components CTA */}
          <div className="site-footer-brand-col">
            <Link href="/" className="site-footer-brand" aria-label="Abyss Home">
              <span className="site-footer-emblem" aria-hidden="true">
                <BrandLogo />
              </span>
              <span className="site-footer-brand-name">ABYSS</span>
            </Link>

            <p className="site-footer-tagline">
              Drop your email for new releases. Zero noise, just fresh drops.
            </p>

            <ReleaseUpdatesForm variant="inline" showConsent />

            <div className="site-footer-cta-row">
              <ActionButton
                href="/collection"
                arc={{ left: "Browse", right: "Collection" }}
                size="lg"
              />
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="site-footer-github-btn"
                aria-label="Abyss on GitHub"
                title="GitHub"
              >
                <ArcHoverIcon>
                  <GitHubIcon size={18} />
                </ArcHoverIcon>
              </a>
            </div>
          </div>

          {/* Top-Right: 2 Clean Columns (Shared ArcHoverLink + Fit-Content Hover Pill) */}
          <nav className="site-footer-columns" aria-label="Footer navigation">
            <div className="site-footer-group">
              <span className="site-footer-col-label">Library</span>
              <ArcHoverLink href="/collection" left="All" right="Components" pill />
              <ArcHoverLink href="/collection?category=3d" label="3D" pill />
              <ArcHoverLink href="/collection?category=gallery" label="Gallery" pill />
              <ArcHoverLink href="/collection?category=interaction" label="Interaction" pill />
              <ArcHoverLink href="/collection?category=scroll" label="Scroll" pill />
              <ArcHoverLink href="/collection?category=text" label="Text" pill />
            </div>

            <div className="site-footer-group">
              <span className="site-footer-col-label">Project</span>
              <ArcHoverLink href="/" label="Home" pill />
              <ArcHoverLink href="/releases" label="Releases" pill />
              <ArcHoverLink href="/docs" label="Docs" pill />
              <span className="site-footer-upcoming">
                <span>Drops</span>
                <span className="site-footer-soon">Soon</span>
              </span>
              <span className="site-footer-upcoming">
                <span>Contribute</span>
                <span className="site-footer-soon">Soon</span>
              </span>
            </div>
          </nav>
        </div>

        {/* Bottom: Monumental ABYSS Wordmark + Hairline + Trademark & Legal */}
        <div className="site-footer-lower">
          <div className="site-footer-wordmark-wrap" aria-hidden="true">
            <span className="site-footer-wordmark">ABYSS</span>
          </div>

          <div className="site-footer-bottom-bar">
            <span className="site-footer-trademark">© 2026 Abyss. All vibes reserved.</span>
            <nav className="site-footer-legal-nav" aria-label="Legal">
              <ArcHoverLink
                href="/privacy-policy"
                left="Privacy"
                right="Policy"
                pill
                className="site-footer-legal-link"
              />
              <ArcHoverLink
                href="/cookie-policy"
                left="Cookie"
                right="Policy"
                pill
                className="site-footer-legal-link"
              />
              <ArcHoverLink
                href="/terms-and-conditions"
                left="Terms &"
                right="Conditions"
                pill
                className="site-footer-legal-link"
              />
              <ArcHoverLink
                onClick={openCookieSettings}
                left="Cookie"
                right="Settings"
                pill
                className="site-footer-legal-link"
              />
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
