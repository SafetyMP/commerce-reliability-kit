import { useEffect, useRef, type ComponentProps } from 'react';
import { actionLabels, replyForBalance, PilotSheet, type SupportAction } from './CommerceCase.tsx';
import { DispatchBench } from './DispatchBench.tsx';
import { SourceLink, SourceTrace } from './components.tsx';
import { evaluationTime } from './carton.ts';
import { counterPlan, latest, stockCapture } from './StockProbe.tsx';
import { type Pickup, batchHref, notices, policies, simulate, type Call, type Draft, type Policy } from './outbox.ts';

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

type Props = {
  policy: Policy | null;
  trace: Draft | undefined;
  call: Call;
  setCall: (change: Call) => void;
  setPolicy: (choice: Policy) => void;
} & ComponentProps<typeof PilotSheet>;

function NoticeTrace({ row, orders, policy, call, change }: {
  row: Draft; orders: Draft[]; policy: Policy | null; call: Call; change: (patch: Partial<Call>) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'start' });
  }, [row.orderId]);
  const page = row.evidence.coverage.find(scope => scope.resource === 'shipments')!;
  const events = row.evidence.observations.filter(event => event.entityType === 'shipment');
  const release = policy && simulate(policy, orders).rows.find(draft => draft.orderId === row.orderId)!.send;
  const last = events.at(-1)!.fields;
  const shortcut = last.milestone === 'voided' ? 0 : last.quantity!;
  return <section className="notice-trace" aria-labelledby="trace-title">
    <h2 tabIndex={-1} ref={heading} id="trace-title">Technical · Evidence for {row.customer}</h2>
    <div className="trace-orders" aria-label="Order records" role="group">
      {orders.map(item => <a key={item.orderId} aria-current={item === row ? 'true' : undefined}
        href={batchHref(policy, item, call)}>{item.customer}</a>)}
    </div>
    {row === orders[0] && <DispatchBench pickup={call.pickup}/>}
    <div className="trace-columns">
      <div className="trace-summary">
        <h3>{policy ? policies[policy] + (release ? ' → Send' : ' → Hold') : 'Draft awaiting a decision'}</h3>
        <p>{row.balance
          ? row.balance.shipped + ' of ' + row.ordered + ' recorded at handoff. ' + row.balance.remaining + ' still open.'
          : 'The shop cannot confirm an exact balance.'} {row.record}</p>
        <p><strong>{row.decision === 'supported' ? 'Full handoff supported.' : 'Hold the full shipment notice.'}</strong> {row.task}</p>
        <a href={batchHref(policy, undefined, call)}>Back to the dispatch outbox ↑</a>
      </div>
      <div className="trace-inputs">
        <h3>{row.orderId} · {page.status === 'complete' ? 'All pages supplied' : 'Missing shipment page'}</h3>
        <p>Two messages about one carton. At {evaluationTime.slice(11,16)} UTC the shop has these records in arrival order.</p>
        <ol>{events.map(event => <li key={event.id}>
          {event.ingestedAt!.slice(11,16)} received · {event.updatedTime!.slice(11,16)} revised · {event.fields.quantity} lamps {event.fields.milestone === 'voided' ? 'voided' : 'handed off'}
        </li>)}</ol>
        <div className="correction-test">
          <h3>Can the last message answer the question?</h3>
          <div aria-live="polite">
            <p><strong>Last arrival</strong> · {shortcut} lamps · {shortcut === row.ordered ? 'Send' : 'Hold'}<br/>
              <strong>After checking revisions and coverage</strong> · {row.balance ? row.balance.shipped + ' lamps · ' + row.balance.remaining + ' still open' : 'Balance unknown'}</p>
          </div>
          {row === orders[0] ? <>
            <button type="button" aria-pressed={call.reverse}
              onClick={() => change({reverse: !call.reverse})}>Reverse arrival order</button>
            <label className="page-switch"><input type="checkbox" checked={call.missing}
              onChange={e => change({missing: e.currentTarget.checked})}/> Remove a shipment page</label>
            <p>Try both arrival orders. Check the newest source revision first. If a page is missing the exact balance stays unknown.</p>
          </> : <a href={batchHref(policy, orders[0], call)}>Test arrival order and missing pages on Mina’s carton</a>}
        </div>
      </div>
      <SourceTrace>
        <code aria-live="polite" aria-atomic="true">
          {row.check?.id ?? 'No matching check'}<br/>
          {row.check && <>{row.check.status} · {row.check.reason}<br/></>}
          decision = {row.decision} · remaining = {row.balance?.remaining ?? 'unknown'}
        </code>
        <p><SourceLink path="apps/demo/src/outbox.ts">outbox.ts · evaluateDraft</SourceLink> runs the core on a synthetic capture.
          The selected send policy is simulated. No store or mail service is connected.</p>
        <p><SourceLink path="packages/core/rules.ts">rules.ts · fulfillment</SourceLink> checks coverage, then groups shipment revisions by carton and line.
          {' '}<SourceLink path="packages/core/context.ts">context.ts · resolveRevision</SourceLink> uses source time to resolve changes, independent of arrival order.</p>
        <p><SourceLink path="packages/core/notice.ts">notice.ts · reviewShipmentNotice</SourceLink> reads one matching order check.
          {' '}{row.decision === 'unknown' ? 'Incomplete coverage leaves the balance unknown.'
            : row.decision === 'open' ? 'PASS can still leave units open. Hold the notice.'
            : row.decision === 'supported' ? 'The recorded handoff is complete. Delivery remains unverified.'
            : 'Resolve the quantity exception before sending a notice.'}</p>
        <div className="trace-tests">
          <SourceLink path="apps/demo/tests/outbox.test.ts">outbox.test.ts · core parity</SourceLink>
          <SourceLink path="tests/fulfillment.test.ts">fulfillment.test.ts · revisions</SourceLink>
        </div>
      </SourceTrace>
    </div>
  </section>;
}

