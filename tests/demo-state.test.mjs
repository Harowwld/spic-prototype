import assert from "node:assert/strict";
import test from "node:test";
import { apply, balance, seed, stats, stock } from "../demo-state.mjs";

const scan = (state, material) => apply(state, { type: "scan", material, bin: "Covered court entrance" }).state;
const review = (state, id, material) => apply(state, { type: "review", id, material }).state;
const claim = (state, reward) => apply(state, { type: "claim", reward }).state;

test("accepted, zero-point and pending scans update their own totals", () => {
  const initial = seed();
  assert.equal(balance(initial), 120);
  const next = scan(scan(scan(initial, "metal"), "food"), "mixed");
  assert.equal(balance(next), 135);
  assert.deepEqual(stats(next), { households: 1, classified: 4, recyclables: 2, pending: 2 });
  assert.equal(initial.deposits.length, 3);
});

test("review approves and credits once, while rejection never credits", () => {
  const queued = scan(seed(), "mixed");
  const approved = review(queued, 4, "glass");
  assert.equal(balance(approved), 128);
  assert.throws(() => review(approved, 4, "glass"), /no longer/);
  assert.throws(() => review(queued, 4, "mixed"), /Choose a material/);
  const rejected = review(approved, 2, null);
  assert.equal(balance(rejected), 128);
  assert.deepEqual(stats(rejected), { households: 1, classified: 3, recyclables: 2, pending: 0 });
});

test("claim checks funds and stock; collecting does not debit again", () => {
  assert.throws(() => claim(seed(), "bag"), /Not enough/);
  const financed = scan(scan(seed(), "metal"), "metal");
  const reserved = claim(financed, "bag");
  assert.equal(balance(reserved), 0);
  assert.equal(stock(reserved, "bag"), 0);
  assert.throws(() => claim(reserved, "bag"), /Out of stock|out of stock/);
  const action = { type: "pickup", id: reserved.claims[0].id };
  const picked = apply(reserved, action).state;
  assert.equal(balance(picked), 0);
  assert.equal(picked.claims[0].status, "collected");
  assert.throws(() => apply(picked, action), /no longer/);
});

test("bounds invalid input, creates an inbox entry, and resets extra state", () => {
  assert.throws(() => scan(seed(), "__proto__"), /Choose a demo/);
  const next = apply(scan(seed(), "plastic"), { type: "check" }).state;
  assert.match(next.messages[0], /130 points/);
  assert.deepEqual(apply(next, { type: "reset" }).state, seed());
});
