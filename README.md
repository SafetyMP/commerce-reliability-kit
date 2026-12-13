# Commerce Reliability Kit

A café opens tonight. Mina ordered five lamps and received one shipping notice. You’re Jo at the service desk. **Can you tell Mina all five are on their way?** A mistaken promise could leave her without time to arrange a pickup. Calling the packing bench pulls someone off the next order.

[Try the browser demo](https://safetymp.github.io/commerce-reliability-kit/#case) · [Replay a disputed carton](https://safetymp.github.io/commerce-reliability-kit/#replay) · [Documentation](docs/README.md) · [CLI and library](docs/cli-guide.md) · [Contributing](CONTRIBUTING.md)

[![Validation and Pages deployment](https://github.com/SafetyMP/commerce-reliability-kit/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/SafetyMP/commerce-reliability-kit/actions/workflows/pages.yml)

The kit turns that customer question into a repeatable test. Its Node.js CLI and TypeScript library check the status a connector reports against captured order, shipment and inventory records. Try one of 24 synthetic scenarios or supply normalized records from your own integration tests.

## Quick start

Use Node.js **22.23.2** and npm **10**. This early v0.1 toolkit runs from source. There is no published npm release.

```sh
git clone https://github.com/SafetyMP/commerce-reliability-kit.git
cd commerce-reliability-kit
npm ci --ignore-scripts
npm run build
node dist/packages/cli/index.js demo partial-shipment --format handoff
```

The [fixture](scenarios/partial-shipment.json) has ten units on order. Expect **four units recorded at handoff and six still open**. The duplicate shipment record should add nothing to the total.

To inspect the underlying evidence, create a report in a fresh directory.

```sh
node dist/packages/cli/index.js demo partial-shipment --output ./my-first-report
```

Open `my-first-report/report.html` or use the JSON and JUnit files alongside it. **A passing test can mean the kit correctly detected a problem.** A finding describes the order. An assertion checks whether the result matched the scenario's expectation.

## Demo

[Open Jo’s order file](https://safetymp.github.io/commerce-reliability-kit/#case) without installing anything. In this separate browser example, Mina ordered five lamps and the shop recorded three at handoff. Remove a shipment page and try to answer the same question again. With incomplete coverage, the service desk can no longer quote an exact balance.

![Mina’s five-lamp order and the records available to Jo](docs/assets/fulfillment-case.jpg)

[Compare the saved runs](https://safetymp.github.io/commerce-reliability-kit/#technical) or [walk through the inventory replay](docs/demo-guide.md) to decide how many loaner lamps the shop can offer.

### Test a correction that arrives first

[Replay two updates](https://safetymp.github.io/commerce-reliability-kit/#replay) to the same carton. Packing corrected five lamps to three. The older message arrives last. Reverse the arrivals and watch the simple connector change its answer. The [kit’s fulfillment rule](packages/core/rules.ts) still finds two open lamps. Tie the source timestamps or remove a shipment page and it withholds the balance.

Download the synthetic capture, place it in the repository root and rerun it after the build above.

```sh
node dist/packages/cli/index.js analyze carton-capture.json --at 2026-10-28T10:15:00Z --format handoff
```

The [replay guide](docs/demo-guide.md#replay-a-disputed-carton) explains the two clocks, the exit codes and how to test another connector.

### Follow Jo’s order into the code

1. [Fixtures](apps/demo/src/fixtures.ts) describe the order, cartons and which pages were collected.
2. The [browser evaluator](apps/demo/src/evaluator.ts) reconciles quantities. The [technical trace](apps/demo/src/TechnicalTrace.tsx) shows the result beside Jo’s reply.
3. The browser and CLI use the same [handoff formatter](packages/core/handoff.ts). For another connector, start with the [capture example](examples/run-capture-integration.ts) and [toolkit rules](packages/core/rules.ts).

## Test your integration

| Goal | Input | Next step |
| --- | --- | --- |
| Reproduce a bug | A synthetic scenario with explicit expectations | [Author a scenario](docs/SCENARIO-AUTHORING.md) |
| Check connector behavior | A scenario and the outcomes your connector produced | [Compare faulty and corrected runs](docs/cli-guide.md#three-workflows) |
| Diagnose a capture | Normalized JSON, JSONL or CSV plus an evaluation time | [Declare source mappings and coverage](docs/IMPORTS.md) |

You collect the records. The kit does not connect to merchant accounts, update stock or confirm delivery. Missing, stale or conflicting evidence can leave a result **INCONCLUSIVE**. Review the [limits](docs/limitations.md) before applying a finding to real orders. Reports can include sensitive input fields and local paths. Keep customer exports and secrets out of public issues and use [private vulnerability reporting](SECURITY.md).

## Verification

After the quick start, run these checks from the repository root. The browser demo uses its own lockfile.

```sh
npm run check
node acceptance/run-tests.mjs
npm --prefix apps/demo ci --ignore-scripts
node acceptance/frontend-check.mjs
node --test scripts/publication-check.test.mjs
node scripts/publication-check.mjs --check
```

See [local development](docs/maintainers/development.md) for the demo server, Lean checks and individual tests. [Architecture](docs/architecture.md) explains which arithmetic and evidence rules are proved and which assumptions remain with the caller.

## Project

[Support](SUPPORT.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Governance](GOVERNANCE.md) · [Changelog](CHANGELOG.md) · [SafetyMP portfolio](https://github.com/SafetyMP/SafetyMP)

Original code, documentation and synthetic fixtures use the [Apache 2.0 license](LICENSE). Preserve [NOTICE](NOTICE) and third-party attribution.
