# SPIC prototype architecture

## Hosted prototype

GitHub Pages serves `index.html` from the repository root. This branch adds a
functional browser-only sandbox. To try it locally, run
`python3 -m http.server 8080 --bind 127.0.0.1` in this checkout and open
`http://127.0.0.1:8080`. Use HTTP rather than opening the HTML as a file.

| Section | Working sandbox behavior |
| --- | --- |
| Bin scanner | Select a fictional item and bin, then simulate the scan; mixed material enters staff review. |
| Resident dashboard | Deposit history and a balance derived from accepted deposits and reward claims. |
| Rewards | Reserve an item only when points and stock allow it; record pickup without a second debit. |
| Barangay report | Derive counts from deposits; approve a held deposit with a material or reject it. |
| Assisted access | Check the stored balance and view a simulated inbox; no message leaves the browser. |

`demo-state.mjs` owns the fictional seed, rules, and derived totals.
`demo-app.mjs` stores the state in versioned localStorage and renders those
same records across screens. Each action persists one complete snapshot.
Supported browsers use Web Locks to serialize changes across tabs on the
same origin. Without Web Locks, use the demo in one tab at a time. No data
syncs to other browsers or devices. **Reset demo data** restores the
fictional seed after confirmation. The design catalog uses separate static
previews and cannot write to the sandbox.

This is not a live pilot: no smart-bin hardware or automatic classification,
account authentication, shared database, real rewards, staff permissions,
or SMS provider. Both sides of the workflow are intentionally accessible in
one browser for demonstration. Check the business rules with
`node --test tests/demo-state.test.mjs`.

## Proposed pilot system

1. The resident identifies their account at a smart bin. The bin captures sensor readings and sends a deposit event with a unique event ID, device ID, resident reference, and timestamp to a cloud service.
2. The service verifies the device and checks the event for duplicates, uncertain classifications, and suspicious patterns. Uncertain events enter a review queue. Accepted events become disposal records in the appropriate waste category.
3. Eligible accepted deposits create points credits. The service records credits and debits in a ledger and uses the event ID to prevent duplicate credits after retries.
4. Residents see their disposal history and balance. A reward claim checks the balance and reward availability, then records the claim and points debit together. The barangay desk can verify pickup and help residents check balances or claim rewards.
5. The service can send SMS notifications after confirmed changes. Authorized barangay staff can review flagged deposits and see aggregate reports without exposing household-level records in public views.

## Open pilot decisions

- Select sensors and supported waste categories based on classification accuracy, maintenance cost, and pilot conditions.
- Decide how residents identify themselves at the bin and how the bin handles connectivity outages.
- Define points eligibility, reward values, stock, review thresholds, and how staff resolve disputes.
- Confirm reward partners, SMS costs and consent, and who can access or retain resident records.
- Define pilot evaluation criteria for classification accuracy, reliability, usability, and acceptance.

Waste hauling and final processing are outside the study scope. The sandbox exercises the flow using fictional data. Pilot testing will determine whether the proposed design meets the study objectives.
