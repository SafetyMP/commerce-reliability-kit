import { handoffBalance, renderFulfillmentHandoff } from '../../../packages/core/handoff.ts';
import { evaluateScenario } from './evaluator.ts';
import type { RunReport, Variant } from './types.ts';

export function renderReportHandoff(report: RunReport): string {
  const { order, ordered, canceled, fulfilled, outstanding } = report.metrics;
  return renderFulfillmentHandoff({
    order: String(order), at: report.evaluationTime, synthetic: true,
    refs: [...report.observations.map(o => o.id), ...report.coverage.map(c => c.id)],
    balance: handoffBalance({
      obligation: typeof ordered === 'number' && typeof canceled === 'number' ? ordered - canceled : null,
      shipped: fulfilled, remaining: outstanding, overShipped: 0,
    }),
  });
}

export const renderCaseHandoff = (variant: Variant) => renderReportHandoff(evaluateScenario('partial-shipment', variant));
