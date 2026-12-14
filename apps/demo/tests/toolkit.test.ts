import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { evaluate, validateReport } from '../../../packages/core/index.ts';
import snapshots from '../examples/node-runs.json' with { type: 'json' };
import { record } from './recordings.ts';
import { corpus, preview, replayRules, reports } from '../src/toolkit.ts';

test('browser diagnostics match all checked-in scenarios at both clocks', () => {
  const dir = new URL('../../../examples/scenarios/', import.meta.url);
  assert.deepEqual(corpus.map(s => s.id + '.json').sort(), readdirSync(dir).filter(p => p.endsWith('.json')).sort());
  for (const s of corpus) for (const minutes of [0,60]) {
    const actual = replayRules(s, minutes);
    const reference = evaluate(s, {evaluationTime: actual.at});
    assert.deepEqual(actual.checks, reference.checks, s.id);
    assert.deepEqual(actual.findings.map(f => JSON.stringify(f)).sort(), reference.findings.map(f => JSON.stringify(f)).sort(), s.id);
  }
});

test('recorded imports, assertions and report comparisons reproduce with the Node implementation', () => {
  assert.deepEqual(record(), snapshots);
});

test('browser report output reproduces checked-in HTML and JUnit for both workflows', () => {
  for (const [folder, report] of [['inventory',reports.stock],['partial-shipment',reports.shipment]] as const) {
    validateReport(report);
    for (const format of ['html','junit']) {
      const file = new URL('../../../examples/reports/' + folder + '/report.' + (format === 'html' ? 'html' : 'xml'), import.meta.url);
      assert.equal(preview(report, format), readFileSync(file, 'utf8'));
    }
    assert.deepEqual(JSON.parse(preview(report, 'json')), report);
  }
  assert.match(preview(reports.shipment, 'handoff'), /6 units still open/);
  assert.match(preview(reports.stock, 'handoff'), /No fulfillment quantity check/);
});
