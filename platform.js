function homeDepositGuide(t, labels) {
  const allowed = [
    ["plastic", t("Plastic bottles", "Mga plastik na bote"), t("Clean and empty", "Malinis at walang laman")],
    ["metal", t("Metal cans", "Mga latang metal"), t("Clean and empty, with no sharp edges", "Malinis at walang laman o matalim na gilid")],
    ["paper", t("Paper", "Papel"), t("Clean and dry", "Malinis at tuyo")],
    ["glass", t("Glass jars", "Mga garapong salamin"), t("Clean, empty, and unbroken", "Malinis, walang laman, at hindi basag")],
  ];
  const blocked = [
    t("Food scraps and liquids", "Tirang pagkain at likido"),
    t("Broken glass", "Basag na salamin"),
    t("Needles, blades, and other sharp objects", "Karayom, talim, at iba pang matutulis na bagay"),
    t("Hazardous waste, such as batteries or chemical containers", "Mapanganib na basura, gaya ng baterya o lalagyan ng kemikal"),
  ];
  const rates = ["metal", "plastic", "glass", "paper"].map((material) => [
    labels[material],
    `₱${rules[material][2] / 100}`,
  ]);
  rates.push([t("Food scraps", "Tirang pagkain"), t("Rejected", "Hindi tinatanggap")]);
  return `<section class="wrap deposit-guide" aria-labelledby="deposit-guide-title">
    <h2 id="deposit-guide-title">${t("What you can and can’t deposit", "Ano ang puwede at hindi puwedeng ihulog?")}</h2>
    <p class="deposit-guide-tip">${t("Deposit one item at a time. Empty and clean containers before using the kiosk.", "Isang item lang bawat hulog. Alisan ng laman at linisin muna ang lalagyan.")}</p>
    <div class="deposit-guide-grid">
      <section class="deposit-guide-card deposit-guide-yes" aria-labelledby="deposit-accepted">
        <h3 id="deposit-accepted">${t("Accepted", "Puwede")}</h3>
        <ul role="list">
          ${allowed.map(([icon, name, hint]) => `<li><svg aria-hidden="true" viewBox="0 0 64 64"><use href="#icon-${icon}"/></svg><div><strong>${name}</strong><span>${hint}</span></div></li>`).join("")}
        </ul>
      </section>
      <section class="deposit-guide-card deposit-guide-no" aria-labelledby="deposit-excluded">
        <h3 id="deposit-excluded">${t("Do not deposit", "Huwag ihulog")}</h3>
        <ul>${blocked.map((item) => `<li>${item}</li>`).join("")}</ul>
      </section>
      <section class="deposit-guide-card deposit-guide-rates" aria-labelledby="deposit-rates">
        <h3 id="deposit-rates">${t("Sample rates per kg", "Halimbawang halaga kada kilo")}</h3>
        <dl>${rates.map(([name, rate]) => `<div><dt>${name}</dt><dd>${rate}</dd></div>`).join("")}</dl>
        <p class="warn">${t("Unstable, unsupported, or ambiguous items are rejected.", "Hindi tinatanggap ang mga item na pabago-bago ang timbang, hindi suportado, o hindi matukoy ang materyal.")}</p>
      </section>
    </div>
  </section>`;
}

