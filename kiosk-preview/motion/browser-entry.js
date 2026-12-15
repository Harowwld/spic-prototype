import { buildKiosk } from "./kiosk-renderer";

function receipt(t) {
  const title = t.querySelector("b").textContent.trim();
  const heading = t.querySelector("h2").textContent.trim();
  const amount = t.querySelector("h1").textContent.trim();
  const code = t.querySelector("div").textContent.trim();
  const foot = t.querySelector("p").textContent.trim();
  const items = [...t.querySelectorAll(".voucher-items li")].map(
    (row) => [...row.children].map((cell) => cell.textContent.trim()).join("  "),
  );
  const [id, timestamp] = [...t.childNodes]
    .filter((n) => n.nodeType === Node.TEXT_NODE)
    .map((n) => n.textContent.trim())
    .filter(Boolean);
  const barcode = t.querySelector("svg");
  const sourceWidth = Number.parseFloat(barcode.getAttribute("width"));
  const sourceHeight = Number.parseFloat(barcode.getAttribute("height"));
  const cv = document.createElement("canvas");
  cv.width = 768;
  const extra = (items.length - 1) * 40;
  cv.height = 644 + extra;
  const ctx = cv.getContext("2d");
  const paper = ctx.createLinearGradient(0, 0, cv.width, 30);
  paper.addColorStop(0, "#e9e6d8");
  paper.addColorStop(0.09, "#f8f6e9");
  paper.addColorStop(0.92, "#fffdf3");
  paper.addColorStop(1, "#ece8d9");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, cv.width, cv.height);
  function center(value, y, size, weight = 500) {
    ctx.fillStyle = "#0d130d";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${weight} ${size}px monospace`;
    ctx.fillText(value, cv.width / 2, y, cv.width - 48);
  }
  center(title, 60, 37, 700);
  center(heading, 124, 44, 700);
  items.forEach((item, index) => center(item, 174 + index * 40, 32));
  center(amount, 229 + extra, 53, 700);
  if (sourceWidth && sourceHeight) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(32, 276 + extra, 704, 160);
    ctx.save();
    ctx.translate(32, 276 + extra);
    ctx.scale(704 / sourceWidth, 160 / sourceHeight);
    ctx.fillStyle = "#000";
    for (const rect of barcode.querySelectorAll("g rect")) {
      let x = 0,
        y = 0;
      for (
        let n = rect.parentElement;
        n && n !== barcode;
        n = n.parentElement
      ) {
        const offset = n
          .getAttribute("transform")
          ?.match(/^translate\(\s*([-\d.]+)[,\s]+([-\d.]+)\s*\)/);
        if (offset) {
          x += Number(offset[1]);
          y += Number(offset[2]);
        }
      }
      ctx.fillRect(
        x + Number(rect.getAttribute("x")),
        y + Number(rect.getAttribute("y")),
        Number(rect.getAttribute("width")),
        Number(rect.getAttribute("height")),
      );
    }
    ctx.restore();
  }
  center(code, 465 + extra, 32);
  center(id, 506 + extra, 31);
  center(timestamp, 548 + extra, 31);
  center(foot, 602 + extra, 33, 600);
  return {
    canvas: cv,
    code,
    text: [title, heading, ...items, amount, code, id, timestamp, foot].join(" "),
  };
}
window.spicKioskMotion = {
  create: (canvas) => buildKiosk(canvas, 720, 480),
  receipt,
};
