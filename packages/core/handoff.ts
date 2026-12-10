export type HandoffBalance = { obligation: number; shipped: number; remaining: number; overShipped: number };
export type HandoffEvidence = { order: string; at: string; refs: readonly string[]; balance: HandoffBalance | null; synthetic?: boolean };
const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;

/** This is a projection of evaluated evidence, never a new shipment assertion. */
export function handoffBalance(details: Record<string, unknown>): HandoffBalance | null {
  const { obligation, shipped, remaining, overShipped } = details;
  if (!count(obligation) || !count(shipped) || !count(remaining) || !count(overShipped)) return null;
  // Across order lines, a surplus on one cannot close another's shortfall.
  if (BigInt(obligation) + BigInt(overShipped) !== BigInt(shipped) + BigInt(remaining)) return null;
  return { obligation, shipped, remaining, overShipped };
}

const display = (v: string) => v.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').trim();

export function renderFulfillmentHandoff({ order, at, refs, balance, synthetic }: HandoffEvidence): string {
  const next = !balance ? 'Integration owner: collect and reconcile the complete shipment records before quoting a balance.'
    : balance.overShipped > 0 ? 'Fulfillment: reconcile the surplus by order line before closing the case.'
    : balance.remaining > 0 ? 'Fulfillment: verify the open units and report back to the service desk.'
    : 'Service desk: verify tracking or carrier evidence if delivery matters to the customer.';
  const references = [...new Set(refs.map(display).filter(Boolean))].sort();
  return [
    `${synthetic ? 'Synthetic example · ' : ''}Fulfillment handoff: ${display(order)}`,
    `Evaluated at: ${display(at)}`,
    balance ? `${balance.shipped} units recorded at handoff; ${balance.remaining} units still open.${balance.overShipped ? ` ${balance.overShipped} surplus units across the scoped lines.` : ''}`
      : 'Exact handoff balance is not established by the supplied records.',
    `Next: ${next}`,
    `References: ${references.length ? references.join(', ') : 'none in this finding; inspect the capture'}`,
    'The supplied handoff record does not establish delivery or support a delivery promise.',
  ].join('\n') + '\n';
}