function goTo(id: string) {
  const heading = document.getElementById(id);
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: 'start' });
}

function DinnerService({ tables }: { tables: number | null }) {
  const confirmed = tables ?? 3;
  return <figure className="tables">
    <svg viewBox="0 0 450 95" aria-hidden="true">
      <defs>
        <radialGradient id="candle">
          <stop stopColor="#fee292" stopOpacity=".7" />
          <stop offset="1" stopColor="#ffc878" stopOpacity="0" />
        </radialGradient>
      </defs>
      {Array.from({length: 5}, (_, i) => <g key={i} transform={'translate(' + (45 + 90*i) + ' 0)'}>
        <path d="M-34 90V57M34 90V57M-34 72h12v18m56-18H22v18M0 58v31m-14 0h28" stroke="#b57952" fill="none" strokeWidth="3" strokeLinecap="round"/>
        <ellipse cy="55" rx="31" ry="6" fill="#dfac76"/>
        {i < confirmed && <>
          <circle cy="36" r="46" fill="url(#candle)" />
          <path d="M-14 27h28l13 29h-54Z" fill="#ffebaa" opacity=".47"/>
          <path d="M0 25v29m-8 0H8" stroke="#ffeaaa" strokeWidth="3"/>
          <path d="M-15 28a15 15 0 0 1 30 0Z" fill={i < 3 ? '#f27a46' : '#57ada7'} stroke="#ffdd98" strokeWidth="1.6"/>
        </>}
      </g>)}
    </svg>
    <figcaption>{confirmed} of 5 tables {tables === null ? 'confirmed' : 'lit'} at six</figcaption>
  </figure>;
}