function home(t, labels, paused) {
  const strip = Object.keys(rules)
    .map((k) => `<span><svg><use href="#icon-${k}"/></svg>${labels[k]}</span>`)
    .join("");
  return `<div class="${paused ? "motion-paused" : ""}">
  <div class="hero grid-surface">
    <div class="wrap hero-grid">
      <div>

<h1>${t("Turn recyclables into grocery savings.", "May bawas sa grocery ang recyclables mo.")}</h1>
<p class="lede">${t("Bring clean recyclables to any available kiosk. Get a printed voucher for Store-1A right away. No phone or account needed.", "Dalhin ang malinis na recyclable sa anumang kiosk na magagamit. Kumuha agad ng voucher para sa Store-1A. Walang kailangang telepono o account.")}</p>
<div class="links"><a class="jump" href="#kiosk">${t("Try the Kiosk", "Subukan ang Kiosk")} ↗</a><a class="jump alt" href="#map">${t("Find a Kiosk", "Maghanap ng Kiosk")}</a></div></div>
      <div class="hero-art">
        <div class="hero-stickers" aria-hidden="true">
          <span class="hero-sticker sticker-paper"><svg viewBox="0 0 24 24"><use href="#icon-paper"/></svg></span>
          <span class="hero-sticker sticker-bottle"><svg viewBox="0 0 24 24"><use href="#icon-plastic"/></svg></span>
          <span class="hero-sticker sticker-can"><svg viewBox="0 0 24 24"><use href="#icon-metal"/></svg></span>
        </div>

<aside class="receipt"><div class="receipt-head"><b>Kiosk-1A</b><b>DEMO ONLY</b></div>
<dl><dt>${t("Sample grocery voucher", "Halimbawang voucher")}</dt><dd><strong>₱6.00</strong></dd></dl>
<p>${labels.plastic} · 500 g <b>→ Store-1A</b></p></aside>
</div></div></div>
<div class="marquee"><div class="marquee-window" aria-hidden="true"><div class="marquee-track"><div class="marquee-group">${strip}</div><div class="marquee-group">${strip}</div></div></div><button id="motion">${paused ? t("Resume motion", "Ituloy ang galaw") : t("Pause motion", "Ihinto ang galaw")}</button></div>
${homeDepositGuide(t, labels)}
<section class="wrap home-guide" aria-labelledby="guide-title">
<h2 id="guide-title">${t("How Sort & Score works", "Paano gamitin ang Sort & Score")}</h2>
<ol>
<li><div><h3><a href="#map">${t("Find a Kiosk", "Maghanap ng Kiosk")}</a></h3><p>${t("Pick any available kiosk on the map, then choose Launch Kiosk.", "Pumili ng anumang kiosk na magagamit sa mapa, saka piliin ang Buksan ang Kiosk.")}</p></div></li>
<li><div><h3><a href="#kiosk">${t("Scan and weigh a recyclable", "I-scan at timbangin ang recyclable")}</a></h3><p>${t("Use one accepted item at a time. In the simulator, press Scan & weigh to drop a random recyclable. Select a specific item under Demo Controls if you want to repeat a test.", "Isang puwedeng item lang ang ihulog sa bawat pagsubok. Sa simulator, pindutin ang I-scan at timbangin para sa random na recyclable. Pumili sa Mga kontrol ng demo kung gusto mong subukan ang isang item.")}</p></div></li>
<li><div><h3>${t("Watch your voucher print", "Panoorin ang pag-print ng voucher")}</h3><p>${t("Review each item and the running discount. For example, 500 g of plastic adds ₱6.00. Choose Add another item to keep going, or Finish & print voucher to print one voucher for the total. Replay print shows the same voucher again.", "Suriin ang bawat item at ang kabuuang diskuwento. Halimbawa, ang 500 g ng plastik ay nagdaragdag ng ₱6.00. Piliin ang Magdagdag ng item para magpatuloy, o Tapusin at i-print ang voucher para sa isang voucher na may kabuuang halaga. Parehong voucher ang lalabas kapag inulit ang pag-print.")}</p></div></li>
<li><div><h3>${t("Redeem at Store-1A", "Gamitin sa Store-1A")}</h3><p>${t("Present the voucher before paying. The cashier enters the subtotal, scans the code and applies the discount. Each voucher can be redeemed once at Store-1A. For the demo, use the same browser profile for the kiosk and cashier so the voucher is available in both.", "Ibigay ang voucher bago magbayad. Ilalagay ng kahera ang kabuuang halaga, i-scan ang code at ibabawas ang diskuwento. Isang beses lang magagamit ang bawat voucher sa Store-1A. Sa demo, gamitin ang parehong browser profile sa kiosk at cashier para makita ang voucher sa dalawa.")}</p></div></li>
</ol>
</section></div>`;
}
// Approximate demonstration pins around the campus at 223 Ortega Street.
const places = [
  ["Kiosk-1A", "PUP San Juan · Main Entrance", 49, 52, 14.5944, 121.0401],
  ["Kiosk-02", "PUP San Juan · Campus Courtyard", 38, 28, 14.59473, 121.03986],
  ["Kiosk-03", "PUP San Juan · Student Area", 66, 29, 14.59471, 121.04037],
  [
    "Kiosk-04",
    "Near PUP San Juan · Ortega Street",
    23,
    70,
    14.59403,
    121.03959,
  ],
  [
    "Kiosk-05",
    "Near PUP San Juan · A. Mabini Street",
    77,
    71,
    14.59405,
    121.04065,
  ],
];
let selected = 0,
  query = "",
  geo = "",
  lookup = 0;
