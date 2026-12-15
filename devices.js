const rules = {
  plastic: [10, 29, 1200],
  metal: [60, 100, 2500],
  paper: [30, 49, 600],
  glass: [50, 69, 400],
};
const samples = {
  plastic: [0, 20, 509, 510, 511],
  metal: [85, 0, 259, 260, 261],
  paper: [0, 40, 1009, 1010, 1011],
  glass: [0, 60, 759, 760, 761],
  unstable: [0, 20, 100, 300, 150],
  zero: [0, 20, 10, 10, 10],
  unsupported: [0, 90, 510, 510, 510],
  ambiguous: [85, 20, 510, 510, 510],
};
const equipmentKey = "sort-score:Kiosk-1A:equipment";
const randomFixtures = Object.keys(rules).filter((key) => Object.hasOwn(samples, key));
const readyEquipment = { bin: 35, paper: 60, sensor: true, paused: false };
const devices = {
  empty: () => 10,
  read: (key) => samples[key],
  randomRecyclable: () => randomFixtures[Math.floor(Math.random() * randomFixtures.length)],
  readRandomWeight(key, tare) {
    const [inductive, capacitive] = samples[key];
    const weight = tare + Math.floor(Math.random() * 5001);
    return [inductive, capacitive, weight - 1, weight, weight + 1];
  },
  print: () => window.print(),
  status() {
    const raw = localStorage.getItem(equipmentKey);
    return raw ? JSON.parse(raw) : { ...readyEquipment };
  },
  restore: () => localStorage.removeItem(equipmentKey),
  set: (s) => localStorage.setItem(equipmentKey, JSON.stringify(s)),
};
function measure([inductive, capacitive, ...windowG], tare) {
  const matches = Object.keys(rules).filter((k) => {
    const [low, high] = rules[k],
      signal = k === "metal" ? inductive : capacitive;
    return signal >= low && signal <= high;
  });
  if (matches.length !== 1)
    return { error: matches.length ? "ambiguous" : "unsupported" };
  if (Math.max(...windowG) - Math.min(...windowG) > 4)
    return { error: "unstable" };
  const grams = Math.round(
    windowG.reduce((a, b) => a + b, 0) / windowG.length - tare,
  );
  const material = matches[0],
    rate = rules[material][2],
    value = Math.round((grams * rate) / 1000);
  if (grams <= 0 || value <= 0 || value > 99999999) return { error: "zero" };
  return { grams, material, rate, value };
}
