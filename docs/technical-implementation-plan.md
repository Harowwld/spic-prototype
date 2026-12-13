# SPIC Sort & Score: technical implementation plan

Status: proposed, not implemented. Baseline: functional sandbox at commit `79198d1`.
Scope: all 18 ideas, ranked by resident and barangay problems. Evidence and field-validation notes: [problem-led backlog](problem-led-backlog.md).

## Goal and first release

Help a resident answer **“Saan, kailan, at tatanggapin ba ’to?”** before carrying recyclables to a station. The first release is one mobile-first, public **Where to bring it** guide: search by item, see eligible stations and restrictions, and find a fallback. Use fictional places and statuses only. The existing scanner, balance, review and redemption continue to work. Do not introduce a framework, backend, login, map dependency, SMS provider or real resident data for this release.

Test with PET bottles, sachets and oily cartons. A resident should find an appropriate next step in 30 seconds for each case without help; measure that with people, not with Playwright. For a future pilot, measure wrong-location trips, reasons for rejection and unresolved holds. Do not claim recycling outcomes from deposits alone.

## All 18 items

IDs preserve the original list. Completion checks describe the behavior to verify, not work already done.

| ID | Resident or staff problem | Implementation and acceptance check | Slice |
|---|---|---|---|
| 01 | “Plastic naman ’to, bakit bawal?” | Canonical items and Taglish aliases; item-by-station rules provide prep and reasons. PET and sachet resolve to different rules; oily cartons are not reported as clean cardboard. | A |
| 02 | “May tatanggap ba ngayon?” | Weekly hours in Asia/Manila plus an availability override with source and last verification. An unavailable, stale, or unknown station is never presented as open. | A |
| 03 | “Konti lang dala ko. Sayang ba punta?” | Distinguish per-item and per-weight policies. Show minimum and unit; if weighing is supported, estimate against measured net grams and label estimates. Test just below, at, and above the minimum. | B, C |
| 04 | “Saan kung hindi puwede dito?” | Item-specific fallback routing with prerequisites and verification. If none is verified, say so and direct the user to confirm with the barangay desk instead of inventing a location. | A |
| 05 | “Wala akong data sa labas.” | Print-friendly plain-text-equivalent guide generated from the same rules; include a printed date and warn schedules can change. Test print to PDF and readable monochrome. This is not offline sync. | B |
| 06 | “Pickup ba o drop-off?” | Model service type and area explicitly. Show the next scheduled slot, not a GPS ETA; don't recommend walk-in for a pickup-only service. | B |
| 07 | “Isang bag. Isa-isa ba?” | Submit one batch with per-line outcomes. A mixed-outcome batch has one receipt, accepted credits only, and independent review for held lines. | C |
| 08 | “Bakit iba yung timbang?” | Record gross and tare in integer grams; display net and how points were computed. Reject negative net, invalid measurements and unit mismatches. | C |
| 09 | “Nag-hang. Uulitin ko ba?” | Generate an operation ID before submit. Retry with the same ID; recover the existing receipt after reload, never credit twice. New payload with reused ID produces a conflict. | C |
| 10 | “Wala akong account.” | In demo, staff records an anonymous transaction and can print a short receipt reference. For real lookup, separate the printable reference from a private access credential; do not make references grant account access. | D |
| 11 | “Puno pagdating ko.” | Create incident report separately from official availability. Staff verify, resolve and reopen the station; one unverified report must not close it. | D |
| 12 | “Pending pa rin, ano gagawin?” | Add reason code, resident-facing explanation, reference and next step; sort the queue oldest-first. Hold→approve or reject once, with the same receipt updated. | C |
| 13 | “Kulang ang points.” | Append itemized integer credits, debits and reasoned adjustments; show balance derived from the ledger. A correction adds an entry and does not rewrite the original. | C |
| 14 | “Reserved na, paano kung di makuha?” | Show pickup site and window before confirmation. If expiration is enabled, expire once, refund once and restore the reserved stock; collection and expiry are mutually exclusive. | E |
| 15 | “Recycled na ba talaga?” | Separate recorded-at-station and documented-handoff states. Only show handoff against verified partner evidence; don't label it recycled or display invented impact totals. | E |
| 16 | “Alin ang dapat unahin?” | Derive a worklist from confirmed station incidents, stale station data and aged holds. A resolved source record disappears from the list; no duplicate manually maintained tasks. | F |
| 17 | “Bakit ang daming rejected?” | Aggregate structured reason codes by station and item. Separate pending from terminal rejection, and exclude test/demo data from any real report. | F |
| 18 | “Pareho ba online at sa desk?” | One versioned rule catalog feeds public guide, scanner, print and staff. Add staff editing after read-only rules work; validate a draft, log who published it in the pilot, keep historical receipts pinned to earlier rule versions. | A foundation, D editing |

## Slices and push boundaries