function finder(t, s, f, labels) {
  const matches = places
    .map(([id, name], i) =>
      (id + " " + name + (i === 0 ? " Store-1A" : ""))
        .toLowerCase()
        .includes(query.trim().toLowerCase())
        ? i
        : -1,
    )
    .filter((i) => i >= 0);
  if (!matches.includes(selected)) selected = matches[0];
  const status = () => (f ? labels[f] : t("Available", "Magagamit"));
  const hours = [
    t(
      "Daily, 7 AM–8 PM · Closes at 8 PM",
      "Araw-araw, 7 AM–8 PM · Nagsasara nang 8 PM",
    ),
    t(
      "Daily, 8 AM–6 PM · Closes at 6 PM",
      "Araw-araw, 8 AM–6 PM · Nagsasara nang 6 PM",
    ),
    t(
      "Daily, 8 AM–5 PM · Closes at 5 PM",
      "Araw-araw, 8 AM–5 PM · Nagsasara nang 5 PM",
    ),
    t("Open 24/7", "Bukas 24/7"),
    t("Open 24/7", "Bukas 24/7"),
  ];
  const geoLabels = {
    waiting: t("Locating…", "Hinahanap…"),
    ok: t(
      "Nearest demo kiosk selected.",
      "Napili ang pinakamalapit na kiosk sa demo.",
    ),
  };
  const pick = (i) => `data-place="${i}" aria-pressed="${selected === i}"`;
  const details =
    selected === undefined
      ? ""
      : `<section class="place"><h2>${places[selected][1]}</h2>
<b>${places[selected][0]} · ${status()}</b>
<p><strong>${t("Demo hours", "Oras sa demo")}</strong><br>${hours[selected]}</p>
<p>${t("Shared simulator", "Iisang simulator")} · ${t("Bin", "Laman")} ${s.bin}% · ${t("Paper", "Papel")} ${s.paper}% · Store-1A</p>
<p>${Object.keys(rules)
          .map((k) => labels[k])
          .join(" · ")}</p>
<details><summary>${t("Demo directions", "Halimbawang direksyon")}</summary><p>${selected ? t("Approximate demo placement around campus.", "Tinatayang lokasyon sa paligid ng kampus.") : "223 Ortega St., cor. A. Mabini St., Addition Hills"}</p></details>
<a class="jump" href="#kiosk">${f ? t("View kiosk fault", "Tingnan ang problema") : t("Launch Kiosk", "Buksan ang Kiosk")} →</a></section>`;
  return `<div class="wrap finder"><h1>${t("Find a Kiosk", "Maghanap ng Kiosk")}</h1>
<p>${t("Real streets · Fictional kiosk locations. Demo directions only. Location is optional and never saved.", "Kathang-isip ang mga lugar · Tunay na mapa, halimbawang direksyon lamang. Opsyonal ang lokasyon at hindi ito itinatala.")}</p>
<div class="searchbar"><input id="searchSite" type="search" aria-label="${t("Search sites", "Maghanap")}" placeholder="${t("Search by site, kiosk or store", "Hanapin ang lugar, kiosk o tindahan")}"><button id="locate">${t("Use current location", "Gamitin ang lokasyon")}</button></div><p role="status">${geoLabels[geo] || t("Map area: PUP San Juan Campus", "Lugar sa mapa: PUP San Juan Campus")}</p>
<div class="atlas"><div class="map-frame"><div id="streetMap"></div><div class="district"><small>${t("Offline diagram", "Offline na guhit")}</small>
<svg viewBox="0 0 600 430" preserveAspectRatio="none" aria-hidden="true">
<defs><pattern id="blocks" width="110" height="84" patternUnits="userSpaceOnUse" patternTransform="rotate(-9)"><rect width="110" height="84" fill="#fffdf2"/><rect x="5" y="5" width="100" height="74" rx="6" fill="#e6dfc7"/><path d="M44 5v74M44 40h61" stroke="#fffdf2" stroke-width="4"/></pattern></defs>
<rect width="600" height="430" fill="url(#blocks)"/>
<path fill="#b1df90" d="M340 0H600V115L365 151ZM170 120l112 -18 12 80-111 18z"/>
<path d="M-20 74C226 67 -65 388 328 366S572 225 630 290" fill="none" stroke="#79cbe5" stroke-width="45"/>
<path d="M-10 235L615 139M100 440L170 207M410 186L380 0M410 186L535 440" stroke="#b5aa8e" stroke-width="26" fill="none"/>
<path d="M-10 235L615 139M100 440L170 207M410 186L380 0M410 186L535 440" stroke="#fffdf2" stroke-width="22" fill="none"/>
<g fill="#223b2b" font-size="18" font-weight="bold"><text x="287" y="197" transform="rotate(-9 287 197)">Ortega St</text><text x="385" y="235">A. Mabini St</text><text x="305" y="375">Addition Hills</text><text x="25" y="38">↑ N</text></g></svg>
${matches.map((i) => `<button class="pin ${f ? "down" : ""}" style="left:${places[i][2]}%;top:${places[i][3]}%" ${pick(i)} aria-label="${places[i][1]} · ${status()}">${i ? "0" + (i + 1) : f ? "1A !" : "1A"}</button>`).join("")}
</div></div><div class="locations">${matches.map((i) => `<button ${pick(i)}><b>${i + 1}. ${places[i][1]}</b><span>${status()}</span></button>`).join("") || `<p class="empty-state">${t("No matches. Clear your search.", "Walang tugma. Burahin ang hinahanap.")}</p>`}${details}</div></div></div>`;
}
function bindFinder(refresh) {
  const search = document.getElementById("searchSite");
  search.value = query;
  search.oninput = () => {
    lookup++;
    geo = "";
    query = search.value;
    const end = search.selectionStart;
    refresh();
    const next = document.getElementById("searchSite");
    next.focus();
    next.setSelectionRange(end, end);
  };
  document.querySelectorAll("[data-place]").forEach(
    (b) =>
      (b.onclick = () => {
        lookup++;
        geo = "";
        selected = Number(b.dataset.place);
        refresh();
        document
          .querySelector(".locations [aria-pressed=true]")
          .focus({ preventScroll: true });
      }),
  );
  mountStreetMap();
  document.getElementById("locate").onclick = () => {
    const request = ++lookup;
    function finish(state) {
      if (request !== lookup) return;
      geo = state;
      refresh();
    }
    function useCampus() {
      if (request !== lookup) return;
      selected = 0;
      query = "";
      finish("");
    }
    if (!navigator.onLine || !navigator.geolocation) return useCampus();
    finish("waiting");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request !== lookup) return;
        const distance = (i) =>
          Math.hypot(
            coords.latitude - places[i][4],
            (coords.longitude - places[i][5]) * 0.97,
          );
        selected = places.reduce(
          (nearest, _, i) => (distance(i) < distance(nearest) ? i : nearest),
          0,
        );
        query = "";
        finish("ok");
      },
      useCampus,
      { timeout: 6000 },
    );
  };
}

