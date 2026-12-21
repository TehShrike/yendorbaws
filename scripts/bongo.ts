import fs from 'node:fs/promises';
import { watch } from 'node:fs';
import path from 'node:path';
import { build, dev } from 'bongo';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const SITE_DIR = path.join(ROOT_DIR, 'site');
const POSTS_SRC_DIR = path.join(ROOT_DIR, 'posts');
const POSTS_DEST_DIR = path.join(SITE_DIR, 'content', 'posts');

async function walkFiles(dir: string, base = dir): Promise<Map<string, string>> {
  const results = new Map<string, string>();
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return results;
    throw err;
  }

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = await walkFiles(fullPath, base);
      for (const [rel, abs] of nested) {
        results.set(rel, abs);
      }
    } else if (entry.isFile()) {
      results.set(path.relative(base, fullPath), fullPath);
    }
  }
  return results;
}

async function pruneEmptyDirs(dir: string, root: string): Promise<void> {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      await pruneEmptyDirs(path.join(dir, entry.name), root);
    }
  }
  if (dir !== root) {
    const remaining = await fs.readdir(dir);
    if (remaining.length === 0) {
      await fs.rmdir(dir);
    }
  }
}

async function syncPosts(): Promise<void> {
  await fs.mkdir(POSTS_DEST_DIR, { recursive: true });

  const [srcFiles, destFiles] = await Promise.all([
    walkFiles(POSTS_SRC_DIR),
    walkFiles(POSTS_DEST_DIR),
  ]);

  // Remove stale files that no longer exist in posts/
  for (const [rel, destPath] of destFiles) {
    if (!srcFiles.has(rel)) {
      await fs.rm(destPath, { force: true });
    }
  }

  // Copy new or changed files
  for (const [rel, srcPath] of srcFiles) {
    const destPath = path.join(POSTS_DEST_DIR, rel);
    const srcBuf = await fs.readFile(srcPath);
    let needsWrite = true;
    try {
      const destBuf = await fs.readFile(destPath);
      if (srcBuf.equals(destBuf)) {
        needsWrite = false;
      }
    } catch {
      // Destination file does not exist yet
    }

    if (needsWrite) {
      await fs.mkdir(path.dirname(destPath), { recursive: true });
      await fs.writeFile(destPath, srcBuf);
    }
  }

  await pruneEmptyDirs(POSTS_DEST_DIR, POSTS_DEST_DIR);
}

function parsePort(args: string[]): number | undefined {
  for (let i = 0; i < args.length; i++) {
    if ((args[i] === '--port' || args[i] === '-p') && args[i + 1]) {
      const parsed = Number(args[i + 1]);
      if (Number.isInteger(parsed) && parsed > 0) return parsed;
    }
  }
  return undefined;
}

function parseHost(args: string[]): string | undefined {
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--host' || args[i] === '-H') {
      const next = args[i + 1];
      if (!next || next.startsWith('-')) return '0.0.0.0';
      return next;
    }
  }
  return undefined;
}

const [command, ...rest] = process.argv.slice(2);

if (command === 'build') {
  process.env.NODE_ENV ??= 'production';
  await syncPosts();
  await build({
    cwd: SITE_DIR,
    minify: rest.includes('--minify') || rest.includes('-m'),
    fresh: rest.includes('--fresh') || rest.includes('-f'),
    drafts: rest.includes('--drafts'),
    debug: rest.includes('--debug') || rest.includes('-d'),
  });
} else if (command === 'dev') {
  process.env.NODE_ENV ??= 'development';
  await syncPosts();

  let syncTimer: ReturnType<typeof setTimeout> | undefined;
  let syncing = false;
  let queued = false;

  const triggerSync = () => {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      if (syncing) {
        queued = true;
        return;
      }
      syncing = true;
      try {
        await syncPosts();
      } catch (err) {
        console.error('Error syncing posts:', err);
      } finally {
        syncing = false;
        if (queued) {
          queued = false;
          triggerSync();
        }
      }
    }, 50);
  };

  const watcher = watch(POSTS_SRC_DIR, { recursive: true }, triggerSync);
  process.on('SIGINT', () => {
    watcher.close();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    watcher.close();
    process.exit(0);
  });

  await dev({
    cwd: SITE_DIR,
    port: parsePort(rest),
    host: parseHost(rest),
    drafts: !rest.includes('--no-drafts'),
    fresh: rest.includes('--fresh') || rest.includes('-f'),
    debug: rest.includes('--debug') || rest.includes('-d'),
    write: rest.includes('--write') || rest.includes('-w'),
  });
} else {
  console.error('Usage: node scripts/bongo.ts <build|dev> [options]');
  process.exit(1);
}
