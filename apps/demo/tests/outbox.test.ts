import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, reviewShipmentNotice } from '../../../packages/core/index.ts';
import { result } from '../../../packages/core/context.ts';
import { evaluationTime } from '../src/carton.ts';
import { drafts, readPolicy, replayCafe, simulate, worklist } from '../src/outbox.ts';

test('each exported capture yields the same decision through the full validator and evaluator', () => {
  const expected = [
    ['open', 3, 2], ['supported', 3, 0], ['open', 0, 5], ['unknown', undefined, undefined],
  ];
  assert.deepEqual(drafts.map(row => {
    const report = evaluate(JSON.parse(JSON.stringify(row.evidence)), { evaluationTime });
    const { decision, balance } = reviewShipmentNotice(report.checks, 'shop', row.orderId);
    assert.equal(decision, row.decision);
    assert.deepEqual(balance, row.balance);
    return [decision, balance?.shipped, balance?.remaining];
  }), expected);
});

test('distinct policies expose bad promises versus unnecessary delays for identical evidence', () => {
  assert.deepEqual(['all', 'none', 'check'].map(choice => {
    const policy = readPolicy('#case?policy=' + choice)!;
    const { sent, held, unsupported, delayed } = simulate(policy);
    return [sent, held, unsupported, delayed];
  }), [[4, 0, 3, 0], [0, 4, 0, 1], [1, 3, 0, 0]]);
  assert.equal(readPolicy('#case?policy=constructor'), null);
  assert.match(worklist('check'), /Oak House · SEND · supported/);
  assert.match(worklist('check'), /Linden Books · HOLD · unknown\nBalance unknown/);
});

test('missing, duplicate, inconsistent, canceled and surplus findings never support an all-shipped notice', () => {
  const complete = result('fulfillment.quantities:shop/ABC', 'PASS', 'fulfilled', ['slip'],
    { obligation: 1, shipped: 1, remaining: 0, overShipped: 0, completed: true });
  const review = (checks: typeof complete[]) => reviewShipmentNotice(checks, 'shop', 'ABC').decision;
  assert.equal(review([complete]), 'supported');
  for (const rows of [[], [complete, complete], [{ ...complete, id: 'fulfillment.quantities:other/ABC' }],
    [{ ...complete, details: { ...complete.details, completed: false } }],
    [{ ...complete, details: { ...complete.details, shipped: 0 } }],
    [{ ...complete, status: 'INCONCLUSIVE' as const }]]) assert.equal(review(rows), 'unknown');
  assert.equal(review([{ ...complete, details: { ...complete.details, obligation: 0, shipped: 0 } }]), 'exception');
  assert.equal(review([{ ...complete, status: 'FAIL', details: { ...complete.details, shipped: 2, overShipped: 1 } }]), 'exception');
});

test('the café correction changes the shortcut but never the evidence-backed notice decision', () => {
  for (const reverse of [false, true]) {
    const { capture, events, balance, lastCount, decision } = replayCafe(reverse);
    assert.deepEqual(events.map(event => event.fields.quantity), reverse ? [5, 3] : [3, 5]);
    assert.equal(lastCount, reverse ? 3 : 5);
    assert.equal(decision, 'open');
    assert.equal(balance?.remaining, 2);
    const report = evaluate(capture, { evaluationTime });
    assert.deepEqual(reviewShipmentNotice(report.checks, 'shop', 'DEMO-1042'), { decision, balance });
  }
  assert.deepEqual(drafts[0]!.evidence, replayCafe(false).capture);
});
