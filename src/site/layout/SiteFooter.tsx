"use client";

import React from "react";
import Link from "next/link";
import { openCookieSettings } from "@/lib/cookie-preferences";
import { GITHUB_REPO_URL } from "@/lib/constants";
import { BrandLogo } from "@/site/layout/BrandLogo";
import { useTrackPointerMovement } from "@/lib/arc-hover";
import { ArcHoverIcon, ArcHoverLink, ArcHoverText } from "@/site/ui/ArcHoverLink";
import { ReleaseUpdatesForm } from "@/site/ui/ReleaseUpdatesForm";
import "./footer.css";

const GITHUB_MARK_ICON = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
  </svg>
);

const CTA_ARROW_ICON = (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <line x1="6" y1="18" x2="18" y2="6" />
    <polyline points="9 6 18 6 18 15" />
  </svg>
);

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
              <Link href="/collection" className="site-footer-cta-btn">
                <ArcHoverText left="Browse" right="Collection" />
                <span className="site-footer-cta-arrow-slot" aria-hidden="true">
                  <span className="site-footer-cta-arrow is-primary">{CTA_ARROW_ICON}</span>
                  <span className="site-footer-cta-arrow is-secondary">{CTA_ARROW_ICON}</span>
                </span>
              </Link>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="site-footer-github-btn"
                aria-label="Abyss on GitHub"
                title="GitHub"
              >
                <ArcHoverIcon>{GITHUB_MARK_ICON}</ArcHoverIcon>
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
