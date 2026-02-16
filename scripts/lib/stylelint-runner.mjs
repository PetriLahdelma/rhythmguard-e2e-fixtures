import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const repoRoot = path.resolve(__dirname, '..', '..');
const stylelintBin = path.join(repoRoot, 'node_modules', 'stylelint', 'bin', 'stylelint.mjs');

function ensureStylelintInstalled() {
  if (existsSync(stylelintBin)) {
    return;
  }

  throw new Error(
    'stylelint binary is missing. Run "npm ci" first.',
  );
}

export function runStylelint({
  config,
  files,
  cwd = repoRoot,
  fix = false,
  formatter = 'json',
  allowFailure = true,
}) {
  ensureStylelintInstalled();

  const args = [stylelintBin, ...files, '--config', config, '--custom-syntax', 'postcss-scss'];

  if (formatter) {
    args.push('--formatter', formatter);
  }

  if (fix) {
    args.push('--fix');
  }

  const result = spawnSync(process.execPath, args, {
    cwd,
    encoding: 'utf8',
    env: process.env,
  });

  if (result.error) {
    throw result.error;
  }

  const stdout = result.stdout || '';
  const stderr = result.stderr || '';

  if (!allowFailure && result.status !== 0) {
    throw new Error(
      `stylelint failed with exit code ${result.status}\nSTDERR:\n${stderr}\nSTDOUT:\n${stdout}`,
    );
  }

  let json = null;
  if (formatter === 'json') {
    const payload = stdout.trim().length > 0 ? stdout.trim() : stderr.trim();
    json = payload.length > 0 ? JSON.parse(payload) : [];
  }

  return {
    code: result.status ?? 1,
    json,
    stderr,
    stdout,
  };
}