1. **A1: Shared read-only catalog (#01, #02, #04, #18 foundation).** Add `station-catalog.mjs` with stable IDs, fictional fixtures and pure search/availability/routing functions. Add `tests/station-catalog.test.mjs`. Keep the existing scanner and balance unchanged while landing the catalogue. This can be reviewed on its own.
2. **A2: Guide and scanner agreement (#01, #02, #04).** Add `#drop-off` to `index.html` and a `drop-off-guide.mjs` renderer. Initialize from `demo-app.mjs`; pass selected item and station via a small callback to the existing scanner instead of duplicating state in markup. Make `demo-state.mjs` consult the same rule before crediting. An explicitly simulated desk flow can record an exception, but an unavailable station cannot credit an ordinary scan. For the existing generic examples, keep the sample rewards/menu and add item-level granularity without pretending the scanner identifies a physical item. Complete A2 with keyboard, mobile layout, approved/rejected flow and v1 state-regression checks.
3. **B: Preparation, print, pickup (#03, #05, #06).** Ship print and schedule/service information as separate verified commits if independently useful. Display quantity rules only where defined; exact weight-based award and weighing belong in C. No service worker for this round.
4. **C: Receipts, then safe transactions (#07–#09, #12, #13).** Land single-deposit references/reasons first. Then migrate to operation IDs and an append-only ledger together so the balance has one source of truth. Add batch/weight and retry behavior on that foundation. Do not award on parse failure, a stale policy, or a disallowed line.
5. **D: Staff operations (#10, #11, #18).** Add anonymous desk receipts, then reports/verification, then catalog editing, each separately verifiable. Label staff as a role simulation until a backend enforces authorization.
6. **E: Rewards and handoff (#14, #15).** Land pickup details first, then optional expiry/refund rules after concurrency cases are covered. Handoff is an independent change and should remain an unconnected future slice if no partner can verify it.
7. **F: Staff worklist and diagnostics (#16, #17).** Derive from the existing incident, review and decision records. Don't create charts over made-up quality metrics. Land worklist and aggregates separately if both can be tested end-to-end.

Push each verified change to `codex/spic-functional-demo` as its own commit/push. No automatic merge, force-push or deployment to GitHub Pages.

## Data and logic

### Slice A interfaces

- `Item { id, label, aliases[], category, prep[], pointsPolicyId? }`: e.g. pet-bottle, sachet, clean-cardboard, oily-cardboard. Normalize accents, punctuation and whitespace. Match exact aliases ahead of partial matches. Never pick an arbitrary awardable item from ambiguous results; offer a choice.
- `Station { id, label, area, serviceKind, windows[], timezone, verifiedAt, availabilityOverride? }`: windows have weekday and local start/end, with intervals split across midnight as needed; use an injected current time for deterministic tests. Define a demo freshness window in a single constant, use fixture timestamps derived from the demo clock, and document that real operators own freshness. Unverified, unknown, scheduled closed and temporarily unavailable must render as distinct states. “Next opening” is a schedule prediction, not a live status.
- `AcceptanceRule { stationId, itemId, version, decision, prep[], minimum?, fallbackIds[] }`: decisions include accepted, conditional and unsupported. Use the pair of station ID and item ID as the lookup, never generic material names. Conditional rules remain conditional until satisfied; unsupported and unknown do not credit.
- Pure functions: `findItems(query)`, `getAvailability(station, now)`, `getDepositEligibility({ stationId, itemId, quantity, prepConfirmed, now })`, `routeItem(itemId, now)`. Return structured reason codes. Rank eligible available options before upcoming/unknown; preserve one honest alternative or explicit unknown. The display and scan handler share these functions, including final validation after any scanner animation.

### Later data boundaries

- `DepositBatch { id, operationId, stationId, actorMode, createdAt, lines[] }`; line records include the item, rule version, measurement and outcome (`held | accepted | rejected`), plus a decision history. A hold becomes accepted or rejected; terminal decisions are not overwritten. A correction is a separate recorded event. A verified handoff is orthogonal to the deposit decision.
- `LedgerEntry { id, householdId, sourceType, sourceId, signedPoints, reasonCode, createdAt }`; integer arithmetic only. A unique source/action pair guards every credit/refund. Opening credit is a named entry. For claim expiry, keep reserved, available and collected quantities consistent in the same transaction; explicit policy decides whether expiry is offered at all.
- `Incident { id, stationId, kind, status, reportedAt, verifiedAt? }` and `Handoff { id, stationId, lineRefs[], partnerRef, verifiedAt }`. Use fixtures for pilot-shaped demo records without real identifiers or user-submitted images.
- Keep the first slice compatible with the existing `sort-score-demo-v1` state. Before changing its shape, add explicit v1 → v2 migration with fixture tests that preserve previous balance, stock and history; never silently replace data with a seed. For hardware/desk writes in a real pilot, use a transactional backend as the source of truth, server-side authorization and idempotency enforced by a unique key. Browser storage and Web Locks are demo tools, not a multi-user database.

## Verification and acceptance gates

- **A1 logic:** alias normalization, ambiguous input, unsupported material, missing fallback, stale vs unverified, station full/closed, midnight and next local weekday. Use fixed timestamps and seeded fixtures.
- **A2 browser:** PET to an eligible station and correct points; sachet to an alternate with no credit from a disallowed station; selected station becomes unavailable before recording; no duplicate balance or report totals; refresh preserves prior data; design catalog does not mutate the sandbox. Check focus order, keyboard-only completion, status labels without color, and no horizontal overflow at 320/390/1440px. Run Chromium and WebKit at the real entry point.
- **C–E business rules:** mixed outcomes; same retry ID through reload/two tabs; changed payload conflict; duplicate approval; negative net and exact minimum/rounding; unsuccessful reservation leaves data unchanged; pickup vs expiry in either order; refund/no double credit. For a backend pilot, repeat these tests against the database with competing requests and access boundaries.
- **F operations:** worklist agrees with source records; reports aggregate terminal reason codes only; operator can answer what changed and when without exposing household records.
- Run `node --test` and `git diff --check` per change; keep test evidence in the commit or review notes. Validate the 30-second target separately with residents and ask staff who can actually keep station hours and rules current. Do not start hardware, paid rewards, real notifications, or personal records before pilot ownership and operating rules are agreed.

**Ready to implement:** A1 catalog and fixture tests. A2 is the first usable resident-facing change. Pick one fictional station scenario and one fallback for the first build; do not wait for real barangay schedules.
