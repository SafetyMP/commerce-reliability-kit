import { SourceLink, SourceTrace } from './components.tsx';
import { evaluationTime, replayCarton, revisions, type ReplayOptions, type Revision } from './carton.ts';

type Props = { options: ReplayOptions; onChange: (patch: Partial<ReplayOptions>) => void };

export function CartonReplay({ options, onChange }: Props) {
  const { deliveries, evidence, check, balance, connector } = replayCarton(options);
  const { missing, revision, reversed } = options;
  const next = missing
    ? 'Collect the missing shipment page before quoting a balance. Recheck all revisions once the feed is complete.'
    : check.reason === 'contradictory_revision'
      ? 'Packing recorded different counts at the same time. Ask for a dated correction before quoting a balance.'
      : revision === 'void'
        ? 'Packing voided the handoff. Check for a replacement pickup before calling Mina.'
        : revision === 'duplicate'
          ? 'Both messages describe the same handoff. Call packing about the two open lamps.'
          : 'The 10:08 correction supersedes the 10:06 count. Ask packing about the two open lamps.';
  return <article className="carton">
    <p className="dispatch-kicker">North Quay Lighting · Order DEMO-1042 · Synthetic replay</p>
    <h1>One carton, two messages</h1>
    <p>Mina needs five lamps before dinner. Jo’s screen uses the last message to arrive.
      Packing can revise the same carton. <strong>Which count can Jo give Mina?</strong></p>
    <fieldset className="scenario-replays">
      <legend>Change the packing record</legend>
      {(Object.keys(revisions) as Revision[]).map(key =>
        <button type="button" key={key} aria-pressed={key === revision}
          onClick={() => onChange({ revision: key })}>{revisions[key]}</button>)}
    </fieldset>
    <div className="carton-tools">
      <button type="button" aria-pressed={reversed} onClick={() => onChange({ reversed: !reversed })}>
        Reverse arrival order
      </button>
      <label><input type="checkbox" checked={missing}
        onChange={event => onChange({ missing: event.currentTarget.checked })} /> Shipment page missing</label>
    </div>
    <table>
      <caption>Carton DEMO-SHIP-01 · Times in UTC</caption>
      <thead><tr><th scope="col">Arrived</th><th scope="col">Revised</th><th scope="col">Packing record</th></tr></thead>
      <tbody>{deliveries.map(row => <tr key={row.id}>
        <th scope="row">{row.ingestedAt.slice(11, 16)}</th>
        <td>{row.updatedTime!.slice(11, 16)}</td>
        <td>{row.fields.quantity} lamps · {row.fields.milestone === 'voided' ? 'Voided' : 'Handed off'}</td>
      </tr>)}</tbody>
    </table>
    <section className="carton-results" aria-label="Service desk comparison" aria-live="polite" aria-atomic="true">
      <div>
        <h2>Last arrival wins</h2>
        <strong>{connector} recorded</strong>
        <p>{!balance ? 'This count lacks support.' : connector === balance.shipped
          ? 'The shortcut agrees on this run.' : 'The shortcut would close the order too soon.'}</p>
      </div>
      <div>
        <h2>What Jo can confirm</h2>
        <strong>{balance ? balance.shipped + ' recorded · ' + balance.remaining + ' open' : 'Balance unknown'}</strong>
        <p>{next}</p>
      </div>
    </section>
    <SourceTrace>
      <code aria-live="polite">{check.id} · {check.status} · {check.reason}</code>
      <p><SourceLink path="apps/demo/src/carton.ts">carton.ts · replayCarton</SourceLink> compares a simulated last-arrival shortcut with
        {' '}<SourceLink path="packages/core/rules.ts">rules.ts · fulfillment</SourceLink> on one synthetic carton.
        Source revision time and capture coverage determine the supported balance. A handoff alone cannot establish delivery.</p>
      <SourceLink path="apps/demo/tests/carton.test.ts">carton.test.ts · replay against the full evaluator</SourceLink>
    </SourceTrace>
    <details>
      <summary>What the next shift can verify</summary>
      <p>At {evaluationTime.slice(11,16)} UTC the shop reported {evidence.coverage.find(scope => scope.resource === 'shipments')?.status} shipment coverage.</p>
      <p>{!balance ? 'Keep the balance unknown. Resolve the evidence gap before promising a count.' :
        'The shift should follow up on ' + balance.remaining + ' open lamps with packing.'}</p>
      <p>Both messages describe the same carton. Compare the source revisions, then reverse the arrivals above. The shortcut follows the last arrival. The kit checks coverage and revision time.</p>
    </details>
  </article>;
}