let disposeMap = () => {};
function mountStreetMap() {
  if (!window.L || !navigator.onLine) return;
  const host = document.getElementById("streetMap");
  const frame = host.parentElement;
  const buttons = [...frame.querySelectorAll(".district .pin")];
  const map = L.map(host, {
    scrollWheelZoom: false,
    attributionControl: true,
    zoomAnimation: false,
  });
  map.attributionControl.setPrefix(false);
  const observer = new ResizeObserver(() => map.invalidateSize());
  observer.observe(host);
  disposeMap = () => {
    observer.disconnect();
    map.remove();
    disposeMap = () => {};
  };
  const point = (i) => places[i].slice(4);
  const points = buttons.map((b) => point(Number(b.dataset.place)));
  if (points.length === 1) map.setView(points[0], 18);
  else
    map.fitBounds(points.length ? points : places.map((_, i) => point(i)), {
      padding: [42, 42],
      maxZoom: 18,
    });
  let loaded = 0;
  const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  });
  tiles.on("loading", () => (loaded = 0));
  tiles.on("tileload", () => {
    loaded++;
    frame.classList.add("online");
  });
  tiles.on("load", () => {
    if (!loaded && !host.querySelector(".leaflet-tile-loaded"))
      frame.classList.remove("online");
  });
  tiles.addTo(map);
  for (const b of buttons) {
    const i = Number(b.dataset.place);
    const pin = b.cloneNode(true);
    pin.removeAttribute("style");
    pin.onclick = b.onclick;
    L.DomEvent.disableClickPropagation(pin);
    L.marker(point(i), {
      keyboard: false,
      interactive: false,
      zIndexOffset: selected === i ? 100 : 0,
      icon: L.divIcon({
        className: "site-marker",
        html: pin,
        iconSize: [0, 0],
      }),
    }).addTo(map);
  }
}
