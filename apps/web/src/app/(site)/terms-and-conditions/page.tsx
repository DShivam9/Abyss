import React from "react";
import { LegalDocumentLayout } from "@/components/legal/LegalDocumentLayout";

const GITHUB_URL = "https://github.com/dshivam9/abyss";

export default function TermsAndConditionsPage() {
  return (
    <LegalDocumentLayout
      title="Terms & Conditions"
      lastUpdatedValue="November 2026"
      lastUpdatedDateTime="2026-11"
      activeNav="terms"
    >
      <div className="legal-doc-intro">
        <p>
          These Terms &amp; Conditions (&ldquo;Terms&rdquo;) set out the rules for browsing the
          Abyss website, previewing components, and using source code from the library. By accessing
          or using Abyss, you agree to these Terms. If you don&apos;t agree, that&apos;s okay,
          though you should refrain from using the website and its resources.
        </p>
        <p>
          Abyss is a free, open-source React component library released under the Apache License
          2.0, with no user accounts, no paid subscriptions, and no hidden licensing catches.
        </p>
      </div>

      <section className="legal-doc-section">
        <h2>Scope of Abyss</h2>
        <p>
          Abyss provides free access to a growing collection of copy-ready UI and interactive
          components, documentation, and live browser previews:
        </p>
        <ul className="legal-doc-list">
          <li>
            <strong>Component Source Code:</strong> Each component&apos;s React markup, animation
            hooks, and stylesheets can be copied directly into your own projects without accounts or
            gatekeeping.
          </li>
          <li>
            <strong>Interactive Previews &amp; Demos:</strong> Component pages include live demos,
            sample shaders, and motion studies so you can inspect real browser behavior before
            adapting code to your site.
          </li>
        </ul>
      </section>

      <section className="legal-doc-section">
        <h2>Use of Abyss Resources</h2>
        <p>
          For full open-source licensing terms, please refer to the Apache License 2.0 included in
          our{" "}
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="legal-doc-link">
            GitHub repository
          </a>
          . By using Abyss components, you agree to the following:
        </p>
        <ul className="legal-doc-list">
          <li>
            <strong>Permitted Use:</strong> You may copy, modify, and ship Abyss components in
            personal sites, portfolios, commercial SaaS products, and client work with no royalties
            or seat fees.
          </li>
          <li>
            <strong>Prohibited Use:</strong> You may not:
            <ul className="legal-doc-sublist">
              <li>
                Repackage, resell, lease, or sublicense Abyss components directly as a standalone
                paid UI kit, template marketplace pack, or competing component collection, in
                original or lightly modified form.
              </li>
              <li>
                Claim the underlying library architecture, original hooks, or core components as
                your own exclusive work while stripping required Apache License 2.0 copyright and
                attribution notices on source redistributions.
              </li>
            </ul>
          </li>
        </ul>
      </section>

      <section className="legal-doc-section">
        <h2>Attribution &amp; Credits</h2>
        <p>
          Mentioning Abyss in your repository README, documentation, or credits page helps fellow
          developers discover the project and is always appreciated.
        </p>
        <p>
          Attribution inside your live user interface is never required. You do not need to display
          badges, watermarks, or visible links in products you ship.
        </p>
      </section>

      <section className="legal-doc-section">
        <h2>Demo Media &amp; Placeholder Assets</h2>
        <p>
          Interactive previews on this site use sample photography, textures, and video loops
          strictly to demonstrate how each component looks and responds in motion.
        </p>
        <p>
          Before deploying any project to production, replace all sample demo media with assets that
          you own or have permission to publish.
        </p>
      </section>

      <section className="legal-doc-section">
        <h2>Updates &amp; Platform Availability</h2>
        <p>
          Abyss evolves continuously as new components are built and existing implementations are
          refined:
        </p>
        <ul className="legal-doc-list">
          <li>
            <strong>Self-Contained Copies:</strong> Because you copy code directly into your own
            repository, upstream updates to Abyss will not unexpectedly break builds you have
            already shipped.
          </li>
          <li>
            <strong>Website Changes:</strong> We may modify, reorganize, or discontinue individual
            site pages, previews, or documentation whenever needed for quality, maintenance, or
            technical reasons.
          </li>
        </ul>
      </section>

      <section className="legal-doc-section">
        <h2>Links to Other Websites</h2>
        <p>
          Our website may contain links to external repositories, tools, or third-party resources
          that are not owned or controlled by Abyss. These links are provided for convenience and
          reference.
        </p>
        <p>
          Abyss has no control over, and takes no responsibility for, the content, privacy
          practices, or availability of any external website. You access third-party links at your
          own discretion, and Abyss is not liable for any loss or issue resulting from their use.
        </p>
      </section>

      <section className="legal-doc-section">
        <h2>Disclaimer of Warranty</h2>
        <p>
          Abyss and all component source code are provided &ldquo;as is,&rdquo; without warranties
          of any kind. While we test interactions carefully across browsers, the maintainers are not
          liable for integration issues, browser regressions, or damages arising from using the code
          or visiting the website.
        </p>
      </section>

      <section className="legal-doc-section">
        <h2>Updates to Terms</h2>
        <p>
          We may update these Terms from time to time to reflect changes in our website, components,
          or open-source policies. Any revisions take effect once posted here with the updated date
          at the top of this page, and continued use of Abyss constitutes acceptance of the revised
          Terms.
        </p>
      </section>

      <section className="legal-doc-section">
        <h2>Contact Us</h2>
        <p>
          Abyss is open-source and maintained publicly. If you have any questions or concerns about
          these Terms, please open an issue or discussion in our{" "}
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="legal-doc-link">
            GitHub repository
          </a>
          .
        </p>
      </section>
    </LegalDocumentLayout>
  );
}
