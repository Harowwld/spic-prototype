const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    const url = process.env.BASE_URL || "http://127.0.0.1:18743/";
    for (const width of [320, 390, 1366]) {
      const mixed = width === 390;
      const p = await browser.newPage({ viewport: { width, height: 800 } });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(12000);
      const click = (id) => p.click("#" + id);
      const status = async (re) =>
        p.locator("[role=status]").filter({ hasText: re }).waitFor();
      await p.goto(url);
      await p.click('.links a[href="#map"]');
      await p.fill("#searchSite", "Kiosk-1A");
      await p.click('.online .site-marker button[data-place="0"]');
      assert.match(await p.innerText(".place"), /Kiosk-1A · Available/);
      await p.click(".place a");
      assert.equal(await p.locator("#issue").count(), 0);
      await p.click("#sensorDemo summary");
      await p.selectOption("#sample", "plastic");
      await click("scan");
      await p.waitForSelector("#another");
      assert.match(await p.innerText(".deposit-summary"), /₱6.00/);
      assert.equal(await p.locator("#barcode").count(), 0);
      assert.equal(await p.evaluate(async () => (await listIssued()).length), 0);
      if (width < 400) {
        await click("another");
        await p.selectOption("#sample", "unsupported");
        await click("scan");
        await status(/Unsupported/);
        assert.match(await p.innerText(".deposit-summary"), /₱6.00/);
      }
      if (mixed) {
        await p.selectOption("#sample", "metal");
        await click("scan");
        await p.waitForSelector("#another");
        assert.match(await p.innerText(".deposit-summary"), /₱12.25/);
      }
      await click("issue");
      await p.waitForSelector("#barcode");
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const raw = await p.innerText(".ticket div");
      assert.match(raw, mixed ? /^\d{24}00001225$/ : /^\d{24}00000600$/);
      assert.equal(await p.locator(".ticket .voucher-items li").count(), mixed ? 2 : 1);
      if (mixed) {
        const items = await p.locator(".ticket .voucher-items li").allTextContents();
        assert.match(items[0], /Plastic · 500 g.*₱6.00/);
        assert.match(items[1], /Metal · 250 g.*₱6.25/);
      }
      assert((await p.locator("#barcode rect").count()) > 10);
      await click("print");
      await status(/Voucher print simulated/);
      assert.equal(await p.innerText(".ticket div"), raw);
      assert.equal(await p.evaluate(async () => (await listIssued()).length), 1);
      await click("finish");
      await p.goto(new URL("login.html", url).href);
      await p.click('[data-role="pos"]');
      await p.waitForSelector("#fixture option", { state: "attached" });
      await p.fill("#amount", "20");
      await p.click("#cashDemo summary");
      assert.equal(await p.inputValue("#fixture"), raw);
      await click("demo");
      await status(/Valid/);
      assert.match(await p.innerText("#sum"), mixed ? /12.25.*7.75/ : /6.00.*14.00/);
      await click("pay");
      await status(/destroy/);
      await p.waitForFunction(() => {
        const rect = document.querySelector('[role="status"]').getBoundingClientRect();
        return rect.top >= 0 && rect.bottom <= innerHeight;
      });
      const marked = (await p.textContent("#fixture")).includes(
        "Already redeemed",
      );
      console.log(url, width, "map → voucher → paid", {
        marked,
      });
      await p.reload();
      await p.waitForSelector("#fixture option", { state: "attached" });
      await p.fill("#input", raw);
      await p.press("#input", "Enter");
      await status(/Already redeemed/);
      console.log("rejected reuse after reload");
      assert.deepEqual(errors, []);
      assert(marked);
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
