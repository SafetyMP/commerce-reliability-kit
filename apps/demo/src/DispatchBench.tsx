import { useState } from 'react';
import { SourceLink } from './components.tsx';
import { testCompletion, testPickup, type Connector, type CounterInput } from './dispatchChecks.ts';
import type { Pickup } from './outbox.ts';

function PickupCheck({input, update}: {input: CounterInput; update: (next: CounterInput) => void}) {
  const { check, plan } = testPickup(input);
  const { shelf, sellable, cap, late } = input;
  const open = plan.idle === null || plan.loaners === null ? null : plan.idle - plan.loaners;
  const groups = [
    ['Counter', plan.counterFilled, 'counter'],
    ['Web', plan.webFilled, 'online'],
    ['Mina', plan.loaners, 'cafe'],
    ['Unused', open, 'spare'],
  ] as const;
  return <>
    <div className="bench-input">
      <h3>Can a passing listing still oversell?</h3>
      <p>Mina has three lamps. She needs two loaners by 4:30. Three prior pickups come first, then eight online shoppers. Try listing six.</p>
      <div className="bench-fields">
        <label>Stock evidence
          <select value={shelf ? 'gross' : 'net'} onChange={e => update({...input, shelf:e.target.value === 'gross'})}>
            <option value="net">Inspected</option>
            <option value="gross">Shelf count only</option>
          </select>
        </label>
        <label>Sellable units
          <select disabled={shelf} value={shelf ? '?' : sellable}
            onChange={e => update({...input, sellable:Number(e.target.value)})}>
            {shelf ? <option value="?">Unknown</option> :
              Array.from({length:13}, (_, n) => <option key={n} value={n}>{n} of 12</option>)}
          </select>
        </label>
        <label>Listing cap
          <select value={cap} onChange={e => update({...input, cap:Number(e.target.value) as CounterInput['cap']})}>
            {[3,5,6].map(n => <option key={n} value={n}>{n} online</option>)}
          </select>
        </label>
        <label>Callback
          <select value={late ? 'late' : 'now'} onChange={e => update({...input, late:e.target.value === 'late'})}>
            <option value="now">4 pm</option>
            <option value="late">5 pm · closed</option>
          </select>
        </label>
      </div>
    </div>
    <div className="bench-result" role="status" aria-atomic="true">
      <b>Core inventory check · {check.status}</b>
      <code>{check.reason}</code>
      <p>{shelf ? 'Twelve on the shelf. No sellable balance can be derived.' :
        sellable + ' sellable − 2 buffer, floored at zero → ' + check.details.expectedQuantity + ' expected online. Both snapshots list ' + cap + '.'}</p>
      <b>Simulated queue · {plan.tables === null ? '3 confirmed, loaners unknown' : plan.tables + ' of 5 tables lit'}</b>
      <div className="pickup-units" aria-hidden="true">
        {shelf ? Array.from({length:12}, (_, i) => <i key={i}>?</i>) :
          <>
            {groups.map(([label, count, kind]) => Array.from({length:count!}, (_, i) => <i key={kind+i} data-stock={kind}>{label[0]}</i>))}
            {Array.from({length:12-sellable}, (_, i) => <i key={'hold'+i}>×</i>)}
          </>}
      </div>
      <div className="pickup-key">{groups.map(([label,count]) => <span key={label}>{label} {count ?? '?'}</span>)}</div>
      <p>{plan.unfilled === null ? 'Inspection is needed to confirm who can collect.' :
        plan.orders + ' web orders accepted · ' + plan.unfilled + ' waiting · ' + plan.turnedAway + ' turned away. ' +
        (plan.counterShort ? plan.counterShort + ' earlier pickups also short. ' : '') +
        (late ? 'Mina missed pickup.' : plan.loaners === 2 ? 'Mina can borrow both.' : 'Mina still needs ' + (2-plan.loaners!) + '.')}</p>
      <p>{check.status === 'PASS' && plan.unfilled ? 'The buffer covers only two of the three prior pickups. A matching listing still leaves a buyer waiting.' :
        'The rule compares quantities. Only this simulation reserves stock and applies the pickup deadline.'}</p>
    </div>
    <div className="bench-foot">
      <SourceLink path="packages/core/rules.ts">inventory · listing rule</SourceLink>
      <SourceLink path="apps/demo/src/StockProbe.tsx">allocatePickup · queue</SourceLink>
      <SourceLink path="apps/demo/src/dispatchChecks.ts">testPickup · snapshots</SourceLink>
      <SourceLink path="apps/demo/tests/markup.test.ts">Allocation and Node checks</SourceLink>
    </div>
  </>;
}

