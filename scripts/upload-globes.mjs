#!/usr/bin/env node
/**
 * Converts local globe photos (HEIC/JPG/PNG/WebP) to resized WebP images + thumbnails
 * matching globe IDs in Cloud Firestore, and uploads them to Firebase Storage.
 *
 * Usage:
 *   node scripts/upload-globes.mjs "<source-folder>" [--clean-heic] [--dry-run]
 *   node scripts/upload-globes.mjs --backfill-thumbs [--force-thumbs] [--dry-run]
 *
 * Options:
 *   --bucket <name>        Storage bucket (default: emmetts-travel-globes.firebasestorage.app)
 *   --max-size <px>        Max width/height for full image in pixels (default: 1000)
 *   --quality <0-100>      Full image WebP quality (default: 82)
 *   --thumb-size <px>      Max width/height for thumbnail in pixels (default: 128)
 *   --thumb-quality <0-100> Thumbnail WebP quality (default: 78)
 *   --backfill-thumbs      Generate & upload thumbnails for existing globes/*.webp in Firebase Storage
 *   --force-thumbs         With --backfill-thumbs, regenerate thumbnails even if they already exist
 *   --clean-heic           Delete any .HEIC/.heic files in globes/ after uploading
 *   --dry-run              Preview mapping without converting or uploading
 */

import { execFileSync, execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const FIRESTORE_PROJECT_ID = 'emmetts-travel-globes';

const DEFAULT_BUCKET = 'emmetts-travel-globes.firebasestorage.app';
const SUPPORTED_EXTS = new Set(['.heic', '.heif', '.jpg', '.jpeg', '.png', '.webp']);
const CACHE_CONTROL = 'public, max-age=2592000';

// Common filename aliases / typos mapped to canonical Firestore globe IDs
const FILENAME_ALIASES = {
  'canon-beach': 'cannon-beach',
  sacremento: 'sacramento',
  alcatraz: 'alcatraz-island',
  'omaha-zoo': 'henry-doorly-zoo',
};

function parseArgs(argv) {
  const opts = {
    sourceDir: null,
    bucket: DEFAULT_BUCKET,
    maxSize: 1000,
    quality: 82,
    thumbSize: 128,
    thumbQuality: 78,
    backfillThumbs: false,
    forceThumbs: false,
    cleanHeic: false,
    dryRun: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--bucket') {
      opts.bucket = argv[++i];
    } else if (arg === '--max-size') {
      opts.maxSize = Number(argv[++i]);
    } else if (arg === '--quality') {
      opts.quality = Number(argv[++i]);
    } else if (arg === '--thumb-size') {
      opts.thumbSize = Number(argv[++i]);
    } else if (arg === '--thumb-quality') {
      opts.thumbQuality = Number(argv[++i]);
    } else if (arg === '--backfill-thumbs') {
      opts.backfillThumbs = true;
    } else if (arg === '--force-thumbs') {
      opts.forceThumbs = true;
    } else if (arg === '--clean-heic') {
      opts.cleanHeic = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        [
          'Usage:',
          '  node scripts/upload-globes.mjs <source-folder> [--bucket <name>] [--max-size 1000] [--quality 82] [--thumb-size 128] [--thumb-quality 78] [--clean-heic] [--dry-run]',
          '  node scripts/upload-globes.mjs --backfill-thumbs [--force-thumbs] [--thumb-size 128] [--thumb-quality 78] [--dry-run]',
        ].join('\n')
      );
      process.exit(0);
    } else if (!arg.startsWith('--') && !opts.sourceDir) {
      opts.sourceDir = arg;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!opts.sourceDir && !opts.backfillThumbs) {
    throw new Error(
      'Missing <source-folder> (or pass --backfill-thumbs). Example: node scripts/upload-globes.mjs ~/Downloads/"Travel Globes"'
    );
  }

  if (opts.sourceDir) {
    opts.sourceDir = opts.sourceDir.replace(/^~(?=$|\/)/, os.homedir());
  }
  return opts;
}

