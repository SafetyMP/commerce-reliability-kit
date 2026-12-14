const overview = `commerce-check · offline commerce integration tests
Run with the installed binary or node dist/packages/cli/index.js after npm run build.

  list       Find synthetic scenarios by diagnostic
  demo       Replay one scenario and score its expectations
  validate   Verify a scenario or normalized evidence contract
  analyze    Inspect captured evidence at a UTC instant
  assert     Test connector outcomes or a replacement capture
  compare    Separate changes in results from changes in context

Start with commerce-check list inventory.available
Then try commerce-check demo partial-shipment --format handoff

Use commerce-check help COMMAND for inputs and examples.
See help api for the TypeScript library or help status for limits and development.
Local evaluation only. Supply your own normalized records. No live connector runs.`;

const reports = `Report options
  --format json|html|junit|handoff   Default JSON. Handoff requires a quantity check.
  --output DIRECTORY                Write JSON, HTML and XML using exclusive creation.
Keep reports private. They retain supplied identifiers and observations.`;
const exits = 'Exit 0 for required assertions passing, 1 for failure, 2 for uncertainty or no required assertions, 3 for runner or input errors.';
const capture = 'JSON envelopes carry policy and coverage. CSV and JSONL observations require --profile with an empty observations array.';

const topics = {
  list: `commerce-check list [CHECK] [--format json]
Show synthetic scenario names and purposes or get machine-readable summaries.
CHECK is order.presence, inventory.available, fulfillment.quantities or observation.freshness.
Example  commerce-check list order.presence --format json`,
  demo: `commerce-check demo NAME [report options]
Use list to find a fixture. Demo success may mean a known connector error was reproduced.
Example  commerce-check demo missing-order --format html
${reports}
${exits}`,
  validate: `commerce-check validate FILE [--profile PROFILE]
Check a scenario or evidence contract without evaluating any rules.
${capture}
Example  commerce-check validate examples/capture.csv --profile examples/profiles/inventory.json
Exit 0 for valid input, 3 on error.`,
  analyze: `commerce-check analyze FILE --at UTC [--profile PROFILE] [report options]
${capture}
Example  commerce-check analyze examples/capture.json --at 2026-10-28T10:12:00Z
${reports}
Exit 0 can include findings. Exit 2 means inconclusive or absent checks. Errors return 3.`,
  assert: `commerce-check assert SCENARIO [--observed OUTCOMES] [--capture FILE [--profile PROFILE]] [report options]
Use JSON or JSONL outcomes to test behavior. A capture replaces fixture observations and
adds diagnostic and finding assertions. Preserve policy and account bindings. Bundle
outcomes must be empty when --observed is supplied. Missing outcomes stay inconclusive.
${capture}
Example after building from source
  node dist/examples/run-integration.js corrected examples/scenarios/partial-shipment.json > corrected.jsonl
  commerce-check assert examples/scenarios/partial-shipment.json --observed corrected.jsonl --format junit
${reports}
${exits}`,
  compare: `commerce-check compare BEFORE.json AFTER.json
Compare compatible JSON reports by stable identity. Review contextChanges before changes.
Example  commerce-check compare before/report.json after/report.json
Exit 0 includes differences. Incompatible workflows, versions and invalid inputs return 3.`,
  api: `TypeScript library · dist/packages/core/index.js
Try this in an ES module at the repository root after npm run build
  import { evaluate, loadScenario, reviewShipmentNotice } from './dist/packages/core/index.js'
  const report = evaluate(loadScenario('partial-shipment'))
  console.log(reviewShipmentNotice(report.checks, 'shop', 'A'))

  Fixtures      listScenarios(check?), loadScenario(id)
  Inputs        importCapture, normalizeObservation, csvObservations, parseJSON, readJSON
  Validation    validateEvidence, validateScenario, validateOutcome, validateReport
  Evaluation    VirtualClock, evaluate(input, options), counts, exitCode
  Reports       renderHTML, renderJUnit, compareReports
  Fulfillment   reviewShipmentNotice, handoffBalance, renderFulfillmentHandoff

For assert mode pass observed or observedEvidence. For analysis supply evaluationTime.
See docs/guides/cli-guide.md for capture, outcome and policy examples.`,
  status: `Implemented offline
  Validate normalized inputs and replay synthetic or supplied evidence.
  Check freshness, mapped order presence, fulfillment balances and inventory.
  Score connector behavior, render reports and compare compatible runs.

Limited scope
  Coverage and non-overlap are supplied declarations. Quantity and absence checks
  need point captures. No inferred bundle allocation or physical delivery guarantee.
  The browser simulates messages and stock allocation. It cannot operate a store.

Development priorities · docs/project/roadmap.md
  Independent scenario review, evidence semantics and mapping uncertainty.
  No supported provider adapters, live collectors, managed monitoring or automatic corrections.`,
};

export function help(topic?: string): string {
  if (topic === undefined) return overview;
  if (!Object.hasOwn(topics, topic)) throw new Error('Unknown help topic');
  return topics[topic as keyof typeof topics];
}