function CompletionCheck({connector, select, partial, setPartial}: {
  connector: Connector; select: (next: Connector) => void; partial: boolean; setPartial: (partial: boolean) => void;
}) {
  const {status, reason, state, claim, observed, check, exit} = testCompletion(connector, partial);
  const command = [
    'node --input-type=module -e "const { loadScenario, evaluate } = await import(process.argv[1])',
    "const s = loadScenario('partial-shipment')",
    ...(partial ? ["s.evidence.coverage.find(c => c.resource === 'shipments').pagination = 'remaining'"] : []),
    'const observed = JSON.parse(process.argv[2])',
    "const r = evaluate(s, { mode: 'assert', observed })",
    'console.log(r.assertions, r.summary.exitCode)" ./dist/packages/core/index.js \'' + JSON.stringify(observed) + "'",
  ].join('\n');
  return <>
    <div className="bench-input">
      <h3>Would this connector pass?</h3>
      <p>Separate CLI fixture · Order A needs ten units. Two records describe one shipment of four. The expected connector response is incomplete.</p>
      <label>Connector outcome
        <select value={connector} onChange={e => select(e.target.value as Connector)}>
          <option value="faulty">Faulty · first shipment closes order</option>
          <option value="corrected">Corrected · reconcile lines</option>
          <option value="missing">No outcome supplied</option>
          <option value="both">Conflicting outcomes</option>
        </select>
      </label>
      <label className="page-switch"><input type="checkbox" checked={partial} onChange={e => setPartial(e.target.checked)}/> Withhold the final page</label>
    </div>
    <div className="bench-result" role="status" aria-atomic="true">
      <b>assert · {status} · exit {exit}</b>
      <code>{reason}</code>
      <p>Shipment evidence · {state}<br/>Connector · {claim}<br/>Outstanding · {String(check.details.remaining ?? 'unknown')}</p>
      <p>{claim === 'missing' ? 'The fixture’s built-in answer cannot replace an absent connector result.' :
        claim === 'conflicting' ? 'Two different claims for the same order block the verdict.' :
        partial ? 'The unseen page could contain more units. A matching claim still lacks support.' :
        status === 'PASS' ? 'The connector kept the order open, matching both the shipment evidence and the expected outcome.' :
        'The connector closed an open order. Demo mode passes by detecting this exact fault. Assert mode fails the supplied claim.'}</p>
    </div>
    <div className="bench-foot">
      <SourceLink path="examples/integrations.ts">Example connectors</SourceLink>
      <SourceLink path="packages/core/evidence-admission.ts">completionVerdicts</SourceLink>
      <SourceLink path="packages/core/index.ts">evaluate · Node API</SourceLink>
      <SourceLink path="apps/demo/tests/markup.test.ts">Assertion parity</SourceLink>
      <details><summary>Reproduce this assertion after npm run build</summary>
        <pre tabIndex={0} aria-label="Node assertion command">{command}</pre>
      </details>
    </div>
  </>;
}

export function DispatchBench({pickup}: {pickup: Pickup | undefined}) {
  const initial: CounterInput = {cap: pickup?.cap ?? 3, late: pickup?.time === 'late', shelf: pickup?.shelf ?? false, sellable:8};
  const [input, update] = useState(initial);
  const [connector, select] = useState<Connector>('faulty');
  const [partial, setPartial] = useState(false);
  const [stock, showStock] = useState(true);
  return <section className="dispatch-bench" aria-label="Test the commerce rules">
    <div className="bench-bar">
      <button type="button" aria-pressed={stock} onClick={() => showStock(true)}>4 pm pickup</button>
      <button type="button" aria-pressed={!stock} onClick={() => showStock(false)}>Completion claim</button>
      <button type="button" onClick={() => {update(initial); select('faulty'); setPartial(false);}}>Reset tests</button>
    </div>
    <p>Browser tests on synthetic inputs. Your dispatch and pilot decisions stay unchanged.</p>
    <div className="bench-grid">
      {stock ? <PickupCheck input={input} update={update}/> :
        <CompletionCheck connector={connector} select={select} partial={partial} setPartial={setPartial}/>}
    </div>
  </section>;
}