async function loadGlobeIds(token) {
  const ids = [];
  let pageToken = '';

  do {
    const url = new URL(
      `https://firestore.googleapis.com/v1/projects/${FIRESTORE_PROJECT_ID}/databases/(default)/documents/globes`
    );
    url.searchParams.set('pageSize', '300');
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Failed to list Firestore globes (${res.status}): ${body}`);
    }

    const data = await res.json();
    for (const doc of data.documents ?? []) {
      const id = String(doc.name ?? '').split('/').pop();
      if (id) ids.push(id);
    }
    pageToken = data.nextPageToken ?? '';
  } while (pageToken);

  const idSet = new Set(ids);

  // Also map unprefixed state-/country- names (e.g. "california" -> "state-california")
  const unprefixedMap = new Map();
  for (const id of ids) {
    const stripped = id.replace(/^(state|country)-/, '');
    if (stripped !== id && !idSet.has(stripped)) {
      unprefixedMap.set(stripped, id);
    }
  }

  return { ids, idSet, unprefixedMap };
}

function resolveGlobeId(filename, idSet, unprefixedMap) {
  const rawBase = path.basename(filename, path.extname(filename)).trim().toLowerCase();
  const normalized = rawBase.replace(/[\s_]+/g, '-');

  if (idSet.has(normalized)) return normalized;
  if (FILENAME_ALIASES[normalized] && idSet.has(FILENAME_ALIASES[normalized])) {
    return FILENAME_ALIASES[normalized];
  }
  if (unprefixedMap.has(normalized)) return unprefixedMap.get(normalized);
  return null;
}

function checkTools(requiredBins) {
  for (const bin of requiredBins) {
    try {
      execFileSync('which', [bin], { stdio: 'ignore' });
    } catch {
      const hint = bin === 'cwebp' || bin === 'dwebp' ? ' (install with: brew install webp)' : '';
      throw new Error(`Required tool "${bin}" not found in PATH${hint}`);
    }
  }
}

function getFirebaseAccessToken() {
  const cfgPath = path.join(os.homedir(), '.config', 'configstore', 'firebase-tools.json');
  const readToken = () => {
    if (!fs.existsSync(cfgPath)) return null;
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    const expiresAt = cfg.tokens?.expires_at ?? 0;
    if (cfg.tokens?.access_token && expiresAt > Date.now() + 60_000) {
      return cfg.tokens.access_token;
    }
    return null;
  };

  let token = readToken();
  if (!token) {
    console.log('Refreshing Firebase CLI OAuth token...');
    execFileSync('firebase', ['projects:list', '--json'], { stdio: 'ignore' });
    token = readToken();
  }
  if (!token) {
    throw new Error('Could not obtain Firebase CLI access token. Run `firebase login` first.');
  }
  return token;
}

async function convertToFullAndThumb({
  inputPath,
  outFullWebp,
  outThumbWebp,
  tmpFullPng,
  tmpThumbPng,
  maxSize,
  quality,
  thumbSize,
  thumbQuality,
}) {
  // Use macOS sips to handle HEIC + resizing, then cwebp for WebP encoding
  await execFileAsync('sips', ['-Z', String(maxSize), '-s', 'format', 'png', inputPath, '--out', tmpFullPng]);
  await execFileAsync('cwebp', ['-quiet', '-q', String(quality), tmpFullPng, '-o', outFullWebp]);

  // Downscale the already-decoded PNG for the thumbnail
  await execFileAsync('sips', ['-Z', String(thumbSize), tmpFullPng, '--out', tmpThumbPng]);
  await execFileAsync('cwebp', ['-quiet', '-q', String(thumbQuality), tmpThumbPng, '-o', outThumbWebp]);

  fs.rmSync(tmpFullPng, { force: true });
  fs.rmSync(tmpThumbPng, { force: true });
}

async function convertWebpToThumb({
  inputWebpPath,
  outThumbWebp,
  tmpDecodedPng,
  tmpThumbPng,
  thumbSize,
  thumbQuality,
}) {
  await execFileAsync('dwebp', ['-quiet', inputWebpPath, '-o', tmpDecodedPng]);
  await execFileAsync('sips', ['-Z', String(thumbSize), tmpDecodedPng, '--out', tmpThumbPng]);
  await execFileAsync('cwebp', ['-quiet', '-q', String(thumbQuality), tmpThumbPng, '-o', outThumbWebp]);

  fs.rmSync(tmpDecodedPng, { force: true });
  fs.rmSync(tmpThumbPng, { force: true });
}

async function uploadFile(bucket, objectName, filePath, token) {
  const data = fs.readFileSync(filePath);
  const url = `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(bucket)}/o?uploadType=media&name=${encodeURIComponent(objectName)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'image/webp',
      'Cache-Control': CACHE_CONTROL,
    },
    body: data,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Upload failed for ${objectName} (${res.status}): ${body}`);
  }
  return data.length;
}

async function downloadObject(bucket, objectName, destPath, token) {
  const url = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(objectName)}?alt=media`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Download failed for ${objectName} (${res.status}): ${await res.text()}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buf);
}

