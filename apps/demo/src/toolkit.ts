import { VirtualClock } from '../../../packages/core/clock.ts';
import { Context } from '../../../packages/core/context.ts';
import { inventory, orderPresence, fulfillment, freshness } from '../../../packages/core/rules.ts';
import type { Scenario, Report } from '../../../packages/core/types.ts';
import { renderHTML, renderJUnit } from '../../../packages/report/index.ts';
import { renderFulfillmentHandoff, handoffBalance } from '../../../packages/core/handoff.ts';
import shipment from '../../../examples/reports/partial-shipment/report.json' with { type: 'json' };
import stock from '../../../examples/reports/inventory/report.json' with { type: 'json' };
import bufferFloor from '../../../examples/scenarios/buffer-floor.json' with { type: 'json' };
import cancellationProcessing from '../../../examples/scenarios/cancellation-processing.json' with { type: 'json' };
import conversionBoundary from '../../../examples/scenarios/conversion-boundary.json' with { type: 'json' };
import damagedQuarantine from '../../../examples/scenarios/damaged-quarantine.json' with { type: 'json' };
import duplicateDelivery from '../../../examples/scenarios/duplicate-delivery.json' with { type: 'json' };
import duplicateSkus from '../../../examples/scenarios/duplicate-skus.json' with { type: 'json' };
import facilityAggregation from '../../../examples/scenarios/facility-aggregation.json' with { type: 'json' };
import grossVersusNet from '../../../examples/scenarios/gross-versus-net.json' with { type: 'json' };
import incompletePagination from '../../../examples/scenarios/incomplete-pagination.json' with { type: 'json' };
import labelDeadline from '../../../examples/scenarios/label-deadline.json' with { type: 'json' };
import missingOrder from '../../../examples/scenarios/missing-order.json' with { type: 'json' };
import normalDelay from '../../../examples/scenarios/normal-delay.json' with { type: 'json' };
import outOfOrderEvents from '../../../examples/scenarios/out-of-order-events.json' with { type: 'json' };
import overlappingTransfers from '../../../examples/scenarios/overlapping-transfers.json' with { type: 'json' };
import partialShipment from '../../../examples/scenarios/partial-shipment.json' with { type: 'json' };
import persistentMismatch from '../../../examples/scenarios/persistent-mismatch.json' with { type: 'json' };
import productMerge from '../../../examples/scenarios/product-merge.json' with { type: 'json' };
import publicationBuffer from '../../../examples/scenarios/publication-buffer.json' with { type: 'json' };
import recurrenceAfterAgreement from '../../../examples/scenarios/recurrence-after-agreement.json' with { type: 'json' };
import shipmentReversal from '../../../examples/scenarios/shipment-reversal.json' with { type: 'json' };
import staleObservations from '../../../examples/scenarios/stale-observations.json' with { type: 'json' };
import unitConversion from '../../../examples/scenarios/unit-conversion.json' with { type: 'json' };
import unknownSemantics from '../../../examples/scenarios/unknown-semantics.json' with { type: 'json' };
import unsupportedBundles from '../../../examples/scenarios/unsupported-bundles.json' with { type: 'json' };

// Explicit imports work in both the static browser build and the Node parity tests.
export const corpus = [
  bufferFloor, cancellationProcessing, conversionBoundary, damagedQuarantine,
  duplicateDelivery, duplicateSkus, facilityAggregation, grossVersusNet,
  incompletePagination, labelDeadline, missingOrder, normalDelay,
  outOfOrderEvents, overlappingTransfers, partialShipment, persistentMismatch,
  productMerge, publicationBuffer, recurrenceAfterAgreement, shipmentReversal,
  staleObservations, unitConversion, unknownSemantics, unsupportedBundles,
] as Scenario[];

const rules = { 'inventory.available': inventory, 'observation.freshness': freshness,
  'order.presence': orderPresence, 'fulfillment.quantities': fulfillment };

export function replayRules(scenario: Scenario, minutes: number) {
  const clock = new VirtualClock(scenario.evaluationTime);
  const at = clock.advance(minutes * 60000);
  const context = new Context(scenario.evidence, at);
  const rows = scenario.evidence.policy.checks.map(key => rules[key](context));
  const checks = rows.flatMap(row => row.checks).sort((a, b) => a.id.localeCompare(b.id));
  const findings = rows.flatMap(row => row.findings);
  return { at, checks, findings };
}

export const reports = { shipment, stock } as unknown as Record<'shipment'|'stock', Report>;
export function preview(report: Report, format: string) {
  if (format === 'html') return renderHTML(report);
  if (format === 'junit') return renderJUnit(report);
  if (format === 'handoff') {
    const check = report.checks.find(row => row.id.startsWith('fulfillment.quantities:'));
    if (!check) return 'No fulfillment quantity check was evaluated; no balance can be reported.';
    return renderFulfillmentHandoff({
      order: check.id.slice('fulfillment.quantities:'.length), at: report.manifest.evaluationTime,
      refs: check.evidence, synthetic: report.manifest.mode === 'demo',
      balance: check.status === 'PASS' || check.status === 'FAIL' ? handoffBalance(check.details) : null,
    });
  }
  return JSON.stringify(report, null, 2);
}
