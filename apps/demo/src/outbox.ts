import type { Offer } from './StockProbe.tsx';
import type { SupportAction } from './CommerceCase.tsx';
import type { Evidence } from '../../../packages/core/types.ts';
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

// Keep the exact rule result used by the notice projection for the developer trace.
function evaluateDraft(evidence: Evidence, orderId: string) {
  const { checks } = fulfillment(new Context(evidence, evaluationTime));
  const check = checks.find(item => item.id === 'fulfillment.quantities:shop/' + orderId);
  return { check, ...reviewShipmentNotice(checks, 'shop', orderId) };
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
  return { orderId, customer, ordered, accountNote, record, task, evidence, ...evaluateDraft(evidence, orderId) };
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

export type Pickup = { time: 'now' | 'late'; cap: Offer | null; shelf: boolean };
export type Call = { reply: SupportAction | null; missing: boolean; reverse: boolean; pickup?: Pickup };
export function readCall(hash: string): Call {
  const q = new URLSearchParams(hash.split('?')[1]);
  const reply = q.get('reply');
  const time = q.get('reach');
  const cap = q.get('listing');
  const call: Call = {
    reply: reply === 'close' || reply === 'follow' || reply === 'confirm' ? reply : null,
    missing: q.get('page') === 'missing',
    reverse: q.get('arrivals') === 'reversed',
  };
  // Reserve different keys from the earlier #case?offer=... support route.
  if (call.reply && readPolicy(hash) && (time === 'now' || time === 'late')) {
    call.pickup = {
      time, cap: cap === '3' || cap === '5' || cap === '6' ? Number(cap) as Offer : null,
      shelf: q.get('warehouse') === 'shelf',
    };
  }
  return call;
}

export function notices(call: Call): Draft[] {
  const { capture, balance, decision, check } = replayCafe(call.reverse, call.missing);
  const cafe = {
    ...drafts[0]!, evidence: capture, balance, decision, check,
    record: 'Packing changed five lamps to three at 10:08. ' +
      (call.reverse ? 'The correction arrived last.' : 'The older count arrived last.'),
    task: call.missing ? 'The integration owner must retrieve the missing page before Jo quotes a balance.'
      : drafts[0]!.task,
  };
  return [cafe, ...drafts.slice(1)];
}

export function simulate(policy: Policy, orders = drafts) {
  const rows = orders.map(draft => ({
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

export type Draft = typeof drafts[number];

export function readTrace(hash: string): Draft | undefined {
  const id = new URLSearchParams(hash.split('?')[1]).get('trace');
  return drafts.find(row => row.orderId === id);
}

export function batchHref(policy: Policy | null, trace?: Draft, call?: Call) {
  const q = new URLSearchParams();
  if (policy) q.set('policy', policy);
  if (trace) q.set('trace', trace.orderId);
  if (call?.reply) q.set('reply', call.reply);
  if (call?.missing) q.set('page', 'missing');
  if (call?.reverse) q.set('arrivals', 'reversed');
  if (policy && call?.reply && call.pickup) {
    q.set('reach', call.pickup.time);
    if (call.pickup.cap !== null) q.set('listing', String(call.pickup.cap));
    if (call.pickup.shelf) q.set('warehouse', 'shelf');
  }
  return q.size ? '#case?' + q : '#case';
}

// Replay only the café's two recorded revisions. Keep source revisions, identity
// and coverage fixed. Changing the arrival order cannot change the order itself.
export function replayCafe(reverse: boolean, missing = false) {
  const row = drafts[0]!;
  const capture = structuredClone(row.evidence);
  if (missing) {
    const page = capture.coverage.find(scope => scope.resource === 'shipments')!;
    page.status = 'partial';
    page.pagination = 'remaining';
  }
  const events = capture.observations.filter(event => event.entityType === 'shipment');
  const times = events.map(event => event.ingestedAt!);
  if (reverse) {
    events.reverse();
    events.forEach((event, i) => { event.ingestedAt = times[i]!; });
    capture.observations = [...capture.observations.filter(event => event.entityType !== 'shipment'), ...events];
  }
  return { capture, events, ...evaluateDraft(capture, row.orderId), lastCount: events.at(-1)!.fields.quantity! };
}
