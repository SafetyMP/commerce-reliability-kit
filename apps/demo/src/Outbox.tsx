import { useEffect, useRef, useState } from 'react';
import { evaluationTime } from './carton.ts';
import { batchHref, drafts, policies, replayCafe, simulate, worklist, type Draft, type Policy } from './outbox.ts';

function ShopWindow() {
  return <svg className="window" viewBox="0 0 460 145" aria-hidden="true" fill="none">
    <defs>
      <linearGradient id="pool" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#ffdb7f" stopOpacity=".76" /><stop offset="1" stopColor="#ffdb7f" stopOpacity=".14" />
      </linearGradient>
      <radialGradient id="amber-glow">
        <stop stopColor="#ffde8d" stopOpacity=".72"/>
        <stop offset=".4" stopColor="#fca02a" stopOpacity=".24"/>
        <stop offset="1" stopColor="#fa8427" stopOpacity="0"/>
      </radialGradient>
      <g id="table-light">
        <ellipse cy="63" rx="87" ry="74" fill="url(#amber-glow)" />
        <ellipse cy="124" rx="73" ry="10" fill="url(#amber-glow)" />
        <path d="M-36 49h72l27 76H-63Z" fill="url(#pool)" />
        <path d="M-22 121h44m-16-4H-6m6-3V40" stroke="#f7d48e" strokeWidth="5" strokeLinecap="round"/>
        <circle cy="47" r="10" fill="#fff5c7"/>
        <path d="M-36 48a36 36 0 0 1 72 0Z" fill="currentColor" stroke="#ffda8d" strokeWidth="2"/>
        <path d="M-26 41Q-24 27-12 24" stroke="#fff0c3" strokeWidth="3" strokeLinecap="round" />
      </g>
    </defs>
    <g stroke="#b88560" opacity=".48">
      <path d="M0 98h460M0 124h460M0 135h460M98 0v98m246 0V0M50 12 25 37m47-28L22 59m380-37-33 33m65-40-42 42"/>
    </g>
    <use href="#table-light" x="63" y="31" style={{transform:'scale(.76)',transformOrigin:'63px 31px',color:'#914536'}} />
    <use href="#table-light" x="151" y="0" color="#eb7148" />
    <use href="#table-light" x="244" y="21" style={{transform:'scale(.84)',transformOrigin:'244px 21px',color:'#efa34d'}} />
    <g stroke="#fce0a3" strokeWidth="2" strokeLinejoin="round">
      <path d="m313 57 76-17 54 19-76 19z" fill="#d69758" />
      <path d="M313 57v48l54 20V78Z" fill="#af673a" />
      <path d="M367 78v47l76-20V59Z" fill="#834c33" />
      <path d="M344 68v15l-10-4V65l76-18 10 4Z" fill="#fff2c4" />
      <path d="m378 87 36-10v19l-36 10Z" fill="#fff4dc" />
      <path d="m383 91 23-6m-23 11 14-4" stroke="#86573e"/>
    </g>
  </svg>;
}

function Lamps({ count, shipped }: { count: number; shipped: number | undefined }) {
  return <span className="lamps" aria-hidden="true">
    {Array.from({ length: count }, (_, i) =>
      <svg key={i} viewBox="0 0 20 26" width="18" height="24">
        <path d="M2 11a8 8 0 0 1 16 0Z" fill={shipped !== undefined && i < shipped ? 'currentColor' : 'none'}
          stroke="currentColor" strokeWidth="1.7"/>
        <path d="M10 11v11m-5 1h10" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      </svg>)}
  </span>;
}

