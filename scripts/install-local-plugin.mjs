import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

const sourcePathArg = process.argv[2];
if (!sourcePathArg) {
  console.error('Usage: node scripts/install-local-plugin.mjs <plugin-path>');
  process.exit(1);
}

const sourcePath = path.resolve(repoRoot, sourcePathArg);
const packDir = path.join(repoRoot, '.tmp', 'plugin-pack');

fs.rmSync(packDir, { force: true, recursive: true });
fs.mkdirSync(packDir, { recursive: true });

const pack = spawnSync(
  'npm',
  ['pack', sourcePath, '--pack-destination', packDir],
  {
    cwd: repoRoot,
    encoding: 'utf8',
    env: process.env,
  },
);

if (pack.error || pack.status !== 0) {
  console.error(pack.stderr || pack.stdout || pack.error?.message || 'npm pack failed');
  process.exit(pack.status || 1);
}

const tarballName = (pack.stdout || '')
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean)
  .at(-1);

if (!tarballName) {
  console.error('npm pack did not return a tarball name');
  process.exit(1);
}

const tarballPath = path.join(packDir, tarballName);

const install = spawnSync(
  'npm',
  ['install', '--no-save', tarballPath],
  {
    cwd: repoRoot,
    encoding: 'utf8',
    env: process.env,
    stdio: 'inherit',
  },
);

if (install.error || install.status !== 0) {
  process.exit(install.status || 1);
}

console.log(`Installed ${tarballName}`);
