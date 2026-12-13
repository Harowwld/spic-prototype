import { STORAGE_KEY, apply, balance, materials, rewards, seed, stats, stock } from "./demo-state.mjs";

const byId = (id) => document.getElementById(id);
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const description = (title, detail) => {
  const div = element("div");
  div.append(element("h3", title), element("p", detail));
  return div;
};
const actionButton = (text, handler, disabled = false) => {
  const button = element("button", text);
  button.type = "button";
  button.disabled = disabled;
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      await handler();
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  });
  return button;
};
const renderList = (id, rows, empty) => byId(id).replaceChildren(...(rows.length ? rows : [element("li", empty)]));

export function mount() {
  let state = seed();
  let persistent = true;
  const read = () => {
    if (!persistent) return state;
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : seed();
  };
  const warning = "Browser storage is unavailable. Changes will last only until you close or reload this page.";
  try {
    state = read();
    if (state.version !== 1 || !Array.isArray(state.deposits) || !Array.isArray(state.claims)
      || !Array.isArray(state.messages) || !Number.isSafeInteger(state.nextId)) throw new Error("Invalid local data");
  } catch {
    state = seed();
    persistent = false;
    byId("demo-status").textContent = warning;
  }

  function commit(action) {
    const modify = () => {
      const { state: next, message } = apply(read(), action);
      if (persistent) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          persistent = false;
          byId("demo-status").textContent = warning;
        }
      }
      state = next;
      render();
      return message;
    };
    return navigator.locks && persistent
      ? navigator.locks.request(STORAGE_KEY, modify)
      : Promise.resolve().then(modify);
  }

  async function perform(action, statusId) {
    const status = byId(statusId);
    try {
      status.textContent = await commit(action);
      if (!persistent && statusId === "demo-status") status.textContent += " " + warning;
    } catch (error) {
      status.textContent = error.message;
    }
    status.focus({ preventScroll: true });
  }

  function render() {
    const points = balance(state);
    byId("hero-balance").textContent = points;
    byId("resident-balance").textContent = points;
    for (const [key, count] of Object.entries(stats(state))) byId("stat-" + key).textContent = count;

    renderList("deposit-list", state.deposits.map((deposit) => {
      const material = materials[deposit.material];
      const accepted = deposit.status === "accepted";
      const labels = { accepted: "Accepted", pending: "Held for review", rejected: "Rejected" };
      const scored = accepted ? "+" + material.points + " points" : "No points credited";
      const row = element("li");
      row.append(description(material.name, deposit.bin + " · " + scored),
        element("span", labels[deposit.status], accepted ? "badge" : "badge held"));
      return row;
    }), "No deposits.");

    renderList("review-list", state.deposits.filter((deposit) => deposit.status === "pending").map((deposit) => {
      const row = element("li", undefined, "workflow-row");
      const controls = element("div", undefined, "demo-controls");
      const select = element("select");
      select.setAttribute("aria-label", "Material for deposit #" + deposit.id);
      const placeholder = element("option", "Choose a material");
      placeholder.value = "";
      select.append(placeholder);
      for (const [key, material] of Object.entries(materials)) {
        if (key === "mixed") continue;
        const option = element("option", material.name);
        option.value = key;
        select.append(option);
      }
      const review = (material) => perform({ type: "review", id: deposit.id, material }, "review-status");
      const approve = actionButton("Approve", () => review(select.value), true);
      select.addEventListener("change", () => { approve.disabled = !select.value; });
      controls.append(select, approve, actionButton("Reject", () => review(null)));
      row.append(description("Deposit #" + deposit.id + " · Mixed material", deposit.bin), controls);
      return row;
    }), "No deposits waiting for review.");

    renderList("reward-list", Object.entries(rewards).map(([key, reward]) => {
      const available = stock(state, key);
      const needed = Math.max(0, reward.cost - points);
      const row = element("li", undefined, "workflow-row");
      const controls = element("div", undefined, "demo-controls");
      const label = !available ? "Out of stock" : needed ? needed + " more points needed" : "Within balance";
      controls.append(element("span", label, available && !needed ? "badge" : "badge held"),
        actionButton("Reserve " + reward.name.toLowerCase(),
          () => perform({ type: "claim", reward: key }, "reward-status"), !available || Boolean(needed)));
      row.append(description(reward.name, reward.cost + " points · " + available + " available"), controls);
      return row;
    }), "No rewards.");

    renderList("claim-list", state.claims.map((claim) => {
      const row = element("li", undefined, "workflow-row");
      const collected = claim.status === "collected";
      const controls = element("div", undefined, "demo-controls");
      controls.append(element("span", collected ? "Collected" : "Ready for pickup", "badge"));
      if (!collected) controls.append(actionButton("Mark collected",
        () => perform({ type: "pickup", id: claim.id }, "reward-status")));
      row.append(description(rewards[claim.reward].name, "Claim #" + claim.id), controls);
      return row;
    }), "No claims yet.");

    renderList("message-list", state.messages.map((message) => element("li", message, "workflow-row")), "No messages yet.");
  }

  for (const id of ["reward-status", "review-status", "demo-status"]) byId(id).tabIndex = -1;
  for (const [id, handler] of [
    ["check-balance", () => perform({ type: "check" }, "demo-status")],
    ["reset-demo", () => {
      if (confirm("Reset the fictional deposits, rewards and inbox in this browser?")) {
        perform({ type: "reset" }, "demo-status");
      }
    }],
  ]) {
    byId(id).disabled = false;
    byId(id).addEventListener("click", handler);
  }
  addEventListener("storage", (event) => {
    if (persistent && (event.key === STORAGE_KEY || event.key === null)) {
      state = read();
      render();
    }
  });
  render();

  return {
    async recordDeposit(material, bin) {
      const message = await commit({ type: "scan", material, bin });
      return { title: material === "mixed" ? "Held for staff review" : materials[material].points + " points earned", message };
    },
  };
}
