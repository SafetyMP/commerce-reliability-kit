import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { evaluate } from '../packages/core/index.ts';
import { correctedIntegration, faultyIntegration } from '../examples/integrations.ts';
import { fixture } from './helpers.ts';
const cli = (...args: string[]) => spawnSync(process.execPath, ['--experimental-strip-types', 'packages/cli/index.ts', ...args], { encoding: 'utf8', timeout: 10000 });
test('faulty and corrected integrations compute distinct external outcomes from the same input', () => {
  const s = fixture('partial-shipment');
  assert.equal(evaluate(s, { mode: 'assert', observed: faultyIntegration(s.evidence) }).summary.exitCode, 1);
  assert.equal(evaluate(s, { mode: 'assert', observed: correctedIntegration(s.evidence) }).summary.exitCode, 0);
  const order = s.evidence.observations[0]!; if (order.entityType === 'order') order.fields.ordered = 4;
  assert.equal(correctedIntegration(s.evidence)[0]!.completed, true);
});
test('CLI JSONL outcomes, empty stream, report files and invalid paths', () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'commerce-cli-test-')));
  try {
    const s = fixture('partial-shipment'), path = join(dir, 'outcomes.jsonl');
    const bin = join(dir, 'commerce-check.ts'); symlinkSync(join(process.cwd(), 'packages/cli/index.ts'), bin);
    const linked = spawnSync(process.execPath, ['--experimental-strip-types', bin, 'demo', 'normal-delay'], { encoding: 'utf8' });
    assert.equal(linked.status, 0, linked.stderr); assert.equal(JSON.parse(linked.stdout).summary.exitCode, 0);
    writeFileSync(path, correctedIntegration(s.evidence).map(o => JSON.stringify(o)).join('\n') + '\n');
    const run = cli('assert', 'examples/scenarios/partial-shipment.json', '--observed', path, '--format', 'junit');
    assert.equal(run.status, 0, run.stderr); assert.match(run.stdout, /<testsuites/);
    assert.doesNotMatch(run.stdout, /<failure /);
    writeFileSync(path, faultyIntegration(s.evidence).map(o => JSON.stringify(o)).join('\n'));
    const faulty = cli('assert', 'examples/scenarios/partial-shipment.json', '--observed', path, '--format', 'junit');
    assert.equal(faulty.status, 1, faulty.stderr); assert.match(faulty.stdout, /<failure /);
    writeFileSync(path, '');
    const missing = cli('assert', 'examples/scenarios/partial-shipment.json', '--observed', path, '--format', 'junit');
    assert.equal(missing.status, 2); assert.match(missing.stdout, /<skipped type="INCONCLUSIVE"/);
    const expectedMissing = cli('demo', 'missing-order', '--format', 'junit');
    assert.equal(expectedMissing.status, 0, expectedMissing.stderr); assert.doesNotMatch(expectedMissing.stdout, /<failure /);
    const demo = cli('demo', 'stale-observations', '--output', join(dir, 'report'));
    assert.equal(demo.status, 0, demo.stderr); assert.ok(JSON.parse(demo.stdout).summary.diagnostics.INCONCLUSIVE > 0);
    assert.match(readFileSync(join(dir, 'report/report.html'), 'utf8'), /Coverage/);
    assert.equal(cli('demo', 'normal-delay', '--output', join(dir, 'report')).status, 3);
    assert.equal(cli('demo', '../normal-delay').status, 3);
    assert.equal(cli('demo', 'normal-delay', '--format', 'csv').status, 3);
    assert.equal(cli('unknown-command', 'x').status, 3);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('analyze distinguishes operational findings from runner failure', () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'commerce-cli-test-')));
  try {
    const s = fixture('missing-order'), file = join(dir, 'capture.json'); writeFileSync(file, JSON.stringify(s.evidence));
    const run = cli('analyze', file, '--at', s.evaluationTime);
    assert.equal(run.status, 0, run.stderr); assert.ok(JSON.parse(run.stdout).findings.some((f: { ruleId: string }) => f.ruleId === 'order.missing'));
    assert.equal(cli('analyze', file).status, 3);
    assert.equal(cli('validate', file).status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('assert evaluates supplied capture observations and outcomes under the unchanged scenario policy', () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'commerce-external-')));
  try {
    const s = fixture('partial-shipment'), capture = structuredClone(s.evidence);
    capture.outcomes = [];
    const outcomes = join(dir, 'outcomes.json'), file = join(dir, 'evidence.json');
    writeFileSync(outcomes, JSON.stringify(correctedIntegration(s.evidence)));
    for (const o of capture.observations) if (o.entityType === 'shipment') o.fields.quantity = 10;
    writeFileSync(file, JSON.stringify(capture));
    const supplied = cli('assert', 'examples/scenarios/partial-shipment.json', '--capture', file, '--observed', outcomes);
    assert.equal(supplied.status, 1, supplied.stderr); // Fixture remaining=6 cannot mask supplied remaining=0.
    assert.equal(JSON.parse(supplied.stdout).checks.find((c: { id: string }) => c.id === 'fulfillment.quantities:shop/A').details.remaining, 0);
    capture.coverage[1]!.status = 'partial'; writeFileSync(file, JSON.stringify(capture));
    assert.equal(cli('assert', 'examples/scenarios/partial-shipment.json', '--capture', file, '--observed', outcomes).status, 2);
    capture.policy.persistenceMs = 0; writeFileSync(file, JSON.stringify(capture));
    assert.equal(cli('assert', 'examples/scenarios/partial-shipment.json', '--capture', file, '--observed', outcomes).status, 3);
    assert.throws(() => evaluate(s, { observedEvidence: capture }));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('CLI handoff names the scoped order, evidence and next owner without promising delivery', () => {
  const run = cli('demo', 'partial-shipment', '--format', 'handoff');
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /shop\/A/);
  assert.match(run.stdout, /4 units recorded at handoff; 6 units still open/);
  assert.match(run.stdout, /References:/);
  assert.match(run.stdout, /Next: Fulfillment/);
  assert.match(run.stdout, /does not establish delivery/);
});

