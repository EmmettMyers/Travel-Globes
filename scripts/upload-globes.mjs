#!/usr/bin/env node
/**
 * Converts local globe photos (HEIC/JPG/PNG/WebP) to resized WebP images
 * matching globe IDs in `src/data/globes.ts`, and uploads them to Firebase Storage.
 *
 * Usage:
 *   node scripts/upload-globes.mjs "<source-folder>" [--clean-heic] [--dry-run]
 *
 * Options:
 *   --bucket <name>    Storage bucket (default: emmetts-travel-globes.firebasestorage.app)
 *   --max-size <px>    Max width/height in pixels (default: 1000)
 *   --quality <0-100>  WebP quality (default: 82)
 *   --clean-heic       Delete any .HEIC/.heic files in globes/ after uploading
 *   --dry-run          Preview mapping without converting or uploading
 */

import { execFileSync, execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const GLOBES_DATA_PATH = path.join(REPO_ROOT, 'src', 'data', 'globes.ts');

const DEFAULT_BUCKET = 'emmetts-travel-globes.firebasestorage.app';
const SUPPORTED_EXTS = new Set(['.heic', '.heif', '.jpg', '.jpeg', '.png', '.webp']);

// Common filename aliases / typos mapped to canonical IDs in src/data/globes.ts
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
    } else if (arg === '--clean-heic') {
      opts.cleanHeic = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/upload-globes.mjs <source-folder> [--bucket <name>] [--max-size 1000] [--quality 82] [--clean-heic] [--dry-run]'
      );
      process.exit(0);
    } else if (!arg.startsWith('--') && !opts.sourceDir) {
      opts.sourceDir = arg;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!opts.sourceDir) {
    throw new Error('Missing <source-folder>. Example: node scripts/upload-globes.mjs ~/Downloads/"Travel Globes"');
  }

  opts.sourceDir = opts.sourceDir.replace(/^~(?=$|\/)/, os.homedir());
  return opts;
}

function loadGlobeIds() {
  const src = fs.readFileSync(GLOBES_DATA_PATH, 'utf8');
  const ids = [...src.matchAll(/\{\s*id:\s*'([^']+)'/g)].map((m) => m[1]);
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

function checkTools() {
  for (const bin of ['sips', 'cwebp']) {
    try {
      execFileSync('which', [bin], { stdio: 'ignore' });
    } catch {
      const hint = bin === 'cwebp' ? ' (install with: brew install webp)' : '';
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

async function convertToWebp(inputPath, outputWebpPath, tmpPngPath, maxSize, quality) {
  // Use macOS sips to handle HEIC + resizing, then cwebp for WebP encoding
  await execFileAsync('sips', ['-Z', String(maxSize), '-s', 'format', 'png', inputPath, '--out', tmpPngPath]);
  await execFileAsync('cwebp', ['-quiet', '-q', String(quality), tmpPngPath, '-o', outputWebpPath]);
  fs.rmSync(tmpPngPath, { force: true });
}

async function uploadFile(bucket, objectName, filePath, token) {
  const data = fs.readFileSync(filePath);
  const url = `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(bucket)}/o?uploadType=media&name=${encodeURIComponent(objectName)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=86400',
    },
    body: data,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Upload failed for ${objectName} (${res.status}): ${body}`);
  }
  return data.length;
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

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(opts.sourceDir)) {
    throw new Error(`Source folder not found: ${opts.sourceDir}`);
  }

  const { idSet, unprefixedMap } = loadGlobeIds();
  const entries = fs
    .readdirSync(opts.sourceDir)
    .filter((f) => SUPPORTED_EXTS.has(path.extname(f).toLowerCase()))
    .sort();

  const tasks = [];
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
      console.log(`  ${r.file} -> ${r.objectName}`);
    }
  }

  if (unmatched.length > 0) {
    console.warn(`\nSkipped ${unmatched.length} unmatched file(s):`);
    for (const u of unmatched) console.warn(`  - ${u}`);
  }

  if (opts.dryRun) {
    console.log('\nDry run complete — no files converted or uploaded.');
    return;
  }

  checkTools();
  const token = getFirebaseAccessToken();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'travel-globes-'));

  let totalBytes = 0;
  let completed = 0;

  try {
    console.log(`\nConverting (max ${opts.maxSize}px, WebP q=${opts.quality}) and uploading to gs://${opts.bucket}/globes/ ...`);

    await runPool(tasks, 6, async (task) => {
      const tmpPng = path.join(tmpDir, `${task.globeId}.png`);
      const outWebp = path.join(tmpDir, `${task.globeId}.webp`);
      await convertToWebp(task.inputPath, outWebp, tmpPng, opts.maxSize, opts.quality);
      const bytes = await uploadFile(opts.bucket, task.objectName, outWebp, token);
      totalBytes += bytes;
      completed += 1;
      if (completed % 10 === 0 || completed === tasks.length) {
        console.log(`  Progress: ${completed}/${tasks.length}`);
      }
    });

    console.log(
      `\nUploaded ${tasks.length} WebP image(s) (${(totalBytes / 1024 / 1024).toFixed(2)} MB total, avg ${Math.round(totalBytes / tasks.length / 1024)} KB/image).`
    );

    if (opts.cleanHeic) {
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
