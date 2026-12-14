# Commerce Reliability Kit documentation

[Install and run the CLI](../README.md#quick-start) · [Run the tests](../README.md#run-the-tests) · [Trace the code](../README.md#follow-a-record-through-the-code)

## Integration guides

| Task | Guide | Working example |
| --- | --- | --- |
| Test a connector against a known scenario | [CLI and library](guides/cli-guide.md) | [Faulty and corrected runs](../examples/run-integration.ts) |
| Evaluate collected records | [Import formats and coverage](guides/IMPORTS.md) | [Capture integration](../examples/run-capture-integration.ts) |
| Check a draft notice against an evaluated order | [Shipment notice API](guides/cli-guide.md#shipment-notice-api) | [Outbox tests](../apps/demo/tests/outbox.test.ts) |
| Turn an incident into a regression | [Scenario authoring](guides/SCENARIO-AUTHORING.md) | [Partial shipment](../examples/scenarios/partial-shipment.json) |

## Technical reference

- [Architecture and Lean checks](reference/architecture.md) · [Evidence limits](reference/limitations.md) · [Compatibility](reference/COMPATIBILITY.md)
- [Scenario expectations](reference/EXPANDED-ORACLES.md) · [Sources](reference/SOURCES.md) · [Report status and exit codes](guides/cli-guide.md#status-and-denominators)

## Business simulation

[Follow Mina’s order](guides/demo-guide.md) from a packing correction through pickup. [Inspect the rule behind a notice](guides/demo-guide.md#inspect-order-evidence), [compare alternatives](guides/demo-guide.md#when-the-kit-fits) or [run the browser app locally](../apps/demo/README.md).

## Project maintenance

- [Development](maintainers/development.md) · [Integration checks](maintainers/ci.md) · [Pages and rollback](maintainers/deployment.md)
- [Roadmap](project/roadmap.md) · [Changes](project/CHANGELOG.md) · [Governance](project/GOVERNANCE.md) · [Commercial boundary](project/commercial-boundary.md)
- [Contribute](../.github/CONTRIBUTING.md) · [Get help](../.github/SUPPORT.md) · [Conduct](../.github/CODE_OF_CONDUCT.md) · [Report a vulnerability](../.github/SECURITY.md)
