import type { Result } from './types.ts';
import { handoffBalance, type HandoffBalance } from './handoff.ts';

export type NoticeReview = {
  decision: 'supported' | 'open' | 'unknown' | 'exception';
  balance: HandoffBalance | null;
};

/**
 * Review an "all outstanding units handed off" draft against a single evaluated
 * capture. Callers own the source/account match, evaluation clock and evidence.
 * This projection does not authenticate reports, send mail or establish delivery.
 */
export function reviewShipmentNotice(checks: readonly Result[], sourceId: string, orderId: string): NoticeReview {
  const unknown: NoticeReview = { decision: 'unknown', balance: null };
  if (!sourceId || !orderId || sourceId.includes('/') || orderId.includes('/')) return unknown;
  const matches = checks.filter(row => row.id === 'fulfillment.quantities:' + sourceId + '/' + orderId);
  const row = matches[0];
  if (matches.length !== 1 || !row || (row.status !== 'PASS' && row.status !== 'FAIL')) return unknown;
  const balance = handoffBalance(row.details);
  if (!balance || row.details.completed !== (balance.remaining === 0)) return unknown;
  if (row.status === 'FAIL' || balance.overShipped || balance.obligation === 0) return { decision: 'exception', balance };
  return { decision: balance.remaining ? 'open' : 'supported', balance };
}