function CorrectionTest() {
  const [reverse, setReverse] = useState(false);
  const { balance, lastCount, events } = replayCafe(reverse);
  return <div className="correction-test">
    <h3>Would the fix survive a late message?</h3>
    <p>A system that trusts the last arrival can undo a correction. Try the same two records in either order.</p>
    <button type="button" aria-pressed={reverse} onClick={() => setReverse(!reverse)}>Reverse arrival order</button>
    <div aria-live="polite" aria-atomic="true">
      <p>Counts as received · {events.map(event => event.fields.quantity).join(' → ')}</p>
      <p><strong>Last arrival</strong> · {lastCount} lamps · {lastCount === drafts[0]!.ordered ? 'Send' : 'Hold'}<br/>
        <strong>Latest packing revision</strong> · {balance?.shipped} lamps · {balance?.remaining} still open</p>
    </div>
    <p>Keep the café’s email on hold in both runs. Test both arrival orders before enabling the corrected rule.</p>
  </div>;
}

function NoticeTrace({ row, policy }: { row: Draft; policy: Policy | null }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'start' });
  }, [row]);
  const page = row.evidence.coverage.find(scope => scope.resource === 'shipments')!;
  const events = row.evidence.observations.filter(event => event.entityType === 'shipment');
  const release = policy && simulate(policy).rows.find(draft => draft.orderId === row.orderId)!.send;
  return <section className="notice-trace" aria-labelledby="trace-title">
    <h2 tabIndex={-1} ref={heading} id="trace-title">Evidence for {row.customer}</h2>
    <div className="trace-orders" aria-label="Order records" role="group">
      {drafts.map(item => <a key={item.orderId} aria-current={item === row ? 'true' : undefined}
        href={batchHref(policy, item)}>{item.customer}</a>)}
    </div>
    <div className="trace-columns">
      <div>
        <h3>{policy ? policies[policy] + (release ? ' → Send' : ' → Hold') : 'Draft awaiting a decision'}</h3>
        <p>{row.balance
          ? row.balance.shipped + ' of ' + row.ordered + ' recorded at handoff. ' + row.balance.remaining + ' still open.'
          : 'The shop cannot confirm an exact balance.'} {row.record}</p>
        <p><strong>{row.decision === 'supported' ? 'Full handoff supported.' : 'Hold the full shipment notice.'}</strong> {row.task}</p>
        {row === drafts[0] && <CorrectionTest />}
        <a href={batchHref(policy)}>Back to the dispatch outbox ↑</a>
      </div>
      <div>
        <h3>{row.orderId} · {page.status === 'complete' ? 'All pages supplied' : 'Missing shipment page'}</h3>
        <p>Two updates to the same carton, in arrival order. All times are UTC.</p>
        <ol>{events.map(event => <li key={event.id}>
          {event.ingestedAt!.slice(11,16)} received · {event.updatedTime!.slice(11,16)} revised · {event.fields.quantity} lamps {event.fields.milestone === 'voided' ? 'voided' : 'handed off'}
        </li>)}</ol>
        <p>After <a href="https://github.com/SafetyMP/commerce-reliability-kit#quick-start">building the kit</a>, save the <a {...captureLink(row)}>JSON capture</a> in the project root and run</p>
        <code>node dist/packages/cli/index.js analyze {row.orderId}-capture.json --at {evaluationTime} --format handoff</code>
      </div>
    </div>
  </section>;
}

function captureLink(row: Draft) {
  return {
    href: 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(row.evidence, null, 2)),
    download: row.orderId + '-capture.json',
  };
}