function FourOClock({call, policy, select}: {
  call: Call; policy: Policy; select: (next: Pickup) => void;
}) {
  const choice = call.pickup;
  const late = choice?.time === 'late';
  const plan = choice?.cap ? counterPlan(choice.cap, choice.shelf, late) : null;
  const stock = latest(stockCapture(choice?.shelf ? 'count' : 'inspection'), 'warehouse').fields;
  function reach(time: Pickup['time']) {
    select({time, cap: choice?.cap ?? null, shelf: choice?.shelf ?? false});
  }
  return <>
    <section className="shop callback" aria-labelledby="callback-title">
      <p className="edition">Mina’s café · 4 pm</p>
      <h2 id="callback-title" tabIndex={-1}>Pickup closes at 4:30.</h2>
      <p>{call.reply === 'close' ? 'Jo closed the ticket. Mina has to call a second time and leaves a message.'
        : call.reply === 'confirm' ? 'Jo gets back from the packing bench. Mina has left a message.'
        : 'It’s time for Jo’s promised call. Mina sends a message.'}</p>
      <blockquote>“The box is here. I counted three. Can I borrow two in another color for tonight?”</blockquote>
      <p>{policy === 'all' ? 'Jo must correct the “all shipped” email too. ' : ''}
        {call.missing ? 'Mina’s count tells Jo what she needs tonight. Packing still owes her the full shipment record.'
          : 'Even if she borrows two, packing still owes her the originals.'}</p>
      <fieldset>
        <legend>When will Jo answer?</legend>
        <div className="choices">
          <button type="button" aria-pressed={choice?.time === 'now'} onClick={() => reach('now')}>Call at 4</button>
          <button type="button" aria-pressed={late} onClick={() => reach('late')}>Finish the queue at 5</button>
        </div>
      </fieldset>
      <p aria-live="polite">{choice && (late ? 'Mina has missed pickup. Replay the afternoon stock decision. What if you held two back?'
        : 'Mina can get here by 4:20. How many lamps should you keep off the website?')}</p>
    </section>
    <section className="manifest counter" aria-labelledby="stock-title">
      <div className="paper">
        <div className="folio">Blue loaners · Pickup counter</div>
        <h2 id="stock-title">Who gets a lamp?</h2>
        <p>{choice?.shelf ? stock.quantity + ' on the shelf. How many are usable is unknown.' :
          stock.quantity + ' lamps passed inspection.'} Three prior pickups come first. Eight shoppers want one each online. Mina can only borrow from what’s left before 4:30.</p>
        {!choice ? <p className="slip-balance">Choose when Jo answers to plan the remaining stock.</p> : <>
          <fieldset>
            <legend>How many will you offer online?</legend>
            <div className="choices">
              {([3,5,6] as const).map(cap => <button key={cap} type="button" aria-pressed={choice.cap === cap}
                onClick={() => select({...choice, cap})}>List {cap}</button>)}
            </div>
          </fieldset>
          <label className="page-switch"><input type="checkbox" checked={choice.shelf}
            onChange={e => select({...choice, shelf:e.currentTarget.checked})}/> Use only the shelf count</label>
          <div aria-live="polite" className="counter-result">{plan && <>
            <DinnerService tables={plan.tables}/>
            <p>{late ? 'The counter closed before Jo called.' : plan.loaners === null ? 'Check inspection before offering loaners.'
              : plan.loaners === 2 ? 'Mina collects two loaners at 4:20.' : 'No loaners left. Mina opens with three lamps.'}</p>
            <p>{plan.webFilled === null ? 'No reliable pickup or online allocation. A shelf count can include lamps awaiting inspection.'
              : <>{plan.counterFilled} earlier pickups protected. <strong>{plan.webFilled} web orders filled · {plan.turnedAway} turned away.</strong>
                {' '}{plan.unfilled ? 'One accepted order must wait.' : late && plan.idle ? 'Two lamps stay on the shelf after closing.' :
                  choice.cap === 3 ? 'Two more people could buy online if you released the loaners.' : 'Try listing three to protect the two loaners.'}</>}</p>
            <button type="button" className="continue" onClick={() => goTo('pilot-title')}>Compare manual review and a pilot ↓</button>
          </>}</div>
        </>}
      </div>
    </section>
  </>;
}

function pilotLesson(policy: Policy, call: Call) {
  const choice = call.pickup;
  if (!choice?.cap) return { recap: 'Follow the call through pickup before judging the result.', obstacle: 'finish the pickup decision.' };
  const plan = counterPlan(choice.cap, choice.shelf, choice.time === 'late');
  const recap = plan.webFilled === null ? (choice.time === 'late' ? 'Mina missed pickup. The shop also made promises before inspection.' : 'Inspection is unresolved. Count promises made without a usable stock record.')
    : plan.tables === 5 ? 'Mina lit all five tables because Jo called in time and the shop gave up two possible web sales.'
    : choice.time === 'late' ? 'Mina opened with three lamps because the call came too late.'
    : 'Mina opened with three lamps. The shop put its remaining stock online.';
  const obstacle = policy === 'all' ? 'fix the three unsupported notices.'
    : policy === 'none' ? 'let Oak House get its verified update.'
    : call.reply === 'close' ? 'assign a callback so customers don’t have to chase the shop.'
    : choice.time === 'late' ? 'assign callbacks before pickup closes.'
    : plan.webFilled === null ? 'verify which stock can be offered.'
    : plan.unfilled ? 'stop accepting more web orders than the shop can fill.' : '';
  return {recap, obstacle};
}

