import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, "..");
const COMPONENTS_DIR = path.join(ROOT_DIR, "src/components");
const PUBLIC_COMPONENTS_DIR = path.join(ROOT_DIR, "public/components");
const REGISTRY_DIR = path.join(ROOT_DIR, "src/lib/registry");
const OUTPUT_DIR = path.join(REGISTRY_DIR, "sources");

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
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

async function highlightCode(code, lang) {
  if (codeToHtml) {
    try {
      return await codeToHtml(code, {
        lang,
        theme: "vesper",
      });
    } catch {
      // Shiki parse fallback
    }
  }
  return `<pre class="shiki vesper" style="background-color:#101010;color:#ffffff;padding:1rem;overflow-x:auto;"><code>${escapeHtml(code)}</code></pre>`;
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
const existingSourceFiles = fs.readdirSync(OUTPUT_DIR);
for (const file of existingSourceFiles) {
  if (file === ".gitkeep" || !file.endsWith(".ts")) continue;
  const slug = file.replace(/\.ts$/, "");
  if (!activeSlugs.has(slug)) {
    fs.unlinkSync(path.join(OUTPUT_DIR, file));
    console.log(`[generate-source-map] Removed stale source file: ${file}`);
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
  if (meta && typeof meta === "object") {
    discoveredComponents.push({ slug, meta });
  }

  const rawSource = fs.readFileSync(indexPath, "utf8");
  const highlightedHtml = await highlightCode(rawSource, "tsx");

  const declaredFiles =
    meta && Array.isArray(meta.files) && meta.files.length > 0 ? meta.files : ["index.tsx"];
  const bundledFiles = declaredFiles
    .map((relFile) => {
      const absPath = path.join(compDir, relFile);
      if (!fs.existsSync(absPath)) return null;
      return {
        name: relFile.replace(/\\/g, "/"),
        content: fs.readFileSync(absPath, "utf8").replace(/\r\n/g, "\n"),
      };
    })
    .filter(Boolean);

  const filesInDir = fs.readdirSync(compDir);
  const glslFiles = filesInDir.filter((f) => f.endsWith(".glsl"));
  let glslExport = "";

  if (glslFiles.length > 0) {
    const glslParts = glslFiles
      .map((f) => {
        const content = fs.readFileSync(path.join(compDir, f), "utf8");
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
${glslExport}`;

  fs.writeFileSync(path.join(OUTPUT_DIR, `${slug}.ts`), fileContent, "utf8");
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

const componentImportsSource = `// AUTO-GENERATED. Do not edit. Run \`node scripts/generate-source-map.mjs\` to regenerate.
"use client";

import dynamic from "next/dynamic";
import React from "react";
import type { ShowcaseComponentProps } from "@/lib/engine/types";
import { StageLoadingFallback } from "@/site/showcase/StageLoadingFallback";

export const COMPONENT_IMPORTS: Record<string, React.ComponentType<ShowcaseComponentProps>> = {
${importEntries}
};
`;

fs.writeFileSync(path.join(REGISTRY_DIR, "component-imports.ts"), componentImportsSource, "utf8");

// 2. Auto-generate src/lib/registry/generated-meta.ts
const metaImportLines = orderedComponents
  .map(
    ({ slug }) => `import { meta as ${toSafeIdentifier(slug)} } from "@/components/${slug}/meta";`,
  )
  .join("\n");

const orderedIdentifiers = orderedComponents
  .map(({ slug }) => {
    const id = toSafeIdentifier(slug);
    const extra = [];
    if (fs.existsSync(path.join(PUBLIC_COMPONENTS_DIR, slug, "preview-poster.webp"))) {
      extra.push(`posterSrc: "/components/${slug}/preview-poster.webp"`);
    }
    if (fs.existsSync(path.join(PUBLIC_COMPONENTS_DIR, slug, "preview.mp4"))) {
      extra.push(`videoSrc: "/components/${slug}/preview.mp4"`);
    }
    if (extra.length > 0) {
      return `  { ${extra.join(", ")}, ...${id} },`;
    }
    return `  ${id},`;
  })
  .join("\n");

const generatedMetaSource = `// AUTO-GENERATED. Do not edit. Run \`node scripts/generate-source-map.mjs\` to regenerate.
import type { ComponentDetail } from "./types";

${metaImportLines}

const ORDERED_DETAILS = [
${orderedIdentifiers}
] as ComponentDetail[];

export const COMPONENT_DETAILS: Record<string, ComponentDetail> = Object.fromEntries(
  ORDERED_DETAILS.map((detail) => [detail.slug, detail]),
);
`;

fs.writeFileSync(path.join(REGISTRY_DIR, "generated-meta.ts"), generatedMetaSource, "utf8");

// 3. Auto-generate src/lib/registry/search-index.ts
const searchItems = orderedComponents.map(({ slug, meta }) => ({
  slug: meta.slug || slug,
  label: meta.label || meta.name || slug,
  desc: meta.desc || meta.description || "",
  tags: Array.isArray(meta.tags) ? meta.tags : [],
}));

const searchIndexSource = `// AUTO-GENERATED. Do not edit. Run \`node scripts/generate-source-map.mjs\` to regenerate.
export interface SearchIndexItem {
  slug: string;
  label: string;
  desc: string;
  tags: string[];
}

export const SEARCH_INDEX: SearchIndexItem[] = ${JSON.stringify(searchItems, null, 2)};
`;

fs.writeFileSync(path.join(REGISTRY_DIR, "search-index.ts"), searchIndexSource, "utf8");

console.log(
  `[generate-source-map] Generated ${generatedCount} source maps + component-imports.ts, generated-meta.ts, search-index.ts`,
);
