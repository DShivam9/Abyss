import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";

import {
  compileComponentMarkdown,
  compileLlmsTxt,
  extractPropsFromConfig,
  measureBundleWeight,
  readSiteUrl,
} from "./lib/docs-compiler.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, "..");
const COMPONENTS_DIR = path.join(ROOT_DIR, "src/components");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const PUBLIC_COMPONENTS_DIR = path.join(PUBLIC_DIR, "components");
const REGISTRY_DIR = path.join(ROOT_DIR, "src/lib/registry");
const OUTPUT_DIR = path.join(REGISTRY_DIR, "sources");

const CHECK_MODE = process.argv.includes("--check");
const SITE_URL = readSiteUrl(ROOT_DIR);

if (!CHECK_MODE && !fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const driftedFiles = [];

function normalizeNewlines(text) {
  return String(text).replace(/\r\n/g, "\n");
}

function writeOrCheck(filePath, content) {
  const next = normalizeNewlines(content);
  const exists = fs.existsSync(filePath);
  const current = exists ? normalizeNewlines(fs.readFileSync(filePath, "utf8")) : null;

  if (CHECK_MODE) {
    if (!exists || current !== next) {
      driftedFiles.push(path.relative(ROOT_DIR, filePath).replace(/\\/g, "/"));
    }
    return;
  }

  if (current === next) return;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, next, "utf8");
}

let codeToHtml = null;
try {
  const shikiModule = await import("shiki");
  codeToHtml = shikiModule.codeToHtml;
} catch (err) {
  console.warn(
    `[generate-source-map] Note: shiki module not found (${err.message}). Using fallback code wrapper.`,
  );
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

const ABYSS_CODE_THEME = {
  name: "abyss-obsidian",
  type: "dark",
  colors: {
    "editor.background": "#111111",
    "editor.foreground": "#00E5FF",
  },
  tokenColors: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "#454C5B", fontStyle: "italic" },
    },
    {
      scope: ["punctuation", "meta.brace", "keyword.operator"],
      settings: { foreground: "#586174" },
    },
    {
      scope: [
        "keyword",
        "keyword.control",
        "storage.type",
        "storage.modifier",
        "entity.name.function",
        "support.function",
        "meta.function-call",
        "entity.name.tag",
        "support.class.component",
        "entity.name.type",
        "support.type",
        "variable.other.constant",
      ],
      settings: { foreground: "#10F5A8" },
    },
    {
      scope: [
        "string",
        "string.quoted",
        "string.template",
        "punctuation.definition.string",
        "constant.other",
        "variable",
        "variable.other",
        "variable.other.readwrite",
        "variable.other.object",
        "variable.parameter",
        "variable.other.property",
        "meta.object-literal.key",
      ],
      settings: { foreground: "#00E5FF" },
    },
    {
      scope: [
        "constant.numeric",
        "constant.language",
        "variable.language",
        "entity.other.attribute-name",
      ],
      settings: { foreground: "#F2F4F8" },
    },
  ],
};

async function highlightCode(code, lang) {
  if (codeToHtml) {
    try {
      return await codeToHtml(code, {
        lang,
        theme: ABYSS_CODE_THEME,
      });
    } catch {
      // Shiki parse fallback
    }
  }
  return `<pre class="shiki abyss-obsidian" style="background-color:#111111;color:#F2F2F2;padding:1rem;overflow-x:auto;"><code>${escapeHtml(code)}</code></pre>`;
}

