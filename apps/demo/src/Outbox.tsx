import { drafts, policies, simulate, worklist, type Policy } from './outbox.ts';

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

export function Outbox({ policy, setPolicy }: { policy: Policy | null; setPolicy: (p: Policy) => void }) {
  const trial = policy && simulate(policy);
  function choose(choice: Policy) {
    setPolicy(choice);
    window.history.replaceState(null, '', '#case?policy=' + choice);
  }
  return <div className="outbox" data-case-opening="commerce">
    <section className="shop" aria-labelledby="outbox-title">
      <p className="edition">North Quay Lighting · Operations simulation</p>
      <h1 id="outbox-title">Can we send the <br/>“all shipped” email?</h1>
      <p className="premise">You run this lighting shop. Your system drafted four emails when cartons were scanned. A café opens tonight. A wrong promise could cost the owner her last chance to collect missing lamps.</p>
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
              : 'Oak House gets its update. The kit catches two incomplete orders and one missing page before the shop promises too much.'}</p>
          <a download="dispatch-worklist.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent(worklist(policy))}>Download the shift worklist</a>
        </> : <p>The kit checks each draft against packing records. Compare all three choices on the same orders.</p>}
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
              <a href={'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(row.evidence, null, 2))} download={row.orderId + '-capture.json'}>Download order capture (JSON)</a>
            </div>
          </details>;
        })}
        <p className="fine">Synthetic orders. No emails go out. The shop records handoff to a carrier. Delivery requires separate evidence.</p>
      </div>
    </section>
    <aside aria-label="Explore this case">
      <a href="#replay">Replay Mina’s carton correction →</a>
      <a href="#support">Take the service desk call →</a>
      <a href="https://github.com/SafetyMP/commerce-reliability-kit/blob/main/docs/guides/demo-guide.md#check-a-real-integration-offline">Test a connector →</a>
    </aside>
  </div>;
}
