const root = document.documentElement;

function installThemeRipple() {
  const toggle = document.querySelector(".theme-toggle");
  if (!toggle) return;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const duration = 680;
  let theme = root.dataset.theme === "dark" ? "dark" : "light";
  let reveal = null;
  let frame = 0;
  const waves = [];

  function applyTheme(value) {
    root.dataset.theme = value;
    toggle.title = value === "dark" ? "Use light mode / Maliwanag" : "Use dark mode / Madilim";
    toggle.setAttribute("aria-label", toggle.title);
  }

  toggle.removeAttribute("aria-pressed");
  toggle.hidden = false;
  applyTheme(theme);

  toggle.addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("sort-score-theme", theme);
    } catch {}
    if (!document.startViewTransition || reducedMotion.matches || document.querySelector(".motion-paused")) {
      reveal?.skipTransition();
      applyTheme(theme);
      return;
    }

    waves.push({ theme, start: performance.now() });
    if (reveal) return;

    const incoming = theme;
    const { left, top, width, height } = toggle.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
    root.classList.add("theme-revealing");
    const transition = document.startViewTransition(() => applyTheme(incoming));
    reveal = transition;

    function animate(now) {
      if (now - waves.at(-1).start >= duration) {
        applyTheme(theme);
        transition.skipTransition();
        return;
      }
      // Newer taps cover the center of older waves and can reverse the ripple mid-flight.
      const stops = [];
      let inner = 0;
      for (let k = waves.length - 1; k >= 0; k--) {
        const wave = waves[k];
        const progress = Math.max(0, Math.min(1, (now - wave.start) / duration));
        const outer = radius * (1 - (1 - progress) ** 2);
        stops.push(`${wave.theme === incoming ? "black" : "transparent"} ${inner}px ${outer}px`);
        inner = outer;
        if (progress === 1) {
          waves.splice(0, k);
          break;
        }
      }
      stops.push(`transparent ${inner}px`);
      root.style.setProperty("--theme-mask", `radial-gradient(circle at ${x}px ${y}px, ${stops.join(", ")})`);
      frame = requestAnimationFrame(animate);
    }

    function finish() {
      cancelAnimationFrame(frame);
      applyTheme(theme);
      reveal = null;
      waves.length = 0;
      root.classList.remove("theme-revealing");
      root.style.removeProperty("--theme-mask");
    }

    transition.ready.then(() => {
      frame = requestAnimationFrame(animate);
    }, () => {});
    transition.finished.then(finish, finish);
  });

  function hitsThemeSnapshot(event) {
    if (!reveal || event.target !== root || event.button !== 0) return false;
    const { left, right, top, bottom } = toggle.getBoundingClientRect();
    return event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
  }
  document.addEventListener("mousedown", (event) => {
    if (hitsThemeSnapshot(event)) event.preventDefault();
  });
  document.addEventListener("click", (event) => {
    if (hitsThemeSnapshot(event)) toggle.click();
  });
}
installThemeRipple();

if (document.querySelector("#main.wrap") && document.querySelector("#lang"))
  start();
