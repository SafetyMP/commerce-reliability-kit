import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluate } from '../../../packages/core/index.ts';
import { evaluationTime, readReplay, replayCarton, type Revision } from '../src/carton.ts';
import { viewFromHash } from '../src/navigation.ts';

test('replay route restores bounded inputs, never arbitrary records', () => {
  assert.equal(viewFromHash('#replay?revision=conflict'), 'replay');
  assert.deepEqual(readReplay(new URLSearchParams('revision=conflict&reverse=1&missing=1')),
    { revision: 'conflict', reversed: true, missing: true });
  assert.equal(readReplay(new URLSearchParams('revision=constructor')).revision, 'correction');
});

const cases = [
  ['correction', 3, 2, 5, 3],
  ['conflict', null, null, 5, 3],
  ['duplicate', 3, 2, 3, 3],
  ['void', 0, 5, 5, 0],
] as const satisfies readonly [Revision, number | null, number | null, number, number][];
for (const [revision, shipped, remaining, lateCount, earlyCount] of cases) {
  for (const reversed of [false, true]) for (const missing of [false, true]) {
    test(`${revision}, reversed=${reversed}, missing page=${missing}`, () => {
      const { check, balance, connector, evidence, deliveries } = replayCarton({ revision, reversed, missing });
      assert.equal(connector, reversed ? earlyCount : lateCount);
      assert(deliveries[0]!.ingestedAt < deliveries[1]!.ingestedAt);
      const unknown = missing || revision === 'conflict';
      assert.equal(check.reason, missing ? 'incomplete_coverage' : unknown ? 'contradictory_revision' : 'partial_fulfillment');
      assert.deepEqual(balance, unknown ? null : { obligation: 5, shipped, remaining, overShipped: 0 });
      const cli = evaluate(JSON.parse(JSON.stringify(evidence)), { mode: 'analyze', evaluationTime });
      assert.deepEqual(cli.checks.find(c => c.id === 'fulfillment.quantities:shop/DEMO-1042'), check);
      assert.equal(cli.summary.exitCode, unknown ? 2 : 0);
    });
  }
}
