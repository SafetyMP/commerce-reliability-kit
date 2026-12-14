import { useState, useId } from 'react';
import type { ReactNode } from 'react';
import { SourceLink } from './components.tsx';
import { corpus, preview, replayRules, reports } from './toolkit.ts';
import runs from '../examples/node-runs.json' with { type: 'json' };

const cli = 'node dist/packages/cli/index.js ';
function Inspect({ label, value }: { label: string; value: unknown }) {
  return <details><summary>{label}</summary>
    <pre tabIndex={0} aria-label={label}>{typeof value === 'string' ? value : JSON.stringify(value, null, 2)}</pre>
  </details>;
}

function Sources({ links }: { links: Record<string, string> }) {
  return <div className="lab-links">{Object.entries(links).map(([path, name]) =>
    <SourceLink key={path} path={path}>{name}</SourceLink>)}</div>;
}

function Pick<T extends string>({ label, value, choices, set }: {
  label: string; value: T; choices: Record<T, string>; set: (key: T) => void;
}) {
  const id = useId();
  return <div><label htmlFor={id}>{label}</label>
    <select id={id} value={value} onChange={event => set(event.currentTarget.value as T)}>
      {(Object.keys(choices) as T[]).map(key => <option key={key} value={key}>{choices[key]}</option>)}
    </select>
  </div>;
}

function Lab({ children, links, command }: { children: ReactNode; links: Record<string, string>; command: string }) {
  return <div className="lab-grid"><div>{children}</div><div>
    <b>Reproduce locally</b>
    <p>From the repository root after npm ci and npm run build</p>
    <pre tabIndex={0} aria-label="Local reproduction commands">{command}</pre>
    <Sources links={links}/>
  </div></div>;
}

const families = {
  'inventory.available': ['Stock', 'inventory', 'inventory'],
  'order.presence': ['Order', 'orderPresence', 'order'],
  'fulfillment.quantities': ['Shipment', 'fulfillment', 'fulfillment'],
} as const;
function family(index: number) {
  const rule = corpus[index]!.evidence.policy.checks.find(name => name !== 'observation.freshness')!;
  return families[rule];
}
const labels = Object.fromEntries(corpus.map((s, i) => [s.id, family(i)[0] + ' · ' + s.id] as const)
  .sort((a,b) => a[1].localeCompare(b[1])));

function Rules() {
  const [id, select] = useState('persistent-mismatch');
  const [delay, age] = useState('0');
  const index = corpus.findIndex(s => s.id === id);
  const scenario = corpus[index]!;
  const [, rule, spec] = family(index);
  const regression = id === 'label-deadline' || id === 'facility-aggregation' || id === 'overlapping-transfers' ? 'expanded-rules' : spec;
  const run = replayRules(scenario, Number(delay));
  return <Lab links={{
    ['examples/scenarios/' + id + '.json']: id + '.json',
    'packages/core/rules.ts': 'rules.ts · ' + rule + ' + freshness',
    'packages/core/context.ts': 'context.ts · coverage',
    'packages/core/clock.ts': 'clock.ts · VirtualClock',
    'packages/core/scenarios.ts': 'listScenarios · loadScenario',
    ['tests/' + regression + '.test.ts']: regression + '.test.ts',
    'apps/demo/tests/toolkit.test.ts': 'toolkit.test.ts · parity',
  }} command={cli + 'list ' + scenario.evidence.policy.checks.find(name => name !== 'observation.freshness') + '\n' + cli + 'demo ' + id + '\n\n' +
    "node --input-type=module -e \"const { evaluate, loadScenario } = await import(process.argv[1])\n" +
    "const input = loadScenario('" + id + "')\n" +
    "console.log(evaluate(input, { evaluationTime: '" + run.at + "' }).checks)\" ./dist/packages/core/index.js"}>
    <p><b>Browser · core rules</b> on separate synthetic records. Use list to find installed cases or listScenarios and loadScenario in Node. The demo command uses fixture time. The API example matches your clock.</p>
    <Pick label="Scenario" choices={labels} value={id} set={select}/>
    <Pick label="Evaluation clock" choices={{'0':'Fixture time', '60':'One hour later'}} value={delay} set={age}/>
    <div role="status">
      <p>{delay !== '0' && <b>Original fixture · </b>}{scenario.purpose}</p>
      <div className="lab-readout">
        <small>{run.at} · {run.findings.length} {run.findings.length === 1 ? 'finding' : 'findings'}</small>
        {run.checks.map(row => <div key={row.id}><small>{row.id}</small><b>{row.status}</b> · {row.reason}</div>)}
      </div>
    </div>
    <Inspect label="Inspect quantities, reasons and evidence IDs" value={run}/>
    <Inspect label="Inspect the fixture, policy and expected assertions" value={scenario}/>
    <p>Freshness uses the point capture time. Missing pages, ambiguous mappings or stale inputs can block a diagnosis. Node validates the contracts and scores expectations separately.</p>
  </Lab>;
}

