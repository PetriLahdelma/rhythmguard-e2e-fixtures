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

function runStylelintApiFallback({ config, cwd, files, fix }) {
  const inlineScript = `
import stylelint from 'stylelint';

const run = await stylelint.lint({
  files: ${JSON.stringify(files)},
  configFile: ${JSON.stringify(config)},
  customSyntax: 'postcss-scss',
  fix: ${fix ? 'true' : 'false'}
});

const payload = {
  errored: Boolean(run.errored),
  results: Array.isArray(run.results) ? run.results : []
};

console.log(JSON.stringify(payload));
`;

  const fallback = spawnSync(
    process.execPath,
    ['--input-type=module', '-e', inlineScript],
    {
      cwd,
      encoding: 'utf8',
      env: process.env,
    },
  );

  if (fallback.error) {
    throw fallback.error;
  }

  if (fallback.status !== 0) {
    throw new Error(
      `stylelint API fallback failed with exit code ${fallback.status}\\nSTDERR:\\n${fallback.stderr}\\nSTDOUT:\\n${fallback.stdout}`,
    );
  }

  const parsed = JSON.parse(fallback.stdout || '{}');

  return {
    code: parsed.errored ? 2 : 0,
    json: parsed.results || [],
  };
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
    if (payload.length > 0) {
      try {
        json = JSON.parse(payload);
      } catch {
        // stylelint@16.0.0 can throw before JSON output for errored files.
        // Fall back to Node API to keep matrix compatibility at the floor version.
        const fallback = runStylelintApiFallback({ config, cwd, files, fix });
        return {
          code: fallback.code,
          json: fallback.json,
          stderr,
          stdout,
        };
      }
    } else {
      json = [];
    }
  }

  return {
    code: result.status ?? 1,
    json,
    stderr,
    stdout,
  };
}
