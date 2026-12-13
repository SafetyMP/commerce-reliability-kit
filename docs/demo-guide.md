# Five tables before the doors open

You’re Jo at North Quay Lighting. Mina’s café opens at six, and she needs a lamp for each of five tables. The shop sent one shipping notice. Can Mina rely on that notice, or should she arrange a pickup while there’s time? [Open the fictional case](https://safetymp.github.io/commerce-reliability-kit/#case).

North Quay sells lamps online and at a pickup counter. One crew packs orders for both. Expand **How the merchant works today** to follow an order from checkout to the packing bench and Jo’s service desk. A customer sees one notice for a carton while the shop may send several cartons for one order. The shift example counts staff time spent tracing inquiries across the desk and packing bench. The records and costs are synthetic.

Choose **Read Jo’s order file**. The checkout line and the packing slip both come from the shop. Read the quantities before choosing what Jo tells Mina. The resulting customer reply and assignment depend on the response and the coverage of the records. Try another reply to see who owns the follow-up. After Jo replies, **Can Jo trust the order status?** applies the kit’s scenario-based integration testing to her order. Compare the first-shipment and line-quantity rules on the same evidence. Then remove a shipment page to see when the test becomes inconclusive. Each replay keeps the chosen support action and links to the technical check.

At four, Mina opens the carton, counts three lamps herself and asks about two loaners in another finish. Her later count supplies the business context for the loaners. The morning evaluator still sees only its shop records. In **Two loaner lamps for tonight**, three pickups have first claim and eight shoppers try the website before the café arrives. Compare listing three, five or six lamps. The three rows show how many requests each group can fill. Open **Change the stock record** and switch to the count before inspection to discover what remains knowable. A listing is a promise to customers. A count of lamps on the shelf alone cannot establish how many promises the shop can keep.

The support agent decides what to tell this customer, the fulfillment lead can supply independent handoff records, and the integration engineer can reproduce the failure. We propose the ecommerce operations manager as pilot sponsor because the role spans fulfillment and customer service. Shopify describes these responsibilities in its [support roles](https://help.shopify.com/en/manual/your-account/users/roles/predefined-roles), [warehouse and fulfillment role](https://help.shopify.com/en/manual/your-account/users/roles/role-examples), [fulfillment service developer guide](https://shopify.dev/docs/apps/build/orders-fulfillment/fulfillment-service-apps/build-for-fulfillment-services), and [operations manager overview](https://www.shopify.com/enterprise/blog/how-to-overcome-your-daily-operational-frustrations-to-focus-on-future-growth).

For the sponsor, the investment question is whether a shared evidence report saves enough review time to justify preparing and maintaining it. After choosing a listing, switch between ten and fifteen minutes saved to see the first-year value. **Assumptions and calculation** contains the editable inputs and cost comparison. At the illustrative 40 reviews/month, 15 minutes saved, $48/hour and $4,800 first-year cost, net labor capacity is worth $960 and break-even is 12.5 minutes per review. Compare with manual review or adding a quantity check to the connector’s existing test suite. Validate the inputs by measuring comparable tickets, reopened cases and missing records during a four-week pilot on one connector.

Shopify documents total and remaining fulfillment quantities and recommends reconciling webhook-driven state against fetched records. The kit models this problem with synthetic fixtures. [Fulfillment line quantities](https://shopify.dev/docs/api/admin-graphql/latest/objects/FulfillmentOrderLineItem) · [Webhook ordering and reconciliation](https://shopify.dev/docs/apps/build/webhooks)

Choose **What would you fund?** to assign a next step to operations or engineering. The four-week pilot shows the first-year labor estimate under the displayed assumptions. These are planning inputs.

## Replay a disputed carton

[Open the replay](https://safetymp.github.io/commerce-reliability-kit/#replay). This is a separate variation on Mina’s order. Each message reports the contents of the same carton and line. The shop’s revision time records when packing changed the count. The arrival time records when the connector received a message. The URL preserves your selected variation, the arrival order and the missing-page setting.

| Try | What support can report |
|---|---|
| Correct five to three | Three recorded at handoff and two still open in either arrival order. The simple connector reports whichever count arrived last. |
| Tie the timestamps | Neither quantity has a later revision. Ask packing for a corrected record. |
| Repeat three | Both messages describe one handoff of three lamps. |
| Void the handoff | The later void references the same carton, line and quantity. All five are open again. |
| Shipment page missing | Another handoff might be missing. Collect the complete shipment snapshot before quoting a balance. |

The [replay](../apps/demo/src/carton.ts) runs the same [fulfillment rule](../packages/core/rules.ts) used by the CLI. Every capture is synthetic. The shop declares coverage for a single point in time. The example connector uses the last arrival for one carton. It makes no claim about any provider.

Expand **Run the same capture through the CLI**. Download the JSON and run the displayed command from a built checkout. Exit 0 means the kit could evaluate the capture. A tied conflict or missing page exits 2. The CLI’s analyze mode reports what the source supports. It does not validate a connector’s reply.

To test your own connector offline, send the two shipment observations to its test adapter in ascending `ingestedAt` order. Preserve the original `updatedTime` values. Compare the final count with the handoff, then repeat from a clean state with the reversed capture. For unresolved balances check that the adapter withholds exact counts. The browser never receives your connector’s data.

## Trace the selected order

The technical workspace carries the order packet, reply, loaner record and listing limit. Inspect the normalized handoff and its snapshot coverage. Switch the order replay while looking at the line balance to test when the evaluator can calculate an outstanding quantity. Compare saved connector runs on demand. Replaying a technical stage preserves the chosen customer reply and listing limit. The inventory stage shows the source and storefront quantities, the warehouse quantity semantics, and the effect of the selected listing on the café.

The technical bookmark preserves those selections, the active stage and the saved comparison run. Worksheet edits and the funding choice last for the visit. The former scenario-library, workbench, report and comparison bookmarks resolve to this compact workspace.

[Shopify inventory definitions](https://help.shopify.com/en/manual/products/inventory/fundamentals/inventory-states) · [Local development](maintainers/development.md) · [Architecture](architecture.md)
