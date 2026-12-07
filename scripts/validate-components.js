const fs = require("node:fs");
const path = require("node:path");

const ROOT_DIR = path.resolve(__dirname, "..");
const COMPONENTS_DIR = path.join(ROOT_DIR, "src", "components");

const CODE_EXTENSIONS = new Set([".ts", ".tsx"]);
const REQUIRED_META_FIELDS = [
  "name",
  "slug",
  "description",
  "type",
  "sizing",
  "peerDependencies",
  "files",
  "added",
];

// ponytail: regex-based static checks cover Section 5.1 without adding a TypeScript AST parser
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
    } else if (CODE_EXTENSIONS.has(path.extname(entry.name))) {
      results.push(fullPath);
    }
  }
  return results;
}

function parseMetaFilesArray(metaSource) {
  const match = metaSource.match(/\bfiles\s*:\s*\[([\s\S]*?)\]/);
  if (!match) return null;
  const items = [];
  const itemRe = /["']([^"']+)["']/g;
  let itemMatch = itemRe.exec(match[1]);
  while (itemMatch) {
    items.push(itemMatch[1]);
    itemMatch = itemRe.exec(match[1]);
  }
  return items;
}

function validateComponent(slug) {
  const componentDir = path.join(COMPONENTS_DIR, slug);
  const issues = [];

  const metaPath = path.join(componentDir, "meta.ts");
  if (!fs.existsSync(metaPath)) {
    issues.push("missing meta.ts");
  } else {
    const metaSource = fs.readFileSync(metaPath, "utf8");
    const missingFields = REQUIRED_META_FIELDS.filter(
      (field) => !new RegExp(`\\b${field}\\s*:`).test(metaSource),
    );
    if (missingFields.length > 0) {
      issues.push(`meta.ts missing: ${missingFields.join(", ")}`);
    }

    const declaredFiles = parseMetaFilesArray(metaSource);
    if (declaredFiles) {
      const missingFiles = declaredFiles.filter(
        (relFile) => !fs.existsSync(path.join(componentDir, relFile)),
      );
      if (missingFiles.length > 0) {
        issues.push(`meta.files missing on disk: ${missingFiles.join(", ")}`);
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

function main() {
  if (!fs.existsSync(COMPONENTS_DIR)) {
    console.error(`Components directory not found: ${COMPONENTS_DIR}`);
    process.exit(1);
  }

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
    const issues = validateComponent(slug);
    const label = slug.padEnd(padWidth);
    if (issues.length === 0) {
      passedCount += 1;
      console.log(`✓ ${label}  PASS`);
    } else {
      console.log(`✗ ${label}  ${issues.join(" | ")}`);
    }
  }

  console.log(`\nSummary: ${passedCount}/${slugs.length} components passing`);
  if (passedCount < slugs.length) {
    process.exit(1);
  }
}

main();
