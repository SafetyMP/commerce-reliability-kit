# Changelog

## Dispatch review · Unreleased, 2026-12-13

- Follow Mina’s 4 pm callback through pickup. Change the listing and inspection record, then test whether a faster review still leaves someone with an unsupported promise.
- Answer a customer call, compare three dispatch policies on four synthetic captures and adjust the cost of a pilot. Technical evidence and shift assignments stay in the browser.
- Use [reviewShipmentNotice](../guides/cli-guide.md#shipment-notice-api) to check a complete handoff claim against a single evaluated capture.
- Technical evidence now links the selected result to the code and tests that produced it.
- Update local paths for scenarios and profiles under `examples/`, schemas under `packages/schemas/` and acceptance checks under `tests/acceptance/`. The CLI and library entry points are unchanged.
- Find guides and reference material in the [documentation index](../README.md). Updated fixture provenance changes scenario input hashes. See [compatibility](../reference/COMPATIBILITY.md#shipment-notices).

## Security maintenance — unreleased, 2026-10-29

- Update Ajv from 8.17.1 to 8.18.0 and Vite from 7.2.2 to 7.3.7, including Vite-required esbuild dependencies, to address reported dependency security advisories.

## 0.1.0 — unreleased, 2026-10-28

- 24 synthetic scenarios, deterministic order/fulfillment/inventory/freshness checks, explicit evaluation time, nonoverlapping facility aggregation, and shipment deadlines.
- Normalized JSON/JSONL/CSV capture imports, external integration assertions, and compatible report comparison.
- JSON, escaped standalone HTML, and JUnit reports with separate diagnostic/assertion denominators.
- Evidence/scenario/report contract 1.1.0: point-capture boundaries and conservative unknown/non-atomic handling. External captures evaluate diagnostic/finding expectations plus completion without injecting fixture outcomes.
- Rules 1.1.1 retain mapped orders, orphan shipment obligations, and blocked deadlines as inconclusive subjects instead of silently removing them from finding-absence checks.
- Six-fixture React demo with evidence inspection, policy controls, comparison, and bounded session history. The current experience replaces the earlier file actions with in-page review.
- Public contribution/security/support guidance, Pages workflow, hash navigation, static metadata, and publication inventory checks.

No release tag, registry publication, provider validation, or production certification is implied. See [compatibility](../reference/COMPATIBILITY.md) for version boundaries.
