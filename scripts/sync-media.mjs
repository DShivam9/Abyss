#!/usr/bin/env node
/**
 * Syncs heavy component media (`public/components/**`) to Cloudflare R2 (`componentsmedia`)
 * and writes `public/components/media-manifest.json` so builds know which assets exist
 * even when binaries are gitignored on Vercel.
 *
 * Usage:
 *   npm run media:sync                       # Upload new/changed files to R2
 *   npm run media:sync -- --pull             # Download missing local files from R2
 *   npm run media:sync -- --prune            # Also delete R2 files removed locally
 *   npm run media:sync -- --slug hover-shelf # Sync one component only
 *   npm run media:sync -- --dry-run          # Preview changes without uploading
 *   npm run media:sync -- --force            # Re-upload all matching files
 */
import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, "public");
const COMPONENTS_DIR = path.join(PUBLIC_DIR, "components");
const MANIFEST_PATH = path.join(COMPONENTS_DIR, "media-manifest.json");

const DEFAULT_BUCKET = process.env.R2_BUCKET_NAME || "componentsmedia";
const DEFAULT_PUBLIC_URL = (
  process.env.NEXT_PUBLIC_MEDIA_URL || "https://pub-b2f0f60e3b9d480b93546548ebce63ca.r2.dev"
).replace(/\/+$/, "");

const MEDIA_EXTENSIONS = new Set([".mp4", ".webp", ".mp3", ".jpg", ".jpeg", ".gif", ".png"]);

const MIME_BY_EXT = {
  ".mp4": "video/mp4",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".png": "image/png",
};

const CACHE_CONTROL = "public, max-age=2592000, stale-while-revalidate=86400";
const CONCURRENCY = 8;
const MAX_RETRIES = 2;

const args = process.argv.slice(2);
const isDryRun = args.includes("--dry-run");
const isForce = args.includes("--force");
const isPull = args.includes("--pull");
const shouldPrune = args.includes("--prune");
const slugIdx = args.indexOf("--slug");
const onlySlug = slugIdx !== -1 ? args[slugIdx + 1] : null;

const isWin = process.platform === "win32";
const npxBin = isWin ? "npx.cmd" : "npx";
let resolvedWranglerJs = null;

function findCachedWranglerJs() {
  const localPkg = path.join(ROOT, "node_modules", "wrangler", "bin", "wrangler.js");
  if (fs.existsSync(localPkg)) return localPkg;

  const npxRoot = isWin
    ? path.join(process.env.LOCALAPPDATA || "", "npm-cache", "_npx")
    : path.join(process.env.HOME || "", ".npm", "_npx");
  if (!fs.existsSync(npxRoot)) return null;

  for (const dir of fs.readdirSync(npxRoot)) {
    const candidate = path.join(npxRoot, dir, "node_modules", "wrangler", "bin", "wrangler.js");
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

async function getWranglerJs() {
  if (resolvedWranglerJs) return resolvedWranglerJs;
  let found = findCachedWranglerJs();
  if (!found) {
    await execFileAsync(npxBin, ["--yes", "wrangler", "--version"], {
      cwd: ROOT,
      shell: isWin,
      env: { ...process.env, WRANGLER_HIDE_BANNER: "true" },
    });
    found = findCachedWranglerJs();
  }
  if (!found) {
    throw new Error("Could not locate wrangler.js binary after npx warm-up.");
  }
  resolvedWranglerJs = found;
  return found;
}

function loadManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    return { bucket: DEFAULT_BUCKET, publicUrl: DEFAULT_PUBLIC_URL, files: {} };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
    return {
      bucket: parsed.bucket || DEFAULT_BUCKET,
      publicUrl: parsed.publicUrl || DEFAULT_PUBLIC_URL,
      files: parsed.files && typeof parsed.files === "object" ? parsed.files : {},
    };
  } catch {
    return { bucket: DEFAULT_BUCKET, publicUrl: DEFAULT_PUBLIC_URL, files: {} };
  }
}

