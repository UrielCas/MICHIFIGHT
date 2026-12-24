import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const STATIC_FILES = ['index.html', 'manifest.json', 'styles.css'];
const STATIC_DIRS = ['assets', 'src'];

async function collectJsFiles(dir) {
  const results = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await collectJsFiles(full)));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(full);
    }
  }
  return results;
}

async function copyRecursive(src, dest) {
  const stat = await fs.stat(src);
  if (stat.isDirectory()) {
    await fs.mkdir(dest, { recursive: true });
    let count = 0;
    const entries = await fs.readdir(src, { withFileTypes: true });
    for (const entry of entries) {
      count += await copyRecursive(path.join(src, entry.name), path.join(dest, entry.name));
    }
    return count;
  }
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.copyFile(src, dest);
  return 1;
}

async function build() {
  const srcJsFiles = await collectJsFiles(path.join(ROOT, 'src'));
  for (const file of srcJsFiles) {
    execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  }
  console.log(`Syntax check passed: ${srcJsFiles.length} JS modules in src/`);

  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(DIST, { recursive: true });

  let totalCopied = 0;
  for (const file of STATIC_FILES) {
    const from = path.join(ROOT, file);
    const to = path.join(DIST, file);
    totalCopied += await copyRecursive(from, to);
  }
  for (const dir of STATIC_DIRS) {
    const from = path.join(ROOT, dir);
    const to = path.join(DIST, dir);
    totalCopied += await copyRecursive(from, to);
  }

  console.log(`Production build ready in dist/ (${totalCopied} files copied)`);
}

build().catch((err) => {
  console.error('Build failed:', err);
  process.exit(1);
});
