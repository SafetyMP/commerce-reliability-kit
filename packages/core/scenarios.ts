import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readJSON, validateScenario } from './validation.ts';
import type { CheckName, Scenario } from './types.ts';

const directory = new URL('../../examples/scenarios/', import.meta.url);
const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export type ScenarioSummary = Pick<Scenario, 'id' | 'version' | 'purpose'> & { checks: CheckName[] };

/** Resolve a bundled synthetic fixture by slug. Use readJSON and validateScenario for caller files. */
export function loadScenario(id: string): Scenario {
  if (typeof id !== 'string' || !validId.test(id)) throw new Error('Invalid demo name');
  const input = readJSON(fileURLToPath(new URL(id + '.json', directory)));
  validateScenario(input);
  if (input.id !== id || input.provenance.kind !== 'synthetic') throw new Error('Invalid bundled scenario');
  return input;
}

/** Discover the actual installed corpus without running a connector or exporting its records. */
export function listScenarios(check?: CheckName): ScenarioSummary[] {
  const items: ScenarioSummary[] = [];
  for (const file of readdirSync(directory).sort()) {
    if (!file.endsWith('.json')) continue;
    const { id, version, purpose, evidence } = loadScenario(file.slice(0, -5));
    if (check === undefined || evidence.policy.checks.includes(check)) {
      items.push({ id, version, purpose, checks: evidence.policy.checks });
    }
  }
  return items;
}