function loadMeta(metaPath) {
  const source = fs.readFileSync(metaPath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const sandbox = { exports: {}, module: { exports: {} } };
  vm.runInNewContext(transpiled.outputText, sandbox, { filename: metaPath });
  return sandbox.module.exports.meta ?? sandbox.exports.meta;
}

function toSafeIdentifier(slug) {
  const camel = slug.replace(/-([a-z0-9])/g, (_, ch) => ch.toUpperCase());
  return /^[0-9]/.test(camel) ? `_${camel}` : camel;
}

const entries = fs
  .readdirSync(COMPONENTS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .sort((a, b) => a.name.localeCompare(b.name));

const activeSlugs = new Set(entries.map((entry) => entry.name));

// Clean up stale source files for removed components
if (fs.existsSync(OUTPUT_DIR)) {
  const existingSourceFiles = fs.readdirSync(OUTPUT_DIR);
  for (const file of existingSourceFiles) {
    if (file === ".gitkeep" || !file.endsWith(".ts")) continue;
    const slug = file.replace(/\.ts$/, "");
    if (!activeSlugs.has(slug)) {
      const stalePath = path.join(OUTPUT_DIR, file);
      if (CHECK_MODE) {
        driftedFiles.push(path.relative(ROOT_DIR, stalePath).replace(/\\/g, "/"));
      } else {
        fs.unlinkSync(stalePath);
        console.log(`[generate-source-map] Removed stale source file: ${file}`);
      }
    }
  }
}

let generatedCount = 0;
const discoveredComponents = [];

for (const entry of entries) {
  const slug = entry.name;
  const compDir = path.join(COMPONENTS_DIR, slug);
  const indexPath = path.join(compDir, "index.tsx");
  const metaPath = path.join(compDir, "meta.ts");

  if (!fs.existsSync(indexPath)) {
    console.warn(`[generate-source-map] Warning: No index.tsx found for slug "${slug}". Skipping.`);
    continue;
  }

  const meta = fs.existsSync(metaPath) ? loadMeta(metaPath) : null;
  const rawSource = normalizeNewlines(fs.readFileSync(indexPath, "utf8"));
  const highlightedHtml = await highlightCode(rawSource, "tsx");

  const declaredFiles =
    meta && Array.isArray(meta.files) && meta.files.length > 0 ? meta.files : ["index.tsx"];
  const bundledFiles = declaredFiles
    .map((relFile) => {
      const absPath = path.join(compDir, relFile);
      if (!fs.existsSync(absPath)) return null;
      return {
        name: relFile.replace(/\\/g, "/"),
        content: normalizeNewlines(fs.readFileSync(absPath, "utf8")),
      };
    })
    .filter(Boolean);

  const props = meta ? extractPropsFromConfig(compDir, meta) : [];
  const bundleWeight = measureBundleWeight(bundledFiles, meta?.peerDependencies);

  let markdownDocs = "";
  if (meta && typeof meta === "object") {
    markdownDocs = compileComponentMarkdown({
      slug,
      meta,
      props,
      bundleWeight,
      siteUrl: SITE_URL,
    });

    writeOrCheck(path.join(compDir, "README.md"), markdownDocs);
    writeOrCheck(path.join(PUBLIC_COMPONENTS_DIR, slug, "docs.md"), markdownDocs);

    discoveredComponents.push({ slug, meta, props, bundleWeight });
  }

  const filesInDir = fs.readdirSync(compDir);
  const glslFiles = filesInDir.filter((f) => f.endsWith(".glsl"));
  let glslExport = "";

  if (glslFiles.length > 0) {
    const glslParts = glslFiles
      .map((f) => {
        const content = normalizeNewlines(fs.readFileSync(path.join(compDir, f), "utf8"));
        return `// --- ${f} ---\n${content}`;
      })
      .join("\n\n");

    const highlightedGlsl = await highlightCode(glslParts, "glsl");

    glslExport = `\nexport const glslSource = ${JSON.stringify(glslParts)};\nexport const glslHtml = ${JSON.stringify(highlightedGlsl)};\n`;
  }

  const fileContent = `// AUTO-GENERATED. Do not edit. Run \`node scripts/generate-source-map.mjs\` to regenerate.
export const source = ${JSON.stringify(rawSource)};
export const html = ${JSON.stringify(highlightedHtml)};
export const files = ${JSON.stringify(bundledFiles)};
export const markdownDocs = ${JSON.stringify(markdownDocs)};
${glslExport}`;

  writeOrCheck(path.join(OUTPUT_DIR, `${slug}.ts`), fileContent);
  generatedCount++;
}

// Order newest first by numeric id descending, fallback to added date descending, then slug
const orderedComponents = [...discoveredComponents].sort((a, b) => {
  const idDiff = (Number(b.meta.id) || 0) - (Number(a.meta.id) || 0);
  if (idDiff !== 0) return idDiff;
  const dateDiff = String(b.meta.added || "").localeCompare(String(a.meta.added || ""));
  if (dateDiff !== 0) return dateDiff;
  return a.slug.localeCompare(b.slug);
});

// 1. Auto-generate src/lib/registry/component-imports.ts
const importEntries = orderedComponents
  .map(
    ({ slug }) =>
      `  ${JSON.stringify(slug)}: dynamic(() => import("@/components/${slug}"), {\n    ssr: false,\n    loading: StageLoadingFallback,\n  }),`,
  )
  .join("\n");

const loaderEntries = orderedComponents
  .map(({ slug }) => `  ${JSON.stringify(slug)}: () => import("@/components/${slug}"),`)
  .join("\n");

const componentImportsSource = `// AUTO-GENERATED. Do not edit. Run \`node scripts/generate-source-map.mjs\` to regenerate.
"use client";

import dynamic from "next/dynamic";
import React from "react";
import type { ShowcaseComponentProps } from "@/lib/engine/types";
import { StageLoadingFallback } from "@/site/showcase/StageLoadingFallback";

const COMPONENT_LOADERS: Record<string, () => Promise<unknown>> = {
${loaderEntries}
};

const PREFETCHED_SLUGS = new Set<string>();

/** Warm a component's dynamic JS chunk on hover/focus before route navigation lands. */
export function prefetchComponent(slug: string): void {
  if (PREFETCHED_SLUGS.has(slug)) return;
  const loader = COMPONENT_LOADERS[slug];
  if (!loader) return;
  PREFETCHED_SLUGS.add(slug);
  void loader().catch(() => {
    PREFETCHED_SLUGS.delete(slug);
  });
}

export const COMPONENT_IMPORTS: Record<string, React.ComponentType<ShowcaseComponentProps>> = {
${importEntries}
};
`;

writeOrCheck(path.join(REGISTRY_DIR, "component-imports.ts"), componentImportsSource);

// 2. Auto-generate src/lib/registry/generated-meta.ts
const metaImportLines = orderedComponents
  .map(
    ({ slug }) => `import { meta as ${toSafeIdentifier(slug)} } from "@/components/${slug}/meta";`,
  )
  .join("\n");

const mediaManifestPath = path.join(PUBLIC_COMPONENTS_DIR, "media-manifest.json");
let mediaManifestFiles = {};
if (fs.existsSync(mediaManifestPath)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(mediaManifestPath, "utf8"));
    if (parsed && typeof parsed.files === "object" && parsed.files !== null) {
      mediaManifestFiles = parsed.files;
    }
  } catch {
    mediaManifestFiles = {};
  }
}

