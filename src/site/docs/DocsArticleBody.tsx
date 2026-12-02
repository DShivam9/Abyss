"use client";

import React from "react";
import Link from "next/link";
import { GITHUB_REPO_URL } from "@/lib/constants";
import type { DocPageId } from "./docs-data";
import { DocsActionButton } from "./DocsActionButton";
import { DocsStackWorkbench } from "./DocsStackWorkbench";
import { DocsCodeBlock, type CodeTabOption } from "./DocsCodeBlock";

const LICENSE_URL = "https://github.com/DShivam9/Abyss?tab=Apache-2.0-1-ov-file";

const INSTALL_CLI_TABS: CodeTabOption[] = [
  {
    id: "npm",
    label: "npm",
    code: "npx shadcn@latest add https://abssy.vercel.app/r/<slug>.json",
  },
  {
    id: "pnpm",
    label: "pnpm",
    code: "pnpm dlx shadcn@latest add https://abssy.vercel.app/r/<slug>.json",
  },
  {
    id: "bun",
    label: "bun",
    code: "bunx --bun shadcn@latest add https://abssy.vercel.app/r/<slug>.json",
  },
];

const QUICK_START_CLI_TABS: CodeTabOption[] = [
  {
    id: "npm",
    label: "npm",
    code: "npx shadcn@latest add https://abssy.vercel.app/r/logo-folio.json",
  },
  {
    id: "pnpm",
    label: "pnpm",
    code: "pnpm dlx shadcn@latest add https://abssy.vercel.app/r/logo-folio.json",
  },
  {
    id: "bun",
    label: "bun",
    code: "bunx --bun shadcn@latest add https://abssy.vercel.app/r/logo-folio.json",
  },
];

const USAGE_SNIPPET = `import { LogoFolio } from "@/components/abyss/logo-folio";

export default function Showcase() {
  return (
    <section style={{ height: "100vh", width: "100%" }}>
      <LogoFolio />
    </section>
  );
}`;

const CSS_OVERRIDE_SNIPPET = `/* Frame the component container on your page */
.reelFrame {
  height: 85vh;
  min-height: 540px;
  border-radius: 12px;
  overflow: hidden;
}`;

const NEXT_DYNAMIC_SNIPPET = `import dynamic from "next/dynamic";

const GimbalStream = dynamic(
  () => import("@/components/abyss/gimbal-stream").then((m) => m.GimbalStream),
  { ssr: false },
);`;

const AGENT_REGISTRY_SNIPPET = `# List all available components and metadata
https://abssy.vercel.app/r/index.json

# Fetch a single component's full source files and peer dependencies
https://abssy.vercel.app/r/logo-folio.json`;

const AGENT_PROMPT_SNIPPET = `Install the gooey-loop component from https://abssy.vercel.app/r/gooey-loop.json
using the shadcn CLI, then wire it into app/work/page.tsx with our project images.`;

const CUSTOM_PROPS_SNIPPET = `import { GooeyLoop } from "@/components/abyss/gooey-loop";

<GooeyLoop
  title="ARCHIVE"
  scrollSpeed={1.2}
  autoDrift={false}
  className={styles.reelFrame}
/>`;

interface DocsArticleBodyProps {
  pageId: DocPageId;
  onNavigate?: (id: DocPageId) => void;
}

