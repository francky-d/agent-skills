#!/usr/bin/env node
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const ROOT = resolve(process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..'));
const failures = [];
let jsCount = 0;
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (/\.(?:js|mjs|css)$/.test(entry.name)) {
      const source = await readFile(path, 'utf8');
      if (/\.(?:js|mjs)$/.test(path)) {
        jsCount++;
        const check = spawnSync(process.execPath, ['--check', path], { encoding: 'utf8' });
        if (check.status !== 0) failures.push(`${path}: ${check.stderr}`);
      }
      const imports = [...source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').matchAll(/(?:\bfrom\s*|\bimport\s*\(?|@import\s*)['"]([^'"]+)['"]/g)];
      for (const [, target] of imports) {
        if (!target.startsWith('.')) continue;
        try { await readFile(resolve(dirname(path), target)); }
        catch { failures.push(`${path}: missing import ${target}`); }
      }
    }
  }
}
await walk(ROOT);
const version = JSON.parse(await readFile(join(ROOT, 'engine.version.json'), 'utf8'));
const publicVersionFields = new Set(['version', 'configurationVersion', 'contentHash']);
for (const name of Object.keys(version)) {
  if (!publicVersionFields.has(name)) failures.push(`Non-public release metadata: ${name}`);
}
if (!/^[a-f0-9]{64}$/.test(version.contentHash || '')) failures.push('Missing release content hash');
const manifest = JSON.parse(await readFile(join(ROOT, '.bundle-manifest.json'), 'utf8'));
for (const [name, expected] of Object.entries(manifest.files)) {
  const actual = await readFile(join(ROOT, name)).catch(() => null);
  if (!actual || createHash('sha256').update(actual).digest('hex') !== expected) failures.push(`Bundle integrity: ${name}`);
}
for (const args of [['scripts/test-portability.mjs'], ['scripts/validate-courses.mjs', '--include-template', '--quiet']]) {
  const run = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' });
  process.stdout.write(run.stdout || '');
  if (run.status !== 0) failures.push(run.stderr || `${args.join(' ')} failed`);
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else console.log(`Bundle verified: ${jsCount} JavaScript files, imports, integrity, storage and course schemas.`);