function start() {
  const $ = (id) => document.getElementById(id),
    main = $("main");
  let fil = false,
    stage = "start",
    sample = "random",
    activeSignal = null,
    tare = devices.empty(),
    voucher,
    items = [],
    message = "",
    rows = [],
    issued = [],
    amount = "",
    other = false,
    busy = false,
    timer;
  const t = (a, b) => (fil ? b : a),
    php = (n) => "₱" + (n / 100).toFixed(2);
  const role = () => sessionStorage.getItem("sort-score-demo-role");
  $("signout").onclick = () => {
    sessionStorage.removeItem("sort-score-demo-role");
    location.replace("login.html");
  };
  const page = () =>
    ["pos", "staff", "map", "kiosk"].includes(location.hash.slice(1))
      ? location.hash.slice(1)
      : "home";
  const button = (id, en, fl, primary = false) =>
    `<button id="${id}" class="${primary ? "cta" : ""}" ${busy ? "disabled" : ""}>${t(en, fl)}</button>`;
  function labels() {
    return {
      random: t("Random recyclable", "Random na recyclable"),
      plastic: t("Plastic", "Plastik"),
      metal: t("Metal", "Metal"),
      paper: t("Paper", "Papel"),
      glass: t("Glass", "Salamin"),
      unstable: t("Unstable · hold still", "Gumagalaw · huwag galawin"),
      zero: t(
        "No net weight · place item",
        "Walang timbang · ilagay ang bagay",
      ),
      unsupported: t("Unsupported · remove item", "Hindi tinatanggap · alisin"),
      ambiguous: t(
        "Mixed signals · separate items",
        "Magkahalong signal · paghiwalayin",
      ),
      storage: t(
        "Storage error · stop and check local records with staff",
        "Error sa imbakan · huminto at ipasuri ang tala",
      ),
      bin: t("Full bin · empty before use", "Puno · alisin ang laman"),
      paperOut: t(
        "Printer empty · refill roll",
        "Walang papel · palitan ang rolyo",
      ),
      sensor: t(
        "Sensor failure · service and recalibrate",
        "Sira ang sensor · ipaayos at itama ang sukat",
      ),
      paused: t(
        "Paused · ask staff to resume",
        "Nakahinto · ipagpatuloy sa kawani",
      ),
      unknown: t("Unknown voucher", "Hindi kilalang voucher"),
      invalid: t("Invalid or altered code", "Mali o binagong code"),
      wrong: t("Wrong branch", "Maling sangay"),
      used: t("Already redeemed", "Nagamit na"),
      duplicate: t("Already in sale", "Kasama na sa bentahan"),
      excess: t(
        "Discount exceeds subtotal. Sale paused pending store policy.",
        "Sobra ang bawas. Nakahinto habang wala pang patakaran.",
      ),
      success: t(
        "Paid · collect and destroy all paper vouchers now.",
        "Bayad na · kunin at sirain ang lahat ng papel na voucher ngayon.",
      ),
      cancel: t("Cancelled · no redemption", "Kinansela · walang ginamit"),
      ok: t("Valid · added", "Wasto · idinagdag"),
      itemAccepted: t("Item accepted", "Tinanggap ang item"),
      voucherLimit: t(
        "Voucher limit reached. Remove this item and print the current voucher.",
        "Naabot ang limitasyon ng voucher. Alisin ang item at i-print ang kasalukuyang voucher.",
      ),
      simulatedPrint: t(
        "Voucher print simulated. No paper was printed.",
        "Simulasyon lamang ang pag-print ng voucher. Walang papel na na-print.",
      ),
      requested: t(
        "Print requested only. Check paper output.",
        "Hiniling ang pag-print. Suriin ang lumabas na papel.",
      ),
      rejected: t("Remove item and try again", "Alisin at subukan muli"),
    };
  }
  function fault(s) {
    return s.bin >= 100
      ? "bin"
      : !s.paper
        ? "paperOut"
        : !s.sensor
          ? "sensor"
          : s.paused
            ? "paused"
            : "";
  }
  const notice = (f) =>
    `<article class="ticket"><h2>Kiosk-1A · ${t("Out of service", "Hindi magagamit")}</h2>${labels()[f]}<p>${t("Do not deposit. Contact barangay staff", "Huwag maghulog. Lumapit sa kawani")} [${t("help number pending", "numero sa susunod")}]</p></article>`;
  const itemCount = (count) => fil ? `${count} item` : `${count} ${count === 1 ? "item" : "items"}`;
  function voucherLabel(v) {
    if (!v.items) return labels()[v.material];
    return v.items.length === 1 ? labels()[v.items[0].material] : itemCount(v.items.length);
  }
  function itemList(readings) {
    return `<ul class="voucher-items">${readings.map((item) =>
      `<li><span>${labels()[item.material]} · ${item.grams} g</span><strong>${php(item.value)}</strong></li>`
    ).join("")}</ul>`;
  }
  const printVoucherButton = () =>
    button("issue", "Finish & print voucher", "Tapusin at i-print ang voucher", true);
  function depositSummary() {
    return `<section class="deposit-summary" aria-labelledby="deposit-total"><h2 id="deposit-total">${t("Running total", "Kasalukuyang kabuuan")} · ${php(voucherTotal(items))}</h2>${itemList(items)}</section>`;
  }
  const restoreButton = () =>
    button(
      "restore",
      "Restore Kiosk-1A demo",
      "Ibalik ang demo ng Kiosk-1A",
      true,
    );
  function kioskView(f) {
    if (f)
      return (
        notice(f) +
        restoreButton() +
        button("refresh", "Check again", "Suriin muli")
      );
    if (stage === "review")
      return `<h1>${t("Review your deposit", "Suriin ang iyong deposito")}</h1>${depositSummary()}
${button("another", "Add another item", "Magdagdag ng item")}${printVoucherButton()}`;
    if (stage === "start" && items.length)
      return `<h1>${t("Scan one item", "Mag-scan ng isang item")}</h1>${depositSummary()}
${button("scan", "Scan & weigh", "I-scan at timbangin")}${printVoucherButton()}`;
    if (stage === "start")
      return `<h1>${t("Recycle for groceries", "Mag-recycle para sa grocery")}</h1><p>${t("Place one clean, empty item. No account or phone needed.", "Maglagay ng isang malinis at walang lamang bagay. Walang kailangang account o telepono.")}</p>
<div class="tiles">${Object.keys(rules)
        .map(
          (k) =>
            `<strong><svg aria-hidden="true"><use href="#icon-${k}"/></svg>${labels()[k]}</strong>`,
        )
        .join("")}</div>
<p class="warn">${t("No sharps, broken glass, hazardous waste or food.", "Bawal ang matutulis, basag na salamin, mapanganib na basura at pagkain.")}</p>
${button("scan", "Scan & weigh", "I-scan at timbangin", true)}
<p>${t("The demo picks a random recyclable and weight from 0 to 5 kg. To choose a specific item or test a fault, open Demo Controls.", "Random ang recyclable at ang timbang nito mula 0 hanggang 5 kg. Buksan ang mga kontrol ng demo kung gusto mong pumili ng item o sumubok ng error.")}</p>
<p>${t("We save material, grams, value, time, voucher and station IDs locally to issue discounts and prevent reuse.", "Lokal na itinatala ang uri, gramo, halaga, oras at mga ID ng voucher at istasyon para sa diskuwento at pag-iwas sa muling paggamit.")}</p>`;
    if (stage === "returning" || stage === "intake")
      return `<h1>${t("Preparing the next item…", "Inihahanda ang susunod na item…")}</h1>`;
    if (stage === "deposit" || stage === "scan" || stage === "weigh")
      return `<h1>${stage === "deposit" ? t("Dropping item…", "Inihuhulog ang item…") : stage === "scan" ? t("Scanning…", "Sinusuri…") : t("Weighing…", "Tinitimbang…")}</h1><progress max="3" value="${stage === "deposit" ? 0 : stage === "scan" ? 1 : 2}"></progress>`;
    return `<article class="ticket"><b>DEMO ONLY · Kiosk-1A</b><h2>${itemCount(voucher.items.length)}</h2>${itemList(voucher.items)}<h1>${php(voucher.value)} ${t("off", "bawas")}</h1><svg id="barcode"></svg><div>${code(voucher)}</div>ID ${voucher.id}<br>${new Date(voucher.time).toISOString()}<p>${t("Present and surrender at Store-1A only", "Ibigay sa kahera ng Store-1A lamang")}</p></article><p>${t("Preview an 80 mm receipt here. Retrying uses the same voucher ID.", "Tingnan dito ang 80 mm na resibo. Pareho ang voucher ID kapag inulit.")}</p>${button("print", "Replay print", "Ulitin ang pag-print", true) + button("finish", "Finish", "Tapusin")}`;
  }
  function controls() {
    const signal = activeSignal ?? devices.read(sample);
    const readingDisplay = signal
      ? `<p>Inductive ${signal[0]} · Capacitive ${signal[1]}<br>${signal.slice(2).join(" / ")} g · Tare ${tare} g</p>`
      : `<p>${t("Readings appear when the demo picks an item.", "Lalabas ang sukat kapag nakapili na ng item ang demo.")}</p>`;
    return `<h2>${t("Demo sensors", "Mga sensor ng demo")}</h2><label>${t("Test deposit", "Subukang ihulog")}<select id="sample" ${["start", "review"].includes(stage) && !busy ? "" : "disabled"}>${["random", ...Object.keys(samples)]
      .map(
        (k) =>
          `<option value="${k}" ${sample === k ? "selected" : ""}>${labels()[k]}</option>`,
      )
      .join("")}</select></label>
${readingDisplay}${stage === "start" ? button("tare", "Zero empty scale", "I-zero ang timbangan") : ""}
<h3>${t("Trial thresholds & rates", "Pansamantalang saklaw at halaga")}</h3>${Object.entries(
      rules,
    )
      .map(
        ([k, [l, h, r]]) =>
          `<div>${labels()[k]} · ${k === "metal" ? "I" : "C"} ${l}–${h} · ${php(r)}/kg</div>`,
      )
      .join("")}`;
  }
  function staff(s, f) {
    return [
      `<h1>Barangay</h1><p>${t("Bin", "Laman")} ${s.bin}% · ${t("Paper", "Papel")} ${s.paper}% · Sensor ${s.sensor ? "OK" : "×"} · ${f ? labels()[f] : t("Running", "Tumatakbo")}</p>${panel(
        "staffDemo",
        [
          [
            "bin",
            t("Bin", "Basurahan") + " " + s.bin + "%",
            s.bin === 100
              ? t("Empty bin", "Alisin ang laman")
              : t("Fill bin", "Punuin"),
          ],
          [
            "paperOut",
            t("Paper", "Papel") + " " + s.paper + "%",
            s.paper ? t("Run out", "Ubusin") : t("Refill", "Lagyan"),
          ],
          [
            "sensor",
            "Sensor · " + (s.sensor ? "OK" : t("Fault", "Sira")),
            s.sensor
              ? t("Simulate failure", "Gayahin ang sira")
              : t("Restore", "Ibalik"),
          ],
          [
            "paused",
            s.paused ? t("Paused", "Nakahinto") : t("Running", "Tumatakbo"),
            s.paused ? t("Resume", "Ipagpatuloy") : t("Pause", "Ihinto"),
          ],
        ]
          .map(([id, name, a]) => name + button(id, a, a))
          .join(""),
      )}`,
      `<h2>${t("Maintenance", "Pag-aalaga")}</h2><p>${t("Pause first. Empty bins, load paper, check sensors and verify zero before resuming. Post notices and announce outages.", "Ihinto muna. Alisan ng laman, lagyan ng papel, suriin ang sensor at tiyaking zero bago ituloy. Magpaskil at ipahayag ang paghinto.")}</p>${f ? notice(f) + restoreButton() + button("print", "Print notice", "I-print ang abiso") : ""}`,
    ];
  }
  function cents() {
    return /^\d+(\.\d{1,2})?$/.test(amount) && Number(amount) < 1e12
      ? Math.round(Number(amount) * 100)
      : null;
  }
  const total = () => rows.reduce((a, v) => a + v.value, 0);
  function totals() {
    const n = cents(),
      over = n !== null && total() > n;
    $("sum").textContent =
      t("Discount", "Bawas") +
      " " +
      php(total()) +
      " · " +
      (over
        ? labels().excess
        : n === null
          ? t("Enter subtotal", "Ilagay ang halaga")
          : t("Due ", "Babayaran ") + php(n - total()));
    $("pay").disabled = busy || !rows.length || n === null || over;
  }
  const panels = {};
  function panel(id, content) {
    return `<details id="${id}" class="demo" ${panels[id] ? "open" : ""}><summary>${t("Demo Controls", "Mga kontrol ng demo")}</summary><div>${content}</div></details>`;
  }
  function voucherOptions() {
    return issued
      .map(
        (v) =>
          `<option value="${code(v)}">${voucherLabel(v)} · ${php(v.value)} · …${v.id.slice(-6)} ${v.sale ? labels().used : ""}</option>`,
      )
      .join("");
  }
  // Refresh only the picker so a pending lookup cannot erase typed scanner digits.
  async function refreshPicker() {
    const picker = $("fixture");
    if (!picker) return;
    try {
      const records = await listIssued();
      if (page() !== "pos") return;
      const current = $("fixture");
      if (!current) return;
      const previous = current.value;
      issued = records;
      current.innerHTML = voucherOptions();
      if (records.some((v) => code(v) === previous)) current.value = previous;
    } catch {
      if (page() === "pos") {
        message = "storage";
        draw();
      }
    }
  }
  window.addEventListener("focus", refreshPicker);
  function pos() {
    return [
      `<h1>${other ? "Store-X" : "Store-1A"}</h1>
<label>${t("Sale subtotal (PHP)", "Kabuuan (PHP)")}<input id="amount" inputmode="decimal"  ${busy ? "disabled" : ""}></label>
<label>${t("Inspect paper. Scan or type code + Enter", "Suriin ang papel. I-scan o ilagay ang code + Enter")}<input id="input" inputmode="numeric" ${busy ? "disabled" : ""}></label>
${button("add", "Add voucher", "Idagdag", true)}
${panel("cashDemo", `${button("other", other ? "Return to Store-1A" : "Test wrong branch", other ? "Bumalik sa Store-1A" : "Subukan ang ibang sangay")}<label>${t("Demo registry · newest first", "Tala ng demo · pinakabago muna")}<select id="fixture">${voucherOptions()}</select></label>${button("demo", "Demo scan", "I-scan sa demo")}`)}`,
      `<h2>${t("Sale", "Bentahan")}</h2>${rows.map((v) => `<p>${voucherLabel(v)} · −${php(v.value)}<br>${v.id}</p>`).join("")}<h3 id="sum"></h3>${button("pay", "Complete sale", "Bayaran", true) + button("cancel", "Cancel sale", "Kanselahin")}<p>${t("Demo only. Records shared by tabs in this browser profile and origin only.", "Demo lamang. Magkasama ang tala ng mga tab sa parehong browser profile at origin lamang.")}</p>`,
    ];
  }
  document.querySelector(".skip").onclick = (e) => {
    e.preventDefault();
    main.focus();
    main.scrollIntoView();
  };
  let paused = false;
  function draw() {
    disposeMap();
    main
      .querySelectorAll("details.demo")
      .forEach((d) => (panels[d.id] = d.open));
    const view = page();
    root.lang = fil ? "fil" : "en";
    $("lang").textContent = fil ? "English" : "Filipino";
    $("signout").hidden = !["staff", "pos"].includes(role());
    $("signout").textContent = t("Sign out", "Mag-sign out");
    const navLabels = {
      home: t("Home", "Simula"),
      map: t("Find a Kiosk", "Maghanap ng Kiosk"),
      kiosk: t("Kiosk Simulator", "Simulasyon ng Kiosk"),
      pos: t("Cashier POS", "POS ng Kahera"),
      staff: t("Barangay Dashboard", "Kalagayan sa Barangay"),
    };
    const routes = ["home", "map", "kiosk"];
    if (["staff", "pos"].includes(role())) routes.push(role());
    const nav = document.querySelector(".site-header nav");
    const focused = nav.contains(document.activeElement)
      ? document.activeElement.hash
      : null;
    nav.innerHTML = routes
      .map(
        (route) =>
          `<a href="#${route}" ${route === view ? 'aria-current="page"' : ""}>${navLabels[route]}</a>`,
      )
      .join("");
    if (focused) nav.querySelector(`[href="${focused}"]`)?.focus();
    main.classList.toggle("wrap", view !== "home" && view !== "map");
    if (view === "home") {
      main.innerHTML = home(t, labels(), paused);
      $("motion").onclick = () => {
        paused = !paused;
        main.firstElementChild.classList.toggle("motion-paused", paused);
        $("motion").textContent = paused
          ? t("Resume motion", "Ituloy ang galaw")
          : t("Pause motion", "Ihinto ang galaw");
      };
      return;
    }
    let parts;
    let kioskAvailable = false;
    try {
      const s = devices.status(),
        f = fault(s);
      kioskAvailable = !f;
      if (view === "map") {
        main.innerHTML = finder(t, s, f, labels());
        bindFinder(() => {
          if (page() === "map") draw();
        });
        return;
      }
      parts =
        view === "staff"
          ? staff(s, f)
          : view === "pos"
            ? pos()
            : [kioskView(f), panel("sensorDemo", controls())];
    } catch {
      parts = [labels().storage, ""];
    }
    const stationMarkup = `<div class="station ${view}"><section class="controls"><b>${t("Simulation · provisional", "Simulasyon · pansamantala")} · Kiosk-1A → Store-1A</b><div role="status">${labels()[message] || ""}</div>${parts[0]}</section><section class="controls">${view === "kiosk" ? `<h2>Kiosk-1A</h2><figure class="physical-preview" hidden><div id="physical-frame" data-shot="ready" role="img" tabindex="-1" aria-label="${t("Kiosk intake is ready", "Handa nang tumanggap ang kiosk")}"></div><figcaption>${t("Physical preview", "Preview ng kiosk")}</figcaption></figure><p>${t("Take your printed voucher to Store-1A. Stack multiple vouchers in one purchase.", "Dalhin ang voucher sa Store-1A. Maaaring pagsamahin ang mga voucher sa isang pagbili.")}</p>${role() === "pos" ? `<a href="#pos">${t("Open Cashier POS", "Buksan ang POS")} →</a>` : ""}` : ""}${parts[1]}</section></div>`;
    // Keep the running video mounted as deposit, scan, and weigh update the controls.
    const runningFrame = view === "kiosk" ? $("physical-frame") : null;
    if (runningFrame) {
      const template = document.createElement("template");
      template.innerHTML = stationMarkup;
      const [nextMain, nextAside] = template.content.querySelector(".station").children;
      const figure = runningFrame.closest("figure");
      const aside = figure.parentElement;
      main.querySelector(".station.kiosk > section").replaceWith(nextMain);
      for (const child of [...aside.children]) if (child !== figure) child.remove();
      let beforePreview = true;
      for (const child of [...nextAside.children]) {
        if (child.matches("figure")) beforePreview = false;
        else if (beforePreview) aside.insertBefore(child, figure);
        else aside.append(child);
      }
    } else {
      main.innerHTML = stationMarkup;
    }
    if ($("barcode"))
      JsBarcode("#barcode", code(voucher), {
        format: "CODE128C",
        displayValue: false,
        width: 2,
        height: 100,
        margin: 24,
      });
    physicalPreview.show({
      stage,
      showPreview: ["print", "review", "returning", "intake"].includes(stage) || sample === "random" || Object.hasOwn(rules, sample),
      available: kioskAvailable,
      translate: t,
      ticket: $("barcode")?.closest(".ticket"),
    });
    if ($("sample"))
      $("sample").onchange = (e) => {
        sample = e.target.value;
        draw();
      };
    if ($("amount")) {
      $("amount").value = amount;
      totals();
      $("amount").oninput = (e) => {
        amount = e.target.value;
        totals();
      };
      $("input").onkeydown = (e) => {
        if (e.key === "Enter") $("add").click();
      };
    }
  }
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  function reset() {
    physicalPreview.reset();
    stage = "start";
    voucher = null;
    items = [];
    sample = "random";
    activeSignal = null;
    clearTimeout(timer);
  }
  function timeout() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      reset();
      if (page() === "kiosk") {
        message = "";
        draw();
      }
    }, 90000);
  }
  async function scan(fromReview = false) {
    busy = true;
    const returnDuration = fromReview ? physicalPreview.returnToIntake() : 0;
    if (returnDuration) {
      stage = "returning";
      draw();
      $("physical-frame")?.scrollIntoView({ block: "center", behavior: "instant" });
      await wait(returnDuration);
    }
    physicalPreview.reset();
    if (returnDuration) {
      stage = "intake";
      draw();
      await wait(kioskPreviewTiming.intakeHoldMs);
    }
    const random = sample === "random";
    const fixture = random ? devices.randomRecyclable() : sample;
    const modeledItem = Object.hasOwn(rules, fixture);
    activeSignal = random ? devices.readRandomWeight(fixture, tare) : devices.read(fixture);
    if (modeledItem) {
      physicalPreview.startScan(fixture);
      stage = "deposit";
      draw();
      await wait(kioskPreviewTiming.dropMs);
    }
    stage = "scan";
    draw();
    await wait(modeledItem ? kioskPreviewTiming.scanMs : 650);
    stage = "weigh";
    draw();
    await wait(modeledItem ? kioskPreviewTiming.weighMs : 650);
    const reading = measure(activeSignal, tare);
    const error = fault(devices.status()) || reading.error ||
      (voucherTotal(items) + reading.value > maxVoucherValue ? "voucherLimit" : "");
    if (error) {
      physicalPreview.reset();
      stage = "start";
      activeSignal = null;
      message = error;
      await logFailure(error);
      return;
    }
    items.push(reading);
    stage = "review";
    message = "itemAccepted";
  }
  async function finishDeposit() {
    if (!items.length || !["start", "review"].includes(stage)) return;
    const error = fault(devices.status());
    if (error) throw error;
    busy = true;
    draw();
    voucher = await issue(items);
    physicalPreview.finishDeposit(items[items.length - 1].material);
    stage = "print";
    message = "simulatedPrint";
    timeout();
  }
  async function act(id) {
    if (busy) return;
    const input = $("input")?.value.trim(),
      fixture = $("fixture")?.value;
    message = "";
    try {
      if (id === "restore") devices.restore();
      if (id === "scan" && page() === "kiosk" && stage === "start") await scan();
      if (id === "another" && page() === "kiosk" && stage === "review") await scan(true);
      if (id === "issue" && page() === "kiosk") await finishDeposit();
      if (id === "tare") tare = devices.empty();
      if (id === "finish") reset();
      if (id === "print" && page() === "kiosk" && voucher && stage === "print") {
        physicalPreview.requestPrint();
        timeout();
        message = "simulatedPrint";
      } else if (id === "print" && page() === "staff") {
        devices.print();
        message = "requested";
      }
      if (["bin", "paperOut", "sensor", "paused"].includes(id)) {
        const s = devices.status();
        if (id === "bin") s.bin = s.bin === 100 ? 0 : 100;
        else if (id === "paperOut") s.paper = s.paper ? 0 : 100;
        else s[id] = !s[id];
        devices.set(s);
      }
      if (id === "cancel" || id === "other") {
        rows = [];
        amount = "";
        message = "cancel";
        if (id === "other") other = !other;
      }
      if (["demo", "add", "pay"].includes(id)) {
        busy = true;
        draw();
        const store = other ? "Store-X" : branch;
        if (id === "pay" && cents() !== null) {
          const redeemed = await validate(rows.map(code), store, cents());
          const committed = new Map(redeemed.map((v) => [v.id, v]));
          issued = issued.map((v) => committed.get(v.id) ?? v);
          rows = [];
          amount = "";
          message = "success";
        } else {
          const raw = id === "demo" ? fixture : input;
          if (rows.some((v) => code(v) === raw)) throw "duplicate";
          rows.push(...(await validate([raw], store)));
          message = "ok";
        }
      }
    } catch (e) {
      message = typeof e === "string" ? e : "storage";
      if (["returning", "intake", "deposit", "scan", "weigh"].includes(stage)) {
        physicalPreview.reset();
        activeSignal = null;
        stage = "start";
      }
    } finally {
      busy = false;
      draw();
      if (page() === "kiosk") {
        if (["scan", "another"].includes(id)) ($("another") || $("scan") || $("restore"))?.focus();
        if (["issue", "print"].includes(id) && stage === "print") {
          const frame = $("physical-frame");
          if (frame?.closest("figure").hidden) $("print")?.focus();
          else {
            frame?.focus({ preventScroll: true });
            frame?.scrollIntoView({ block: "center", behavior: "instant" });
          }
        } else if (id === "issue") $("issue")?.focus();
      }
      if (["add", "demo"].includes(id)) $("input")?.focus();
      if (page() === "pos" && message) {
        main
          .querySelector('[role="status"]')
          .scrollIntoView({ block: "center", behavior: "instant" });
        if (message === "used") await refreshPicker();
      }
    }
  }
  main.onclick = (e) => {
    const b = e.target.closest("button");
    if (b && !["home", "map"].includes(page())) act(b.id);
  };
  $("lang").onclick = () => {
    fil = !fil;
    draw();
  };
  onstorage = (e) => {
    if ((e.key === equipmentKey || e.key === null) && page() !== "pos") draw();
  };
  onhashchange = async () => {
    const destination = page();
    if (["staff", "pos"].includes(destination) && role() !== destination) {
      location.replace("login.html");
      return;
    }
    lookup++;
    geo = "";
    message = "";
    draw();
    window.scrollTo(0, 0);
    if (page() === "pos") await refreshPicker();
  };
  onhashchange();
}