export function DocsArticleBody({ pageId, onNavigate }: DocsArticleBodyProps) {
  if (pageId === "introduction") {
    return (
      <div className="docs-article">
        <section id="overview" className="docs-block">
          <h2 className="docs-h2">Overview</h2>
          <p className="docs-prose">
            Abyss is an open-source React library inspired by standout interactions across the web.
            We study what makes a piece work, then rebuild it with our own taste, motion, and
            detail.
          </p>
          <p className="docs-prose">
            The library stays open-ended. It covers galleries, scroll effects, 3D scenes, cursors,
            typography, and keeps expanding as new ideas come up.
          </p>
        </section>

        <section id="code-ownership" className="docs-block">
          <h2 className="docs-h2">Code Ownership</h2>
          <p className="docs-prose">
            The moment you add a component, the code is yours. Each piece lands in your project as
            self-contained TypeScript and CSS Modules with zero dependency on Abyss itself. Edit,
            restyle, or strip down any part freely.
          </p>
        </section>

        <section id="ai-agents" className="docs-block">
          <h2 className="docs-h2">AI Agents</h2>
          <p className="docs-prose">
            Coding agents like Cursor, Claude Code, and MCP tools can use Abyss without scraping the
            site:
          </p>
          <ul className="docs-list">
            <li>
              <strong>Browse the catalog:</strong> Read{" "}
              <code className="docs-inline-code">/r/index.json</code> to list every available
              component.
            </li>
            <li>
              <strong>Inspect a component:</strong> Fetch{" "}
              <code className="docs-inline-code">/r/&lt;slug&gt;.json</code> for exact source files
              and peer dependencies.
            </li>
            <li>
              <strong>Install directly:</strong> Run one CLI command to add the component straight
              to your project.
            </li>
          </ul>
          {onNavigate && (
            <div className="mt-5">
              <DocsActionButton
                label="Open AI Agents guide"
                arrow="right"
                onClick={() => onNavigate("ai-agents")}
              />
            </div>
          )}
        </section>

        <section id="license" className="docs-block">
          <h2 className="docs-h2">License</h2>
          <p className="docs-prose">
            Free and open-source under{" "}
            <a
              href={LICENSE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="docs-inline-link"
            >
              Apache 2.0
            </a>
            . Use, modify, and ship any component in personal, client, or commercial projects with
            no paywalls or attribution banners.
          </p>
        </section>
      </div>
    );
  }

  if (pageId === "quick-start") {
    return (
      <div className="docs-article">
        <section id="pick-a-component" className="docs-block">
          <h2 className="docs-h2">Pick a component</h2>
          <p className="docs-prose">
            Open the{" "}
            <Link href="/collection" className="docs-inline-link">
              collection
            </Link>
            , test a component live, and note its slug from the URL (for example{" "}
            <code className="docs-inline-code">logo-folio</code>).
          </p>
        </section>

        <section id="add-to-project" className="docs-block">
          <h2 className="docs-h2">Add it to your project</h2>
          <p className="docs-prose">
            Run one command inside any React 18+ or React 19 project (Next.js App Router, Vite, or
            Astro). It drops the component files into{" "}
            <code className="docs-inline-code">components/abyss/logo-folio/</code> and installs its
            peer dependency automatically.
          </p>
          <DocsCodeBlock tabs={QUICK_START_CLI_TABS} />
        </section>

        <section id="use-on-page" className="docs-block">
          <h2 className="docs-h2">Use it on a page</h2>
          <p className="docs-prose">
            Import the component and place it wherever it belongs: a hero, a mid-page section, or a
            split layout. Components fill the space you give them, so set a height on the wrapper
            (like <code className="docs-inline-code">100vh</code> or{" "}
            <code className="docs-inline-code">600px</code>).
          </p>
          <DocsCodeBlock filename="app/showcase/page.tsx" code={USAGE_SNIPPET} />
        </section>
      </div>
    );
  }

  if (pageId === "installation") {
    return (
      <div className="docs-article">
        <section id="how-it-works" className="docs-block">
          <h2 className="docs-h2">How installation works</h2>
          <p className="docs-prose">
            Abyss isn&apos;t a single library you install all at once, and components aren&apos;t
            tied to one animation tool. Depending on what a piece does, it may use plain CSS, GSAP,
            Framer Motion, Three.js, or WebGL.
          </p>
          <p className="docs-prose">
            Each component is added on its own and only asks for the packages it actually uses.
          </p>
        </section>

        <section id="cli" className="docs-block">
          <h2 className="docs-h2">CLI</h2>
          <p className="docs-prose">
            Run the shadcn CLI with any component&apos;s slug. It copies the source files into{" "}
            <code className="docs-inline-code">components/abyss/&lt;slug&gt;/</code> and installs
            the required peer packages for you.
          </p>
          <DocsCodeBlock tabs={INSTALL_CLI_TABS} />
        </section>

        <section id="manual" className="docs-block">
          <h2 className="docs-h2">Manual</h2>
          <p className="docs-prose">If you prefer not to use a CLI:</p>
          <ul className="docs-list">
            <li>
              <strong>Open the Code tab:</strong> Pick any component page and switch to its Code
              tab.
            </li>
            <li>
              <strong>Copy the files:</strong> Create a folder (like{" "}
              <code className="docs-inline-code">components/abyss/&lt;slug&gt;/</code>) and paste
              the listed files into it.
            </li>
            <li>
              <strong>Install dependencies:</strong> Add only the peer packages shown on that page.
            </li>
            <li>
              <strong>Import and render:</strong> Drop the component anywhere in your app like a
              normal React component.
            </li>
          </ul>
        </section>

        <section id="framework-support" className="docs-block">
          <h2 className="docs-h2">Framework support</h2>
          <p className="docs-prose">
            Works with React 18 and 19 across Next.js App Router, Vite, and Astro. Files that touch
            the DOM, pointers, or WebGL already include{" "}
            <code className="docs-inline-code">&quot;use client&quot;</code>. For heavy 3D or shader
            components placed below the fold, lazy-load them with{" "}
            <code className="docs-inline-code">next/dynamic</code>:
          </p>
          <DocsCodeBlock filename="app/page.tsx" code={NEXT_DYNAMIC_SNIPPET} />
        </section>
      </div>
    );
  }

  if (pageId === "ai-agents") {
    return (
      <div className="docs-article">
        <section id="how-agents-access" className="docs-block">
          <h2 className="docs-h2">How agents access Abyss</h2>
          <p className="docs-prose">
            Every component is available as plain JSON so coding agents can read the catalog and
            source files directly instead of scraping web pages:
          </p>
          <ul className="docs-list">
            <li>
              <strong>Full index:</strong>{" "}
              <code className="docs-inline-code">/r/index.json</code> lists every available
              component in the collection.
            </li>
            <li>
              <strong>Component files:</strong>{" "}
              <code className="docs-inline-code">/r/&lt;slug&gt;.json</code> includes the exact
              source code, target folder, and peer packages.
            </li>
          </ul>
          <DocsCodeBlock filename="Registry URLs" code={AGENT_REGISTRY_SNIPPET} />
        </section>

        <section id="why-effortless" className="docs-block">
          <h2 className="docs-h2">Why it feels effortless</h2>
          <p className="docs-prose">
            Give Cursor, Claude Code, Codex, or Antigravity a single prompt and it can pull a
            component and adapt it to your page right away:
          </p>
          <DocsCodeBlock filename="Example prompt" code={AGENT_PROMPT_SNIPPET} />
          <ul className="docs-list">
            <li>
              <strong>Zero manual wiring:</strong> Your agent downloads the files and installs only
              the peer packages needed.
            </li>
            <li>
              <strong>Clean code to edit:</strong> Each component is written in small, readable
              TypeScript files and scoped CSS Modules, making it easy for an agent to change layout,
              motion, or colors accurately.
            </li>
            <li>
              <strong>Real types in your repo:</strong> With{" "}
              <code className="docs-inline-code">types.ts</code> and{" "}
              <code className="docs-inline-code">constants.ts</code> right in your project, your
              agent sees every prop and swaps in your own copy or media without guessing.
            </li>
          </ul>
        </section>

        <section id="whats-available" className="docs-block">
          <h2 className="docs-h2">What&apos;s available now</h2>
          <ul className="docs-list">
            <li>
              <strong>CLI:</strong> Live today via the registry URLs, and we&apos;re continuously
              improving the install flow.
            </li>
            <li>
              <strong>MCP:</strong> Coming soon. A dedicated Abyss MCP server is on the way so
              agents can browse and add components natively without raw URLs.
            </li>
          </ul>
        </section>
      </div>
    );
  }

  if (pageId === "customization") {
    return (
      <div className="docs-article">
        <section id="props" className="docs-block">
          <h2 className="docs-h2">Props</h2>
          <p className="docs-prose">
            Start with the typed props on the component before editing internal files. Common
            options like speed, sound, copy, <code className="docs-inline-code">className</code>,
            and <code className="docs-inline-code">style</code> are exposed directly on the
            component.
          </p>
          <DocsCodeBlock filename="app/work/page.tsx" code={CUSTOM_PROPS_SNIPPET} />
        </section>

        <section id="media-and-content" className="docs-block">
          <h2 className="docs-h2">Media &amp; content</h2>
          <p className="docs-prose">
            Components that show photos, logos, or copy ship with placeholder items in{" "}
            <code className="docs-inline-code">constants.ts</code>:
          </p>
          <ul className="docs-list">
            <li>
              <strong>Pass via props:</strong> Supply your own array (
              <code className="docs-inline-code">items</code>,{" "}
              <code className="docs-inline-code">plates</code>, etc.) straight from your page or
              CMS.
            </li>
            <li>
              <strong>Edit defaults:</strong> Replace the placeholder entries in{" "}
              <code className="docs-inline-code">constants.ts</code> with assets from your own{" "}
              <code className="docs-inline-code">public/</code> folder or CDN.
            </li>
          </ul>
        </section>

        <section id="styles" className="docs-block">
          <h2 className="docs-h2">Styles</h2>
          <p className="docs-prose">
            Every component keeps its styling inside a local{" "}
            <code className="docs-inline-code">styles.module.css</code> file, isolated from your
            app&apos;s Tailwind or global CSS:
          </p>
          <ul className="docs-list">
            <li>
              <strong>Outer framing:</strong> Pass{" "}
              <code className="docs-inline-code">className</code> or{" "}
              <code className="docs-inline-code">style</code> to control height, width, radius, or
              layout on your page.
            </li>
            <li>
              <strong>Internal look:</strong> Edit{" "}
              <code className="docs-inline-code">styles.module.css</code> directly to change colors,
              fonts, spacing, or surfaces.
            </li>
          </ul>
          <DocsCodeBlock filename="showcase.module.css" code={CSS_OVERRIDE_SNIPPET} />
        </section>

        <section id="going-deeper" className="docs-block">
          <h2 className="docs-h2">Going deeper</h2>
          <p className="docs-prose">
            Because you own the files, nothing is locked behind props:
          </p>
          <ul className="docs-list">
            <li>
              <strong>Timing &amp; physics:</strong> Tune spring values, decay rates, and dimensions
              inside <code className="docs-inline-code">constants.ts</code>.
            </li>
            <li>
              <strong>Loops &amp; shaders:</strong> Components with custom animation loops or WebGL
              effects keep them in separate <code className="docs-inline-code">use-*.ts</code>,{" "}
              <code className="docs-inline-code">scene.ts</code>, or{" "}
              <code className="docs-inline-code">shaders.ts</code> files so you can modify them
              without untangling JSX.
            </li>
          </ul>
        </section>
      </div>
    );
  }

  if (pageId === "motion") {
    return (
      <div className="docs-article">
        <section id="adaptive-frame-rate" className="docs-block">
          <h2 className="docs-h2">Adaptive frame rate</h2>
          <p className="docs-prose">
            An animation tuned with fixed per-frame increments on a 60Hz screen runs twice as fast
            on 120Hz and four times as fast on 240Hz. Every continuous loop in Abyss uses clamped
            delta-time decay so motion feels identical on every display.
          </p>
          <p className="docs-prose">
            Delta time is clamped (typically to <code className="docs-inline-code">0.05s</code> or{" "}
            <code className="docs-inline-code">0.1s</code>) so returning to a backgrounded tab never
            causes springs or cameras to jump across the screen.
          </p>
        </section>

        <section id="off-screen-sleep" className="docs-block">
          <h2 className="docs-h2">Off-screen sleep</h2>
          <p className="docs-prose">
            Interactive sections should not burn battery or GPU work when nobody is looking at them.
            Abyss components pause and clean up automatically:
          </p>
          <ul className="docs-list">
            <li>
              <strong>Viewport pause:</strong> Every{" "}
              <code className="docs-inline-code">requestAnimationFrame</code> loop and WebGL render
              pass pauses via <code className="docs-inline-code">IntersectionObserver</code> when
              scrolled out of view.
            </li>
            <li>
              <strong>Tab visibility:</strong> Listening to{" "}
              <code className="docs-inline-code">visibilitychange</code> suspends loops the moment a
              visitor switches browser tabs.
            </li>
            <li>
              <strong>Clean unmount:</strong> Geometries, textures, WebGL contexts, GSAP contexts,
              and listeners are torn down on unmount so nothing leaks.
            </li>
          </ul>
        </section>

        <section id="reduced-motion" className="docs-block">
          <h2 className="docs-h2">Reduced motion</h2>
          <p className="docs-prose">
            Every component checks{" "}
            <code className="docs-inline-code">prefers-reduced-motion: reduce</code>. Continuous
            drift, parallax sweeps, and shader motion settle directly into calm static states so
            everything stays readable and usable for motion-sensitive visitors.
          </p>
        </section>
      </div>
    );
  }

  if (pageId === "stack") {
    return (
      <div className="docs-article">
        <section id="tech-stack" className="docs-block">
          <h2 className="docs-h2">Technology stack</h2>
          <p className="docs-prose">
            Abyss uses six core technologies. You never install all of them at once, only what each
            component needs. Hover or tap a mark to see its role:
          </p>
          <div className="docs-embed">
            <DocsStackWorkbench />
          </div>
        </section>

        <section id="css-modules" className="docs-block">
          <h2 className="docs-h2">Scoped styling</h2>
          <p className="docs-prose">
            Every component ships with its own local{" "}
            <code className="docs-inline-code">styles.module.css</code> file so styles stay isolated
            and predictable:
          </p>
          <ul className="docs-list">
            <li>
              <strong>Zero collisions:</strong> Class names are scoped per component and never clash
              with your app&apos;s global styles.
            </li>
            <li>
              <strong>Works with any setup:</strong> Drop components into Tailwind, CSS-in-JS, or
              plain CSS projects with zero extra config.
            </li>
            <li>
              <strong>No Tailwind lock-in:</strong> Internal styles never depend on your Tailwind
              version or theme tokens.
            </li>
          </ul>
        </section>
      </div>
    );
  }

  return (
    <div className="docs-article">
      <section id="how-components-are-organized" className="docs-block">
        <h2 className="docs-h2">How components are organized</h2>
        <p className="docs-prose">
          Every component lives in its own self-contained folder under{" "}
          <code className="docs-inline-code">src/components/&lt;slug&gt;/</code> so it can be copied
          or installed cleanly with no hidden coupling:
        </p>
        <ul className="docs-list">
          <li>
            <strong>Entry &amp; styles:</strong>{" "}
            <code className="docs-inline-code">index.tsx</code> handles the public component API,
            paired with a local <code className="docs-inline-code">styles.module.css</code>.
          </li>
          <li>
            <strong>Defaults &amp; types:</strong>{" "}
            <code className="docs-inline-code">constants.ts</code> (and{" "}
            <code className="docs-inline-code">types.ts</code> where needed) keep motion defaults,
            props, and placeholder items easy to read and edit.
          </li>
          <li>
            <strong>Engines &amp; shaders:</strong> Custom loops, Three.js scenes, and GLSL code
            stay separated in <code className="docs-inline-code">use-*.ts</code>,{" "}
            <code className="docs-inline-code">scene.ts</code>, and{" "}
            <code className="docs-inline-code">shaders.ts</code>.
          </li>
        </ul>
      </section>

      <section id="standards" className="docs-block">
        <h2 className="docs-h2">Standards</h2>
        <p className="docs-prose">
          Every piece in Abyss is built to the same baseline before it ships:
        </p>
        <ul className="docs-list">
          <li>
            <strong>Self-contained:</strong> Zero imports from the Abyss site chrome or shared
            global stylesheets.
          </li>
          <li>
            <strong>Frame-rate independent:</strong> Continuous loops use clamped delta-time decay
            and pause automatically off-screen or in hidden tabs.
          </li>
          <li>
            <strong>Accessible states:</strong> Keyboard focus, hover, active, and reduced-motion
            states are intentionally handled.
          </li>
        </ul>
      </section>

      <section id="contributing" className="docs-block">
        <h2 className="docs-h2">Contributing</h2>
        <p className="docs-prose">
          Abyss is open-source under the{" "}
          <a
            href={LICENSE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="docs-inline-link"
          >
            Apache 2.0 license
          </a>{" "}
          on{" "}
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="docs-inline-link"
          >
            GitHub
          </a>
          . A full contribution guide and open pull-request workflow are coming soon. In the
          meantime, feel free to explore the codebase, open issues, or share ideas on GitHub.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <DocsActionButton label="Browse collection" href="/collection" arrow="up-right" />
          <DocsActionButton label="Read releases" href="/releases" arrow="up-right" />
        </div>
      </section>
    </div>
  );
}
