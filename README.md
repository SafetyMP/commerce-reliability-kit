# Commerce Reliability Kit

An offline **TypeScript library and Node.js CLI** for testing commerce integrations. Replay one of 24 synthetic scenarios or supply normalized records. Check whether a connector closed an order too soon, missed a mapped order or published more inventory than the evidence supports.

[Documentation](docs/README.md) · [CLI and library](docs/guides/cli-guide.md) · [Architecture](docs/reference/architecture.md) · [Contributing](.github/CONTRIBUTING.md)

> **[Try the business simulation](https://safetymp.github.io/commerce-reliability-kit/)** · Can Jo catch a false shipping promise before Mina misses pickup? The browser uses the core fulfillment rule on fictional orders. It simulates emails and stock allocation. Neither the demo nor the toolkit connects to a live store.

## Quick start

Use Node.js 22.23.2 and npm 10. Build from source. The npm package is private.

```sh
git clone https://github.com/SafetyMP/commerce-reliability-kit.git
cd commerce-reliability-kit
npm ci --ignore-scripts
npm run build
node dist/packages/cli/index.js demo partial-shipment --format handoff
```

The [CLI example](examples/scenarios/partial-shipment.json) has ten units on order. Two messages describe the same four-unit shipment, leaving six open. The example succeeds because it reproduces a known error. Use [`assert` with your connector’s output](docs/guides/cli-guide.md#three-workflows) to test your own integration.

## Follow a record through the code

| Stage | Entry point | Responsibility |
| --- | --- | --- |
| Input | [CLI](packages/cli/index.ts) · [`importCapture`](packages/importers/index.ts) | Read a JSON capture or pair JSONL or CSV records with a profile. |
| Evaluation | [`evaluate`](packages/core/index.ts) · [Rules](packages/core/rules.ts) | Validate the input, check coverage and resolve revisions at the supplied time. |
| Decision | [`reviewShipmentNotice`](packages/core/notice.ts) · [Example](docs/guides/cli-guide.md#shipment-notice-api) | Distinguish an open balance from missing evidence before claiming a complete handoff. |
| Output | [Reports](packages/report/index.ts) · [Comparison](packages/report/compare.ts) | Render HTML or JUnit and compare compatible reports. |

## Run the tests

```sh
npm run check
npm test
```

Start with [fulfillment regressions](tests/fulfillment.test.ts) or [author a scenario](docs/guides/SCENARIO-AUTHORING.md). The [development guide](docs/maintainers/development.md) covers browser tests, Lean checks and release validation.

A handoff record cannot prove delivery. Review [evidence limits](docs/reference/limitations.md) before importing data. Keep customer records, reports and credentials out of public issues.

[Support](.github/SUPPORT.md) · [Security](.github/SECURITY.md) · [Apache 2.0](LICENSE) · [Notices](NOTICE) · [SafetyMP portfolio](https://github.com/SafetyMP/SafetyMP)
