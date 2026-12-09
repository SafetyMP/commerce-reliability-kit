import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate } from '../packages/core/index.ts';
import { fixture } from './helpers.ts';

test('external captures and connector outcomes must independently support completion', () => {
  for (const actual of [false, true, null]) {
    for (const observed of [[], [false], [true], [false, true], [true, true]]) {
      for (const expected of [false, true]) {
        const scenario = fixture('partial-shipment');
        const declaration = scenario.integrationAssertions?.[0];
        assert.ok(declaration);
        declaration.expectedCompleted = expected;
        // Keep the declaration required by demo mode, which is excluded in assert mode.
        scenario.assertions = scenario.assertions.filter(a => a.kind === 'integration-status');
        const capture = structuredClone(scenario.evidence);
        if (actual === null) capture.coverage.find(c => c.resource === 'shipments')!.pagination = 'remaining';
        if (actual === true) for (const row of capture.observations) {
          if (row.entityType === 'shipment') row.fields.quantity = 10;
        }
        capture.outcomes = observed.map((completed, i) => ({ id: 'outcome-' + i, sourceId: 'shop', orderId: 'A', completed }));
        const report = evaluate(scenario, { mode: 'assert', observedEvidence: capture });
        const agrees = observed.every(value => value === observed[0]);
        const verdict = !observed.length || !agrees || actual === null ? 'INCONCLUSIVE'
          : observed[0] === expected && expected === actual ? 'PASS' : 'FAIL';
        assert.equal(report.integrationAssertions[0]!.status, verdict, JSON.stringify({ actual, observed, expected }));
        assert.equal(report.summary.exitCode, { PASS: 0, FAIL: 1, INCONCLUSIVE: 2 }[verdict]);
      }
    }
  }
});

test('a connector outcome cannot establish an unqualified shipment capture', () => {
  for (const status of ['complete', 'partial', 'unknown', 'failed'] as const) {
    for (const pagination of ['exhausted', 'remaining', 'unknown'] as const) {
      const scenario = fixture('partial-shipment');
      const shipment = scenario.evidence.coverage.find(c => c.resource === 'shipments')!;
      Object.assign(shipment, { status, pagination });
      const report = evaluate(scenario, { mode: 'assert', observed: [
        { id: 'connector', sourceId: 'shop', orderId: 'A', completed: false },
      ] });
      const usable = status === 'complete' && pagination === 'exhausted';
      assert.equal(report.integrationAssertions[0]!.status, usable ? 'PASS' : 'INCONCLUSIVE');
      assert.equal(report.summary.exitCode, usable ? 0 : 2);
    }
  }
});