async function listBucketObjects(bucket, prefix, token) {
  const items = [];
  let pageToken = '';
  do {
    const url = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(bucket)}/o?prefix=${encodeURIComponent(prefix)}&maxResults=1000${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      throw new Error(`Failed to list bucket objects (${res.status}): ${await res.text()}`);
    }
    const data = await res.json();
    if (data.items) items.push(...data.items.map((i) => i.name));
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return items;
}

async function deleteObject(bucket, objectName, token) {
  const url = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(objectName)}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Delete failed for ${objectName} (${res.status}): ${await res.text()}`);
  }
}

async function runPool(items, concurrency, worker) {
  const results = [];
  let index = 0;
  async function next() {
    while (index < items.length) {
      const i = index++;
      results[i] = await worker(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, next));
  return results;
}

async function runBackfillThumbs(opts, token, tmpDir) {
  const existing = await listBucketObjects(opts.bucket, 'globes/', token);
  const fullObjects = existing.filter((name) => /^globes\/[^/]+\.webp$/i.test(name));
  const existingThumbs = new Set(
    existing
      .filter((name) => /^globes\/thumbs\/[^/]+\.webp$/i.test(name))
      .map((name) => path.basename(name, '.webp'))
  );

  const targets = fullObjects
    .map((objectName) => ({
      globeId: path.basename(objectName, '.webp'),
      objectName,
      thumbObjectName: `globes/thumbs/${path.basename(objectName)}`,
    }))
    .filter((t) => opts.forceThumbs || !existingThumbs.has(t.globeId));

  console.log(
    `\nFound ${fullObjects.length} full-size WebP image(s) in gs://${opts.bucket}/globes/ (${existingThumbs.size} already have thumbnails).`
  );

  if (targets.length === 0) {
    console.log('All existing globe photos already have thumbnails.');
    return;
  }

  if (opts.dryRun) {
    console.log(`Dry run: would generate and upload ${targets.length} thumbnail(s):`);
    for (const t of targets) console.log(`  ${t.objectName} -> ${t.thumbObjectName}`);
    return;
  }

  console.log(
    `Generating and uploading ${targets.length} thumbnail(s) (max ${opts.thumbSize}px, WebP q=${opts.thumbQuality}) to gs://${opts.bucket}/globes/thumbs/ ...`
  );

  let totalThumbBytes = 0;
  let completed = 0;

  await runPool(targets, 6, async (target) => {
    const localWebp = path.join(tmpDir, `src-${target.globeId}.webp`);
    const tmpDecodedPng = path.join(tmpDir, `dec-${target.globeId}.png`);
    const tmpThumbPng = path.join(tmpDir, `thumb-${target.globeId}.png`);
    const outThumbWebp = path.join(tmpDir, `thumb-${target.globeId}.webp`);

    await downloadObject(opts.bucket, target.objectName, localWebp, token);
    await convertWebpToThumb({
      inputWebpPath: localWebp,
      outThumbWebp,
      tmpDecodedPng,
      tmpThumbPng,
      thumbSize: opts.thumbSize,
      thumbQuality: opts.thumbQuality,
    });
    const bytes = await uploadFile(opts.bucket, target.thumbObjectName, outThumbWebp, token);
    fs.rmSync(localWebp, { force: true });
    fs.rmSync(outThumbWebp, { force: true });

    totalThumbBytes += bytes;
    completed += 1;
    if (completed % 10 === 0 || completed === targets.length) {
      console.log(`  Progress: ${completed}/${targets.length}`);
    }
  });

  console.log(
    `\nUploaded ${targets.length} thumbnail(s) (${(totalThumbBytes / 1024).toFixed(1)} KB total, avg ${(totalThumbBytes / targets.length / 1024).toFixed(1)} KB/thumb).`
  );
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const tasks = [];

  if (opts.sourceDir) {
    if (!fs.existsSync(opts.sourceDir)) {
      throw new Error(`Source folder not found: ${opts.sourceDir}`);
    }

    const { idSet, unprefixedMap } = await loadGlobeIds(getFirebaseAccessToken());
    const entries = fs
      .readdirSync(opts.sourceDir)
      .filter((f) => SUPPORTED_EXTS.has(path.extname(f).toLowerCase()))
      .sort();

    const unmatched = [];
    const seenIds = new Set();

    for (const file of entries) {
      const globeId = resolveGlobeId(file, idSet, unprefixedMap);
      if (!globeId) {
        unmatched.push(file);
        continue;
      }
      if (seenIds.has(globeId)) {
        console.warn(`Warning: duplicate source image for "${globeId}" (${file}), skipping.`);
        continue;
      }
      seenIds.add(globeId);
      tasks.push({
        file,
        inputPath: path.join(opts.sourceDir, file),
        globeId,
        objectName: `globes/${globeId}.webp`,
        thumbObjectName: `globes/thumbs/${globeId}.webp`,
      });
    }

    console.log(`Found ${entries.length} image(s) in ${opts.sourceDir}`);
    console.log(`Matched ${tasks.length} globe ID(s).`);

    const renamed = tasks.filter(
      (t) => path.basename(t.file, path.extname(t.file)).toLowerCase() !== t.globeId
    );
    if (renamed.length > 0) {
      console.log(`\nMapped ${renamed.length} filename(s) to canonical globe IDs:`);
      for (const r of renamed) {
        console.log(`  ${r.file} -> ${r.objectName} (+ ${r.thumbObjectName})`);
      }
    }

    if (unmatched.length > 0) {
      console.warn(`\nSkipped ${unmatched.length} unmatched file(s):`);
      for (const u of unmatched) console.warn(`  - ${u}`);
    }

    if (opts.dryRun && !opts.backfillThumbs) {
      console.log('\nDry run complete — no files converted or uploaded.');
      return;
    }
  }

  const requiredBins = opts.backfillThumbs ? ['sips', 'cwebp', 'dwebp'] : ['sips', 'cwebp'];
  if (!opts.dryRun) {
    checkTools(requiredBins);
  }
  const token = getFirebaseAccessToken();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'travel-globes-'));

  try {
    if (tasks.length > 0 && !opts.dryRun) {
      let totalFullBytes = 0;
      let totalThumbBytes = 0;
      let completed = 0;

      console.log(
        `\nConverting full (max ${opts.maxSize}px, q=${opts.quality}) + thumbs (max ${opts.thumbSize}px, q=${opts.thumbQuality}) and uploading to gs://${opts.bucket}/globes/ ...`
      );

      await runPool(tasks, 6, async (task) => {
        const tmpFullPng = path.join(tmpDir, `${task.globeId}.png`);
        const tmpThumbPng = path.join(tmpDir, `${task.globeId}-thumb.png`);
        const outFullWebp = path.join(tmpDir, `${task.globeId}.webp`);
        const outThumbWebp = path.join(tmpDir, `${task.globeId}-thumb.webp`);

        await convertToFullAndThumb({
          inputPath: task.inputPath,
          outFullWebp,
          outThumbWebp,
          tmpFullPng,
          tmpThumbPng,
          maxSize: opts.maxSize,
          quality: opts.quality,
          thumbSize: opts.thumbSize,
          thumbQuality: opts.thumbQuality,
        });

        const [fullBytes, thumbBytes] = await Promise.all([
          uploadFile(opts.bucket, task.objectName, outFullWebp, token),
          uploadFile(opts.bucket, task.thumbObjectName, outThumbWebp, token),
        ]);

        fs.rmSync(outFullWebp, { force: true });
        fs.rmSync(outThumbWebp, { force: true });

        totalFullBytes += fullBytes;
        totalThumbBytes += thumbBytes;
        completed += 1;
        if (completed % 10 === 0 || completed === tasks.length) {
          console.log(`  Progress: ${completed}/${tasks.length}`);
        }
      });

      console.log(
        `\nUploaded ${tasks.length} full WebP image(s) (${(totalFullBytes / 1024 / 1024).toFixed(2)} MB total, avg ${Math.round(totalFullBytes / tasks.length / 1024)} KB/image).`
      );
      console.log(
        `Uploaded ${tasks.length} WebP thumbnail(s) (${(totalThumbBytes / 1024).toFixed(1)} KB total, avg ${(totalThumbBytes / tasks.length / 1024).toFixed(1)} KB/thumb).`
      );
    }

    if (opts.backfillThumbs) {
      await runBackfillThumbs(opts, token, tmpDir);
    }

    if (opts.cleanHeic && !opts.dryRun) {
      const existing = await listBucketObjects(opts.bucket, 'globes/', token);
      const heicObjects = existing.filter((name) => /\.heic$/i.test(name));
      if (heicObjects.length > 0) {
        console.log(`\nDeleting ${heicObjects.length} old .HEIC file(s) from gs://${opts.bucket}/globes/ ...`);
        await runPool(heicObjects, 8, async (name) => {
          await deleteObject(opts.bucket, name, token);
        });
        console.log(`Deleted ${heicObjects.length} .HEIC file(s).`);
      } else {
        console.log('\nNo .HEIC files found to clean up.');
      }
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
