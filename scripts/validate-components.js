const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

const ROOT_DIR = path.resolve(__dirname, "..");
const COMPONENTS_DIR = path.join(ROOT_DIR, "src", "components");

const CODE_EXTENSIONS = new Set([".ts", ".tsx"]);

const DEPRECATED_META_FIELDS = [
  "desc",
  "description",
  "overview",
  "techStack",
  "useCases",
  "engineeringNotes",
  "codeUsage",
  "subtype",
];

const BANNED_BUZZWORDS_RE =
  /\b(bespoke|seamless|seamlessly|elevate|elevated|crafted|leveraging|cinematic|stunning|delightful|effortless|effortlessly|cutting-edge|next-gen|ultra-smooth)\b/i;
const EM_DASH_RE = /[—–]/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const OUTSIDE_IMPORT_RE = /(?:from\s+["'](?:\.\.\/\.\.|@\/)|import\s*\(\s*["'](?:\.\.\/\.\.|@\/))/;
const WINDOW_SIZE_RE = /\bwindow\.inner(?:Width|Height)\b/;
const WEBGL_CONTEXT_RE =
  /(?:\.getContext\s*\(\s*["'](?:webgl|webgl2|experimental-webgl)["']|new\s+THREE\.WebGLRenderer\b)/;
const LOSE_CONTEXT_RE = /\bloseContext\s*\(/;
const THREE_CONSTRUCTOR_RE = /\bnew\s+THREE\./;
const DISPOSE_RE = /\.dispose\s*\(/;
const WINDOW_WHEEL_RE = /\bwindow\.addEventListener\s*\(\s*["']wheel["']/;
const CAPTURE_SCROLL_RE = /\bcaptureScroll\b/;
const REDUCED_MOTION_RE = /prefers-reduced-motion/;
const CONTINUOUS_STATE_RE =
  /const\s+\[\s*(?:scroll(?:Y|X|Progress|Offset|Pos)|mouse(?:X|Y|Pos|Position)|pointer(?:X|Y|Pos|Position)|cursor(?:X|Y|Pos|Position)|velocity|progress)\b[^\]]*\]\s*=\s*useState\b/;

function collectCodeFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectCodeFiles(fullPath));
    } else if (CODE_EXTENSIONS.has(path.extname(entry.name)) && entry.name !== "meta.ts") {
      results.push(fullPath);
    }
  }
  return results;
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

function collectAuthoredProse(meta) {
  const prose = [];
  const push = (label, val) => {
    if (typeof val === "string" && val.trim()) prose.push([label, val]);
  };
  push("subtitle", meta.subtitle);
  push("intro", meta.intro);
  push("touch", meta.touch);
  if (meta.accessibility) {
    push("accessibility.reducedMotion", meta.accessibility.reducedMotion);
    push("accessibility.keyboard", meta.accessibility.keyboard);
    push("accessibility.screenReader", meta.accessibility.screenReader);
  }
  for (const field of ["goodFor", "notFor", "goodToKnow", "howItWorks"]) {
    if (Array.isArray(meta[field])) {
      meta[field].forEach((item, idx) => push(`${field}[${idx}]`, item));
    }
  }
  if (meta.dependencyNotes && typeof meta.dependencyNotes === "object") {
    for (const [pkg, note] of Object.entries(meta.dependencyNotes)) {
      push(`dependencyNotes.${pkg}`, note);
    }
  }
  return prose;
}

function validateComponent(slug, extractPropsFromConfig) {
  const componentDir = path.join(COMPONENTS_DIR, slug);
  const issues = [];

  const indexPath = path.join(componentDir, "index.tsx");
  if (!fs.existsSync(indexPath)) {
    issues.push("missing index.tsx");
  } else {
    const firstLine = fs.readFileSync(indexPath, "utf8").split(/\r?\n/, 1)[0]?.trim() ?? "";
    if (!/^["']use client["'];?$/.test(firstLine)) {
      issues.push('index.tsx missing "use client" on line 1');
    }
  }

  const metaPath = path.join(componentDir, "meta.ts");
  if (!fs.existsSync(metaPath)) {
    issues.push("missing meta.ts");
  } else {
    let meta = null;
    try {
      meta = loadMeta(metaPath);
    } catch (err) {
      issues.push(`failed to parse meta.ts (${err.message})`);
    }

    if (meta && typeof meta === "object") {
      // 1. Reject deprecated legacy fields
      const foundDeprecated = DEPRECATED_META_FIELDS.filter((f) => f in meta);
      if (foundDeprecated.length > 0) {
        issues.push(`meta.ts has deprecated fields: ${foundDeprecated.join(", ")}`);
      }
      if (Array.isArray(meta.controls)) {
        const badControls = meta.controls
          .filter((c) => c && ("description" in c || "desc" in c))
          .map((c) => c.key);
        if (badControls.length > 0) {
          issues.push(`controls have deprecated desc/description: ${badControls.join(", ")}`);
        }
      }

      // 2. Required strict ComponentMeta fields
      const requiredStrings = [
        "id",
        "slug",
        "name",
        "label",
        "subtitle",
        "category",
        "type",
        "added",
        "intro",
        "sizing",
        "touch",
      ];
      const missingStrings = requiredStrings.filter(
        (f) => typeof meta[f] !== "string" || meta[f].trim().length === 0,
      );
      if (missingStrings.length > 0) {
        issues.push(`meta.ts missing: ${missingStrings.join(", ")}`);
      }
      if (typeof meta.added === "string" && !ISO_DATE_RE.test(meta.added)) {
        issues.push(`meta.added must be YYYY-MM-DD (got "${meta.added}")`);
      }
      if (!Array.isArray(meta.interactions) || meta.interactions.length === 0) {
        issues.push("meta.interactions must be a non-empty array");
      }
      if (!Array.isArray(meta.goodFor) || meta.goodFor.length === 0) {
        issues.push("meta.goodFor must be a non-empty array");
      }
      if (!Array.isArray(meta.goodToKnow) || meta.goodToKnow.length === 0) {
        issues.push("meta.goodToKnow must be a non-empty array");
      }
      if (
        !meta.performance ||
        typeof meta.performance.pausesOffscreen !== "boolean" ||
        !meta.performance.phoneLoad
      ) {
        issues.push("meta.performance incomplete");
      }
      if (
        !meta.accessibility ||
        !meta.accessibility.reducedMotion ||
        !meta.accessibility.keyboard ||
        !meta.accessibility.screenReader
      ) {
        issues.push("meta.accessibility incomplete");
      }

      // 3. Files exist on disk
      if (!Array.isArray(meta.files) || meta.files.length === 0) {
        issues.push("meta.files must be a non-empty array");
      } else {
        const missingFiles = meta.files.filter(
          (relFile) => !fs.existsSync(path.join(componentDir, relFile)),
        );
        if (missingFiles.length > 0) {
          issues.push(`meta.files missing on disk: ${missingFiles.join(", ")}`);
        }
      }

      // 4. dependencyNotes <-> peerDependencies parity
      const peerKeys = Object.keys(meta.peerDependencies ?? {}).filter(
        (pkg) => pkg !== "react" && pkg !== "react-dom",
      );
      const noteKeys = Object.keys(meta.dependencyNotes ?? {});
      const missingNotes = peerKeys.filter((pkg) => !noteKeys.includes(pkg));
      const orphanNotes = noteKeys.filter((pkg) => !peerKeys.includes(pkg));
      if (missingNotes.length > 0) {
        issues.push(`missing dependencyNotes for: ${missingNotes.join(", ")}`);
      }
      if (orphanNotes.length > 0) {
        issues.push(`orphan dependencyNotes not in peerDependencies: ${orphanNotes.join(", ")}`);
      }

      // 5. Writing rules (no em dashes, no banned buzzwords)
      const proseEntries = collectAuthoredProse(meta);
      for (const [field, text] of proseEntries) {
        if (EM_DASH_RE.test(text)) {
          issues.push(`em/en dash in ${field}`);
        }
        const buzzMatch = text.match(BANNED_BUZZWORDS_RE);
        if (buzzMatch) {
          issues.push(`banned buzzword "${buzzMatch[1]}" in ${field}`);
        }
      }

      // 6. AST prop & controls parity
      const extractedProps = extractPropsFromConfig(componentDir, meta);
      const propKeys = new Set(extractedProps.map((p) => p.key));
      const missingJsDoc = extractedProps
        .filter((p) => !p.description || !p.description.trim())
        .map((p) => p.key);
      if (missingJsDoc.length > 0) {
        issues.push(`props missing JSDoc in config.ts: ${missingJsDoc.join(", ")}`);
      }
      if (Array.isArray(meta.controls)) {
        const unknownControls = meta.controls.filter((c) => !propKeys.has(c.key)).map((c) => c.key);
        if (unknownControls.length > 0) {
          issues.push(`controls not in *Props: ${unknownControls.join(", ")}`);
        }
      }
    }
  }

  const codeFiles = collectCodeFiles(componentDir);
  const combinedSource = codeFiles.map((filePath) => fs.readFileSync(filePath, "utf8")).join("\n");

  if (OUTSIDE_IMPORT_RE.test(combinedSource)) {
    issues.push("has outside imports (../.. or @/)");
  }
  if (WINDOW_SIZE_RE.test(combinedSource)) {
    issues.push("uses window.innerWidth/Height");
  }
  if (WEBGL_CONTEXT_RE.test(combinedSource) && !LOSE_CONTEXT_RE.test(combinedSource)) {
    issues.push("WebGL without loseContext()");
  }
  if (THREE_CONSTRUCTOR_RE.test(combinedSource) && !DISPOSE_RE.test(combinedSource)) {
    issues.push("Three.js without dispose()");
  }
  if (WINDOW_WHEEL_RE.test(combinedSource) && !CAPTURE_SCROLL_RE.test(combinedSource)) {
    issues.push("global wheel listener without captureScroll");
  }
  if (!REDUCED_MOTION_RE.test(combinedSource)) {
    issues.push("missing prefers-reduced-motion");
  }
  if (CONTINUOUS_STATE_RE.test(combinedSource)) {
    issues.push("useState for continuous value");
  }

  // Enforce seamless resize inside Split-Stage: no w-screen, and ResizeObserver calling setSize() must render synchronously
  if (/\bw-screen\b/.test(combinedSource)) {
    issues.push("uses w-screen instead of w-full");
  }
  const resizeObserverBlocks =
    combinedSource.match(/new\s+ResizeObserver\s*\([\s\S]*?\}\s*\)/g) ?? [];
  const hasBlindSetSize = resizeObserverBlocks.some(
    (block) => /renderer\.setSize\s*\(/.test(block) && !/\.render\s*\(/.test(block),
  );
  if (hasBlindSetSize) {
    issues.push("ResizeObserver calls renderer.setSize() without immediate render()");
  }

  return issues;
}

async function main() {
  if (!fs.existsSync(COMPONENTS_DIR)) {
    console.error(`Components directory not found: ${COMPONENTS_DIR}`);
    process.exit(1);
  }

  const { extractPropsFromConfig } = await import("./lib/docs-compiler.mjs");

  const filterSlug = process.argv[2]?.trim();
  let slugs = fs
    .readdirSync(COMPONENTS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  if (filterSlug) {
    if (!slugs.includes(filterSlug)) {
      console.error(`Component not found: ${filterSlug}`);
      process.exit(1);
    }
    slugs = [filterSlug];
  }

  const padWidth = Math.max(...slugs.map((slug) => slug.length), 10);
  let passedCount = 0;

  for (const slug of slugs) {
    const issues = validateComponent(slug, extractPropsFromConfig);
    const label = slug.padEnd(padWidth);
    if (issues.length === 0) {
      passedCount += 1;
      console.log(`✓ ${label}  PASS`);
    } else {
      console.log(`✗ ${label}  ${issues.join(" | ")}`);
    }
  }

  console.log(`\n${passedCount}/${slugs.length} components passed.`);
  if (passedCount !== slugs.length) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
