import fs from 'node:fs';
import path from 'node:path';
import { repoRoot, runStylelint } from './lib/stylelint-runner.mjs';

const reportDir = path.join(repoRoot, 'reports');
const reportPath = path.join(reportDir, 'stylelint-custom.json');

fs.mkdirSync(reportDir, { recursive: true });

const files = [
  path.join(repoRoot, 'styles', '**/*.{css,scss}'),
  path.join(repoRoot, 'postcss', 'dist.css'),
];

const run = runStylelint({
  config: path.join(repoRoot, 'stylelint.config.custom.cjs'),
  files,
});

fs.writeFileSync(reportPath, `${JSON.stringify(run.json || [], null, 2)}\n`);

const results = run.json || [];
const warningCount = results.reduce(
  (total, result) => total + (result.warnings ? result.warnings.length : 0),
  0,
);

console.log(`Wrote ${reportPath}`);
console.log(`Files analyzed: ${results.length}`);
console.log(`Warnings: ${warningCount}`);
if (run.code !== 0) {
  console.log(`stylelint exit code: ${run.code} (expected when violations exist)`);
}
