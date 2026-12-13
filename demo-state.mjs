export const STORAGE_KEY = "sort-score-demo-v1";
export const materials = {
  paper: { name: "Paper", points: 5, recyclable: true },
  plastic: { name: "Plastic", points: 10, recyclable: true },
  metal: { name: "Metal", points: 15, recyclable: true },
  glass: { name: "Glass", points: 8, recyclable: true },
  food: { name: "Food scraps", points: 0, recyclable: false },
  mixed: { name: "Mixed material", points: 0, recyclable: false },
};
export const rewards = {
  seeds: { name: "Seed packet", cost: 100, stock: 2 },
  bag: { name: "Reusable bag", cost: 150, stock: 1 },
};
const bins = ["Barangay Hall entrance", "Covered court entrance", "Community market entrance"];
const openingCredit = 110;

export function seed() {
  return {
    version: 1,
    nextId: 4,
    deposits: [
      { id: 3, material: "food", bin: bins[1], status: "accepted" },
      { id: 2, material: "mixed", bin: bins[0], status: "pending" },
      { id: 1, material: "plastic", bin: bins[0], status: "accepted" },
    ],
    claims: [],
    messages: ["Plastic deposit accepted. +10 points. Balance: 120 points."],
  };
}
export const balance = (state) => openingCredit
  + state.deposits.reduce((sum, d) => sum + (d.status === "accepted" ? materials[d.material].points : 0), 0)
  - state.claims.reduce((sum, c) => sum + rewards[c.reward].cost, 0);
export const stock = (state, key) => rewards[key].stock - state.claims.filter((c) => c.reward === key).length;
export function stats(state) {
  const accepted = state.deposits.filter((d) => d.status === "accepted");
  return {
    households: state.deposits.length ? 1 : 0,
    classified: accepted.length,
    recyclables: accepted.filter((d) => materials[d.material].recyclable).length,
    pending: state.deposits.filter((d) => d.status === "pending").length,
  };
}
const fail = (message) => { throw new Error(message); };
const owns = (object, key) => Object.hasOwn(object, key);

export function apply(previous, action) {
  if (action.type === "reset") return { state: seed(), message: "Fictional demo reset." };
  const state = structuredClone(previous);
  let message;
  if (action.type === "scan") {
    if (!owns(materials, action.material) || !bins.includes(action.bin)) fail("Choose a demo item and branch.");
    const material = materials[action.material];
    const pending = action.material === "mixed";
    state.deposits.unshift({ id: state.nextId++, material: action.material, bin: action.bin, status: pending ? "pending" : "accepted" });
    message = pending ? "Mixed material held for review. No points credited."
      : material.name + " deposit accepted. +" + material.points + " points.";
  } else if (action.type === "review") {
    const deposit = state.deposits.find((d) => d.id === action.id);
    if (!deposit || deposit.status !== "pending") fail("That deposit is no longer awaiting review.");
    if (action.material === null) {
      deposit.status = "rejected";
      message = "Deposit #" + deposit.id + " rejected. No points credited.";
    } else {
      if (!owns(materials, action.material) || action.material === "mixed") fail("Choose a material before approving.");
      deposit.status = "accepted";
      deposit.material = action.material;
      message = "Deposit #" + deposit.id + " approved as " + materials[action.material].name + ". +" + materials[action.material].points + " points.";
    }
  } else if (action.type === "claim") {
    if (!owns(rewards, action.reward)) fail("Choose a listed reward.");
    const reward = rewards[action.reward];
    if (stock(state, action.reward) <= 0) fail("That reward is out of stock.");
    if (balance(state) < reward.cost) fail("Not enough points for that reward.");
    state.claims.unshift({ id: state.nextId++, reward: action.reward, status: "reserved" });
    message = reward.name + " reserved. −" + reward.cost + " points.";
  } else if (action.type === "pickup") {
    const claim = state.claims.find((c) => c.id === action.id);
    if (!claim || claim.status !== "reserved") fail("That claim is no longer waiting for pickup.");
    claim.status = "collected";
    message = rewards[claim.reward].name + " claim #" + claim.id + " marked collected.";
  } else if (action.type === "check") {
    message = "Balance checked at the demo barangay desk.";
  } else {
    fail("Unknown demo action.");
  }
  const full = message + " Balance: " + balance(state) + " points.";
  state.messages.unshift(full);
  state.messages.length = Math.min(state.messages.length, 20);
  return { state, message: full };
}
