// Short Node-only excerpts. Regenerate from the root with
// node --experimental-strip-types apps/demo/tests/recordings.ts > apps/demo/examples/node-runs.json
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { evaluate, importCapture, compareReports, normalizeObservation } from '../../../packages/core/index.ts';
import { inventoryCapture, orderCapture } from '../../../examples/capture-integrations.ts';
import { correctedIntegration, faultyIntegration } from '../../../examples/integrations.ts';
import type { Scenario, Report } from '../../../packages/core/types.ts';

export function record() {
  const path = (file: string) => fileURLToPath(new URL('../../../examples/' + file, import.meta.url));
  const fixture = (file: string): Scenario => JSON.parse(readFileSync(path(file + '.json'),'utf8'));
  const shipment = fixture('scenarios/partial-shipment'), stock = fixture('scenarios/publication-buffer');
  const delivery = fixture('order-delivery.scenario');
  const summarize = (run: Report) => ({
    exit: run.summary.exitCode, assertions: run.assertions.map(a => a.id + ' · ' + a.status),
    checks: run.checks.filter(c => !c.id.startsWith('observation.')).map(c => c.reason),
  });
  const connector = (fix: boolean) => ({
    shipment: summarize(evaluate(shipment, { mode: 'assert', observed: (fix ? correctedIntegration : faultyIntegration)(shipment.evidence) })),
    inventory: summarize(evaluate(stock, { mode: 'assert', observedEvidence: inventoryCapture(stock.evidence, fix) })),
    delivery: summarize(evaluate(delivery, { mode: 'assert', observedEvidence: orderCapture(delivery.evidence, fix) })),
  });
  const baseline = evaluate(stock);
  const reordered = structuredClone(baseline);
  reordered.checks.reverse();
  const compare = (next: Report) => {
    const diff = compareReports(baseline, next);
    return { context: diff.contextChanges, changes: diff.changes.map(c => c.layer + ' · ' + c.change + ' · ' + c.id), warnings: diff.warnings };
  };
  const sample = (ext: string) => {
    const file = path('capture.' + ext);
    const imported = importCapture(file, ext === 'json' ? undefined : path('profiles/inventory.json'));
    const row = imported.observations[0]!;
    return { rows: imported.observations.length,
      input: ext === 'json' ? JSON.stringify(row) : readFileSync(file,'utf8').trim().split(/\r?\n/).slice(0,ext === 'csv' ? 2 : 1).join('\n'),
      normalized: normalizeObservation({...row, extra: 'discarded'}) };
  };
  return { faulty: connector(false), corrected: connector(true),
    missing: summarize(evaluate(shipment, {mode:'assert'})),
    mismatch: compare(evaluate(fixture('scenarios/persistent-mismatch'))), reordered: compare(reordered),
    json: sample('json'), csv: sample('csv'), jsonl: sample('jsonl') };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(record(), null, 2));
