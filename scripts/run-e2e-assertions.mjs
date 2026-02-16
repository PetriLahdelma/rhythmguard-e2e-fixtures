import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { repoRoot, runStylelint } from './lib/stylelint-runner.mjs';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function flattenWarnings(run) {
  return (run.json || []).flatMap((result) =>
    (result.warnings || []).map((warning) => ({
      file: result.source ? path.basename(result.source) : 'unknown',
      rule: warning.rule,
      text: warning.text,
    })),
  );
}

function hasWarning(warnings, { rule, file, includes }) {
  return warnings.some((warning) => {
    const matchesRule = rule ? warning.rule === rule : true;
    const matchesFile = file ? warning.file === file : true;
    const matchesText = includes ? warning.text.includes(includes) : true;
    return matchesRule && matchesFile && matchesText;
  });
}

function warningsForRule(warnings, rule, file) {
  return warnings.filter((warning) => warning.rule === rule && (!file || warning.file === file));
}

function lintJson(config, files, allowFailure = true) {
  return runStylelint({
    allowFailure,
    config: path.join(repoRoot, config),
    files: files.map((file) => path.join(repoRoot, file)),
  });
}

function lintFixToTemp(config, sourceFile) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rhythmguard-e2e-'));
  const target = path.join(tempDir, path.basename(sourceFile));
  fs.copyFileSync(path.join(repoRoot, sourceFile), target);

  try {
    runStylelint({
      config: path.join(repoRoot, config),
      files: [target],
      fix: true,
    });

    return fs.readFileSync(target, 'utf8');
  } finally {
    fs.rmSync(tempDir, { force: true, recursive: true });
  }
}

