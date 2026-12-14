# Architecture

The Node toolkit lives in `packages/`: core validation, rules, assertions, explicit clock and evidence context; normalized capture importers; report rendering/comparison; and the CLI. Versioned contracts live in `schemas/`, 24 synthetic scenarios in `scenarios/`, and computed integration examples in `examples/`. The build emits JavaScript and portable contracts to root `dist/`. See the [CLI guide](../guides/cli-guide.md) and [import contract](../guides/IMPORTS.md).

The core separates supported diagnostics/findings from scenario assertions and behavioral integration assertions. Explicit evaluation time, account-qualified mappings, declared coverage, point captures, and policy determine sufficiency. Missing prerequisites produce uncertainty, not invented stock or proof of absence. Evidence/scenario/report schemas are 1.1.0, rules 1.1.1, tool 0.1.0; outcome/mapping/policy contracts remain 1.0.0.

The service call, [dispatch outbox](../../apps/demo/src/Outbox.tsx) and technical evidence use the same order records. The outbox compares three policies on [four independent captures](../../apps/demo/src/outbox.ts). Each runs the core fulfillment rule and then the [notice projection](../../packages/core/notice.ts). The [outbox tests](../../apps/demo/tests/outbox.test.ts) evaluate each in-memory capture with the full Node validator and compare the resulting balances and decisions. The notification policy and supplied evidence are outside the Lean proofs.

The separate service desk uses the partial-shipment browser fixture. Its compact technical workspace compares the selected case with two saved evaluator reports for the same order. The URL carries the selected packet, support action, stage, comparison run, loaner stock packet and listing limit. Worksheet inputs and the sponsor’s decision stay in session memory. The business case replays separate checked-in inventory fixtures against a fictional queue of counter pickups, online requests and two café loaners. The technical view reads the same inventory selection. The browser writes no orders or inventory.

The [carton replay](../../apps/demo/src/carton.ts) builds normalized synthetic evidence from the partial shipment. It runs the toolkit’s [fulfillment rule](../../packages/core/rules.ts) directly. The browser can reuse this logic because [canonical serialization](../../packages/core/canonical.ts) has no dependency on the file system. Node handles external input validation and hashing. The [replay tests](../../apps/demo/tests/carton.test.ts) check the selected capture against the Node evaluator for both arrival orders, complete and partial pages, corrections, conflicting counts at the same time, duplicate deliveries and voids. These tests do not prove that a real connector can retrieve or normalize its source data.

The application uses local assets and in-memory state. Vite produces the Pages artifact in `apps/demo/dist`. For the evidence model’s boundaries, see [limitations](limitations.md), [compatibility](COMPATIBILITY.md), and [governance](../project/GOVERNANCE.md).

## What the Lean checks cover

| Model | Rule checked | Boundary |
| --- | --- | --- |
| [Fulfillment](../../formal/Fulfillment.lean) | The remaining quantity is zero exactly when every line meets its obligation. Extra units on another line cannot make up a shortfall. | The proof uses natural numbers. TypeScript checks safe integers, reversals and shipment identity. |
| [Evidence admission](../../formal/EvidenceAdmission.lean) | A completion assertion needs one agreed outcome, a conclusive calculation and agreement with the expectation to pass. Snapshot checks require complete coverage and exhausted pagination. | The caller declares identity, coverage and normalized records. The evaluator cannot independently verify those declarations. |
| [Milestone clock](../../formal/MilestoneClock.lean) | The milestone must occur by the atomic capture, and the capture by evaluation, before the Node evaluator credits the shipment. | Timestamps come from the caller. A handoff record alone cannot establish delivery. |

The validators and TypeScript emitters sit outside the arithmetic proof. Compare the [runtime tests](../../tests/fulfillment.test.ts) with the [proof checks](../maintainers/development.md#check-the-generated-rules) when changing the evaluator.