function saveManifest(manifest) {
  const sortedFiles = Object.fromEntries(
    Object.entries(manifest.files).sort(([a], [b]) => a.localeCompare(b)),
  );
  const out = {
    bucket: manifest.bucket,
    publicUrl: manifest.publicUrl,
    files: sortedFiles,
  };
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(out, null, 2)}\n`, "utf8");
}

function walkMediaFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkMediaFiles(full));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (MEDIA_EXTENSIONS.has(ext)) {
        const relKey = path.relative(PUBLIC_DIR, full).split(path.sep).join("/");
        results.push({ full, key: relKey, ext });
      }
    }
  }
  return results;
}

function hashFile(filePath) {
  const buf = fs.readFileSync(filePath);
  return {
    size: buf.length,
    sha256: crypto.createHash("sha256").update(buf).digest("hex").slice(0, 16),
  };
}

async function runWrangler(wranglerArgs) {
  const wranglerJs = await getWranglerJs();
  let lastErr;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      await execFileAsync(process.execPath, [wranglerJs, ...wranglerArgs], {
        cwd: ROOT,
        shell: false,
        env: { ...process.env, WRANGLER_HIDE_BANNER: "true" },
        maxBuffer: 4 * 1024 * 1024,
      });
      return;
    } catch (err) {
      lastErr = err;
      if (attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }
  }
  throw lastErr;
}

async function runPool(items, worker) {
  let nextIdx = 0;
  const errors = [];
  async function loop() {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      try {
        await worker(items[idx], idx);
      } catch (err) {
        errors.push({ item: items[idx], err });
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, loop));
  return errors;
}

async function pullMissing(manifest, keyPrefix) {
  const keys = Object.keys(manifest.files).filter((key) => key.startsWith(keyPrefix));
  const toDownload = keys.filter((key) => isForce || !fs.existsSync(path.join(PUBLIC_DIR, key)));

  console.log(
    `[media:sync] Pull from ${manifest.publicUrl} | Manifest: ${keys.length} | Download: ${toDownload.length}`,
  );
  if (isDryRun || toDownload.length === 0) return;

  let done = 0;
  const errors = await runPool(toDownload, async (key) => {
    const res = await fetch(`${manifest.publicUrl}/${key}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const outPath = path.join(PUBLIC_DIR, key);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, Buffer.from(await res.arrayBuffer()));
    done++;
    if (done === 1 || done % 25 === 0 || done === toDownload.length) {
      console.log(`[media:sync] Downloaded ${done}/${toDownload.length}...`);
    }
  });

  if (errors.length > 0) {
    console.error(`[media:sync] Pull finished with ${errors.length} errors.`);
    for (const { item, err } of errors.slice(0, 5)) {
      console.error(`  - ${item}: ${err.message}`);
    }
    process.exit(1);
  }
  console.log(`[media:sync] Pull complete (${done} files restored locally).`);
}

async function main() {
  const manifest = loadManifest();
  manifest.bucket = DEFAULT_BUCKET;
  manifest.publicUrl = DEFAULT_PUBLIC_URL;

  const keyPrefix = onlySlug ? `components/${onlySlug}/` : "components/";

  if (isPull) {
    await pullMissing(manifest, keyPrefix);
    return;
  }

  const scanRoot = onlySlug ? path.join(COMPONENTS_DIR, onlySlug) : COMPONENTS_DIR;
  if (!fs.existsSync(scanRoot)) {
    console.error(`[media:sync] Directory not found: ${scanRoot}`);
    process.exit(1);
  }

  const localFiles = walkMediaFiles(scanRoot);
  const localKeySet = new Set(localFiles.map((f) => f.key));

  const toUpload = [];
  for (const file of localFiles) {
    const meta = hashFile(file.full);
    const prev = manifest.files[file.key];
    if (isForce || !prev || prev.sha256 !== meta.sha256 || prev.size !== meta.size) {
      toUpload.push({ ...file, ...meta });
    }
  }

  const toDelete = shouldPrune
    ? Object.keys(manifest.files).filter(
        (key) => key.startsWith(keyPrefix) && !localKeySet.has(key),
      )
    : [];

  const uploadMB = (toUpload.reduce((sum, f) => sum + f.size, 0) / (1024 * 1024)).toFixed(2);
  console.log(
    `[media:sync] Bucket: ${manifest.bucket} | Local: ${localFiles.length} | Upload: ${toUpload.length} (${uploadMB} MB) | Prune: ${toDelete.length}`,
  );

  if (isDryRun) {
    for (const f of toUpload) console.log(`  [upload] ${f.key}`);
    for (const k of toDelete) console.log(`  [delete] ${k}`);
    return;
  }

  if (toUpload.length > 0 || toDelete.length > 0) {
    await getWranglerJs();
  }

  let completed = 0;
  const uploadErrors = await runPool(toUpload, async (file) => {
    const contentType = MIME_BY_EXT[file.ext] || "application/octet-stream";
    await runWrangler([
      "r2",
      "object",
      "put",
      `${manifest.bucket}/${file.key}`,
      "--file",
      file.full,
      "--remote",
      "--content-type",
      contentType,
      "--cache-control",
      CACHE_CONTROL,
    ]);
    manifest.files[file.key] = { size: file.size, sha256: file.sha256 };
    completed++;
    if (completed === 1 || completed % 25 === 0 || completed === toUpload.length) {
      saveManifest(manifest);
      console.log(`[media:sync] Uploaded ${completed}/${toUpload.length}...`);
    }
  });

  let deleted = 0;
  const deleteErrors = await runPool(toDelete, async (key) => {
    await runWrangler(["r2", "object", "delete", `${manifest.bucket}/${key}`, "--remote"]);
    delete manifest.files[key];
    deleted++;
    if (deleted % 20 === 0 || deleted === toDelete.length) {
      saveManifest(manifest);
      console.log(`[media:sync] Pruned ${deleted}/${toDelete.length}...`);
    }
  });

  saveManifest(manifest);

  if (uploadErrors.length > 0 || deleteErrors.length > 0) {
    console.error(
      `[media:sync] Finished with errors: ${uploadErrors.length} upload, ${deleteErrors.length} delete.`,
    );
    for (const { item, err } of [...uploadErrors, ...deleteErrors].slice(0, 5)) {
      console.error(`  - ${typeof item === "string" ? item : item.key}: ${err.message}`);
    }
    process.exit(1);
  }

  console.log(`[media:sync] Done. Manifest saved (${Object.keys(manifest.files).length} files).`);
}

main().catch((err) => {
  console.error("[media:sync] Fatal:", err);
  process.exit(1);
});
