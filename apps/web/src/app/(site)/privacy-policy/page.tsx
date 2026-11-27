import React from "react";
import Link from "next/link";
import { LegalDocumentLayout } from "@/components/legal/LegalDocumentLayout";

const GITHUB_URL = "https://github.com/dshivam9/abyss";

export default function PrivacyPolicyPage() {
  return (
    <LegalDocumentLayout
      title="Privacy Policy"
      lastUpdatedValue="November 2026"
      lastUpdatedDateTime="2026-11"
      activeNav="privacy"
    >
      <div className="legal-doc-intro">
        <p>
          This Privacy Policy explains how Abyss (&ldquo;we,&rdquo; &ldquo;us,&rdquo; or
          &ldquo;our&rdquo;) handles information when you browse our website, preview components, or
          copy code from the library.
        </p>
        <p>
          Abyss is a free, open-source React component library with no user accounts, no paid
          subscriptions, and no advertising trackers.
        </p>
      </div>

      <section className="legal-doc-section">
        <h2>Information We Collect</h2>
        <p>
          Because Abyss does not require registration or login, we do not collect names, email
          addresses, billing details, or personal user profiles. Only minimal technical data is
          processed to keep the site fast and reliable:
        </p>
        <ul className="legal-doc-list">
          <li>
            <strong>Aggregate Analytics:</strong> Unless turned off in your Cookie Settings, Vercel
            Analytics and Vercel Speed Insights record high-level metrics such as page views, broad
            region, device category, and page load timing without building individual user profiles.
          </li>
          <li>
            <strong>Theme &amp; Telemetry Preferences:</strong> Your light or dark mode choice (
            <code>abyss-theme</code>) and telemetry preference (
            <code>abyss_cookie_preferences</code>) are stored locally in your browser so your
            settings stay consistent between visits.
          </li>
          <li>
            <strong>Source Code Requests:</strong> When viewing component code snippets, requests to
            our internal code endpoint are temporarily processed for basic rate limiting and abuse
            prevention.
          </li>
        </ul>
      </section>

      <section id="cookies" className="legal-doc-section">
        <h2>Cookies &amp; Local Storage</h2>
        <p>
          We keep browser storage strictly minimal and do not place advertising or cross-site
          tracking cookies:
        </p>
        <ul className="legal-doc-list">
          <li>
            <strong>Only Local Preference Keys:</strong> Abyss stores your theme preference (
            <code>abyss-theme</code>) and telemetry settings (<code>abyss_cookie_preferences</code>)
            in <code>localStorage</code> and sets no custom tracking cookies of its own.
          </li>
          <li>
            <strong>Managing Preferences:</strong> For exact details or to change your telemetry
            toggles, open our{" "}
            <Link href="/cookie-policy" className="legal-doc-link">
              Cookie Policy
            </Link>
            .
          </li>
        </ul>
      </section>

      <section className="legal-doc-section">
        <h2>Component Source Code</h2>
        <p>
          When you copy, download, or install Abyss components into your own React or Next.js
          applications, all rendering, physics, and animation code runs strictly in your users&apos;
          browsers.
        </p>
        <p>
          There are no analytics pings, license checks, or phone-home requests inside any published
          Abyss component or shader module.
        </p>
      </section>

      <section className="legal-doc-section">
        <h2>Third-Party Infrastructure</h2>
        <p>
          To serve interactive demos, fonts, and documentation reliably, the website relies on
          standard hosting and asset delivery providers:
        </p>
        <ul className="legal-doc-list">
          <li>
            <strong>Hosting &amp; CDN Delivery:</strong> Our hosting infrastructure processes
            standard HTTP request headers required to deliver pages, fonts, images, and showcase
            videos securely.
          </li>
          <li>
            <strong>External Links:</strong> Links to our public source repository on GitHub leave
            Abyss and are governed by GitHub&apos;s own privacy policy.
          </li>
        </ul>
      </section>

      <section className="legal-doc-section">
        <h2>Data Retention</h2>
        <p>
          Because we do not operate user accounts, mailing lists, or customer databases, we store no
          personal account records on our servers. Aggregate traffic and performance metrics are
          automatically rolled up and purged by our hosting provider on a rolling basis.
        </p>
      </section>

      <section className="legal-doc-section">
        <h2>Updates to This Policy</h2>
        <p>
          As Abyss evolves, we may update this policy to reflect new website capabilities or
          infrastructure changes. Whenever we make updates, the revised date at the top of this page
          will be updated accordingly.
        </p>
      </section>

      <section className="legal-doc-section">
        <h2>Contact Us</h2>
        <p>
          Abyss is open-source and maintained publicly. If you have questions about how privacy or
          data is handled on this site, please open a discussion or issue in our{" "}
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="legal-doc-link">
            GitHub repository
          </a>
          .
        </p>
      </section>
    </LegalDocumentLayout>
  );
}
