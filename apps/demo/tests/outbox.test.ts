import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, reviewShipmentNotice } from '../../../packages/core/index.ts';
import { result } from '../../../packages/core/context.ts';
import { evaluationTime } from '../src/carton.ts';
import { batchHref, drafts, notices, readCall, readPolicy, replayCafe, simulate } from '../src/outbox.ts';

test('each in-page capture yields the same decision through the full validator and evaluator', () => {
  const expected = [
    ['open', 3, 2], ['supported', 3, 0], ['open', 0, 5], ['unknown', undefined, undefined],
  ];
  assert.deepEqual(drafts.map(row => {
    const report = evaluate(JSON.parse(JSON.stringify(row.evidence)), { evaluationTime });
    const { decision, balance } = reviewShipmentNotice(report.checks, 'shop', row.orderId);
    assert.equal(decision, row.decision);
    assert.deepEqual(row.check, report.checks.find(item => item.id === 'fulfillment.quantities:shop/' + row.orderId));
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
  const checked = simulate('check').rows;
  assert.deepEqual(checked.map(r => [r.customer, r.send, r.decision]), [
    ['Mina’s Café', false, 'open'], ['Oak House', true, 'supported'],
    ['Studio West', false, 'open'], ['Linden Books', false, 'unknown'],
  ]);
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

test('changing page coverage and arrival order updates the call and queue from the same evaluator', () => {
  for (const reverse of [false, true]) for (const missing of [false, true]) {
    const call = {reply: 'confirm' as const, reverse, missing};
    assert.deepEqual(readCall(batchHref('all', drafts[0], call)), call);
    const orders = notices(call);
    const cafe = orders[0]!;
    const report = evaluate(cafe.evidence, {evaluationTime});
    const review = reviewShipmentNotice(report.checks, 'shop', cafe.orderId);
    assert.deepEqual(cafe.balance, review.balance);
    assert.equal(cafe.check?.status, missing ? 'INCONCLUSIVE' : 'PASS');
    assert.equal(cafe.check?.reason, missing ? 'incomplete_coverage' : 'partial_fulfillment');
    assert.equal(review.decision, missing ? 'unknown' : 'open');
    assert.equal(cafe.balance?.remaining, missing ? undefined : 2);
    const trial = simulate('check', orders);
    assert.equal(trial.sent, 1);
    assert.equal(trial.rows.filter(row => row.balance === null).length, missing ? 2 : 1);
    assert.deepEqual(orders.slice(1), drafts.slice(1));
  }
  assert.equal(readCall('#case?reply=constructor').reply, null);
  assert.equal(drafts[0]!.balance?.remaining, 2);
});

test('pickup replays stay on the main case and survive technical review without opening old exercises', () => {
  for (const time of ['now','late'] as const) for (const cap of [3,5,6,null] as const) {
    const call = {reply:'follow' as const, reverse:true, missing:true, pickup:{time,cap,shelf:true}};
    for (const trace of [undefined, drafts[0]]) {
      const hash = batchHref('check', trace, call);
      assert.deepEqual(readCall(hash), call);
      assert.doesNotMatch(hash, /\b(stock|offer)=/);
    }
  }
  assert.equal(readCall('#case?reach=now&listing=3').pickup, undefined);
  assert.equal(readCall('#case?reply=close&policy=all&reach=now&listing=50').pickup?.cap, null);
  assert.equal(readCall('#case?reply=close&policy=all&reach=other&listing=3').pickup, undefined);
});
