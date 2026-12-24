#!/usr/bin/env node
/**
 * Optimizes component media in `public/components/<slug>/` to enforce size & format budgets:
 *   - Images: WebP (`q=83`, max 1600px; `preview-poster.webp` `q=82`, max 960px, EXIF stripped)
 *   - Videos: H.264 MP4 (`yuv420p`, `CRF 25`, `-movflags +faststart`, max 1280px, muted)
 *   - Audio:  128kbps MP3 (preserves full duration so scrubbers/timestamps never break)
 *   - GIFs:   Converts banned `.gif` to H.264 `.mp4`
 *
 * Usage:
 *   npm run media:optimize -- --dry-run            # Preview what would be optimized
 *   npm run media:optimize -- --slug ascii-motion  # Optimize one component
 *   npm run media:optimize                         # Optimize all over-budget assets
 *   npm run media:optimize -- --force              # Re-encode all matching media
 */
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import ffmpegPath from "ffmpeg-static";
import sharp from "sharp";

sharp.cache(false);

const execFileAsync = promisify(execFile);

const ROOT = process.cwd();
const COMPONENTS_DIR = path.join(ROOT, "public", "components");

const BUDGETS = {
  posterMaxBytes: 220 * 1024,
  posterMaxWidth: 1200,
  posterQuality: 86,
  imageMaxBytes: 380 * 1024,
  imageMaxWidth: 1920,
  imageQuality: 88,
  videoMaxBytes: 2.5 * 1024 * 1024,
  videoMaxWidth: 1920,
  videoCrf: 21,
  audioMaxBytes: 3.5 * 1024 * 1024,
  audioBitrate: "192k",
};

const IMAGE_EXTS = new Set([".webp", ".png", ".jpg", ".jpeg"]);

const args = process.argv.slice(2);
const isDryRun = args.includes("--dry-run");
const isForce = args.includes("--force");
const keepAudioOnVideo = args.includes("--keep-audio");
const slugIdx = args.indexOf("--slug");
const onlySlug = slugIdx !== -1 ? args[slugIdx + 1] : null;

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function walkFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

function assertFfmpeg() {
  if (!ffmpegPath || !fs.existsSync(ffmpegPath)) {
    throw new Error(
      "ffmpeg-static binary missing. Run `node node_modules/ffmpeg-static/install.js` and retry.",
    );
  }
}

async function runFfmpeg(ffmpegArgs) {
  assertFfmpeg();
  await execFileAsync(ffmpegPath, ["-y", "-hide_banner", "-loglevel", "error", ...ffmpegArgs], {
    maxBuffer: 4 * 1024 * 1024,
  });
}

