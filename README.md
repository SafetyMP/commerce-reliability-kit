# Commerce Reliability Kit

[Answer Mina’s call](https://safetymp.github.io/commerce-reliability-kit/) · [Documentation](docs/README.md) · [Contribute](.github/CONTRIBUTING.md)

**Who calls Mina before pickup closes?** A carton scan triggers a shipping email. Packing corrects five lamps to three. Mina needs one for each table when her café opens at six. As Jo, decide what to tell her. Before the shop sends an automatic “all shipped” email, try the rule on four orders. Who gets a false promise? Who waits needlessly? Follow Mina’s call through pickup and see whether the shop can help her without breaking another promise.

[SafetyMP · The price of an early promise](https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/commerce.md) traces the decision from a disputed shipment to a shop-wide test. Could recording the count and callback owner in the existing ticket work as well as a shared report? The kit tests the shop’s promises. People decide who gets the stock.

[![Mina’s packing slip, the corrected count and three ways to respond](docs/assets/dispatch.jpg)](https://safetymp.github.io/commerce-reliability-kit/#case)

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
