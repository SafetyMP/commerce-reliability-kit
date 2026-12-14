# Commerce Reliability Kit

An offline **TypeScript library and Node.js CLI** for testing commerce integrations. Replay one of 24 synthetic scenarios or supply normalized records. Check whether a connector closed an order too soon, missed a mapped order or published more inventory than the evidence supports.

[Quick start](#quick-start) · [CLI and API](#choose-a-workflow) · [Source and tests](#follow-a-record-through-the-code) · [Verification](#run-the-tests) · [All guides](docs/README.md)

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

```sh
node dist/packages/cli/index.js validate examples/capture.csv --profile examples/profiles/inventory.json
node dist/packages/cli/index.js analyze examples/capture.json --at 2026-10-28T10:12:00Z
node dist/examples/run-integration.js corrected examples/scenarios/partial-shipment.json > corrected.jsonl
node dist/packages/cli/index.js assert examples/scenarios/partial-shipment.json --observed corrected.jsonl --format junit
```

The [CLI guide](docs/guides/cli-guide.md#three-workflows) includes faulty and corrected captures. Your connector runs in your own harness. An external capture must preserve policy and source account bindings. Provide bundle outcomes or separate outcomes, never both.

For demo and assert, exit 0 means required assertions passed, 1 means failure and 2 means insufficient support or no required assertions. Analyze returns 2 for missing or inconclusive checks and can return 0 with findings. Invalid input or runner failure returns 3.

## Follow a record through the code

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

### Browser implementation

The [React app](apps/demo/src/App.tsx) uses [synthetic dispatch records](apps/demo/src/outbox.ts). The [carton replay](apps/demo/src/carton.ts) runs the shipment rule. The [stock allocation](apps/demo/src/StockProbe.tsx) and [pilot assumptions](apps/demo/src/CommerceCase.tsx) are simulations. The [browser evaluator](apps/demo/src/evaluator.ts) supports selected examples on the saved technical routes. See [navigation](apps/demo/tests/navigation.test.ts), [carton](apps/demo/tests/carton.test.ts) and [core parity](apps/demo/tests/core-parity.test.ts) tests.

Open **Technical evidence → Explore the full toolkit**. The [explorer](apps/demo/src/ToolkitExplorer.tsx) runs [core diagnostics](apps/demo/src/toolkit.ts) across all 24 scenarios at two clock settings and renders saved reports. [Recorded Node examples](apps/demo/tests/recordings.ts) cover imports, connector assertions and comparison. [Parity tests](apps/demo/tests/toolkit.test.ts) reproduce those examples and compare the diagnostic results with Node.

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

- [Architecture](docs/reference/architecture.md#what-the-lean-checks-cover) maps the three Lean models to generated TypeScript. [Development](docs/maintainers/development.md#check-the-generated-rules) lists the commands for checking the generated code.
- [Offline installation](docs/maintainers/ci.md) requires a seeded cache. [Packaging](tests/packaging.test.ts) and [network tests](tests/network-cli.test.ts) cover the compiled CLI and library. The optional [performance probe](scripts/performance.mjs) exercises repeated records for one line.
- [Pages validation](.github/workflows/pages.yml) checks the [publication inventory](scripts/publication-check.mjs) and static assets before deployment. See [deployment](docs/maintainers/deployment.md) and [contributing](.github/CONTRIBUTING.md).

A handoff record cannot prove delivery. Review [evidence limits](docs/reference/limitations.md) before importing data. Keep customer records, reports and credentials out of public issues.

[Support](.github/SUPPORT.md) · [Security](.github/SECURITY.md) · [Apache 2.0](LICENSE) · [Notices](NOTICE) · [SafetyMP portfolio](https://github.com/SafetyMP/SafetyMP)
