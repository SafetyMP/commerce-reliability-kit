# Commerce Reliability Kit

An offline **TypeScript library and Node.js CLI** for testing commerce integrations. Replay one of 24 synthetic scenarios or supply normalized records. Check whether a connector closed an order too soon, missed a mapped order or published more inventory than the evidence supports.

[Quick start](#quick-start) · [CLI and API](#choose-a-workflow) · [Worked runs](#reproduce-a-connector-test) · [Technical demo](#browser-implementation) · [Source and tests](#follow-a-record-through-the-code) · [Verification](#run-the-tests) · [All guides](docs/README.md)

> **[Try the business simulation](https://safetymp.github.io/commerce-reliability-kit/)** · Can Jo catch a false shipping promise before Mina misses pickup? The browser uses the core fulfillment rule on fictional orders. It simulates emails and stock allocation. Neither the demo nor the toolkit connects to a live store.

## Quick start

Use Node.js 22.23.2 and npm 10. Build from source. The npm package is private.

```sh
git clone https://github.com/SafetyMP/commerce-reliability-kit.git
cd commerce-reliability-kit
npm ci --ignore-scripts
npm run build
node dist/packages/cli/index.js --help
node dist/packages/cli/index.js list order.presence
node dist/packages/cli/index.js demo partial-shipment --format handoff
```

The [CLI example](examples/scenarios/partial-shipment.json) has ten units on order. Two messages describe the same four-unit shipment, leaving six open. The example succeeds because it reproduces a known error. Use [`assert` with your connector’s output](docs/guides/cli-guide.md#three-workflows) to test your own integration.

Use `node dist/packages/cli/index.js help assert` for the connector workflow or `help api` for all runtime exports. [Command help](packages/cli/help.ts) includes `help status` for implemented features, constraints and [development priorities](docs/project/roadmap.md). Mapping uncertainty and independent scenario review remain open areas. The kit has no live provider adapters.

## Choose a workflow

The [CLI](packages/cli/index.ts) and [library entry point](packages/core/index.ts) share a synchronous evaluator. The caller supplies normalized observations, identity mappings, policy and coverage. File input, schema validation, hashing and report comparison run in Node. No provider credentials are required.

| Command | What it establishes | API |
| --- | --- | --- |
| `list [CHECK]` | Discovers installed fixtures by policy check. Use `--format json` for automation. | [listScenarios and loadScenario](packages/core/scenarios.ts) |
| `demo` | Replays a named fixture and checks its literal expectations. A known connector failure can be the expected result. | `evaluate(scenario)` |
| `validate` | Checks a scenario or normalized evidence envelope. JSONL and CSV observation streams require an empty-observation profile. | `validateScenario`, `validateEvidence`, `importCapture` |
| `analyze` | Evaluates captured evidence at an explicit UTC time. Findings are diagnostics, without a scenario’s pass criteria. | `evaluate(evidence, { evaluationTime })` |
| `assert` | Tests supplied outcomes against fixture evidence or tests a replacement capture against scenario expectations. | `evaluate(scenario, { mode: 'assert', observed })` or `observedEvidence` |
| `compare` | Compares compatible reports by stable identity and separates context changes from result changes. | `compareReports(before, after)` |

For demo and assert, exit 0 means required assertions passed, 1 means failure and 2 means insufficient support or no required assertions. Analyze returns 2 for missing or inconclusive checks and can return 0 with findings. Invalid input or runner failure returns 3.

## Reproduce a connector test

After building, run the following from the repository root. The [example connector](examples/integrations.ts) computes a completion claim from bundled evidence. Your own harness would call your connector and supply its outcomes in JSON or JSONL. The CLI does not call the connector for you.

```sh
node dist/examples/run-integration.js corrected examples/scenarios/partial-shipment.json > corrected.jsonl
node dist/packages/cli/index.js assert examples/scenarios/partial-shipment.json --observed corrected.jsonl --format junit
```

Expect one passing assertion and exit 0. Replace `corrected` with `faulty` in the first line and repeat both lines for exit 1. Omit `--observed corrected.jsonl` in the second line for a skipped assertion and exit 2. A missing claim cannot fall back to the fixture’s answer.

<details>
<summary><strong>Run the same checks in the library</strong> · compare outcomes and build a shift handoff</summary>

The package exposes one ESM entry point with TypeScript declarations. This example uses the local build. An installed local package exposes the same API as `commerce-reliability-kit` and installs the `commerce-check` binary.

```sh
node --input-type=module <<'JS'
import { evaluate, loadScenario, reviewShipmentNotice, renderFulfillmentHandoff } from './dist/packages/core/index.js'
import { faultyIntegration, correctedIntegration } from './dist/examples/integrations.js'
const s = loadScenario('partial-shipment')
for (const observed of [faultyIntegration(s.evidence), correctedIntegration(s.evidence), []]) {
  const r = evaluate(s, { mode: 'assert', observed })
  console.log(r.assertions[0].status, r.summary.exitCode)
}
const report = evaluate(s)
const { decision, balance } = reviewShipmentNotice(report.checks, 'shop', 'A')
const check = report.checks.find(row => row.id === 'fulfillment.quantities:shop/A')
console.log(decision, renderFulfillmentHandoff({
  order: 'shop/A', at: report.manifest.evaluationTime, refs: check.evidence, balance, synthetic: true
}))
JS
```

Expect `FAIL 1`, `PASS 0`, `INCONCLUSIVE 2` and an open six-unit balance. A notice decision can be `supported`, `open`, `unknown` or `exception`. Only `supported` backs a full handoff. Use [one evaluated capture and the exact source and order](docs/guides/cli-guide.md#shipment-notice-api).

</details>

<details>
<summary><strong>Import observations or replace a whole capture</strong> · inventory and order workflows</summary>

```sh
node dist/packages/cli/index.js validate examples/capture.csv --profile examples/profiles/inventory.json
node dist/packages/cli/index.js analyze examples/capture.jsonl --profile examples/profiles/inventory.json --at 2026-10-28T10:12:00Z
node dist/examples/run-capture-integration.js inventory corrected examples/scenarios/publication-buffer.json > corrected-capture.json
node dist/packages/cli/index.js assert examples/scenarios/publication-buffer.json --capture corrected-capture.json
node dist/examples/run-capture-integration.js order corrected examples/order-delivery.scenario.json > delivered-order-capture.json
node dist/packages/cli/index.js assert examples/order-delivery.scenario.json --capture delivered-order-capture.json
```

The profile supplies policy, source accounts, coverage and mappings alongside an empty observation list. The JSON equivalent, `examples/capture.json`, carries its own envelope. Both inventory captures should show ten published units after a two-unit buffer. The order example should report `destination_present`. Change either generator to `faulty` for nine published units or a missing destination order.

A replacement capture preserves the scenario policy and source account bindings. Supply outcomes in that bundle or separately with an empty bundle outcomes array. Coverage declarations, source IDs, unit conversion and facility non-overlap remain the caller’s responsibility. The [import guide](docs/guides/IMPORTS.md) covers normalization, point captures, missing data and limits.

</details>

<details>
<summary><strong>Inspect and compare report exports</strong> · JSON, HTML, JUnit and plain text</summary>

Use fresh output directories. The examples below evaluate two separate synthetic inputs with the same workflow.

```sh
node dist/packages/cli/index.js demo publication-buffer --output first-report
node dist/packages/cli/index.js demo persistent-mismatch --output capture-report
node dist/packages/cli/index.js compare first-report/report.json capture-report/report.json
```

Expect a new inventory finding and a context warning. The second fixture deliberately reports nine instead of ten. Comparison returns 0 even with changes. Review `contextChanges` before calling them regressions. Incompatible workflows or tool, rule, schema or importer versions are rejected.

`--format` controls standard output. JSON is the default. Use `html` for a readable report, `junit` for assertion results or `handoff` for fulfillment notes. `--output` independently creates `report.json`, `report.html` and `report.xml` without overwriting existing files. JUnit skips inconclusive and inapplicable assertions. Analysis has no workflow test cases. Protect all output as source evidence.

</details>

## Follow a record through the code

<details>
<summary><strong>Implementation and regression map</strong> · imports, diagnostics, decisions and outputs</summary>

| Responsibility | Implementation | Regression tests |
| --- | --- | --- |
| Normalize JSON, JSONL or CSV, retain import loss markers and enforce identifiers | [Importers](packages/importers/index.ts) · [Validation](packages/core/validation.ts) · [Types](packages/core/types.ts) | [Imports](tests/importers.test.ts) · [Identity](tests/identity.test.ts) · [Input safety](tests/security.test.ts) |
| Resolve source revisions, page coverage, freshness and observation time | [Context](packages/core/context.ts) · [VirtualClock](packages/core/clock.ts) | [Capture contracts](tests/contracts.test.ts) · [Temporal boundaries](tests/review.test.ts) |
| Distinguish a synchronization delay from persistent absence in the mapped destination | [orderPresence and freshness](packages/core/rules.ts) | [Order scope and timing](tests/order.test.ts) |
| Reconcile shipment lines, cancellations, duplicates, reversals, overshipment and deadlines | [fulfillment](packages/core/rules.ts) · [Line balance](packages/core/line-balance.ts) · [Milestone time](packages/core/milestone-clock.ts) | [Quantities](tests/fulfillment.test.ts) · [Deadlines](tests/expanded-rules.test.ts) |
| Check comparable stock semantics, conversions, facility overlap, buffers, tolerance and persistence | [inventory](packages/core/rules.ts) | [Inventory](tests/inventory.test.ts) · [Aggregation](tests/expanded-rules.test.ts) |
| Score findings and external completion claims separately from diagnostics | [Assertions](packages/core/assertions.ts) · [Evidence admission](packages/core/evidence-admission.ts) · [Outcome example](examples/integrations.ts) · [Capture examples](examples/capture-integrations.ts) | [Literal expectations](tests/oracle.test.ts) · [Completion matrix](tests/evidence-admission.test.ts) · [Account bindings](tests/contract-review.test.ts) |
| Review a draft notice or render a shift note from the assessed balance | [reviewShipmentNotice](packages/core/notice.ts) · [Handoff](packages/core/handoff.ts) · [API example](docs/guides/cli-guide.md#shipment-notice-api) | [Outbox parity](apps/demo/tests/outbox.test.ts) · [CLI](tests/cli.test.ts) |
| Produce HTML, JUnit and JSON reports, track context changes | [Renderers](packages/report/index.ts) · [Canonical data](packages/core/canonical.ts) · [Comparison](packages/report/compare.ts) | [Reports](tests/report.test.ts) · [Comparison](tests/compare.test.ts) |

The versioned schemas cover [evidence](packages/schemas/evidence.schema.json), [scenarios](packages/schemas/scenario.schema.json), [outcomes](packages/schemas/outcome.schema.json) and [reports](packages/schemas/report.schema.json). Read [compatibility](docs/reference/COMPATIBILITY.md) before changing a contract. Start a new case with [scenario authoring](docs/guides/SCENARIO-AUTHORING.md) and the [corpus checks](tests/corpus.test.ts).

</details>

<details>
<summary><strong>Public exports by task</strong> · inputs, time, results and rendering</summary>

- Discover a case with `listScenarios(check?)` and `loadScenario(id)`. Filters are `order.presence`, `inventory.available`, `fulfillment.quantities` and `observation.freshness`.
- Read normalized input with `readJSON`, `parseJSON`, `importCapture`, `csvObservations` or `normalizeObservation`. Input files are local regular files up to 32 MiB. Unsupported observation fields become loss markers. Keep private values out of supported fields.
- Check contracts with `validateEvidence`, `validateScenario`, `validateOutcome` and `validateReport`. A structurally valid packet may still have insufficient evidence.
- Supply a UTC instant to `VirtualClock`, advance it in milliseconds and pass `clock.now()` to `evaluate` as `evaluationTime`. `counts` summarizes one result layer and `exitCode` scores required assertions. Use `report.summary.exitCode` for the selected workflow.
- Use `reviewShipmentNotice` and `handoffBalance` to inspect a handoff, then `renderFulfillmentHandoff`, `renderHTML` or `renderJUnit` to format output. `compareReports` checks versions and compares result identities. See the [export definitions](packages/core/index.ts) and [CLI regression tests](tests/cli.test.ts).

</details>

### Browser implementation

The [React app](apps/demo/src/App.tsx) uses [synthetic dispatch records](apps/demo/src/outbox.ts). The [carton replay](apps/demo/src/carton.ts) runs the shipment rule. The [stock allocation](apps/demo/src/StockProbe.tsx) and [pilot assumptions](apps/demo/src/CommerceCase.tsx) are simulations. The [browser evaluator](apps/demo/src/evaluator.ts) supports selected examples on the saved technical routes. See [navigation](apps/demo/tests/navigation.test.ts), [carton](apps/demo/tests/carton.test.ts) and [core parity](apps/demo/tests/core-parity.test.ts) tests.

Open **Technical evidence** on Mina’s order. The [interactive checks](apps/demo/src/DispatchBench.tsx) keep experimental choices separate from the dispatch decision. **Reset tests** restores the case inputs.

1. Under **4 pm pickup**, choose eight sellable lamps, a listing cap of six and a 4 pm callback. The core listing check passes because eight minus the buffer of two equals six. The queue protects three prior pickups, leaving five for six accepted web orders. Listing three protects two loaners but differs from the publication rule. Try calling at 5 pm or using the shelf count alone.
2. Under **Completion claim**, select the faulty, corrected, missing or conflicting answer for the independent ten-unit example. Withhold the final page to see why even a corrected claim can lack evidence. The [browser checks](apps/demo/src/dispatchChecks.ts) use the core inventory and fulfillment rules and the generated completion verdicts. [Regression tests](apps/demo/tests/markup.test.ts) compare them with Node. File validation and full reports remain Node responsibilities.
3. In the shipment trace, reverse message arrivals or remove a page. Those controls change the shared case record. Restore them before returning to dispatch if you want the original inputs.

Open **Explore the full toolkit** for the rest of the workflows. The [explorer](apps/demo/src/ToolkitExplorer.tsx) runs [core diagnostics](apps/demo/src/toolkit.ts) across all 24 scenarios at two clock settings and renders saved reports. [Recorded Node examples](apps/demo/tests/recordings.ts) cover imports, connector assertions and comparison. [Parity tests](apps/demo/tests/toolkit.test.ts) reproduce those examples and compare the diagnostic results with Node.

## Run the tests

```sh
npm run check
npm test
```

The demo has a separate lockfile. For browser development and acceptance checks run the following from the root.

```sh
npm --prefix apps/demo ci --ignore-scripts
node tests/acceptance/run-tests.mjs
node tests/acceptance/frontend-check.mjs
npm --prefix apps/demo run dev
```

<details>
<summary><strong>Package, verify and serve locally</strong> · optional checks</summary>

```sh
npm run demo
npm pack --offline --ignore-scripts --dry-run
node --test scripts/publication-check.test.mjs
node scripts/publication-check.mjs --check
PAGES_BASE_PATH=/commerce-reliability-kit/ npm --prefix apps/demo run build
node scripts/publication-check.mjs --artifact apps/demo/dist --base /commerce-reliability-kit/
PAGES_BASE_PATH=/commerce-reliability-kit/ npm --prefix apps/demo run preview
```

Stop the development server first. The source demo prints the partial-shipment report. The pack preview checks local compiled files after building. Use the preview server’s `/commerce-reliability-kit/` path for the static site. Optional `npm run smoke:offline -- --cache "$NPM_SMOKE_CACHE"` needs a populated cache. The separate `npm run performance:once` exercises repeated records on a single line.

- [Architecture](docs/reference/architecture.md#what-the-lean-checks-cover) maps the three Lean models to generated TypeScript. [Development](docs/maintainers/development.md#check-the-generated-rules) lists the commands for checking the generated code.
- [Offline installation](docs/maintainers/ci.md) requires a seeded cache. [Packaging](tests/packaging.test.ts) and [network tests](tests/network-cli.test.ts) cover the compiled CLI and library. The optional [performance probe](scripts/performance.mjs) exercises repeated records for one line.
- [Pages validation](.github/workflows/pages.yml) checks the [publication inventory](scripts/publication-check.mjs) and static assets before deployment. See [deployment](docs/maintainers/deployment.md) and [contributing](.github/CONTRIBUTING.md).

</details>

A handoff record cannot prove delivery. Review [evidence limits](docs/reference/limitations.md) before importing data. Keep customer records, reports and credentials out of public issues.

[Support](.github/SUPPORT.md) · [Security](.github/SECURITY.md) · [Apache 2.0](LICENSE) · [Notices](NOTICE) · [SafetyMP portfolio](https://github.com/SafetyMP/SafetyMP)
