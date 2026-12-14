# Commerce Reliability Kit documentation

[Open the dispatch simulation](https://safetymp.github.io/commerce-reliability-kit/) · [Install from source](../README.md#quick-start)

## Decide what the shop can promise

1. [Compare three approaches to shipping emails](guides/demo-guide.md). See which customer updates would go out too soon and which could go out now.
2. [Replay a disputed carton](guides/demo-guide.md#replay-a-disputed-carton) or [walk through a support call](guides/demo-guide.md#five-tables-before-the-doors-open).
3. [Compare alternatives](guides/demo-guide.md#when-the-kit-fits) and [check the limits](reference/limitations.md) before piloting a rule.

## Test an integration

| Goal | Guide | Working example |
| --- | --- | --- |
| Review a draft against a report | [Shipment notice API](guides/demo-guide.md#check-a-real-integration-offline) | [Outbox tests](../apps/demo/tests/outbox.test.ts) |
| Compare a connector’s behavior | [CLI and library](guides/cli-guide.md) | [Faulty and corrected runs](../examples/run-integration.ts) |
| Evaluate collected records | [Import formats and coverage](guides/IMPORTS.md) | [Capture integration](../examples/run-capture-integration.ts) |
| Turn an incident into a regression | [Scenario authoring](guides/SCENARIO-AUTHORING.md) | [Partial shipment](../scenarios/partial-shipment.json) |

## Understand a result

[Architecture and Lean checks](reference/architecture.md) · [Compatibility](reference/COMPATIBILITY.md) · [Scenario expectations](reference/EXPANDED-ORACLES.md) · [Sources](reference/SOURCES.md)

## Maintain the project

- [Development](maintainers/development.md) · [Integration checks](maintainers/ci.md) · [Pages and rollback](maintainers/deployment.md)
- [Roadmap](project/roadmap.md) · [Changes](project/CHANGELOG.md) · [Governance](project/GOVERNANCE.md) · [Commercial boundary](project/commercial-boundary.md)
- [Contribute](../.github/CONTRIBUTING.md) · [Get help](../.github/SUPPORT.md) · [Conduct](../.github/CODE_OF_CONDUCT.md) · [Report a vulnerability](../.github/SECURITY.md)
