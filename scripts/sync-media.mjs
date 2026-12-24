#!/usr/bin/env node
/**
 * Syncs component media (`public/components/**`) with Cloudflare R2 (`componentsmedia`)
 * and keeps `public/components/media-manifest.json` in sync for Vercel builds.
 *
 * Transport:
 *   - Uses R2 S3 API (`@aws-sdk/client-s3`) when `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`,
 *     and `R2_SECRET_ACCESS_KEY` are set (via env or `.env.local`).
 *   - Falls back to `wrangler` CLI when S3 credentials are absent (or `--wrangler` is passed).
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
import {
  DeleteObjectsCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const execFileAsync = promisify(execFile);

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, "public");
const COMPONENTS_DIR = path.join(PUBLIC_DIR, "components");
const MANIFEST_PATH = path.join(COMPONENTS_DIR, "media-manifest.json");

loadDotEnv(path.join(ROOT, ".env"));
loadDotEnv(path.join(ROOT, ".env.local"));

const DEFAULT_BUCKET = process.env.R2_BUCKET_NAME || "componentsmedia";
const DEFAULT_PUBLIC_URL = (
  process.env.NEXT_PUBLIC_MEDIA_URL || "https://pub-b2f0f60e3b9d480b93546548ebce63ca.r2.dev"
).replace(/\/+$/, "");

const MEDIA_EXTENSIONS = new Set([
  ".mp4",
  ".webp",
  ".mp3",
  ".wav",
  ".avif",
  ".webm",
  ".jpg",
  ".jpeg",
  ".gif",
  ".png",
]);

const MIME_BY_EXT = {
  ".mp4": "video/mp4",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".avif": "image/avif",
  ".webm": "video/webm",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".png": "image/png",
};

const CACHE_CONTROL = "public, max-age=2592000, stale-while-revalidate=86400";
const S3_CONCURRENCY = 16;
const WRANGLER_CONCURRENCY = 8;
const MAX_RETRIES = 3;
const S3_DELETE_BATCH_SIZE = 1000;

const args = process.argv.slice(2);
const isDryRun = args.includes("--dry-run");
const isForce = args.includes("--force");
const isPull = args.includes("--pull");
const shouldPrune = args.includes("--prune");
const forceWrangler = args.includes("--wrangler");
const slugIdx = args.indexOf("--slug");
const onlySlug = slugIdx !== -1 ? args[slugIdx + 1] : null;

const isWin = process.platform === "win32";
const npxBin = isWin ? "npx.cmd" : "npx";
let resolvedWranglerJs = null;

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    if (!key || process.env[key] !== undefined) continue;
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

function createS3Client() {
  if (forceWrangler) return null;
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  if (!accountId || !accessKeyId || !secretAccessKey) return null;

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
}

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
        const stat = fs.statSync(full);
        const relKey = path.relative(PUBLIC_DIR, full).split(path.sep).join("/");
        results.push({
          full,
          key: relKey,
          ext,
          size: stat.size,
          mtimeMs: Math.trunc(stat.mtimeMs),
        });
      }
    }
  }
  return results;
}

function computeFileHashes(filePath) {
  const buf = fs.readFileSync(filePath);
  return {
    size: buf.length,
    sha256: crypto.createHash("sha256").update(buf).digest("hex").slice(0, 16),
    md5: crypto.createHash("md5").update(buf).digest("hex"),
  };
}

async function listRemoteObjects(s3, bucket, prefix) {
  const remoteMap = new Map();
  let continuationToken;
  do {
    const res = await s3.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      }),
    );
    for (const obj of res.Contents ?? []) {
      if (!obj.Key) continue;
      remoteMap.set(obj.Key, {
        size: obj.Size ?? 0,
        etag: (obj.ETag ?? "").replace(/"/g, ""),
      });
    }
    continuationToken = res.IsTruncated ? res.NextContinuationToken : undefined;
  } while (continuationToken);
  return remoteMap;
}

async function withRetry(fn) {
  let lastErr;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 600 * attempt));
      }
    }
  }
  throw lastErr;
}

async function uploadViaS3(s3, bucket, file) {
  const contentType = MIME_BY_EXT[file.ext] || "application/octet-stream";
  await withRetry(async () => {
    const body = fs.readFileSync(file.full);
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: file.key,
        Body: body,
        ContentType: contentType,
        CacheControl: CACHE_CONTROL,
      }),
    );
  });
}

async function deleteBatchViaS3(s3, bucket, keys) {
  const errors = [];
  for (let i = 0; i < keys.length; i += S3_DELETE_BATCH_SIZE) {
    const chunk = keys.slice(i, i + S3_DELETE_BATCH_SIZE);
    try {
      await withRetry(() =>
        s3.send(
          new DeleteObjectsCommand({
            Bucket: bucket,
            Delete: { Objects: chunk.map((Key) => ({ Key })), Quiet: true },
          }),
        ),
      );
    } catch (err) {
      for (const key of chunk) errors.push({ item: key, err });
    }
  }
  return errors;
}

async function runWrangler(wranglerArgs) {
  const wranglerJs = await getWranglerJs();
  await withRetry(() =>
    execFileAsync(process.execPath, [wranglerJs, ...wranglerArgs], {
      cwd: ROOT,
      shell: false,
      env: { ...process.env, WRANGLER_HIDE_BANNER: "true" },
      maxBuffer: 4 * 1024 * 1024,
    }),
  );
}

async function runPool(items, concurrency, worker) {
  if (items.length === 0) return [];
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
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, loop));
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
  const errors = await runPool(toDownload, S3_CONCURRENCY, async (key) => {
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

  const s3 = createS3Client();
  const transport = s3 ? "s3-api" : "wrangler";
  const remoteMap = s3 ? await listRemoteObjects(s3, manifest.bucket, keyPrefix) : null;

  const localFiles = walkMediaFiles(scanRoot);
  const localKeySet = new Set(localFiles.map((f) => f.key));

  const toUpload = [];
  for (const file of localFiles) {
    const prev = manifest.files[file.key];
    const remote = remoteMap?.get(file.key);

    // Fast path: unchanged size + mtime vs manifest (and present remotely in S3 mode)
    const manifestUnchanged =
      !isForce &&
      prev &&
      prev.size === file.size &&
      prev.mtimeMs !== undefined &&
      prev.mtimeMs === file.mtimeMs &&
      (!remoteMap || (remote && remote.size === file.size));

    if (manifestUnchanged) continue;

    const hashes = computeFileHashes(file.full);

    if (s3 && !isForce && remote && remote.size === hashes.size && remote.etag === hashes.md5) {
      // Already identical in R2 — refresh manifest cache without re-uploading
      manifest.files[file.key] = {
        size: hashes.size,
        sha256: hashes.sha256,
        mtimeMs: file.mtimeMs,
      };
      continue;
    }

    if (!s3 && !isForce && prev && prev.size === hashes.size && prev.sha256 === hashes.sha256) {
      // Identical content in manifest — backfill mtimeMs for future fast-path
      manifest.files[file.key] = {
        size: hashes.size,
        sha256: hashes.sha256,
        mtimeMs: file.mtimeMs,
      };
      continue;
    }

    toUpload.push({ ...file, ...hashes });
  }

  const pruneSourceKeys = remoteMap ? Array.from(remoteMap.keys()) : Object.keys(manifest.files);
  const toDelete = shouldPrune
    ? pruneSourceKeys.filter((key) => key.startsWith(keyPrefix) && !localKeySet.has(key))
    : [];

  const uploadMB = (toUpload.reduce((sum, f) => sum + f.size, 0) / (1024 * 1024)).toFixed(2);
  console.log(
    `[media:sync] Mode: ${transport} | Bucket: ${manifest.bucket} | Local: ${localFiles.length} | Upload: ${toUpload.length} (${uploadMB} MB) | Prune: ${toDelete.length}`,
  );
  if (!s3 && !forceWrangler) {
    console.log(
      "[media:sync] Tip: Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY in .env.local for fast S3 API sync.",
    );
  }

  if (isDryRun) {
    for (const f of toUpload) console.log(`  [upload] ${f.key}`);
    for (const k of toDelete) console.log(`  [delete] ${k}`);
    return;
  }

  if (!s3 && (toUpload.length > 0 || toDelete.length > 0)) {
    await getWranglerJs();
  }

  let completed = 0;
  const uploadConcurrency = s3 ? S3_CONCURRENCY : WRANGLER_CONCURRENCY;
  const uploadErrors = await runPool(toUpload, uploadConcurrency, async (file) => {
    if (s3) {
      await uploadViaS3(s3, manifest.bucket, file);
    } else {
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
    }
    manifest.files[file.key] = {
      size: file.size,
      sha256: file.sha256,
      mtimeMs: file.mtimeMs,
    };
    completed++;
    if (completed === 1 || completed % 25 === 0 || completed === toUpload.length) {
      saveManifest(manifest);
      console.log(`[media:sync] Uploaded ${completed}/${toUpload.length}...`);
    }
  });

  let deleteErrors = [];
  if (toDelete.length > 0) {
    if (s3) {
      deleteErrors = await deleteBatchViaS3(s3, manifest.bucket, toDelete);
      const failedKeys = new Set(deleteErrors.map((e) => e.item));
      for (const key of toDelete) {
        if (!failedKeys.has(key)) delete manifest.files[key];
      }
      console.log(`[media:sync] Pruned ${toDelete.length - failedKeys.size}/${toDelete.length}...`);
    } else {
      let deleted = 0;
      deleteErrors = await runPool(toDelete, WRANGLER_CONCURRENCY, async (key) => {
        await runWrangler(["r2", "object", "delete", `${manifest.bucket}/${key}`, "--remote"]);
        delete manifest.files[key];
        deleted++;
        if (deleted % 20 === 0 || deleted === toDelete.length) {
          saveManifest(manifest);
          console.log(`[media:sync] Pruned ${deleted}/${toDelete.length}...`);
        }
      });
    }
  }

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
