# rhythmguard-e2e-fixtures

Production-grade end-to-end validation harness for `stylelint-plugin-rhythmguard`.

This repository validates the real consumer workflow:

1. install plugin (`npm` or local path)
2. configure (`recommended`, `strict`, fully `custom`)
3. lint (expected pass/fail)
4. autofix (deterministic + golden snapshot verification)
5. CI matrix (Node + Stylelint floor/latest)
6. regression battery (shorthands, mixed units, transforms, migration mode, math functions)

## Why this exists

Unit tests prove internal logic. This repo proves the integration surface holds in real projects.

## Quick Start

```bash
npm ci
npm run plugin:use:local
npm run ci
```

Install from npm instead:

```bash
npm ci
npm run plugin:use:npm
npm run ci
```

## Plugin install modes

- `npm run plugin:use:npm`: installs latest published `stylelint-plugin-rhythmguard` for the current run
- `npm run plugin:use:local`: packs sibling path `../stylelint-plugin-rhythmguard` and installs tarball (avoids local `node_modules` contamination)
- `npm run plugin:use:local:worktree`: packs `./stylelint-plugin-rhythmguard` and installs tarball (used by CI local-source jobs)

## Configs included

- `stylelint.config.recommended.cjs`
- `stylelint.config.strict.cjs`
- `stylelint.config.custom.cjs`
- `stylelint.config.transform-only.cjs`
- `stylelint.config.invalid-preset.cjs`
- `stylelint.config.alias-8pt.cjs`
- `stylelint.config.custom-scale.cjs`
- `stylelint.config.migration-rhythmic-4.cjs`
- `stylelint.config.migration-rhythmic-8.cjs`
- `stylelint.config.migration-custom-scale.cjs`

## Fixture assets

Core fixtures requested for realistic coverage live in `styles/`:

- `good.css`
- `bad.css`
- `tokens.css`
- `calc.css`
- `modules.module.css`

Additional focused fixtures are included for rule-level assertions and regressions:

- `use-scale.pass.css`
- `use-scale.fail.css`
- `prefer-token.pass.css`
- `prefer-token.fail.css`
- `transform.pass.css`
- `transform.fail.css`
- `migration.css`
- `alias-check.css`
- `edge-cases.css`
- `advanced.scss`

PostCSS pipeline fixture:

- `postcss/src.css` -> built to `postcss/dist.css`

## Scripts (exact)

```json
{
  "clean": "rm -rf .tmp reports postcss/dist.css",
  "plugin:use:npm": "npm install --no-save stylelint-plugin-rhythmguard@latest",
  "plugin:use:local": "node scripts/install-local-plugin.mjs ../stylelint-plugin-rhythmguard",
  "plugin:use:local:worktree": "node scripts/install-local-plugin.mjs ./stylelint-plugin-rhythmguard",
  "build:postcss": "postcss postcss/src.css -o postcss/dist.css",
  "lint": "npm run lint:strict",
  "lint:recommended": "stylelint \"styles/**/*.{css,scss}\" --config stylelint.config.recommended.cjs --custom-syntax postcss-scss",
  "lint:strict": "stylelint \"styles/**/*.{css,scss}\" --config stylelint.config.strict.cjs --custom-syntax postcss-scss",
  "lint:custom": "stylelint \"styles/**/*.{css,scss}\" --config stylelint.config.custom.cjs --custom-syntax postcss-scss",
  "lint:fix": "stylelint \"styles/**/*.{css,scss}\" --config stylelint.config.custom.cjs --custom-syntax postcss-scss --fix",
  "lint:report": "node scripts/lint-report.mjs",
  "e2e": "node scripts/run-e2e-assertions.mjs",
  "e2e:fix": "node scripts/verify-fix-snapshots.mjs",
  "e2e:fix:update": "node scripts/verify-fix-snapshots.mjs --update",
  "ci": "npm run clean && npm run build:postcss && npm run e2e && npm run e2e:fix && npm run lint:report"
}
```

## What `npm run e2e` verifies

- `rhythmguard/use-scale`
  - accepts on-scale `px`/`rem`/`em`
  - rejects `13px`
  - checks `translateX/Y` in `transform`
  - preset alias behavior (`8pt`) and `customScale` override
  - unknown preset warning clarity
- `rhythmguard/prefer-token`
  - rejects raw literals
  - allows tokenized values
  - migration mode `allowNumericScale: true` behavior
  - preset vs customScale behavior in migration mode
  - tokenMap autofix (`12px -> var(--space-3)`)
- `rhythmguard/no-offscale-transform`
  - rejects `translateY(18px)`
  - allows `translateY(16px)`
  - fixes `18px -> 16px` inside transform
- regression gotchas
  - shorthand values
  - mixed units (`0.75rem`, `0.8125rem`)
  - negatives and percentages
  - math functions (`calc`) with enforcement enabled
  - transform complexity (`translate3d` + `rotate`)

## Deterministic fix snapshots

`npm run e2e:fix` runs fix twice per scenario and guarantees:

1. run1 output equals run2 output (determinism)
2. output matches committed golden snapshots

Snapshot scenarios:

- `snapshots/recommended-fix/`
- `snapshots/custom-fix/`

To intentionally refresh snapshots:

```bash
npm run e2e:fix:update
```

## CI matrix

GitHub Actions workflow: `.github/workflows/e2e.yml`

- Node: `18.18.2`, `20.x`, `22.x`
- Stylelint: `16.0.0`, `16` (latest v16)
- Plugin source: `npm`, `local checkout`

This gives broad confidence with minimal matrix complexity.

## Recommended worktree execution model

Use isolated worktrees for parallel confidence runs:

- baseline: plugin repo sanity
- fixtures: this E2E harness
- real app: integration in a production-like repository
- perf: benchmark/perf sweeps

## Ready-to-commit structure

```text
rhythmguard-e2e-fixtures/
  .editorconfig
  .gitignore
  README.md
  package.json
  postcss.config.cjs
  stylelint.config.recommended.cjs
  stylelint.config.strict.cjs
  stylelint.config.custom.cjs
  stylelint.config.transform-only.cjs
  stylelint.config.invalid-preset.cjs
  stylelint.config.alias-8pt.cjs
  stylelint.config.custom-scale.cjs
  stylelint.config.migration-rhythmic-4.cjs
  stylelint.config.migration-rhythmic-8.cjs
  stylelint.config.migration-custom-scale.cjs
  .github/
    workflows/
      e2e.yml
  scripts/
    lib/
      stylelint-runner.mjs
    install-local-plugin.mjs
    lint-report.mjs
    run-e2e-assertions.mjs
    verify-fix-snapshots.mjs
  postcss/
    src.css
  styles/
    advanced.scss
    alias-check.css
    bad.css
    calc.css
    edge-cases.css
    good.css
    migration.css
    modules.module.css
    prefer-token.fail.css
    prefer-token.pass.css
    tokens.css
    transform.fail.css
    transform.pass.css
    use-scale.fail.css
    use-scale.pass.css
  snapshots/
    custom-fix/
    recommended-fix/
```

## Acceptance gate

Treat this repo as green only when all are true:

- `npm run ci` passes locally
- CI matrix passes
- fix snapshots are stable across reruns
- no unrelated diff churn in autofix output
