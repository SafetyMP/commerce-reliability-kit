import { Context } from '../../../packages/core/context.ts';
import { fulfillment } from '../../../packages/core/rules.ts';
import { reviewShipmentNotice } from '../../../packages/core/notice.ts';
import { evaluationTime, cartonCapture, type Revision } from './carton.ts';

export const policies = { check: 'Check each order', all: 'Send all', none: 'Hold all' } as const;
export type Policy = keyof typeof policies;

export function readPolicy(hash: string): Policy | null {
  const choice = new URLSearchParams(hash.split('?')[1]).get('policy');
  return choice && Object.hasOwn(policies, choice) ? choice as Policy : null;
}

// Each evaluation has its own independent synthetic shop snapshot. A missing
// page in one capture must not change the evidence available in the others.
function draft(orderId: string, customer: string, revision: Revision, missing: boolean, ordered: number,
               accountNote: string, record: string, task: string) {
  const { evidence } = cartonCapture({ revision, reversed: false, missing });
  // Distinct snapshot identities keep the separate captures distinguishable.
  for (const scope of evidence.coverage) {
    scope.id += '-' + orderId;
    scope.snapshotId += '-' + orderId;
  }
  for (const item of evidence.observations) {
    item.snapshotId += '-' + orderId;
    if (item.entityType === 'order') {
      item.fields.orderId = orderId;
      item.fields.ordered = ordered;
    }
    if (item.entityType === 'shipment') {
      item.fields.orderId = orderId;
      item.fields.shipmentId = 'CARTON-' + orderId;
      item.sourceRecordId = item.fields.shipmentId;
      if (item.fields.reversalOf) item.fields.reversalOf = item.fields.shipmentId;
    }
  }
  const { checks } = fulfillment(new Context(evidence, evaluationTime));
  const review = reviewShipmentNotice(checks, 'shop', orderId);
  return { orderId, customer, ordered, accountNote, record, task, evidence, ...review };
}

export const drafts = [
  draft('DEMO-1042', 'Mina’s Café', 'correction', false, 5, 'Opening tonight',
    'Packing changed five lamps to three at 10:08. The older count arrived last.',
    'Packing should locate the two open lamps before Mina loses her chance to arrange pickup.'),
  draft('DEMO-1050', 'Oak House', 'duplicate', false, 3, 'Guest rooms',
    'Two identical messages describe one carton of three. The order calls for three.',
    'Support can confirm handoff of all three lamps. Delivery still needs a carrier record.'),
  draft('DEMO-1051', 'Studio West', 'void', false, 5, 'Photo shoot',
    'Packing voided the five-lamp handoff at 10:08. No replacement appears in the complete record.',
    'Fulfillment should book a new pickup or find a replacement handoff.'),
  draft('DEMO-1052', 'Linden Books', 'duplicate', true, 5, 'Reading room',
    'One carton appears twice. A missing page could contain another carton.',
    'Ask the integration owner to retrieve all pages before quoting a balance.'),
];

export function simulate(policy: Policy) {
  const rows = drafts.map(draft => ({
    ...draft,
    send: policy === 'all' || (policy === 'check' && draft.decision === 'supported'),
  }));
  const released = rows.filter(row => row.send);
  return {
    rows,
    sent: released.length,
    held: rows.length - released.length,
    unsupported: released.filter(row => row.decision !== 'supported').length,
    delayed: rows.filter(row => !row.send && row.decision === 'supported').length,
  };
}

export function worklist(policy: Policy) {
  const { rows, sent, held } = simulate(policy);
  return [
    'North Quay Lighting · Synthetic dispatch simulation · ' + evaluationTime,
    policies[policy] + ' · ' + sent + ' to send · ' + held + ' to hold',
    'Only recorded handoffs are evaluated. No delivery confirmed or notices sent.',
    ...rows.map(row => [
      [row.orderId, row.customer, row.send ? 'SEND' : 'HOLD', row.decision].join(' · '),
      row.balance ? row.balance.shipped + ' recorded, ' + row.balance.remaining + ' open.' : 'Balance unknown.',
      row.record, row.task,
    ].join('\n')),
  ].join('\n\n') + '\n';
}

export type Draft = typeof drafts[number];

export function readTrace(hash: string): Draft | undefined {
  const id = new URLSearchParams(hash.split('?')[1]).get('trace');
  return drafts.find(row => row.orderId === id);
}

export function batchHref(policy: Policy | null, trace?: Draft) {
  const q = new URLSearchParams();
  if (policy) q.set('policy', policy);
  if (trace) q.set('trace', trace.orderId);
  return q.size ? '#case?' + q : '#case';
}

// Replay only the café's two recorded revisions. Keep source revisions, identity
// and coverage fixed. Changing the arrival order cannot change the order itself.
export function replayCafe(reverse: boolean) {
  const row = drafts[0]!;
  const capture = structuredClone(row.evidence);
  const events = capture.observations.filter(event => event.entityType === 'shipment');
  const times = events.map(event => event.ingestedAt!);
  if (reverse) {
    events.reverse();
    events.forEach((event, i) => { event.ingestedAt = times[i]!; });
    capture.observations = [...capture.observations.filter(event => event.entityType !== 'shipment'), ...events];
  }
  const { checks } = fulfillment(new Context(capture, evaluationTime));
  const { balance, decision } = reviewShipmentNotice(checks, 'shop', row.orderId);
  return { capture, events, balance, decision, lastCount: events.at(-1)!.fields.quantity! };
}
