const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium, webkit } = require("playwright");
const output = process.env.QA_OUTPUT;
if (output) fs.mkdirSync(output, { recursive: true });
const base = process.env.BASE_URL || "http://127.0.0.1:18743/";
async function check(engine, width, reduced, material, seed, manual = false) {
  const browser = await (engine === "chromium" ? chromium : webkit).launch(
    engine === "chromium"
      ? { executablePath: process.env.CHROME, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }
      : {},
  );
  try {
    const p = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: reduced ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(22500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const failures = [];
    p.on("response", (r) => {
      if (r.status() >= 400 && /kiosk-preview/.test(r.url()))
        failures.push(r.url());
    });
    await p.addInitScript(() => {
      window.printRequests = 0;
      window.print = () => {
        window.printRequests++;
      };
    });
    await p.goto(base + "#kiosk");
    await p.evaluate((n) => {
      devices.readRandomWeight = (material) => devices.read(material);
      const choose = devices.randomRecyclable;
      devices.randomRecyclable = () => {
        const random = Math.random;
        Math.random = () => n;
        try {
          return choose();
        } finally {
          Math.random = random;
        }
      };
    }, seed);
    assert.equal(await p.locator("#sample").inputValue(), "random");
    if (manual) {
      await p.locator("#sensorDemo summary").click();
      await p.locator("#sample").selectOption(material);
    }
    const click = (selector) => p.locator(selector).click();
    const active = (selector) =>
      p.locator(selector).waitFor({ state: "visible" });
    const frame = p.locator("#physical-frame");
    const canvas = frame.locator("canvas");
    const ticket = p.locator(".station .ticket");
    await active("#physical-frame[data-shot=ready]");
    const startingFrame = await canvas.evaluate((element) => element.toDataURL());
    await click("#scan");
    await active("#physical-frame canvas");
    const firstCanvas = await canvas.elementHandle();
    const remains = () =>
      firstCanvas.evaluate(
        (v) => v === document.querySelector("#physical-frame canvas"),
      );
    if (!reduced) {
      await active("#physical-frame[data-shot=motion]");
      await active("#physical-frame[data-shot=scan]");
      assert(await remains(), "The drop and scan should use the same canvas");
    }
    await active("#issue");
    assert.equal(await p.locator("#barcode").count(), 0);
    if (!reduced) {
      // Hold beyond the old automatic zoom to prove the camera stays on the scanner.
      await p.waitForTimeout(2500);
      assert.equal(await frame.getAttribute("data-shot"), "scan");
    }
    const mixed = engine === "chromium" && width === 320;
    if (mixed) {
      if ((await p.locator("#sensorDemo").getAttribute("open")) === null)
        await click("#sensorDemo summary");
      await p.locator("#sample").selectOption("metal");
      await click("#another");
      await active("#physical-frame[data-shot=returning]");
      const readyCanvas = p.locator('#physical-frame[data-shot="ready"] canvas');
      assert(
        (await readyCanvas.evaluate((element) => element.toDataURL())) === startingFrame,
        "The return should land on the exact frame shown before the first scan",
      );
      await active("#physical-frame[data-shot=motion][data-item=metal]");
      await active("#physical-frame[data-shot=scan][data-item=metal]");
      await active("#issue");
      assert.equal(await frame.getAttribute("data-shot"), "scan");
      assert.equal(await frame.getAttribute("data-feed"), "0.000");
      assert(await remains(), "Both scans should share the same canvas");
    }
    await click("#issue");
    if (!reduced) await active("#physical-frame[data-shot=zoom]");
    await active("#barcode");
    await p.waitForFunction(() => {
      const { top, bottom } = document.querySelector("#physical-frame").getBoundingClientRect();
      return top >= 0 && bottom <= innerHeight;
    });
    const expectations = {
      plastic: ["Plastic", 500, "6.00"],
      metal: ["Metal", 250, "6.25"],
      paper: ["Paper", 1000, "6.00"],
      glass: ["Glass", 750, "3.00"],
    };
    const [label, grams, amount] = expectations[material];
    const ticketText = await ticket.textContent();
    assert(ticketText.includes(`${label} · ${grams} g`));
    assert(ticketText.includes(`₱${amount}`));
    if (mixed) {
      assert(ticketText.includes("Metal · 250 g"));
      assert(ticketText.includes("₱12.25"));
    }
    assert.equal(await frame.getAttribute("data-item"), mixed ? "metal" : material);
    const code = await ticket.locator("div").textContent();
    await active("#physical-frame[data-shot=print]");
    assert(
      await remains(),
      "The 3D printer and paper must use the same canvas",
    );
    assert.equal(await frame.getAttribute("data-voucher-code"), code);
    if (!reduced) {
      await p.waitForFunction(() => {
        const n = +document.querySelector("#physical-frame").dataset.feed;
        return n > 0.25 && n < 0.8;
      });
      if (output)
        await frame.screenshot({
          path: output + "/" + engine + "-" + width + "-feeding.png",
        });
    }
    await p.waitForFunction(
      () => document.querySelector("#physical-frame").dataset.feed === "1.000",
    );
    if (output) {
      await p.waitForTimeout(1200);
      await frame.screenshot({
        path: output + "/" + engine + "-" + width + "-voucher.png",
      });
    }
    await click("#print"); // optional replay only
    await active("#physical-frame[data-shot=print]");
    assert.equal(await frame.getAttribute("data-voucher-code"), code);
    assert(await remains(), "Replay should not recreate the viewport");
    assert.equal(await p.evaluate(() => window.printRequests), 0);
    await click("#finish");
    await active("#physical-frame[data-shot=ready]");
    assert.equal(await frame.getAttribute("data-voucher-code"), null);
    if ((await p.locator("#sensorDemo").getAttribute("open")) === null)
      await p.locator("#sensorDemo summary").click();
    await p.locator("#sample").selectOption("unsupported");
    await click("#scan");
    await p
      .locator("[role=status]")
      .filter({ hasText: "Unsupported" })
      .waitFor();
    assert.equal(await p.locator("#barcode").count(), 0);
    assert.equal(await frame.getAttribute("data-voucher-code"), null);
    assert(
      (await p.evaluate(() => document.documentElement.scrollWidth)) <= width,
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(failures, []);
    console.log(
      engine,
      width,
      reduced ? "reduced" : "motion",
      material,
      "PASS same canvas, explicit voucher printing, optional replay, no native dialog, rejection",
    );
  } finally {
    await browser.close();
  }
}
(async () => {
  for (const [engine, w, reduced, material, seed, manual] of [
    ["chromium", 1366, false, "plastic", 0.01],
    ["chromium", 320, false, "paper", 0.52],
    ["webkit", 390, false, "metal", 0.34],
    ["webkit", 390, false, "glass", 0.91],
    ["webkit", 390, true, "paper", 0.01, true],
  ]) {
    if (!process.env.ENGINE || process.env.ENGINE === engine)
      await check(engine, w, reduced, material, seed, manual);
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