function Imports() {
  const [format, select] = useState<'csv'|'jsonl'|'json'>('csv');
  const row = runs[format];
  const path = 'examples/capture.' + format;
  const input = path + (format === 'json' ? '' : ' --profile examples/profiles/inventory.json');
  return <Lab command={cli + 'validate ' + input + '\n\n' + cli + 'analyze ' + input + ' --at 2026-10-28T10:12:00Z'} links={{
    [path]: 'capture.' + format,
    'examples/profiles/inventory.json': 'Profile · inventory.json',
    'packages/importers/index.ts': 'importCapture · csvObservations',
    'packages/core/validation.ts': 'validation.ts · parseJSON',
    'packages/schemas/evidence.schema.json': 'Evidence schema',
    'tests/importers.test.ts': 'importers.test.ts',
    'tests/identity.test.ts': 'identity.test.ts',
    'tests/security.test.ts': 'security.test.ts',
  }}>
    <p><b>Recorded Node import results</b> · Select a transport for the same inventory observations. Only normalized fields enter the kit. Write a source adapter before importing vendor data.</p>
    <Pick label="Capture format" choices={{csv:'CSV',jsonl:'JSONL',json:'JSON envelope'}} value={format} set={select}/>
    <div role="status"><p>{row.rows} rows · {format === 'json' ? 'Embedded policy and coverage.' : 'Requires a profile with empty observations.'}</p></div>
    <Inspect label="First observation" value={row.input}/>
    <Inspect label="After adding one unsupported field" value={row.normalized}/>
    <p>normalizeObservation keeps an excluded-field marker and drops the extra value. Allowed identifiers may still identify an order. CSV blanks stay absent. Node rejects unsafe keys, excessive nesting, oversized files and invalid source bindings.</p>
    <p>validate checks the contract. analyze requires a UTC clock. A diagnostic finding can coexist with exit 0. Missing or inconclusive checks return 2.</p>
  </Lab>;
}