export function Outbox({ policy, setPolicy, trace, call, setCall, ...pilot }: Props) {
  const orders = notices(call);
  const current = orders.find(row => row.orderId === trace?.orderId);
  const cafe = orders[0]!;
  const trial = policy && simulate(policy, orders);
  const lesson = policy && pilotLesson(policy, call);
  const reply = call.reply && replyForBalance(cafe.balance?.remaining, call.reply);
  function change(patch: Partial<Call>) {
    const next = { ...call, ...patch };
    if (patch.reply && patch.reply !== call.reply) delete next.pickup;
    if (next.pickup !== call.pickup || next.reply !== call.reply) pilot.onInvestment('');
    setCall(next);
    window.history.replaceState(null, '', batchHref(policy, trace, next));
  }
  function choose(choice: Policy) {
    if (choice !== policy) pilot.onInvestment('');
    setPolicy(choice);
    window.history.replaceState(null, '', batchHref(choice, trace, call));
  }
  return <div className="outbox" data-case-opening="commerce">
    <section className="shop customer-call" aria-labelledby="outbox-title">
      <p className="edition">North Quay Lighting · Service desk</p>
      <h1 id="outbox-title">Five tables.<br/>One shipping notice.</h1>
      <p className="premise">You’re Jo at the lighting shop. The shop emails Mina as soon as one box ships. Her café opens at six. She needs an answer before pickup closes at 4:30.</p>
      <button className="jump-slip" type="button" onClick={() => goTo('call-title')}>Check Mina’s packing slip ↓</button>
      <ShopWindow/>
      <blockquote>“Your email says a carton shipped. Can I count on all five tonight?”<cite>Mina · Café owner</cite></blockquote>
      <p className="call-stakes">Today Jo has to interrupt packing to check the count. Try the kit on the shop’s email rule. Can it flag a bad promise while Jo still has time to help?</p>
    </section>
    <section className="manifest" aria-labelledby="call-title">
      <div className="paper ticket-call">
        <div className="folio"><span>Order 1042 · 10:15 UTC</span><span className="barcode" aria-hidden="true"/></div>
        <h2 id="call-title" tabIndex={-1}>Mina’s packing slip</h2>
        <div className="slip-line"><strong>Five table lamps</strong><Lamps count={5} shipped={cafe.balance?.shipped}/></div>
        <p>10:06 · Packing records five lamps.<br/>10:08 · Packing corrects the count to three.</p>
        <label className="page-switch"><input type="checkbox" checked={call.missing} onChange={e => change({missing:e.currentTarget.checked})}/> Shipment page missing</label>
        <p className="slip-balance" aria-live="polite">{cafe.balance
          ? cafe.balance.shipped + ' recorded · ' + cafe.balance.remaining + ' still open'
          : 'Balance unknown · another shipment may be missing'}</p>
        <fieldset>
          <legend>What will you tell Mina?</legend>
          {(Object.keys(actionLabels) as SupportAction[]).map(key =>
            <button type="button" key={key} aria-pressed={call.reply === key}
              onClick={() => change({reply:key})}>{actionLabels[key]}</button>)}
        </fieldset>
        <div className="answer" aria-live="polite">{reply && <>
          <strong>Jo · “{reply.reply}”</strong>
          <p>{reply.work}</p>
          <p>{call.reply === 'close' ? 'Mina may skip pickup. Reopen the call by choosing another reply.'
            : call.reply === 'follow' ? 'Mina waits for Jo. Call before the pickup window closes.'
            : 'The next order waits while packing checks. Jo still owes Mina an update.'}</p>
          <button className="continue" type="button" onClick={() => goTo('batch-title')}>Review all four notices ↓</button>
        </>}</div>
        {!reply && <p className="fine">Choose a reply. Then use the kit to check four emails before they go out. No messages are sent.</p>}
      </div>
    </section>
    {(reply || policy) && <>
      <section className="shop batch" aria-labelledby="batch-title">
        <p className="edition">Next · Operations manager</p>
        <h2 id="batch-title" tabIndex={-1}>Who else is waiting?</h2>
        <p>The first scan also triggers a second email saying the whole order shipped. Before switching that rule on, use the kit to test it against four orders, including Mina’s. Who would get the wrong answer?</p>
        <fieldset>
          <legend>What should the shop do?</legend>
          <div className="choices">
            {(Object.keys(policies) as Policy[]).map(key =>
              <button type="button" key={key} aria-pressed={policy === key} onClick={() => choose(key)}>{policies[key]}</button>)}
          </div>
        </fieldset>
        <div className="outcome" aria-live="polite" aria-atomic="true">
          {trial ? <>
            <h3>{trial.sent} to send · {trial.held} to hold</h3>
            <p><strong>{trial.unsupported} unsupported notices · {trial.delayed} unnecessary {trial.delayed === 1 ? 'delay' : 'delays'}</strong></p>
            <p>{trial.unsupported
              ? 'Three customers would get promises the shop cannot support. Oak House is the only complete handoff.'
              : trial.delayed
                ? 'Oak House now waits despite its complete order. Two messages describe one carton.'
                : 'Oak House gets its update. Packing investigates the void at Studio West. The integration owner retrieves the missing page for Linden Books.'}</p>
            <div className="shift">
              <strong>Mina’s next step</strong>
              <p>{policy === 'all' ? 'Jo would have to correct the second email and reach Mina before pickup ends.'
                : !reply ? 'Choose Jo’s reply above to give someone the next action.'
                : call.reply === 'close' ? 'The email is on hold. Jo closed the call. Nobody is assigned to call Mina before pickup ends. Reopen the call and assign a callback.'
                : call.reply === 'confirm' ? reply.work + ' Jo needs to call Mina with the result before pickup closes.'
                : reply.work}</p>
              {call.missing && <p>The integration owner needs to recover Mina’s missing page before Jo quotes a balance.</p>}
            </div>
            <button type="button" onClick={() => goTo(reply ? 'callback-title' : 'call-title')}>
              {reply ? 'Take the 4 pm call ↓' : 'Answer Mina first ↑'}
            </button>
          </> : <p>Try each policy. Watch for both early promises and avoidable delays.</p>}
        </div>
        {!current && <a className="technical-open" href={batchHref(policy, cafe, call)}>Technical · Test the packing correction ↓</a>}
      </section>
    <section className="manifest dispatch-paper" aria-labelledby="manifest-title">
      <div className="paper">
        <div className="folio"><span>28 Oct 2026 · 10:15 UTC</span><span className="barcode" aria-hidden="true"/></div>
        <h2 id="manifest-title">Dispatch outbox</h2>
        <p className="envelope"><svg width="24" height="22" viewBox="0 0 24 22" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" fill="none"><rect x="1" y="3" width="22" height="16" rx="2"/><path d="m2 5 10 7L22 5"/></svg>“All the lamps in your order have shipped.”</p>
        <p className="guide">Open a row to check the packing record.</p>
        {orders.map((row, i) => {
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
              <a href={batchHref(policy, row, call)}>Inspect order evidence</a>
            </div>
          </details>;
        })}
        <p className="fine">Synthetic orders. No emails go out. The shop records handoff to a carrier. Delivery requires separate evidence.</p>
      </div>
    </section>
    </>}
    {current && <NoticeTrace row={current} orders={orders} policy={policy} call={call} change={change} />}
    {policy && reply && <FourOClock call={call} policy={policy} select={pickup => change({pickup})}/>}
    {trial && lesson && (!reply || call.pickup?.cap) && <section className="outbox-pilot" aria-labelledby="pilot-title">
      <div className="shop">
        <p className="edition">Decision · Operations budget</p>
        <h2 tabIndex={-1} id="pilot-title">Is a shared report worth a trial?</h2>
        <p className="pilot-recap"><strong>{lesson.recap}</strong> The kit tests which promises the records support. Staff still own the call and decide who gets the stock.</p>
        <p>Start with a cheaper change. Let packing put the corrected count and callback owner on Jo’s ticket. Could a shared report do better?</p>
        <p>{trial.unsupported ? 'Time the calls needed to correct the three unsupported notices.' :
          trial.delayed ? 'Include time spent handling inquiries from customers waiting for valid updates.' :
          'Time the three exceptions separately from Oak House’s routine update.'}</p>
        <p>Try saving 10 or 15 minutes beyond that simpler handoff. At 40 monthly reviews, $48 an hour and $4,800 in costs, the estimate values staff time. It excludes sales and loaners.</p>
        <p><strong>Four weeks on the service desk</strong> · Have the operations manager compare similar orders under both approaches. Count wrong notices, avoidable delays, missed callbacks and staff minutes per order.</p>
        <div className="choices">
          <button type="button" onClick={() => goTo('call-title')}>Change Jo’s reply ↑</button>
          {reply && <button type="button" onClick={() => goTo('callback-title')}>Replay pickup ↑</button>}
        </div>
        <p><a className="case-story" href="https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/commerce.md" target="_blank" rel="noopener noreferrer">SafetyMP · The price of an early promise (opens in a new tab)</a></p>
      </div>
      <PilotSheet {...pilot} obstacle={lesson.obstacle}/>
    </section>}
  </div>;
}