function hasComponentMedia(slug, fileName) {
  return (
    fs.existsSync(path.join(PUBLIC_COMPONENTS_DIR, slug, fileName)) ||
    Boolean(mediaManifestFiles[`components/${slug}/${fileName}`])
  );
}

const orderedIdentifiers = orderedComponents
  .map(({ slug, props, bundleWeight }) => {
    const id = toSafeIdentifier(slug);
    const mediaDefaults = [];
    if (hasComponentMedia(slug, "preview-poster.webp")) {
      mediaDefaults.push(`posterSrc: "/components/${slug}/preview-poster.webp"`);
    }
    if (hasComponentMedia(slug, "preview.mp4")) {
      mediaDefaults.push(`videoSrc: "/components/${slug}/preview.mp4"`);
    }
    const prefix = mediaDefaults.length > 0 ? `${mediaDefaults.join(", ")}, ` : "";
    return `  { ${prefix}...${id}, props: ${JSON.stringify(props)}, bundleWeight: ${JSON.stringify(bundleWeight)} },`;
  })
  .join("\n");

const generatedMetaSource = `// AUTO-GENERATED. Do not edit. Run \`node scripts/generate-source-map.mjs\` to regenerate.
import type { ComponentDetail } from "./types";

${metaImportLines}

const DEFAULT_MEDIA_URL = "https://pub-b2f0f60e3b9d480b93546548ebce63ca.r2.dev";
const MEDIA_BASE = (
  process.env.NEXT_PUBLIC_MEDIA_URL ||
  (process.env.NODE_ENV === "production" ? DEFAULT_MEDIA_URL : "")
).replace(/\\/+$/, "");

function resolveMediaPath(src?: string): string | undefined {
  if (!src || !MEDIA_BASE || src.startsWith("http")) return src;
  const normalized = src.startsWith("/") ? src : \`/\${src}\`;
  return normalized.startsWith("/components/") ? \`\${MEDIA_BASE}\${normalized}\` : src;
}

const ORDERED_DETAILS = (
  [
${orderedIdentifiers}
  ] as ComponentDetail[]
).map((detail) => ({
  ...detail,
  filename: resolveMediaPath(detail.filename) ?? detail.filename,
  posterSrc: resolveMediaPath(detail.posterSrc),
  videoSrc: resolveMediaPath(detail.videoSrc),
}));

export const COMPONENT_DETAILS: Record<string, ComponentDetail> = Object.fromEntries(
  ORDERED_DETAILS.map((detail) => [detail.slug, detail]),
);
`;

writeOrCheck(path.join(REGISTRY_DIR, "generated-meta.ts"), generatedMetaSource);

// 3. Auto-generate src/lib/registry/search-index.ts
const searchItems = orderedComponents.map(({ slug, meta }) => ({
  slug: meta.slug || slug,
  label: meta.label || meta.name || slug,
  subtitle: meta.subtitle || "",
  desc: meta.intro || "",
  tags: Array.isArray(meta.tags) ? meta.tags : [],
}));

const searchIndexSource = `// AUTO-GENERATED. Do not edit. Run \`node scripts/generate-source-map.mjs\` to regenerate.
export interface SearchIndexItem {
  slug: string;
  label: string;
  subtitle?: string;
  desc: string;
  tags: string[];
}

export const SEARCH_INDEX: SearchIndexItem[] = ${JSON.stringify(searchItems, null, 2)};
`;

writeOrCheck(path.join(REGISTRY_DIR, "search-index.ts"), searchIndexSource);

// 4. Auto-generate public/llms.txt
const llmsTxt = compileLlmsTxt(orderedComponents, SITE_URL);
writeOrCheck(path.join(PUBLIC_DIR, "llms.txt"), llmsTxt);

if (CHECK_MODE) {
  if (driftedFiles.length > 0) {
    console.error(
      `[generate-source-map] Drift detected in ${driftedFiles.length} generated file(s):`,
    );
    for (const file of driftedFiles) {
      console.error(`  - ${file}`);
    }
    console.error("Run `npm run generate:sources` to refresh generated docs and registry files.");
    process.exit(1);
  }
  console.log(
    `[generate-source-map] Check passed: ${generatedCount} components and all generated docs are in sync.`,
  );
} else {
  console.log(
    `[generate-source-map] Generated ${generatedCount} source maps, README.md, public docs.md, llms.txt + registry files.`,
  );
}
