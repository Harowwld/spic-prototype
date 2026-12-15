const assert = require("node:assert/strict"),
  { chromium } = require("playwright"),
  z = require("@zxing/library");
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    const ctx = await browser.newContext(),
      url = process.env.BASE_URL || "http://127.0.0.1:8341/",
      errors = [];
    await ctx.route("**/*", (r) =>
      r.request().url().startsWith(url)
        ? r.continue()
        : r.request().url().startsWith("https://tile.openstreetmap.org/")
          ? r.abort()
          : (errors.push(r.request().url()), r.abort()),
    );
    ctx.on("page", (p) =>
      p.on(
        "pageerror",
        (e) => console.log(e.message) || errors.push(e.message),
      ),
    );
    ctx.setDefaultTimeout(10000);
    const p = await ctx.newPage(),
      click = (id) => p.click("#" + id),
      nav = async (v) => {
        if (v === "staff" || v === "pos") {
          // Switch demo roles in-place to preserve pending voucher previews.
          await p.evaluate(
            (role) => sessionStorage.setItem("sort-score-demo-role", role),
            v,
          );
          await p.evaluate((route) => (location.hash = route), v);
        } else await p.click('nav a[href="#' + v + '"]');
        await p.waitForSelector(
          "#" +
            {
              staff: "staffDemo",
              pos: "input",
              kiosk: "sensorDemo",
              map: "searchSite",
            }[v],
        );
      };
    const fit = async () =>
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    await p.goto(url + "design-language.html");
    await p.waitForSelector(".theme-toggle");
    await p.evaluate(() =>
      localStorage.setItem(
        "equipment",
        JSON.stringify({ bin: 100, paper: 0, sensor: false, paused: true }),
      ),
    );
    await p.goto(url);
    await fit();
    await p.setViewportSize({
      width: Number(process.env.WIDTH || 360),
      height: 780,
    });
    await p.getByText("Turn recyclables into grocery savings.").waitFor();
    await p.getByRole("heading", { name: "What you can and can’t deposit" }).waitFor();
    assert.equal(await p.locator(".deposit-guide-yes li").count(), 4);
    assert.equal(await p.locator(".deposit-guide-no li").count(), 4);
    await click("lang");
    await p.getByRole("heading", { name: "Ano ang puwede at hindi puwedeng ihulog?" }).waitFor();
    await click("lang");
    await fit();
    await click("motion");
    await p.waitForSelector(".motion-paused");
    await p.click('.links a[href="#map"]');
    await fit();
    await p.click('.district .pin[data-place="1"]');
    assert.match(await p.innerText(".place"), /Available.*Closes at 6 PM/s);
    assert.equal(await p.locator(".place a").count(), 1);
    await p.fill("#searchSite", "store-1a");
    assert.equal(await p.locator(".district .pin").count(), 1);
    await p.fill("#searchSite", "");
    await p.evaluate(() =>
      Object.defineProperty(navigator, "geolocation", {
        value: { getCurrentPosition: (_, fail) => fail({ code: 1 }) },
        configurable: true,
      }),
    );
    await click("locate");
    await p.getByText(/Map area: PUP San Juan Campus/).waitFor();
    await p.evaluate(() =>
      Object.defineProperty(navigator, "geolocation", {
        value: {
          getCurrentPosition: (ok) =>
            ok({ coords: { latitude: 14.59471, longitude: 121.04037 } }),
        },
      }),
    );
    await click("locate");
    assert.equal(
      await p.textContent(".place h2"),
      "PUP San Juan · Student Area",
    );
    await p.click('.locations button[data-place="0"]');
    await p.click(".place summary");
    await p.click(".place a");
    await p.waitForSelector("#scan");
    await p.click("#sensorDemo summary");
    await click("lang");
    await p.locator(".tiles").getByText("Plastik", { exact: true }).waitFor();
    await fit();
    await p.click(".theme-toggle");
    await click("lang");
    assert.equal(
      await p.evaluate(() => measure([0, 20, 510, 512, 513], 10).grams),
      502,
    );
    for (const k of ["zero", "unstable", "ambiguous", "unsupported"]) {
      await p.selectOption("#sample", k);
      await click("scan");
      await p.waitForSelector("#scan");
      assert(await p.textContent("[role=status]"));
    }
    assert.equal(
      await p.evaluate(() =>
        transaction(
          "readonly",
          (s, d) =>
            (s("failures").count().onsuccess = (e) => d(e.target.result)),
        ),
      ),
      4,
    );
    assert.equal(await p.evaluate(async () => (await listIssued()).length), 0);
    console.log("invalid deposits and failure log passed");
    const codes = [];
    await p.evaluate(() => {
      window.print = () => window.prints++;
      window.prints = 0;
    });
    for (const [k, g, v] of [
      ["plastic", 500, 600],
      ["metal", 250, 625],
      ["paper", 1000, 600],
      ["glass", 750, 300],
    ]) {
      await p.selectOption("#sample", k);
      await click("scan");
      await click("issue");
      await p.waitForSelector("#barcode");
      await fit();
      const row = await p.evaluate(async () => (await listIssued())[0]);
      assert.deepEqual([row.items[0].material, row.items[0].grams, row.value], [k, g, v]);
      const raw = await p.textContent(".ticket div");
      codes.push(raw);
      const pixels = await p.evaluate(async () => {
        const img = new Image();
        img.src =
          "data:image/svg+xml," +
          encodeURIComponent(
            new XMLSerializer().serializeToString(
              document.querySelector("#barcode"),
            ),
          );
        await img.decode();
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const c = canvas.getContext("2d");
        c.drawImage(img, 0, 0);
        return Array.from(c.getImageData(0, 50, img.width, 1).data).filter(
          (_, i) => i % 4 === 0,
        );
      });
      const bits = new z.BitArray(pixels.length);
      pixels.forEach((n, i) => {
        if (n < 128) bits.set(i);
      });
      assert.equal(new z.Code128Reader().decodeRow(0, bits).getText(), raw);
      if (!codes.slice(1).length) {
        await p.emulateMedia({ media: "print" });
        assert((await p.locator(".ticket").boundingBox()).width < 303);
        assert(!(await p.isVisible("header")));
        await p.pdf({
          width: "80mm",
          height: "150mm",
          path: "/tmp/spic-receipt.pdf",
        });
        await p.emulateMedia({ media: "screen" });
        for (const f of ["bin", "paperOut", "sensor", "paused"]) {
          await nav("staff");
          await fit();
          if (!(await p.isVisible("#bin"))) await p.click("#staffDemo summary");
          await click(f);
          await nav("map");
          await p.waitForSelector(".district .pin.down");
          assert.match(
            await p.textContent(".place"),
            /Full bin|Printer empty|Sensor failure|Paused/,
          );
          await fit();
          await nav("kiosk");
          await p.waitForSelector("#refresh");
          await nav("staff");
          await click(f);
          await nav("map");
          assert.match(await p.textContent(".place"), /Available/);
          await nav("kiosk");
          assert.equal(await p.textContent(".ticket div"), raw);
        }
        await nav("staff");
        for (const id of ["bin", "paperOut", "sensor", "paused"])
          await click(id);
        await nav("kiosk");
        await click("restore");
        assert.equal(await p.textContent(".ticket div"), raw);
        await click("print");
        await click("print");
        assert.equal(await p.evaluate(() => window.prints), 0);
      }
      await click("finish");
    }
    assert.equal(await p.evaluate(async () => (await listIssued()).length), 4);
    console.log("materials, barcode, faults and print passed");
    await nav("pos");
    await fit();
    await p.waitForSelector("#fixture option", { state: "attached" });
    const enter = async (tab, raw) => {
      await tab.fill("#input", raw);
      await tab.press("#input", "Enter");
      await tab.waitForSelector("#add:enabled");
    };
    const status = async (pattern) =>
      assert.match(await p.textContent("[role=status]"), pattern);
    await p.click("#cashDemo summary");
    await click("other");
    await click("demo");
    await p.waitForSelector("#add:enabled");
    await status(/Wrong/);
    await click("other");
    await enter(p, "0".repeat(32));
    await status(/Unknown/);
    await enter(p, codes[0].slice(0, 24) + "00000001");
    await status(/altered/);
    await enter(p, codes[0]);
    await enter(p, codes[0]);
    await status(/Already in/);
    await click("cancel");
    const q = await ctx.newPage();
    await q.goto(url + "login.html");
    await q.click('[data-role="pos"]');
    await q.waitForSelector("#fixture option", { state: "attached" });
    for (const tab of [p, q]) {
      await tab.fill("#amount", "10");
      for (const raw of codes.slice(0, 2)) await enter(tab, raw);
      assert(await tab.isDisabled("#pay"));
      await tab.fill("#amount", "20");
      assert.match(await tab.textContent("#sum"), /12.25.*7.75/);
    }
    await Promise.all(
      [p, q].map(async (tab) => {
        await tab.click("#pay");
        await tab.waitForSelector("#add:enabled");
      }),
    );
    const results = await Promise.all(
      [p, q].map((tab) => tab.textContent("[role=status]")),
    );
    assert.match(results.join(), /destroy/);
    assert.match(results.join(), /Already redeemed/);
    await p.reload();
    await p.waitForSelector("#fixture option", { state: "attached" });
    await enter(p, codes[0]);
    await status(/Already redeemed/);
    assert.equal(
      await p.evaluate(() =>
        transaction(
          "readonly",
          (s, d) => (s("sales").count().onsuccess = (e) => d(e.target.result)),
        ),
      ),
      1,
    );
    await click("lang");
    await fit();
    await enter(p, codes[0]);
    await status(/Nagamit/);
    await nav("staff");
    if (!(await p.isVisible("#paused"))) await p.click("#staffDemo summary");
    await click("paused");
    await p.getByText(/Hindi magagamit/).waitFor();
    await fit();
    await click("paused");
    await nav("kiosk");
    await click("scan");
    await click("issue");
    await p.waitForSelector("#barcode");
    await fit();
    await click("finish");
    await p.evaluate(() => {
      IDBObjectStore.prototype.put = function () {
        throw Error("simulated failure");
      };
    });
    assert.equal(
      await p.evaluate(
        (raw) => validate([raw], branch, 2000).catch((e) => e),
        codes[2],
      ),
      "storage",
    );
    assert.equal(
      await p.evaluate(() =>
        transaction(
          "readonly",
          (s, d) => (s("sales").count().onsuccess = (e) => d(e.target.result)),
        ),
      ),
      1,
    );
    await p.evaluate((raw) => validate([raw], branch), codes[2]);
    assert.deepEqual(errors, []);
    console.log("POS and persistence passed");
  } finally {
    await browser.close();
  }
})();