const contracts = {
  shipment: 'Outcome · completion claim',
  inventory: 'Capture · publication buffer',
  delivery: 'Capture · order delivery',
};
function Connectors() {
  const [key, select] = useState<keyof typeof contracts>('inventory');
  const [fix, change] = useState<'faulty'|'corrected'>('faulty');
  const outcomeOnly = key === 'shipment';
  const result = runs[fix][key];
  const subject = outcomeOnly ? 'examples/scenarios/partial-shipment.json' : key === 'inventory' ?
    'examples/scenarios/publication-buffer.json' : 'examples/order-delivery.scenario.json';
  const output = outcomeOnly ? fix + '.jsonl' : fix + '-capture.json';
  const script = outcomeOnly ? 'run-integration.js' : 'run-capture-integration.js ' + (key === 'delivery' ? 'order' : 'inventory');
  return <Lab command={'node dist/examples/' + script + ' ' + fix + ' ' + subject + ' > ' + output + '\n\n' +
      cli + 'assert ' + subject + (outcomeOnly ? ' --observed ' : ' --capture ') + output + ' --format junit'}
    links={{
      'packages/cli/index.ts':'CLI · assert',
      'packages/cli/help.ts':'CLI · help api and help status',
      'packages/core/index.ts':'API · evaluate',
      'packages/core/assertions.ts':'scenarioAssertion',
      [outcomeOnly ? 'examples/integrations.ts' : 'examples/capture-integrations.ts']: 'Example connector',
      'packages/schemas/outcome.schema.json':'Outcome schema',
      'packages/schemas/scenario.schema.json':'Scenario schema',
      'tests/contracts.test.ts':'contracts.test.ts',
      'tests/cli.test.ts':'cli.test.ts',
    }}>
    <p><b>Recorded Node assertions</b> · Compare two example implementations on identical expectations. The CLI runs your supplied evidence offline. Your test harness calls the connector. Use help api for public exports and help status for development limits.</p>
    <Pick label="Integration contract" value={key} choices={contracts} set={select}/>
    <Pick label="Implementation" value={fix} choices={{faulty:'Faulty',corrected:'Corrected'}} set={change}/>
    <div role="status" className="lab-readout">
      <b>assert · exit {result.exit}</b>
      <div>{[...new Set(result.checks)].join(', ')}</div>
      {result.assertions.map(a => <div key={a}>{a}</div>)}
    </div>
    <p>{outcomeOnly ? 'One shipment cannot close six outstanding units. Omitting observed outcomes gives ' + runs.missing.assertions[0] + ' · exit 2.' :
      key === 'inventory' ? 'Twelve sellable units less a two-unit buffer gives ten. The faulty mapper subtracts one more.' :
      'The faulty capture drops an eligible order. The corrected capture records its mapped destination after the allowance.'}</p>
    <p>demo checks the fixture’s expectations. assert checks external outcomes against the fixture or uses a replacement capture with matching policy and account bindings. Supply only one set of outcomes.</p>
    <Inspect label="API options and process codes" value={'evaluate(scenario, {mode: "assert", ' + (outcomeOnly ? 'observed: outcomes' : 'observedEvidence: capture') + '})\n0 required assertions pass · 1 failure · 2 inconclusive or none required · 3 invalid input or runner error'}/>
  </Lab>;
}

function Reports() {
  const [key, select] = useState<keyof typeof reports>('shipment');
  const [format, change] = useState('handoff');
  const report = reports[key];
  const content = preview(report, format);
  const subject = key === 'shipment' ? 'demo partial-shipment' : 'analyze examples/capture.json --at 2026-10-28T10:12:00Z';
  return <Lab command={cli + subject + ' --format ' + format} links={{
    'packages/report/index.ts':'renderHTML · renderJUnit',
    'packages/core/handoff.ts':'renderFulfillmentHandoff',
    'packages/schemas/report.schema.json':'Report schema',
    'tests/report.test.ts':'report.test.ts',
    'tests/cli.test.ts':'cli.test.ts',
  }}>
    <p><b>Browser · live rendering</b> from saved Node reports. Inspect escaped source inline. These fixture orders are separate from Mina’s order.</p>
    <Pick label="Report" value={key} choices={{shipment:'Demo · ten ordered',stock:'Analyze · stock capture'}} set={select}/>
    <Pick label="Output" value={format} choices={{handoff:'Shift handoff',json:'JSON',junit:'JUnit XML',html:'HTML source'}} set={change}/>
    <div role="status">
      <p>{report.summary.assertions.total} workflow assertions · {report.summary.integrationAssertions.FAIL} failed connector checks · exit {report.summary.exitCode}</p>
      <pre tabIndex={0} aria-label="Rendered report">{content}</pre>
    </div>
    <p>The synthetic demo passes by catching a known connector failure. JUnit includes workflow assertions as test cases. Capture analysis has no assertions. The JSON manifest retains versions, hashes, time and the reproduction command.</p>
    <p>Local --output creates JSON, HTML and XML with exclusive writes. Reports contain evidence and identifiers. Protect them like the source records.</p>
  </Lab>;
}