export function Outbox({ policy, setPolicy, trace }: { trace: Draft | undefined; policy: Policy | null; setPolicy: (p: Policy) => void }) {
  const trial = policy && simulate(policy);
  function choose(choice: Policy) {
    setPolicy(choice);
    window.history.replaceState(null, '', batchHref(choice, trace));
  }
  return <div className="outbox" data-case-opening="commerce">
    <section className="shop" aria-labelledby="outbox-title">
      <p className="edition">North Quay Lighting · Operations simulation</p>
      <h1 id="outbox-title">Can we send the <br/>“all shipped” email?</h1>
      <p className="premise">You run this lighting shop. Four carton scans triggered four drafts. Mina’s café opens tonight. If you promise all five lamps too soon, she could miss her last chance to arrange pickup.</p>
      <ShopWindow/>
      <fieldset>
        <legend>What should the shop do?</legend>
        <div className="choices">
          {(Object.keys(policies) as Policy[]).map(key =>
            <button type="button" key={key} aria-pressed={policy === key} onClick={() => choose(key)}>{policies[key]}</button>)}
        </div>
      </fieldset>
      <div className="outcome" aria-live="polite" aria-atomic="true">
        {trial ? <>
          <h2>{trial.sent} to send · {trial.held} to hold</h2>
          <p>{trial.unsupported
            ? 'Three promises lack support. Two orders still have lamps awaiting handoff and one shipment record is incomplete.'
            : trial.delayed
              ? 'You avoided every unsupported promise, but Oak House would wait even though its whole order is accounted for.'
              : 'Oak House gets its update. Packing checks the two incomplete orders. Support holds the fourth email until the missing page arrives.'}</p>
          <a download="dispatch-worklist.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent(worklist(policy))}>Download the shift worklist</a>
        </> : <p>Move the quantity check ahead of the email. The kit compares each draft with packing records so staff can focus on exceptions.</p>}
      </div>
    </section>
    <section className="manifest" aria-labelledby="manifest-title">
      <div className="paper">
        <div className="folio"><span>28 Oct 2026 · 10:15 UTC</span><span className="barcode" aria-hidden="true"/></div>
        <h2 id="manifest-title">Dispatch outbox</h2>
        <p className="envelope"><svg width="24" height="22" viewBox="0 0 24 22" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" fill="none"><rect x="1" y="3" width="22" height="16" rx="2"/><path d="m2 5 10 7L22 5"/></svg>“All the lamps in your order have shipped.”</p>
        <p className="guide">Open a row to check the packing record.</p>
        {drafts.map((row, i) => {
          const result = trial?.rows[i];
          const status = !result ? 'Draft' : result.send ? 'Send' : 'Hold';
          const mismatch = result && result.send !== (row.decision === 'supported');
          const balance = row.balance;
          return <details key={row.orderId}>
            <summary>
              <span className="recipient"><strong>{row.customer}</strong><small>#{row.orderId.slice(5)} · {row.accountNote}</small></span>
              <span className="count">
                <Lamps count={row.ordered} shipped={trial ? balance?.shipped : undefined} />
                <small>{!trial ? row.ordered + ' ordered' : balance ? balance.shipped + ' of ' + row.ordered + ' recorded' : 'Unknown'}</small>
              </span>
              <span className={'stamp ' + (mismatch ? 'flag' : result?.send ? 'ok' : '')}>{status}</span>
              {trial && <span className={'diagnosis' + (mismatch ? ' caution' : '')}>
                {mismatch && (result?.send ? 'Unsupported · ' : 'Unnecessary delay · ')}
                {!balance ? 'Shipment page missing' : balance.remaining ? balance.remaining + ' lamps awaiting handoff' : 'One carton counted once'}
              </span>}
            </summary>
            <div className="record">
              <p>{row.record}</p>
              <p>{row.task}</p>
              <a href={batchHref(policy, row)}>Inspect order evidence</a> · <a {...captureLink(row)}>Download order capture (JSON)</a>
            </div>
          </details>;
        })}
        <p className="fine">Synthetic orders. No emails go out. The shop records handoff to a carrier. Delivery requires separate evidence.</p>
      </div>
    </section>
    {trace && <NoticeTrace row={trace} policy={policy} />}
    <aside aria-label="Dispatch review">
      {trial ? <p><strong>{trial.unsupported} unsupported notices · {trial.delayed} unnecessary delays.</strong> {trial.unsupported || trial.delayed
        ? 'Try checking each order to see which customer can receive an update now.'
        : 'Test Mina’s correction in both arrival orders before adopting this rule.'}</p>
        : <p>Check the records behind each draft to see which customers can count on a full shipment.</p>}
      {!trace && <a href={batchHref(policy, drafts[0])}>Test Mina’s correction ↓</a>}
    </aside>
  </div>;
}
