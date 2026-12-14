import sample from '../../../examples/scenarios/partial-shipment.json' with { type: 'json' };
import { faultyIntegration, correctedIntegration } from '../../../examples/integrations.ts';
import { Context } from '../../../packages/core/context.ts';
import { completionVerdicts } from '../../../packages/core/evidence-admission.ts';
import { fulfillment, inventory } from '../../../packages/core/rules.ts';
import type { Evidence, Scenario } from '../../../packages/core/types.ts';
import { allocatePickup, stockCapture, type Offer } from './StockProbe.tsx';

export type CounterInput = { cap: Offer; sellable: number; shelf: boolean; late: boolean };

// Replay the same listing across both point captures to exercise persistence.
// The core evaluates what was listed. Only the case model assigns customers.
export function testPickup({cap, sellable, shelf, late}: CounterInput) {
  const capture = structuredClone(stockCapture(shelf ? 'count' : 'inspection'));
  const { evidence, evaluationTime } = capture.fixture;
  for (const row of evidence.observations) {
    if (row.sourceId === 'shop') row.fields.quantity = cap;
    if (row.sourceId === 'warehouse' && !shelf) row.fields.quantity = sellable;
  }
  const context = new Context(evidence as Evidence, evaluationTime);
  const check = inventory(context).checks[0]!;
  return { capture, check, plan: allocatePickup(capture, cap, late) };
}

export type Connector = 'faulty' | 'corrected' | 'missing' | 'both';

// One bundled integration assertion. The full Node runner also validates files,
// checks every target, produces reports and computes process-wide exit codes.
export function testCompletion(connector: Connector, partial: boolean) {
  const scenario = structuredClone(sample) as Scenario;
  const { evidence, evaluationTime } = scenario;
  const expectation = scenario.integrationAssertions![0]!;
  if (partial) evidence.coverage.find(scope => scope.resource === 'shipments')!.pagination = 'remaining';
  const check = fulfillment(new Context(evidence, evaluationTime)).checks
    .find(row => row.id === 'fulfillment.quantities:' + expectation.target)!;
  const observed = connector === 'missing' ? [] : connector === 'both'
    ? [...faultyIntegration(evidence), ...correctedIntegration(evidence)]
    : (connector === 'faulty' ? faultyIntegration : correctedIntegration)(evidence);
  const answers = new Set(observed.map(outcome => outcome.completed));
  const claim = answers.size === 0 ? 'missing' : answers.size > 1 ? 'conflicting' : answers.has(true) ? 'complete' : 'incomplete';
  const state = (check.status !== 'PASS' && check.status !== 'FAIL') || typeof check.details.completed !== 'boolean'
    ? 'unknown' : check.details.completed ? 'complete' : 'incomplete';
  const [status, reason] = completionVerdicts[claim][state][expectation.expectedCompleted ? 'complete' : 'incomplete'];
  return { scenario, check, observed, claim, state, status, reason,
    exit: status === 'PASS' ? 0 : status === 'FAIL' ? 1 : 2 };
}
