const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

const ROOT_DIR = path.resolve(__dirname, "..");
const COMPONENTS_DIR = path.join(ROOT_DIR, "src", "components");
const OUTPUT_DIR = path.join(ROOT_DIR, "public", "r");
const PACKAGE_JSON_PATH = path.join(ROOT_DIR, "package.json");

const REQUIRED_META_FIELDS = ["name", "slug", "type", "sizing", "files", "added"];

function buildRegistryDocs(meta) {
  const notes = [];
  if (meta.sizing === "fullscreen") {
    notes.push(
      "Wrap this component in a container with an explicit height (for example height: 100vh).",
    );
  } else if (meta.sizing === "contained") {
    notes.push("Place this component inside a container with a defined width and height.");
  } else if (meta.sizing === "global") {
    notes.push("Mount this component once near your app or page root so it overlays the viewport.");
  }

  if (Array.isArray(meta.goodToKnow)) {
    for (const tip of meta.goodToKnow) {
      if (typeof tip === "string" && tip.trim()) {
        notes.push(tip.trim());
      }
    }
  }

  return notes.join(" ");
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

function getFileRegistryType(fileName) {
  if (fileName.endsWith(".css")) return "registry:style";
  if (path.basename(fileName).startsWith("use-")) return "registry:hook";
  return "registry:component";
}

function buildRegistry() {
  if (!fs.existsSync(COMPONENTS_DIR)) {
    console.error(`[build-registry] Components directory not found: ${COMPONENTS_DIR}`);
    process.exit(1);
  }

  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, "utf8"));
  const installedDeps = new Set([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
  ]);

  const slugs = fs
    .readdirSync(COMPONENTS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  const seenSlugs = new Set();
  const errors = [];
  const items = [];

  for (const dirSlug of slugs) {
    const compDir = path.join(COMPONENTS_DIR, dirSlug);
    const metaPath = path.join(compDir, "meta.ts");

    if (!fs.existsSync(metaPath)) {
      errors.push(`${dirSlug}: missing meta.ts`);
      continue;
    }

    let meta;
    try {
      meta = loadMeta(metaPath);
    } catch (err) {
      errors.push(`${dirSlug}: failed to evaluate meta.ts (${err.message})`);
      continue;
    }

    if (!meta || typeof meta !== "object") {
      errors.push(`${dirSlug}: meta.ts does not export a meta object`);
      continue;
    }

    for (const field of REQUIRED_META_FIELDS) {
      if (meta[field] === undefined || meta[field] === null) {
        errors.push(`${dirSlug}: missing required meta field "${field}"`);
      }
    }

    const resolvedDescription = String(meta.intro || "").trim();
    if (!resolvedDescription) {
      errors.push(`${dirSlug}: missing required meta field "intro" (or legacy "description")`);
    }

    const slug = String(meta.slug || dirSlug);
    if (slug !== dirSlug) {
      errors.push(`${dirSlug}: meta.slug ("${slug}") does not match folder name`);
    }
    if (seenSlugs.has(slug)) {
      errors.push(`${dirSlug}: duplicate slug "${slug}"`);
    }
    seenSlugs.add(slug);

    const peerDeps =
      meta.peerDependencies && typeof meta.peerDependencies === "object"
        ? meta.peerDependencies
        : {};

    const dependencies = [];
    const devDependencies = [];
    for (const [depName, version] of Object.entries(peerDeps)) {
      if (!installedDeps.has(depName)) {
        errors.push(`${dirSlug}: peerDependency "${depName}" is not listed in root package.json`);
      }
      dependencies.push(version ? `${depName}@${version}` : depName);
      if (depName === "three") {
        devDependencies.push("@types/three");
      }
    }

    const listedFiles = Array.isArray(meta.files) ? meta.files : [];
    const registryFiles = [];

    for (const relFile of listedFiles) {
      const absFile = path.join(compDir, relFile);
      if (!fs.existsSync(absFile)) {
        errors.push(`${dirSlug}: meta.files lists missing file "${relFile}"`);
        continue;
      }

      const content = fs.readFileSync(absFile, "utf8").replace(/\r\n/g, "\n");
      const normalizedRel = relFile.replace(/\\/g, "/");
      registryFiles.push({
        path: `components/${slug}/${normalizedRel}`,
        type: getFileRegistryType(normalizedRel),
        target: `components/${slug}/${normalizedRel}`,
        content,
      });
    }

    const registryDocs = buildRegistryDocs(meta);

    items.push({
      slug,
      registryItem: {
        $schema: "https://ui.shadcn.com/schema/registry-item.json",
        name: slug,
        type: "registry:component",
        title: meta.name,
        description: resolvedDescription,
        dependencies,
        ...(devDependencies.length > 0 ? { devDependencies } : {}),
        files: registryFiles,
        ...(registryDocs ? { docs: registryDocs } : {}),
      },
      indexEntry: {
        name: slug,
        title: meta.name,
        label: meta.label ?? meta.name,
        description: resolvedDescription,
        type: meta.type,
        sizing: meta.sizing,
        dependencies,
        files: listedFiles,
        tags: Array.isArray(meta.tags) ? meta.tags : [],
        added: meta.added,
        updates: Array.isArray(meta.updates) ? meta.updates : [],
      },
    });
  }

  if (errors.length > 0) {
    console.error(
      "[build-registry] Validation failed:\n" + errors.map((e) => `  - ${e}`).join("\n"),
    );
    process.exit(1);
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const activeJsonFiles = new Set(["index.json", ...items.map((item) => `${item.slug}.json`)]);
  for (const existing of fs.readdirSync(OUTPUT_DIR)) {
    if (existing.endsWith(".json") && !activeJsonFiles.has(existing)) {
      fs.unlinkSync(path.join(OUTPUT_DIR, existing));
    }
  }

  for (const { slug, registryItem } of items) {
    const outPath = path.join(OUTPUT_DIR, `${slug}.json`);
    fs.writeFileSync(outPath, JSON.stringify(registryItem, null, 2) + "\n", "utf8");
  }

  const indexPayload = {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "abyss",
    items: items.map((item) => item.indexEntry),
  };
  fs.writeFileSync(
    path.join(OUTPUT_DIR, "index.json"),
    JSON.stringify(indexPayload, null, 2) + "\n",
    "utf8",
  );

  console.log(
    `[build-registry] Generated ${items.length} registry items + index.json in ${OUTPUT_DIR}`,
  );
}

buildRegistry();
