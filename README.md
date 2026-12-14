# Commerce Reliability Kit

[Try the dispatch outbox](https://safetymp.github.io/commerce-reliability-kit/) · [Documentation](docs/README.md) · [Contribute](.github/CONTRIBUTING.md)

**Which customers can you tell that everything shipped?** An early email can leave a customer scrambling. Delaying every update makes people wait for good news. Try sending, holding and checking the same four drafts at a fictional lighting shop.

[![The kit checks four drafts. Only Oak House has a complete recorded handoff.](docs/assets/dispatch.jpg)](https://safetymp.github.io/commerce-reliability-kit/#case?policy=check)

The Node.js CLI and TypeScript library let integration teams replay corrected, duplicated and missing shipment records offline. Check a connector against 24 synthetic scenarios or bring normalized records. The [notice review](docs/guides/demo-guide.md#check-a-real-integration-offline) distinguishes an open order from an unknown balance. The kit never contacts a store or sends email.

## Quick start

Use Node.js 22.23.2 and npm 10. This unpublished toolkit runs from source.

```sh
git clone https://github.com/SafetyMP/commerce-reliability-kit.git
cd commerce-reliability-kit
npm ci --ignore-scripts
npm run build
node dist/packages/cli/index.js demo partial-shipment --format handoff
```

This [separate fixture](scenarios/partial-shipment.json) has ten units on order, four recorded at handoff and six still open. The duplicate shipment adds nothing. A test can pass because it correctly detected an operational problem.

- **Operations** · [Compare notice policies](docs/guides/demo-guide.md) or [trace a disputed draft](https://safetymp.github.io/commerce-reliability-kit/#case?policy=check&trace=DEMO-1042).
- **Engineering** · [Test a connector](docs/guides/cli-guide.md) or [import a capture](docs/guides/IMPORTS.md).
- **Maintainers** · Run `npm run check` and `npm test`, then follow the [complete checks](docs/maintainers/development.md).

A shop record cannot prove delivery. Read the [limits](docs/reference/limitations.md) and keep customer exports, reports and credentials out of public issues.

[Support](.github/SUPPORT.md) · [Security](.github/SECURITY.md) · [Apache 2.0](LICENSE) · [Notices](NOTICE) · [SafetyMP portfolio](https://github.com/SafetyMP/SafetyMP)
