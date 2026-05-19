import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const expectedPackageName = 'stylelint-plugin-rhythmguard';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

function fail(message) {
  console.error(message);
  process.exit(1);
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    fail(`Failed to read JSON from ${filePath}\n${detail}`);
  }
}

const sourcePathArg = process.argv[2];
if (!sourcePathArg) {
  fail('Usage: node scripts/install-local-plugin.mjs <plugin-path>');
}

const sourcePath = path.resolve(repoRoot, sourcePathArg);
const sourcePackagePath = path.join(sourcePath, 'package.json');

if (!fs.existsSync(sourcePath)) {
  fail(
    [
      `Plugin source path does not exist: ${sourcePath}`,
      `Clone ${expectedPackageName} next to this fixtures repo or use "npm run plugin:use:npm".`,
    ].join('\n'),
  );
}

if (!fs.statSync(sourcePath).isDirectory()) {
  fail(`Plugin source path is not a directory: ${sourcePath}`);
}

if (!fs.existsSync(sourcePackagePath)) {
  fail(`Plugin source is missing package.json: ${sourcePackagePath}`);
}

const sourcePackage = readJson(sourcePackagePath);
if (sourcePackage.name !== expectedPackageName) {
  fail(
    [
      `Expected ${expectedPackageName} at ${sourcePath}`,
      `Found package name: ${sourcePackage.name || '<missing>'}`,
    ].join('\n'),
  );
}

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
  fail(
    [
      `npm pack failed for ${expectedPackageName} at ${sourcePath}`,
      pack.stderr || pack.stdout || pack.error?.message || 'npm pack failed',
    ].join('\n\n'),
  );
}

const tarballName = (pack.stdout || '')
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean)
  .at(-1);

if (!tarballName) {
  fail('npm pack did not return a tarball name');
}

const tarballPath = path.join(packDir, tarballName);
if (!fs.existsSync(tarballPath)) {
  fail(`Packed tarball is missing: ${tarballPath}`);
}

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
  fail(
    [
      `npm install failed for tarball ${tarballPath}`,
      install.error?.message || `npm exited with status ${install.status || 1}`,
    ].join('\n\n'),
  );
}

const installedPackagePath = path.join(
  repoRoot,
  'node_modules',
  expectedPackageName,
  'package.json',
);

if (!fs.existsSync(installedPackagePath)) {
  fail(`Installed package manifest is missing: ${installedPackagePath}`);
}

const installedPackage = readJson(installedPackagePath);
if (installedPackage.name !== expectedPackageName) {
  fail(
    [
      `Installed package name mismatch at ${installedPackagePath}`,
      `Expected: ${expectedPackageName}`,
      `Actual: ${installedPackage.name || '<missing>'}`,
    ].join('\n'),
  );
}

if (sourcePackage.version && installedPackage.version !== sourcePackage.version) {
  fail(
    [
      `Installed package version mismatch for ${expectedPackageName}`,
      `Source (${sourcePath}): ${sourcePackage.version}`,
      `Installed: ${installedPackage.version || '<missing>'}`,
    ].join('\n'),
  );
}

console.log(
  `Installed ${expectedPackageName}@${installedPackage.version || '<unknown>'} from ${sourcePath}`,
);