test('CLI handoff does not print a balance for incomplete evidence', () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'commerce-handoff-')));
  try {
    const s = fixture('partial-shipment'); s.evidence.coverage[1]!.status = 'partial';
    const path = join(dir, 'capture.json'); writeFileSync(path, JSON.stringify(s.evidence));
    const run = cli('analyze', path, '--at', s.evaluationTime, '--format', 'handoff');
    assert.equal(run.status, 2, run.stderr);
    assert.match(run.stdout, /Exact handoff balance is not established/);
    assert.doesNotMatch(run.stdout, /units still open/);
    assert.match(run.stdout, /Next: Integration owner/);
  } finally { rmSync(dir, {recursive:true,force:true}); }
});

test('help connects every workflow and runtime export to offline examples and maturity limits', async () => {
  const {help} = await import('../packages/cli/help.ts');
  const api = await import('../packages/core/index.ts');
  const general = cli('--help');
  assert.equal(general.status, 0);
  for (const name of ['list','demo','assert','analyze','compare','validate']) {
    assert(general.stdout.includes('  ' + name + ' '), name);
    assert(help(name).startsWith('commerce-check ' + name), name);
  }
  const library = cli('help','api');
  assert.equal(library.status, 0);
  for (const key of Object.keys(api)) assert(library.stdout.includes(key), key);
  const status = cli('help','status');
  assert.equal(status.status, 0);
  assert.match(status.stdout, /Implemented offline[\s\S]+Limited scope[\s\S]+Development priorities/);
  assert.match(status.stdout, /No supported provider adapters/);
  assert.equal(cli('assert','--help').stdout.trim(), help('assert'));
  for (const args of [['help','__proto__'],['help','demo','unexpected'],['list','--format','xml'],['list','private-account-marker']]) {
    const invalid = cli(...args);
    assert.equal(invalid.status, 3);
    assert.equal(invalid.stdout, '');
    assert.doesNotMatch(invalid.stderr, /private-account-marker/);
  }
});

test('catalog filters by real diagnostic and yields fresh, replayable synthetic inputs', async () => {
  const { listScenarios, loadScenario } = await import('../packages/core/index.ts');
  const all = listScenarios();
  assert.equal(all.length, 24);
  assert.equal(new Set(all.map(s => s.id)).size, all.length);
  for (const item of all) {
    const scenario = loadScenario(item.id);
    assert.equal(scenario.provenance.kind, 'synthetic');
    assert.deepEqual(scenario.evidence.policy.checks, item.checks);
    assert.equal(evaluate(scenario).summary.exitCode, 0, item.id);
  }
  const filtered = listScenarios('order.presence');
  assert.deepEqual(filtered.map(s => s.id), ['incomplete-pagination','missing-order','normal-delay']);
  const run = cli('list','order.presence','--format','json');
  assert.equal(run.status, 0);
  assert.deepEqual(JSON.parse(run.stdout), filtered);
  assert.match(cli('list','inventory.available').stdout, /facility-aggregation/);
  const changed = loadScenario('partial-shipment');
  changed.evidence.observations.length = 0;
  assert(loadScenario('partial-shipment').evidence.observations.length > 0);
  for (const invalid of ['../normal-delay','../examples/capture','normal-delay.json','file:///tmp/a','%2Fnormal-delay']) {
    assert.throws(() => loadScenario(invalid), /Invalid demo name/);
  }
});
