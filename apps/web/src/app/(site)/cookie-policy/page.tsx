import React from "react";
import Link from "next/link";
import { LegalDocumentLayout } from "@/components/legal/LegalDocumentLayout";
import { CookieSettingsPanel } from "@/components/legal/CookieSettingsPanel";

const GITHUB_URL = "https://github.com/dshivam9/abyss";

export default function CookiePolicyPage() {
  return (
    <LegalDocumentLayout
      title="Cookie Policy"
      lastUpdatedValue="November 2026"
      lastUpdatedDateTime="2026-11"
      activeNav="cookies"
    >
      <div className="legal-doc-intro">
        <p>
          This Cookie Policy explains what browser storage and lightweight telemetry tools run on
          the Abyss website, what each one does, and how you can clear them.
        </p>
        <p>
          For broader details on how website requests and source interactions are handled, see our{" "}
          <Link href="/privacy-policy" className="legal-doc-link">
            Privacy Policy
          </Link>
          .
        </p>
      </div>

      <section className="legal-doc-section">
        <h2>No Tracking or Advertising Cookies</h2>
        <p>
          Abyss has no user accounts, no advertising networks, and no marketing trackers, and our
          application code writes no traditional browser cookies of its own.
        </p>
        <p>
          To remember your chosen appearance and understand high-level site performance, we rely
          solely on one local browser storage entry and minimal hosting telemetry.
        </p>
      </section>

      <section className="legal-doc-section">
        <h2>Browser Storage We Set</h2>
        <p>
          Abyss currently stores up to two entries in your browser&apos;s <code>localStorage</code>:
        </p>
        <ul className="legal-doc-list">
          <li>
            <strong>
              Theme Preference (<code>abyss-theme</code>):
            </strong>{" "}
            Saves whether you picked light or dark mode so your selected theme applies immediately
            on page load and persists between visits.
          </li>
          <li>
            <strong>
              Telemetry Preferences (<code>abyss_cookie_preferences</code>):
            </strong>{" "}
            Saves your analytics and speed insights toggle choices whenever you update Cookie
            Settings.
          </li>
        </ul>
      </section>

      <section className="legal-doc-section">
        <h2>Site Performance &amp; Traffic Telemetry</h2>
        <p>
          Our website loads two lightweight tools bundled with our hosting infrastructure to measure
          stability and traffic without building personal profiles:
        </p>
        <ul className="legal-doc-list">
          <li>
            <strong>Vercel Analytics:</strong> Records aggregate visit metrics such as visited
            routes, broad region, and device category so we know which components and pages are
            useful.
          </li>
          <li>
            <strong>Vercel Speed Insights:</strong> Captures real-world page load timing and
            rendering responsiveness across routes so we can spot performance regressions.
          </li>
        </ul>
      </section>

      <section className="legal-doc-section">
        <h2>Clearing or Blocking Site Data</h2>
        <p>
          Everything stored on your device stays under your control. You can toggle telemetry
          directly below or clear site storage in your browser:
        </p>
        <ul className="legal-doc-list">
          <li>
            <strong>Cookie Settings:</strong> Open the Cookie Settings panel to enable, disable, or
            toggle Vercel Analytics and Vercel Speed Insights individually at any time.
          </li>
          <li>
            <strong>Resetting Theme Storage:</strong> Clearing site data or localStorage for Abyss
            in your browser&apos;s privacy settings removes both <code>abyss-theme</code> and{" "}
            <code>abyss_cookie_preferences</code>.
          </li>
        </ul>
        <CookieSettingsPanel />
      </section>

      <section className="legal-doc-section">
        <h2>Policy Revisions</h2>
        <p>
          If Abyss adds new browser storage entries or changes how site telemetry works, we will
          update this page and adjust the date above when those changes ship.
        </p>
      </section>

      <section className="legal-doc-section">
        <h2>Questions &amp; Feedback</h2>
        <p>
          Abyss is open-source and maintained publicly. If you have questions about this policy or
          notice unexpected browser storage on the site, please open an issue in our{" "}
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="legal-doc-link">
            GitHub repository
          </a>
          .
        </p>
      </section>
    </LegalDocumentLayout>
  );
}
