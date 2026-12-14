# What can Jo promise Mina?

[Open North Quay Lighting](https://safetymp.github.io/commerce-reliability-kit/). Mina has five tables to set for the café’s first dinner service at six. A carton notice has arrived. Packing corrected five lamps to three. Jo can still help Mina arrange pickup.

Choose a reply. Closing the case leaves two lamps without an owner. A callback gives Jo the follow-up. Interrupting packing lets the team check the handoff while the next order waits. Select **Shipment page missing** and check which quantities Jo can still confirm. Restore the page before continuing.

## Review all four notices

The shop drafts an “all shipped” email on the first carton scan. Compare each policy on the same orders.

| Choice | Emails proposed | Business consequence in this simulation |
| --- | --- | --- |
| Send all | 4 | Two orders have outstanding lamps. A third lacks enough evidence to support its promise. |
| Hold all | 0 | Oak House waits even though the shop recorded its entire order at handoff. |
| Check each order | 1 | Oak House gets its update. Two orders go to fulfillment and one needs another shipment page. |

Open each row and compare the revised count, duplicate, canceled handoff and missing page. The icons show the order size and fill in as the shop can account for each lamp. When the result is **Unknown**, no exact balance can be quoted. Check Mina’s next step and expand each order to see who can act. Compare closing her ticket with asking packing to investigate while her email is on hold.

## Take the 4 pm call

Mina counts three lamps when her box arrives. This is a new customer observation. It cannot fill a gap in the shop’s original shipment record. Can she borrow two blue lamps until packing finds the others?

Choose **Call at 4** and **List 3**. Mina can get to the shop before pickup closes at 4:30. Three prior pickups, three web orders and two loaners use all eight inspected lamps. She has five lit tables at six. Now choose **Finish the queue at 5**. Two lamps sit idle while Mina opens with three. Calling on time changes the outcome even with identical stock.

Try **List 5** to make two more web sales possible. **List 6** accepts a web order the shop cannot fill. Select **Use only the shelf count**. Counting twelve lamps says nothing about which ones passed inspection. The blue lamps come from separate inventory examples. No real reservation, call, sale or delivery occurs. The originals still need follow-up.

## Decide what the shop should change

Choose **Compare manual review and a pilot**. Start by letting packing record the corrected count and callback owner in the shop’s existing software. Enter only the extra time a shared report would save over that simpler handoff. With the starting assumptions, 10 minutes saved per case puts the pilot $960 below break-even in its first year. At 15 minutes it comes out $960 ahead. Adjust time, volume, hourly cost or project cost under **Assumptions and calculation**. Choose whether to stay manual, test a connector or trial the report and review the next action.

A positive time estimate can still leave a problem to fix before a trial. The estimate excludes sales, customer goodwill and the cost of loaners. The kit tests notice rules. Staff own the callback and decide whether to hold back stock.

All four orders are fictional. No message is sent. These outcomes establish behavior on the supplied inputs alone. Before a pilot, replay the same drafts under each policy and independently confirm the final handoffs. Then have the operations manager compare similar orders for four weeks under the ticket change and shared report. Track incorrect notices, unnecessary delays, missed callbacks and staff minutes per reviewed order. Count missing records separately. If the ticket change performs as well at lower cost, keep it.

## Inspect order evidence

Choose **Technical evidence** at the top of the page or **Inspect order evidence** inside a draft. The selected policy stays in place while you review the order. The [corrected count](https://safetymp.github.io/commerce-reliability-kit/#case?policy=check&trace=DEMO-1042) arrived before the original count. The latest revision records three lamps, so the shop should keep two open. Switch to Linden Books to see why a missing page leaves the balance unknown.

In Mina’s record, select **Reverse arrival order**. The last message now says three lamps instead of five. The latest packing revision still supports three. This test shows why a correction should be tested in both arrival orders before customer emails are enabled. Select **Remove a shipment page** and check how the unknown balance affects the reply, outbox and shift assignment. Restore the page and reverse the order again to recover the starting conditions.

Use **Back to the dispatch outbox** to return to the call with the current evidence, reply, selected policy, pickup plan and worksheet intact. Changing the reply starts a fresh callback. Changing the timing, listing, stock evidence or notice policy clears the funding decision so it can be reconsidered. A full reload resets the worksheet and funding choice.

## When the kit fits

- A merchant with one authoritative order system can start with its own remaining quantity. [Saleor’s order model](https://github.com/saleor/saleor/blob/main/saleor/order/models.py) computes unfulfilled quantity by line.
- When the bottleneck is collection, investigate an extraction tool. The [Airbyte Shopify connector](https://github.com/airbytehq/airbyte/blob/master/docs/integrations/sources/shopify.md) has a setting for including closed fulfillment orders. Establish coverage before evaluating absence.
- Teams with [Great Expectations](https://github.com/fivetran/great_expectations) can write their own data-quality tests. The kit packages a narrower test for the handoff claim, including revisions, duplicate messages, reversals and unresolved records. Use it when operations and engineering need to reproduce the same disputed notice offline.

## Check a real integration offline

The browser walkthrough is complete on its own. For an integration test, use the [build instructions](../../README.md#quick-start) and run this example from the repository root with Node.js. The separate ten-unit fixture has four units recorded and six open.

```sh
node --input-type=module <<'JS'
import { readFileSync } from 'node:fs';
import { evaluate, reviewShipmentNotice } from './dist/packages/core/index.js';

const example = JSON.parse(readFileSync('scenarios/partial-shipment.json', 'utf8'));
const report = evaluate(example);
console.log(reviewShipmentNotice(report.checks, 'shop', 'A'));
JS
```

Pass checks from **one evaluated capture** with the exact source and order identity. Verify the merchant account, clock, location scope and pagination yourself. The projection accepts a single conclusive, passing order result with a positive obligation, zero surplus and no open lines as `supported`. Partial orders are `open`. Zero obligations or surpluses require separate review as an `exception`. Missing, ambiguous or inconclusive results are `unknown`. Only `supported` backs a complete handoff claim. The other outcomes all count as unsupported, including unknowns. Delivery to a customer requires other evidence.

For another store, prepare a [normalized capture](IMPORTS.md) locally and substitute its own evaluation time and identifiers. Compare draft emails from the connector against the result. Keep private records out of the demo and public bug reports.

## Separate practice exercises

The following single-order exercises use different fixtures from the dispatch outbox. Existing bookmarks open independently. Choose **Back to dispatch outbox** at the top to start the four-draft simulation.

### Five tables before the doors open

You’re Jo at North Quay Lighting. Mina’s café opens at six, and she needs a lamp for each of five tables. The shop sent one shipping notice. Can Mina rely on that notice, or should she arrange a pickup while there’s time? [Open the fictional case](https://safetymp.github.io/commerce-reliability-kit/#support).

North Quay sells lamps online and at a pickup counter. One crew packs orders for both. Expand **How the merchant works today** to follow an order from checkout to the packing bench and Jo’s service desk. A customer sees one notice for a carton while the shop may send several cartons for one order. The shift example counts staff time spent tracing inquiries across the desk and packing bench. The records and costs are synthetic.

Choose **Read Jo’s order file**. The checkout line and the packing slip both come from the shop. Read the quantities before choosing what Jo tells Mina. The resulting customer reply and assignment depend on the response and the coverage of the records. Try another reply to see who owns the follow-up. After Jo replies, **Can Jo trust the order status?** applies the kit’s scenario-based integration testing to her order. Compare the first-shipment and line-quantity rules on the same evidence. Then remove a shipment page to see when the test becomes inconclusive. Each replay keeps the chosen support action and links to the technical check.

At four, Mina opens the carton, counts three lamps herself and asks about two loaners in another finish. Her later count supplies the business context for the loaners. The morning evaluator still sees only its shop records. In **Two loaner lamps for tonight**, three pickups have first claim and eight shoppers try the website before the café arrives. Compare listing three, five or six lamps. The three rows show how many requests each group can fill. Open **Change the stock record** and switch to the count before inspection to discover what remains knowable. A listing is a promise to customers. A count of lamps on the shelf alone cannot establish how many promises the shop can keep.

The support agent decides what to tell this customer, the fulfillment lead can supply independent handoff records, and the integration engineer can reproduce the failure. We propose the ecommerce operations manager as pilot sponsor because the role spans fulfillment and customer service. Shopify describes these responsibilities in its [support roles](https://help.shopify.com/en/manual/your-account/users/roles/predefined-roles), [warehouse and fulfillment role](https://help.shopify.com/en/manual/your-account/users/roles/role-examples), [fulfillment service developer guide](https://shopify.dev/docs/apps/build/orders-fulfillment/fulfillment-service-apps/build-for-fulfillment-services), and [operations manager overview](https://www.shopify.com/enterprise/blog/how-to-overcome-your-daily-operational-frustrations-to-focus-on-future-growth).

For the sponsor, the investment question is whether a shared evidence report saves enough review time to justify preparing and maintaining it. After choosing a listing, switch between ten and fifteen minutes saved to see the first-year value. **Assumptions and calculation** contains the editable inputs and cost comparison. At the illustrative 40 reviews/month, 15 minutes saved, $48/hour and $4,800 first-year cost, net labor capacity is worth $960 and break-even is 12.5 minutes per review. Compare with manual review or adding a quantity check to the connector’s existing test suite. Validate the inputs by measuring comparable tickets, reopened cases and missing records during a four-week pilot on one connector.

Shopify documents total and remaining fulfillment quantities and recommends reconciling webhook-driven state against fetched records. The kit models this problem with synthetic fixtures. [Fulfillment line quantities](https://shopify.dev/docs/api/admin-graphql/latest/objects/FulfillmentOrderLineItem) · [Webhook ordering and reconciliation](https://shopify.dev/docs/apps/build/webhooks)

Choose **What would you fund?** to assign a next step to operations or engineering. The four-week pilot shows the first-year labor estimate under the displayed assumptions. These are planning inputs.

### Replay a disputed carton

[Open the replay](https://safetymp.github.io/commerce-reliability-kit/#replay). This is a separate variation on Mina’s order. Each message reports the contents of the same carton and line. The shop’s revision time records when packing changed the count. The arrival time records when the connector received a message. The URL preserves your selected variation, the arrival order and the missing-page setting.

| Try | What support can report |
|---|---|
| Correct five to three | Three recorded at handoff and two still open in either arrival order. The simple connector reports whichever count arrived last. |
| Tie the timestamps | Neither quantity has a later revision. Ask packing for a corrected record. |
| Repeat three | Both messages describe one handoff of three lamps. |
| Void the handoff | The later void references the same carton, line and quantity. All five are open again. |
| Shipment page missing | Another handoff might be missing. Collect the complete shipment snapshot before quoting a balance. |

The [replay](../../apps/demo/src/carton.ts) runs the same [fulfillment rule](../../packages/core/rules.ts) used by the CLI. Every capture is synthetic. The shop declares coverage for a single point in time. The example connector uses the last arrival for one carton. It makes no claim about any provider.

Expand **What the next shift can verify**. Try a tied correction and compare it with a complete, dated correction. A tied conflict or missing page prevents a conclusive count. With sufficient evidence, Jo can identify the open lamps and contact packing. An arrival time by itself cannot settle the dispute.

### Trace the selected order

The technical workspace carries the order packet, reply, loaner record and listing limit. Inspect the normalized handoff and its snapshot coverage. Switch the order replay while looking at the line balance to test when the evaluator can calculate an outstanding quantity. Compare saved connector runs on demand. Replaying a technical stage preserves the chosen customer reply and listing limit. The inventory stage shows the source and storefront quantities, the warehouse quantity semantics, and the effect of the selected listing on the café.

The technical bookmark preserves those selections, the active stage and the saved comparison run. Worksheet edits and the funding choice last for the visit. The former scenario-library, workbench, report and comparison bookmarks resolve to this compact workspace.

[Shopify inventory definitions](https://help.shopify.com/en/manual/products/inventory/fundamentals/inventory-states) · [Local development](../maintainers/development.md) · [Architecture](../reference/architecture.md)
