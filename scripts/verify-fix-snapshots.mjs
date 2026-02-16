import fs from 'node:fs';
import path from 'node:path';
import { repoRoot, runStylelint } from './lib/stylelint-runner.mjs';

const updateSnapshots = process.argv.includes('--update');

const scenarios = [
  {
    config: 'stylelint.config.recommended.cjs',
    files: ['styles/bad.css', 'styles/use-scale.fail.css', 'styles/transform.fail.css'],
    name: 'recommended-fix',
  },
  {
    config: 'stylelint.config.custom.cjs',
    files: [
      'styles/bad.css',
      'styles/calc.css',
      'styles/prefer-token.fail.css',
      'styles/transform.fail.css',
      'styles/migration.css',
      'styles/edge-cases.css',
      'styles/modules.module.css',
      'styles/advanced.scss',
    ],
    name: 'custom-fix',
  },
];

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function copyFixtureSet(targetDir, files) {
  fs.rmSync(targetDir, { force: true, recursive: true });
  fs.mkdirSync(targetDir, { recursive: true });

  for (const file of files) {
    const source = path.join(repoRoot, file);
    const destination = path.join(targetDir, path.basename(file));
    fs.copyFileSync(source, destination);
  }
}

function runFix(configFile, targetDir, files) {
  const absoluteFiles = files.map((file) => path.join(targetDir, path.basename(file)));
  runStylelint({
    config: path.join(repoRoot, configFile),
    files: absoluteFiles,
    fix: true,
  });
}

for (const scenario of scenarios) {
  const run1Dir = path.join(repoRoot, '.tmp', `${scenario.name}-run1`);
  const run2Dir = path.join(repoRoot, '.tmp', `${scenario.name}-run2`);
  const snapshotDir = path.join(repoRoot, 'snapshots', scenario.name);

  copyFixtureSet(run1Dir, scenario.files);
  copyFixtureSet(run2Dir, scenario.files);

  runFix(scenario.config, run1Dir, scenario.files);
  runFix(scenario.config, run2Dir, scenario.files);

  if (updateSnapshots) {
    fs.rmSync(snapshotDir, { force: true, recursive: true });
    fs.mkdirSync(snapshotDir, { recursive: true });
  }

  for (const file of scenario.files) {
    const fileName = path.basename(file);
    const run1File = path.join(run1Dir, fileName);
    const run2File = path.join(run2Dir, fileName);
    const snapshotFile = path.join(snapshotDir, fileName);

    const run1Content = fs.readFileSync(run1File, 'utf8');
    const run2Content = fs.readFileSync(run2File, 'utf8');

    assert(
      run1Content === run2Content,
      `${scenario.name}: non-deterministic fix output for ${fileName}`,
    );

    if (updateSnapshots) {
      fs.writeFileSync(snapshotFile, run1Content);
      continue;
    }

    assert(
      fs.existsSync(snapshotFile),
      `${scenario.name}: missing snapshot ${snapshotFile}. Run npm run e2e:fix:update.`,
    );

    const snapshotContent = fs.readFileSync(snapshotFile, 'utf8');
    assert(
      run1Content === snapshotContent,
      `${scenario.name}: snapshot mismatch for ${fileName}`,
    );
  }

  fs.rmSync(run1Dir, { force: true, recursive: true });
  fs.rmSync(run2Dir, { force: true, recursive: true });
}

console.log(
  updateSnapshots
    ? 'Updated fix snapshots for all scenarios.'
    : 'Fix snapshots match and are deterministic across reruns.',
);