async function optimizeImage(filePath, isPoster) {
  const inputBuf = fs.readFileSync(filePath);
  const beforeBytes = inputBuf.length;
  const maxWidth = isPoster ? BUDGETS.posterMaxWidth : BUDGETS.imageMaxWidth;
  const quality = isPoster ? BUDGETS.posterQuality : BUDGETS.imageQuality;
  const ext = path.extname(filePath).toLowerCase();
  const targetPath = ext === ".webp" ? filePath : filePath.replace(/\.[^.]+$/, ".webp");
  const tmpPath = `${targetPath}.opt.tmp`;

  try {
    await sharp(inputBuf)
      .rotate()
      .resize({ width: maxWidth, withoutEnlargement: true })
      .webp({ quality, effort: 6, smartSubsample: true })
      .toFile(tmpPath);

    const afterBytes = fs.statSync(tmpPath).size;
    if (afterBytes > 0 && (afterBytes < beforeBytes || ext !== ".webp")) {
      fs.renameSync(tmpPath, targetPath);
      if (targetPath !== filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      return { changed: true, beforeBytes, afterBytes, outputPath: targetPath };
    }
    fs.unlinkSync(tmpPath);
    return { changed: false, beforeBytes, afterBytes: beforeBytes, outputPath: filePath };
  } catch (err) {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    throw err;
  }
}

async function optimizeVideo(filePath) {
  const beforeBytes = fs.statSync(filePath).size;
  const tmpPath = `${filePath}.opt.tmp.mp4`;

  try {
    const ffmpegArgs = [
      "-i",
      filePath,
      "-c:v",
      "libx264",
      "-profile:v",
      "high",
      "-level",
      "4.1",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      String(BUDGETS.videoCrf),
      "-preset",
      "slow",
      "-movflags",
      "+faststart",
      "-vf",
      `scale='min(${BUDGETS.videoMaxWidth},iw)':-2`,
      ...(keepAudioOnVideo ? ["-c:a", "aac", "-b:a", "192k"] : ["-an"]),
      tmpPath,
    ];
    await runFfmpeg(ffmpegArgs);

    const afterBytes = fs.statSync(tmpPath).size;
    if (afterBytes > 0 && afterBytes < beforeBytes) {
      fs.renameSync(tmpPath, filePath);
      return { changed: true, beforeBytes, afterBytes, outputPath: filePath };
    }
    fs.unlinkSync(tmpPath);
    return { changed: false, beforeBytes, afterBytes: beforeBytes, outputPath: filePath };
  } catch (err) {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    throw err;
  }
}

async function convertGifToMp4(filePath) {
  const beforeBytes = fs.statSync(filePath).size;
  const targetPath = filePath.replace(/\.gif$/i, ".mp4");
  const tmpPath = `${targetPath}.opt.tmp.mp4`;

  try {
    await runFfmpeg([
      "-i",
      filePath,
      "-c:v",
      "libx264",
      "-profile:v",
      "high",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      "20",
      "-preset",
      "slow",
      "-movflags",
      "+faststart",
      "-vf",
      "scale=trunc(iw/2)*2:trunc(ih/2)*2",
      "-an",
      tmpPath,
    ]);
    const afterBytes = fs.statSync(tmpPath).size;
    fs.renameSync(tmpPath, targetPath);
    fs.unlinkSync(filePath);
    return { changed: true, beforeBytes, afterBytes, outputPath: targetPath };
  } catch (err) {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    throw err;
  }
}

async function optimizeAudio(filePath) {
  const beforeBytes = fs.statSync(filePath).size;
  const tmpPath = `${filePath}.opt.tmp.mp3`;

  try {
    await runFfmpeg([
      "-i",
      filePath,
      "-c:a",
      "libmp3lame",
      "-b:a",
      BUDGETS.audioBitrate,
      "-map_metadata",
      "-1",
      tmpPath,
    ]);
    const afterBytes = fs.statSync(tmpPath).size;
    if (afterBytes > 0 && afterBytes < beforeBytes) {
      fs.renameSync(tmpPath, filePath);
      return { changed: true, beforeBytes, afterBytes, outputPath: filePath };
    }
    fs.unlinkSync(tmpPath);
    return { changed: false, beforeBytes, afterBytes: beforeBytes, outputPath: filePath };
  } catch (err) {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    throw err;
  }
}

async function main() {
  const scanRoot = onlySlug ? path.join(COMPONENTS_DIR, onlySlug) : COMPONENTS_DIR;
  if (!fs.existsSync(scanRoot)) {
    console.error(`[media:optimize] Directory not found: ${scanRoot}`);
    process.exit(1);
  }

  const allFiles = walkFiles(scanRoot);
  const queue = [];

  for (const full of allFiles) {
    const ext = path.extname(full).toLowerCase();
    const base = path.basename(full).toLowerCase();
    const size = fs.statSync(full).size;
    const rel = path.relative(COMPONENTS_DIR, full).split(path.sep).join("/");

    if (ext === ".gif") {
      queue.push({ full, rel, size, kind: "gif", reason: "banned .gif -> .mp4" });
    } else if (IMAGE_EXTS.has(ext)) {
      const isPoster = base === "preview-poster.webp";
      const budget = isPoster ? BUDGETS.posterMaxBytes : BUDGETS.imageMaxBytes;
      if (isForce || ext !== ".webp" || size > budget) {
        queue.push({
          full,
          rel,
          size,
          kind: isPoster ? "poster" : "image",
          reason: ext !== ".webp" ? `convert ${ext} -> .webp` : `>${formatBytes(budget)}`,
        });
      }
    } else if (ext === ".mp4") {
      if (isForce || size > BUDGETS.videoMaxBytes) {
        queue.push({
          full,
          rel,
          size,
          kind: "video",
          reason: `>${formatBytes(BUDGETS.videoMaxBytes)}`,
        });
      }
    } else if (ext === ".mp3") {
      if (isForce || size > BUDGETS.audioMaxBytes) {
        queue.push({
          full,
          rel,
          size,
          kind: "audio",
          reason: `>${formatBytes(BUDGETS.audioMaxBytes)}`,
        });
      }
    }
  }

  const queueBytes = queue.reduce((sum, item) => sum + item.size, 0);
  console.log(
    `[media:optimize] Scanned: ${allFiles.length} | Flagged: ${queue.length} (${formatBytes(queueBytes)})`,
  );

  if (queue.length === 0) {
    console.log("[media:optimize] All assets within budget.");
    return;
  }

  if (isDryRun) {
    for (const item of queue.sort((a, b) => b.size - a.size)) {
      console.log(
        `  [${item.kind.padEnd(6)}] ${formatBytes(item.size).padStart(8)}  ${item.rel} (${item.reason})`,
      );
    }
    return;
  }

  let totalBefore = 0;
  let totalAfter = 0;
  let changedCount = 0;

  for (const item of queue) {
    let result;
    if (item.kind === "gif") {
      result = await convertGifToMp4(item.full);
    } else if (item.kind === "poster" || item.kind === "image") {
      result = await optimizeImage(item.full, item.kind === "poster");
    } else if (item.kind === "video") {
      result = await optimizeVideo(item.full);
    } else if (item.kind === "audio") {
      result = await optimizeAudio(item.full);
    }

    totalBefore += result.beforeBytes;
    totalAfter += result.afterBytes;
    if (result.changed) {
      changedCount++;
      const pct = (((result.beforeBytes - result.afterBytes) / result.beforeBytes) * 100).toFixed(
        0,
      );
      console.log(
        `  ✓ ${item.rel}: ${formatBytes(result.beforeBytes)} -> ${formatBytes(result.afterBytes)} (-${pct}%)`,
      );
    } else {
      console.log(`  = ${item.rel}: kept (${formatBytes(result.beforeBytes)})`);
    }
  }

  const saved = totalBefore - totalAfter;
  console.log(
    `[media:optimize] Done. Optimized ${changedCount}/${queue.length} files | Saved ${formatBytes(saved)} (${formatBytes(totalBefore)} -> ${formatBytes(totalAfter)}).`,
  );
}

main().catch((err) => {
  console.error("[media:optimize] Fatal:", err);
  process.exit(1);
});
