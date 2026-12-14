# Development

Use Node **22.23.2**, npm **10**, TypeScript 5.9.3, React 19.2.0, and Vite 7.3.7. Keep root and demo lockfiles separate. Installation requires registry access or a populated npm cache; runtime evaluation needs no external services.

## Install and test

Run these commands from the repository root.

```sh
npm ci --ignore-scripts
npm --prefix apps/demo ci --ignore-scripts
npm run check
npm test
npm run build
npm --prefix apps/demo test
npm --prefix apps/demo run build
node --experimental-strip-types --test tests/acceptance/contract.test.mjs
node --experimental-strip-types tests/acceptance/frontend-gate.mjs
node --test scripts/publication-check.test.mjs
node scripts/publication-check.mjs --check
```

There is no lint command configured. `node tests/acceptance/run-tests.mjs` combines product and portable contract checks. `node tests/acceptance/frontend-check.mjs` combines demo gate, typecheck, tests, and build. Neither requires a host-specific launcher. Dependency installation is separate from tests.

For dependencies without executable shims, equivalent demo commands are:

```sh
node apps/demo/node_modules/typescript/bin/tsc -p apps/demo/tsconfig.json --noEmit
node --experimental-strip-types --test apps/demo/tests/*.test.ts
node apps/demo/node_modules/vite/bin/vite.js build apps/demo
```

## Check the generated rules

Use Elan with the repository’s [pinned Lean toolchain](../../lean-toolchain). These are the checks run by the [Pages workflow](../../.github/workflows/pages.yml).

```sh
lean -DwarningAsError=true --run formal/Fulfillment.lean
lean -DwarningAsError=true --run formal/EvidenceAdmission.lean
lean -DwarningAsError=true --run formal/MilestoneClock.lean
```

The commands verify the proofs and compare the generated TypeScript with the checked-in files. To regenerate after a deliberate model change, append `--write` to the corresponding command and review the diff. See [what each model covers](../reference/architecture.md#what-the-lean-checks-cover).

## Run and preview the demo

Start development with `npm --prefix apps/demo run dev`. Build and check the repository subpath:

```sh
PAGES_BASE_PATH=/commerce-reliability-kit/ npm --prefix apps/demo run build
node scripts/publication-check.mjs --artifact apps/demo/dist --base /commerce-reliability-kit/
npm --prefix apps/demo run preview
```

Visit the preview server at `/commerce-reliability-kit/`, including `#case` and `#technical`. Hash navigation survives refresh without server rewrites; in-memory worksheet edits clear on reload. Follow the [demo guide](../guides/demo-guide.md) for journeys and [deployment](deployment.md) for browser acceptance. Static checks and Node rendering are not browser verification.

## Review the publication inventory

The repository inventory is deterministic: `node scripts/publication-check.mjs --list` emits paths, and `--json` emits paths with SHA-256 content hashes. Only that reviewed set is intended for publication. Add new public files to `scripts/publication-files.json` deliberately; update documentation exceptions in `.gitignore` when adding public docs. The scanner does not discover or approve unlisted files. The check rejects broken relative Markdown file/heading links, recognizable sensitive paths/tokens, and source maps. Pattern scanning is not a full secret scanner or proof that data is safe; inspect actual publication files and the artifact manually.

For offline installation and compiled-consumer validation, see [CI notes](ci.md). Tests clean temporary directories. The manual performance script is not part of CI or normal checks. No scheduled campaign is configured.