function Compare() {
  const [key, select] = useState<'reordered'|'mismatch'>('mismatch');
  const diff = runs[key];
  return <Lab command={cli + 'demo publication-buffer --output before-run\n' +
    cli + 'demo ' + (key === 'mismatch' ? 'persistent-mismatch' : 'publication-buffer') + ' --output after-run\n' +
    (key === 'reordered' ? "node -e \"const r=require('./after-run/report.json'); r.checks.reverse(); console.log(JSON.stringify(r))\" > reversed.json\n" : '') +
    cli + 'compare before-run/report.json ' + (key === 'reordered' ? 'reversed.json' : 'after-run/report.json')}
    links={{'packages/report/compare.ts':'compareReports','packages/core/canonical.ts':'canonical',
      'tests/compare.test.ts':'compare.test.ts','apps/demo/tests/recordings.ts':'Recorded comparisons'}}>
    <p><b>Recorded Node comparison</b> · Baseline publication-buffer. Use new directories for each local run.</p>
    <Pick label="Second report" value={key} choices={{mismatch:'Nine published instead of ten',reordered:'Same checks in reverse order'}} set={select}/>
    <div role="status">
      <div className="lab-readout"><b>{diff.changes.length} result changes</b><div>Context · {diff.context.join(', ') || 'unchanged'}</div></div>
      <p>{diff.warnings[0] || 'Results match by identity, independent of row order.'}</p>
    </div>
    <Inspect label="Changed checks, assertions and findings" value={diff.changes}/>
    <p>compareReports validates both reports. It rejects incompatible workflows and tool, rule, schema or importer versions. Changed coverage and policy appear as context. Duplicate result identities block comparison.</p>
  </Lab>;
}

const models = {
  Fulfillment: ['Line balances', 'line-balance', 'fulfillment', 'Each line must meet its own obligation. Excess units on another line cannot cover a shortfall.'],
  EvidenceAdmission: ['Evidence admission', 'evidence-admission', 'evidence-admission', 'A complete capture needs exhausted pages. A completion verdict needs agreement between observed outcome, evidence and expectation.'],
  MilestoneClock: ['Milestone time', 'milestone-clock', 'expanded-rules', 'The milestone must occur by capture and capture by evaluation. A later import cannot move that boundary.'],
} as const;
function Verification() {
  const [key, select] = useState<keyof typeof models>('EvidenceAdmission');
  const [, generated, spec, claim] = models[key];
  const file = 'formal/' + key + '.lean';
  return <Lab command={'lean -DwarningAsError=true --run ' + file + '\nnode --experimental-strip-types --test tests/' + spec + '.test.ts'}
    links={{[file]:key + '.lean',['packages/core/' + generated + '.ts']:generated + '.ts',
      ['tests/' + spec + '.test.ts']:spec + '.test.ts',
      'tests/packaging.test.ts':'Package tests','tests/network-cli.test.ts':'Offline tests',
      'scripts/performance.mjs':'Bounded probe','scripts/publication-check.test.mjs':'Publication tests',
      '.github/workflows/pages.yml':'Pages workflow'}}>
    <p><b>Local verification</b> · Select a model to inspect its generated TypeScript and runtime tests. Run Lean separately with the repository toolchain.</p>
    <Pick label="Lean model" value={key} choices={{Fulfillment:models.Fulfillment[0], EvidenceAdmission:models.EvidenceAdmission[0], MilestoneClock:models.MilestoneClock[0]}} set={select}/>
    <p role="status">{claim}</p>
    <p>The proof covers its model. It cannot certify the external records, the emitter or a production integration. Test the real normalized input alongside generated rules.</p>
    <Inspect label="Install, publication and performance checks" value={'npm run smoke:offline -- --cache PATH_TO_SEEDED_CACHE\nnode scripts/publication-check.mjs --check\nnpm run performance:once\n\nThe bounded probe checks 100,000 records for one stable line and shipment. It cannot predict throughput across distinct orders.'}/>
  </Lab>;
}

const areas = { rules: 'Replay rules', imports: 'Imports', connectors: 'CLI & API', reports: 'Reports', compare: 'Compare', verify: 'Verification' };
const panels = { rules: Rules, imports: Imports, connectors: Connectors, reports: Reports, compare: Compare, verify: Verification };
export default function ToolkitExplorer() {
  const [area, select] = useState<keyof typeof areas>('rules');
  const Panel = panels[area];
  return <div role="region" aria-label="Toolkit explorer">
    <div role="group" aria-label="Toolkit areas" className="lab-nav">
      {(Object.keys(areas) as (keyof typeof areas)[]).map(key => <button key={key} type="button"
        aria-pressed={area === key} onClick={() => select(key)}>{areas[key]}</button>)}
    </div>
    <Panel/>
  </div>;
}
