# Commerce Reliability Kit documentation

Start with the [first CLI report](../README.md#quick-start) or [open the synthetic order](https://safetymp.github.io/commerce-reliability-kit/#case) in a browser. The examples use different orders and the same rules for reporting an unknown balance.

## Use the kit

| Task | Guide | Example |
| --- | --- | --- |
| Decide what support can tell a customer | [Order and inventory walkthrough](demo-guide.md) | [Browser fixtures](../apps/demo/src/fixtures.ts) |
| Check whether a connector closed an order too early | [CLI commands, library API and exit codes](cli-guide.md) | [Faulty and corrected connectors](../examples/run-integration.ts) |
| Reconcile records from another system | [Import formats, coverage and privacy](IMPORTS.md) | [Capture integration](../examples/run-capture-integration.ts) |
| Turn an incident into a repeatable test | [Scenario authoring](SCENARIO-AUTHORING.md) | [Partial shipment](../scenarios/partial-shipment.json) |

## Interpret a result

- [Architecture](architecture.md) traces data through the evaluator and describes the scope of the Lean proofs.
- [Limitations](limitations.md) explains missing evidence, supported quantities and privacy. [Compatibility](COMPATIBILITY.md) identifies the schema and rule versions to compare.
- [Expected results for the expanded scenarios](EXPANDED-ORACLES.md) and [dated sources](SOURCES.md) explain where the test expectations came from.

## Maintain the project

- [Development](maintainers/development.md) covers the two installations, test suites, proof checks and local preview.
- [Continuous integration](maintainers/ci.md) covers JUnit output, exit codes and offline installation. [Deployment](maintainers/deployment.md) covers GitHub Pages, browser checks and rollback.
- Read the [roadmap](project/roadmap.md) and [commercial boundary](project/commercial-boundary.md) before proposing features. See [contributing](../CONTRIBUTING.md) for review requirements and [security](../SECURITY.md) for private reports.
