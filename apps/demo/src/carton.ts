import { Context } from '../../../packages/core/context.ts';
import { handoffBalance } from '../../../packages/core/handoff.ts';
import { fulfillment } from '../../../packages/core/rules.ts';
import type { Evidence, ShipmentObservation } from '../../../packages/core/types.ts';
import { getScenario, sourceFacts } from './fixtures.ts';

export const revisions = {
  correction: 'Correct five to three',
  conflict: 'Tie the timestamps',
  duplicate: 'Repeat three',
  void: 'Void the handoff',
} as const;
export type Revision = keyof typeof revisions;
export type ReplayOptions = { revision: Revision; reversed: boolean; missing: boolean };

export function readReplay(query: URLSearchParams): ReplayOptions {
  const key = query.get('revision');
  return {
    revision: key && Object.hasOwn(revisions, key) ? key as Revision : 'correction',
    reversed: query.get('reverse') === '1',
    missing: query.get('missing') === '1',
  };
}

export const evaluationTime = getScenario('partial-shipment').evaluationTime;
const at = (minute: number) => '2026-10-28T10:' + String(minute).padStart(2, '0') + ':00Z';

/** Generate only the closed, synthetic shop capture. Validation of external inputs belongs to the CLI. */
export function cartonCapture({ revision, reversed, missing }: ReplayOptions) {
  const { observations, coverage } = sourceFacts('partial-shipment', missing ? 'insufficient' : 'corrected');
  const order = observations.find(o => o.entityType === 'order')!;
  const shipment = observations.find(o => o.entityType === 'shipment')!;
  const original: ShipmentObservation = {
    ...shipment, updatedTime: at(6),
    fields: { ...shipment.fields, quantity: revision === 'duplicate' ? 3 : 5 },
  };
  const update: ShipmentObservation = {
    ...shipment, id: 'DEMO-shipment-delivery-2', evidenceRef: 'synthetic:DEMO-shipment-delivery-2',
    updatedTime: at(revision === 'conflict' || revision === 'duplicate' ? 6 : 8),
    fields: revision === 'void'
      ? { ...original.fields, milestone: 'voided', milestoneTime: at(8), reversalOf: original.fields.shipmentId }
      : shipment.fields,
  };
  // Keep the source revisions fixed when swapping delivery order.
  const deliveries = (reversed ? [original, update] : [update, original])
    .map((o, index) => ({ ...o, ingestedAt: at(9 + index) }));
  const evidence: Evidence = {
    schemaVersion: '1.1.0',
    sources: [{ id: 'shop', account: 'DEMO-shop', provider: 'synthetic-store', apiVersion: 'synthetic-1' }],
    coverage, observations: [order, ...deliveries], mappings: [], outcomes: [],
    policy: {
      version: '1.0.0', checks: ['fulfillment.quantities'], synchronizationAllowanceMs: 0, persistenceMs: 0,
      freshness: coverage.map(({ sourceId, resource }) => ({ sourceId, resource, cadenceMs: 60_000, freshnessLimitMs: 900_000 })),
    },
  };
  return { evidence, deliveries, order };
}

export function replayCarton(options: ReplayOptions) {
  const { evidence, deliveries, order } = cartonCapture(options);
  const checks = fulfillment(new Context(evidence, evaluationTime)).checks;
  const check = checks.find(c => c.id === 'fulfillment.quantities:shop/' + order.fields.orderId)!;
  const balance = handoffBalance(check.details);
  // Deliberately simple single-carton comparator, never the source of a support answer.
  const last = deliveries.at(-1)!.fields;
  const connector = last.milestone === 'voided' ? 0 : last.quantity!;
  return { evidence, deliveries, check, balance, connector };
}
