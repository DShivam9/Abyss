const fs = require("node:fs");
const path = require("node:path");

const ROOT_DIR = path.resolve(__dirname, "..");
const COMPONENTS_DIR = path.join(ROOT_DIR, "src", "components");

const VALID_TYPES = new Set(["effect", "section", "control", "cursor"]);
const VALID_SIZINGS = new Set(["any", "fullscreen", "global"]);
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const eqIndex = token.indexOf("=");
    if (eqIndex !== -1) {
      args[token.slice(2, eqIndex)] = token.slice(eqIndex + 1);
    } else if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
      args[token.slice(2)] = argv[i + 1];
      i += 1;
    } else {
      args[token.slice(2)] = "true";
    }
  }
  return args;
}

function toPascalCase(slug) {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function toTitleCase(slug) {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

// ponytail: inline template builders avoid a separate scripts/templates/ directory to maintain
function buildTemplates({ slug, pascalName, label, subtitle, category, type, sizing, today }) {
  const containerCss =
    sizing === "global"
      ? `.container {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 50;
}
`
      : `.container {
  --bg: #080808;
  --fg: #ffffff;

  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  container-type: inline-size;
  background: var(--bg);
  color: var(--fg);
}
`;

  const configTs = `import type { CSSProperties } from "react";

export interface ${pascalName}Props {
  className?: string;
  style?: CSSProperties;
  dpr?: number;
}

// Frame-loop safety bounds and exponential damping time constant
export const MAX_DELTA_TIME = 0.05;
export const DEFAULT_FRAME_DELTA = 1 / 60;
export const MAX_DPR = 2;
export const SMOOTHING_TIME_CONSTANT = 0.15;
`;

  const metaTs = `export const meta = {
  name: "${pascalName}",
  label: "${label}",
  subtitle: "${subtitle}",
  slug: "${slug}",
  description: "TODO: One sentence describing what it looks like and does.",
  category: "${category}",
  type: "${type}" as const,
  sizing: "${sizing}" as const,
  peerDependencies: {},
  files: [
    "index.tsx",
    "config.ts",
    "styles.module.css",
  ],
  added: "${today}",
  updates: [],
  tags: [],
  controls: [],
};
`;

  const indexTsx = `"use client";

import { useEffect, useRef } from "react";

import {
  DEFAULT_FRAME_DELTA,
  MAX_DELTA_TIME,
  MAX_DPR,
  SMOOTHING_TIME_CONSTANT,
  type ${pascalName}Props,
} from "./config";

import styles from "./styles.module.css";

export function ${pascalName}({ className, style, dpr }: ${pascalName}Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Run container-scoped animation loop that sleeps when settled, off-screen, or tab-hidden
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resolvedDpr = Math.min(dpr ?? window.devicePixelRatio ?? 1, MAX_DPR);
    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let rafId = 0;
    let lastTime = 0;
    let isVisible = true;
    let containerWidth = container.clientWidth;
    let containerHeight = container.clientHeight;
    let currentValue = 0;
    let targetValue = 0;

    const frame = (now: number) => {
      rafId = 0;
      if (!isVisible || document.hidden) return;

      const rawDt = lastTime ? (now - lastTime) / 1000 : DEFAULT_FRAME_DELTA;
      const dt = Math.min(rawDt, MAX_DELTA_TIME);
      lastTime = now;

      const damp = 1 - Math.exp(-dt / SMOOTHING_TIME_CONSTANT);
      currentValue += (targetValue - currentValue) * damp;

      // TODO: render frame using containerWidth, containerHeight, resolvedDpr, currentValue
      void resolvedDpr;
      void containerWidth;
      void containerHeight;

      const needsUpdate = !reducedMotion && Math.abs(targetValue - currentValue) > 0.001;
      if (needsUpdate) {
        rafId = requestAnimationFrame(frame);
      }
    };

    const wake = () => {
      if (!rafId && isVisible && !document.hidden && !reducedMotion) {
        rafId = requestAnimationFrame(frame);
      }
    };

    let resizeCommitTimer: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      containerWidth = container.clientWidth;
      containerHeight = container.clientHeight;
      // Update cheap projection/aspect immediately; debounce heavy GPU framebuffer setSize(w, h, false) + render()
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      resizeCommitTimer = window.setTimeout(() => {
        resizeCommitTimer = null;
        wake();
      }, 120);
      wake();
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible) {
        lastTime = 0;
        wake();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
    intersectionObserver.observe(container);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        lastTime = 0;
        wake();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handlePointerEnter = () => {
      targetValue = 1;
      wake();
    };
    const handlePointerLeave = () => {
      targetValue = 0;
      wake();
    };
    container.addEventListener("pointerenter", handlePointerEnter, { passive: true });
    container.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    wake();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeCommitTimer !== null) window.clearTimeout(resizeCommitTimer);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      container.removeEventListener("pointerenter", handlePointerEnter);
      container.removeEventListener("pointerleave", handlePointerLeave);
      // TODO: if using WebGL/Three.js, dispose geometries/materials/textures/renderer
      // and call loseContext() only when !canvas.isConnected
    };
  }, [dpr]);

  return (
    <div
      ref={containerRef}
      className={className ? \`\${styles.container} \${className}\` : styles.container}
      style={style}
    />
  );
}

export default ${pascalName};
`;

  const readmeMd = `# ${label}

TODO: One sentence describing what this component looks like and does.

## Usage

\`\`\`tsx
import { ${pascalName} } from "./${slug}";

export default function Example() {
  return (
    <div style={{ width: "100%", height: "100vh" }}>
      <${pascalName} />
    </div>
  );
}
\`\`\`
`;

  return {
    "index.tsx": indexTsx,
    "config.ts": configTs,
    "meta.ts": metaTs,
    "styles.module.css": containerCss,
    "README.md": readmeMd,
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const slug = (args.name || "").trim().toLowerCase();
  const type = (args.type || "effect").trim().toLowerCase();
  const sizing = (args.sizing || "any").trim().toLowerCase();
  const category = (args.category || "hero-sections").trim().toLowerCase();
  const subtitle = (args.subtitle || "TODO: Plain Functional Subtitle").trim();

  if (!slug || !SLUG_PATTERN.test(slug)) {
    console.error('Error: --name must be kebab-case (e.g. --name="aurora-wave").');
    process.exit(1);
  }
  if (!VALID_TYPES.has(type)) {
    console.error(`Error: --type must be one of: ${[...VALID_TYPES].join(", ")}.`);
    process.exit(1);
  }
  if (!VALID_SIZINGS.has(sizing)) {
    console.error(`Error: --sizing must be one of: ${[...VALID_SIZINGS].join(", ")}.`);
    process.exit(1);
  }

  const targetDir = path.join(COMPONENTS_DIR, slug);
  if (fs.existsSync(targetDir)) {
    console.error(`Error: component folder already exists: ${targetDir}`);
    process.exit(1);
  }

  const pascalName = toPascalCase(slug);
  const label = toTitleCase(slug);
  const files = buildTemplates({
    slug,
    pascalName,
    label,
    subtitle,
    category,
    type,
    sizing,
    today: getTodayIso(),
  });

  fs.mkdirSync(targetDir, { recursive: true });
  for (const [filename, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(targetDir, filename), content, "utf8");
  }

  console.log(`Created ${pascalName} at src/components/${slug}/`);
  for (const filename of Object.keys(files)) {
    console.log(`  - ${filename}`);
  }
}

main();