function run() {
  const strictPass = lintJson('stylelint.config.recommended.cjs', ['styles/use-scale.pass.css']);
  const strictPassWarnings = flattenWarnings(strictPass);
  assert(strictPass.code === 0, 'use-scale.pass.css should pass recommended config');
  assert(
    warningsForRule(strictPassWarnings, 'rhythmguard/use-scale').length === 0,
    'No use-scale warnings expected for on-scale px/rem/em values',
  );

  const strictUseScaleFail = lintJson('stylelint.config.recommended.cjs', ['styles/use-scale.fail.css']);
  const strictUseScaleWarnings = flattenWarnings(strictUseScaleFail);
  assert(strictUseScaleFail.code !== 0, 'use-scale.fail.css should fail recommended config');
  assert(
    hasWarning(strictUseScaleWarnings, {
      file: 'use-scale.fail.css',
      includes: '13px',
      rule: 'rhythmguard/use-scale',
    }),
    'Expected rhythmguard/use-scale warning for 13px',
  );
  assert(
    hasWarning(strictUseScaleWarnings, {
      file: 'use-scale.fail.css',
      includes: '18px',
      rule: 'rhythmguard/use-scale',
    }),
    'Expected rhythmguard/use-scale warning for translateY(18px)',
  );

  const strictPreferPass = lintJson('stylelint.config.strict.cjs', ['styles/prefer-token.pass.css']);
  assert(strictPreferPass.code === 0, 'prefer-token.pass.css should pass strict config');

  const strictPreferFail = lintJson('stylelint.config.strict.cjs', ['styles/prefer-token.fail.css']);
  const strictPreferWarnings = flattenWarnings(strictPreferFail);
  assert(strictPreferFail.code !== 0, 'prefer-token.fail.css should fail strict config');
  assert(
    hasWarning(strictPreferWarnings, {
      file: 'prefer-token.fail.css',
      includes: '12px',
      rule: 'rhythmguard/prefer-token',
    }),
    'Expected rhythmguard/prefer-token warning for raw 12px literal',
  );

  const migration4 = lintJson('stylelint.config.migration-rhythmic-4.cjs', ['styles/migration.css']);
  const migration4Warnings = flattenWarnings(migration4);
  assert(migration4.code !== 0, 'migration.css should still fail rhythmic-4 migration (off-scale literal)');
  assert(
    hasWarning(migration4Warnings, {
      file: 'migration.css',
      includes: '13px',
      rule: 'rhythmguard/prefer-token',
    }),
    'Migration mode (rhythmic-4) should reject off-scale 13px',
  );
  assert(
    !hasWarning(migration4Warnings, {
      file: 'migration.css',
      includes: '12px',
      rule: 'rhythmguard/prefer-token',
    }),
    'Migration mode (rhythmic-4) should allow on-scale 12px',
  );

  const migration8 = lintJson('stylelint.config.migration-rhythmic-8.cjs', ['styles/migration.css']);
  const migration8Warnings = flattenWarnings(migration8);
  assert(migration8.code !== 0, 'migration.css should fail rhythmic-8 migration');
  assert(
    hasWarning(migration8Warnings, {
      file: 'migration.css',
      includes: '12px',
      rule: 'rhythmguard/prefer-token',
    }),
    'Migration mode (rhythmic-8) should reject 12px as off-scale',
  );

  const migrationCustomScale = lintJson('stylelint.config.migration-custom-scale.cjs', ['styles/migration.css']);
  const migrationCustomWarnings = flattenWarnings(migrationCustomScale);
  assert(migrationCustomScale.code !== 0, 'migration.css should fail custom migration only for off-scale values');
  assert(
    !hasWarning(migrationCustomWarnings, {
      file: 'migration.css',
      includes: '12px',
      rule: 'rhythmguard/prefer-token',
    }),
    'Migration mode with customScale should allow 12px',
  );
  assert(
    hasWarning(migrationCustomWarnings, {
      file: 'migration.css',
      includes: '13px',
      rule: 'rhythmguard/prefer-token',
    }),
    'Migration mode with customScale should still reject off-scale 13px',
  );

  const aliasPreset = lintJson('stylelint.config.alias-8pt.cjs', ['styles/alias-check.css']);
  const aliasWarnings = flattenWarnings(aliasPreset);
  assert(aliasPreset.code !== 0, 'alias-check.css should fail on 8pt preset alias');
  assert(
    hasWarning(aliasWarnings, {
      file: 'alias-check.css',
      includes: '12px',
      rule: 'rhythmguard/use-scale',
    }),
    'Preset alias 8pt should make 12px off-scale',
  );

  const customScaleOverride = lintJson('stylelint.config.custom-scale.cjs', ['styles/alias-check.css']);
  const customScaleWarnings = flattenWarnings(customScaleOverride);
  assert(customScaleOverride.code === 0, 'customScale override should allow 12px');
  assert(
    warningsForRule(customScaleWarnings, 'rhythmguard/use-scale').length === 0,
    'No use-scale warnings expected when customScale overrides preset',
  );

  const invalidPreset = lintJson('stylelint.config.invalid-preset.cjs', ['styles/use-scale.pass.css']);
  const invalidPresetWarnings = flattenWarnings(invalidPreset);
  assert(
    hasWarning(invalidPresetWarnings, {
      includes: 'Unknown scale preset "unknown-super-scale"',
      rule: 'rhythmguard/use-scale',
    }),
    'Invalid preset should produce a clear warning',
  );

  const transformPass = lintJson('stylelint.config.transform-only.cjs', ['styles/transform.pass.css']);
  const transformPassWarnings = flattenWarnings(transformPass);
  assert(transformPass.code === 0, 'transform.pass.css should pass transform-only config');
  assert(
    warningsForRule(transformPassWarnings, 'rhythmguard/no-offscale-transform').length === 0,
    'no-offscale-transform must allow translateY(16px)',
  );

  const transformFail = lintJson('stylelint.config.transform-only.cjs', ['styles/transform.fail.css']);
  const transformWarnings = flattenWarnings(transformFail);
  assert(transformFail.code !== 0, 'transform.fail.css should fail transform-only config');
  assert(
    hasWarning(transformWarnings, {
      file: 'transform.fail.css',
      includes: '18px',
      rule: 'rhythmguard/no-offscale-transform',
    }),
    'Expected no-offscale-transform warning for translateY(18px)',
  );

  const calcCustom = lintJson('stylelint.config.custom.cjs', ['styles/calc.css']);
  const calcWarnings = flattenWarnings(calcCustom);
  assert(calcCustom.code !== 0, 'calc.css should fail custom config with enforceInsideMathFunctions');
  assert(
    hasWarning(calcWarnings, {
      file: 'calc.css',
      includes: '10px',
      rule: 'rhythmguard/use-scale',
    }),
    'calc(10px + 3px) should flag 10px when math enforcement is enabled',
  );
  assert(
    hasWarning(calcWarnings, {
      file: 'calc.css',
      includes: '3px',
      rule: 'rhythmguard/use-scale',
    }),
    'calc(10px + 3px) should flag 3px when math enforcement is enabled',
  );

  const edgeCases = lintJson('stylelint.config.strict.cjs', ['styles/edge-cases.css']);
  const edgeWarnings = flattenWarnings(edgeCases);
  assert(edgeCases.code !== 0, 'edge-cases.css should fail strict config');
  assert(
    hasWarning(edgeWarnings, {
      file: 'edge-cases.css',
      includes: '0.8125rem',
      rule: 'rhythmguard/use-scale',
    }),
    'Expected mixed-unit off-scale warning for 0.8125rem',
  );
  assert(
    hasWarning(edgeWarnings, {
      file: 'edge-cases.css',
      includes: '-13px',
      rule: 'rhythmguard/use-scale',
    }),
    'Expected negative off-scale warning for -13px',
  );
  assert(
    !hasWarning(edgeWarnings, {
      file: 'edge-cases.css',
      includes: '5%',
      rule: 'rhythmguard/use-scale',
    }),
    'Expected no use-scale warning for percentages when allowPercentages is true',
  );

  const tokenMapFixed = lintFixToTemp('stylelint.config.custom.cjs', 'styles/prefer-token.fail.css');
  assert(
    tokenMapFixed.includes('gap: var(--space-3);'),
    'tokenMap autofix should convert 12px to var(--space-3)',
  );

  const transformFixed = lintFixToTemp('stylelint.config.transform-only.cjs', 'styles/transform.fail.css');
  assert(
    transformFixed.includes('translateY(16px)'),
    'Autofix should convert translateY(18px) to translateY(16px)',
  );
  assert(
    transformFixed.includes('translate3d(0, 16px, 0)'),
    'Autofix should convert translate3d(..., 18px, ...) to 16px',
  );
  assert(
    transformFixed.includes('translateY(-16px)'),
    'Autofix should convert translateY(-18px) to translateY(-16px)',
  );

  const postcssRun = lintJson('stylelint.config.strict.cjs', ['postcss/dist.css']);
  const postcssWarnings = flattenWarnings(postcssRun);
  assert(postcssRun.code !== 0, 'Compiled PostCSS output should be linted and fail on off-scale values');
  assert(
    hasWarning(postcssWarnings, {
      file: 'dist.css',
      includes: '13px',
      rule: 'rhythmguard/use-scale',
    }),
    'PostCSS output should surface off-scale spacing violations',
  );

  console.log('E2E assertions passed for rhythmguard fixtures.');
}

run();
