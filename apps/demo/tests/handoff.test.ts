import test from 'node:test';
import assert from 'node:assert/strict';
import { renderCaseHandoff } from '../src/handoff.ts';

test('the same order produces an actionable note and loses the exact balance when coverage goes missing', () => {
  const complete = renderCaseHandoff('faulty');
  const missing = renderCaseHandoff('insufficient');
  assert.match(complete, /3 units recorded at handoff; 2 units still open/);
  assert.match(complete, /Next: Fulfillment/);
  assert.match(missing, /Exact handoff balance is not established/);
  assert.doesNotMatch(missing, /units still open/);
  assert.match(missing, /Next: Integration owner/);
  assert.match(complete, /Synthetic example/);
});
