import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateScenario, scenarios } from '../src/evaluator.ts';
import { compareRuns } from '../src/reports.ts';
import { createExport, escapeHTML, renderHTML } from '../src/export.ts';
import type { Policy } from '../src/types.ts';

test('a time-only comparison names the changed time without inventing policy or evidence changes', () => {
  const before = evaluateScenario('stale-evidence', 'corrected');
  const after = structuredClone(before);
  after.evaluationTime = '2026-10-28T11:10:00Z';
  const result = compareRuns(before, after);
  assert(result.compatible && result.sameEvidence && result.samePolicy && !result.sameTime);
  assert.match(result.warning, /different evaluation times/i);
  assert.doesNotMatch(result.warning, /use different policies or evidence/);
});

test('absence requires two post-allowance captures, including exact boundary instants', () => {
  for (const [allowanceMinutes, count, status, finding] of [
    [35, 2, 'PASS', true], [36, 1, 'INCONCLUSIVE', false],
    [50, 1, 'INCONCLUSIVE', false], [51, 0, 'PASS', false],
  ] as const) {
    const r = evaluateScenario('missing-order', 'corrected', { allowanceMinutes });
    assert.equal(r.metrics.postAllowanceObservations, count);
    assert.equal(r.assertions[0]!.status, status);
    assert.equal(r.findings.some(f => f.id === 'order.missing'), finding);
    if (allowanceMinutes === 51) assert.equal(r.assertions[0]!.expected, 'Within synchronization allowance');
  }
});

test('relaxed policies cannot turn missing quantities or partial coverage into a pass', () => {
  for (const s of scenarios) {
    const policies: Policy[] = Object.hasOwn(s.defaults, 'buffer') ? [{ buffer: 0 }, { buffer: 100 }]
      : Object.hasOwn(s.defaults, 'freshnessMinutes') ? [{ freshnessMinutes: 0 }, { freshnessMinutes: 1000 }]
      : Object.hasOwn(s.defaults, 'allowanceMinutes') ? [{ allowanceMinutes: 0 }, { allowanceMinutes: 1000 }]
      : [{}];
    for (const policy of policies) {
      const r = evaluateScenario(s.id, 'insufficient', policy);
      assert.equal(r.assertions[0]!.status, 'INCONCLUSIVE', `${s.id}: ${JSON.stringify(policy)}`);
      assert(!r.findings.some(f => ['order.missing', 'inventory.mismatch'].includes(f.id)));
    }
  }
});

test('zero-buffer agreement is a pass even for the faulty example; conclusions follow output, not its label', () => {
  const r = evaluateScenario('inventory-buffer', 'faulty', { buffer: 0 });
  assert.equal(r.assertions[0]!.status, 'PASS');
  assert.equal(r.assertions[0]!.expected, '14 expected published units; mismatch');
  assert.equal(r.assertions[0]!.observed, r.assertions[0]!.expected);
  assert.equal(r.findings[0]!.id, 'inventory.mismatch');
});

test('HTML escapes every string field, including IDs, times, coverage and full-report metadata', () => {
  const payload = '</title></summary></pre><script>alert("x")</script><img src=x onerror="alert(1)">&\'';
  const original = structuredClone(evaluateScenario('partial-shipment', 'faulty'));
  // Exercise each string separately, including nested fields not explicitly printed in tables.
  function* strings(value: unknown, path: (string | number)[] = []): Generator<(string | number)[]> {
    if (typeof value === 'string') yield path;
    else if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) yield* strings(child, [...path, key]);
    }
  }
  for (const path of strings(original)) {
    const report = structuredClone(original);
    let parent: any = report;
    for (const part of path.slice(0, -1)) parent = parent[part];
    parent[path.at(-1)!] = payload;
    const html = renderHTML(report);
    assert.doesNotMatch(html, /<script\b|<img\b|onerror="alert/, path.join('.'));
    assert(!html.includes(payload), path.join('.'));
    assert(html.includes('&lt;script&gt;'), path.join('.'));
    assert.deepEqual(JSON.parse(createExport(report, 'json').content), report);
  }
  assert.equal(escapeHTML(payload).includes('<'), false);
});

test('standalone report serialization remains pure without browser APIs', () => {
  const report = evaluateScenario('partial-shipment', 'corrected');
  const original = structuredClone(report);
  assert.equal(createExport(report, 'html').content, renderHTML(report));
  assert.deepEqual(JSON.parse(createExport(report, 'json').content), report);
  assert.deepEqual(report, original);
});
