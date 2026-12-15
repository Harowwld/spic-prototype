const physicalPreview = (() => {
  const timing = kioskPreviewTiming;
  const smooth = (v) => {
    const x = Math.max(0, Math.min(1, v));
    return x * x * (3 - 2 * x);
  };
  let scanAt = null;
  let intakeAt = null;
  let item = null;
  let accepted = false;
  let zoomAt = null;
  let feedAt = null;
  let receipt = null;
  let runtime = null;
  let context = null;
  let raf = 0;
  let lastFrame = -Infinity;
  let replayClose = false;
  const zoomDuration = 850;
  const feedDuration = 2800;
  const closerDuration = 1030;
  const tinyPrintPause = 190;

  function reset() {
    scanAt = intakeAt = zoomAt = feedAt = null;
    item = null;
    accepted = false;
    receipt = null;
    lastFrame = -Infinity;
    replayClose = false;
    context?.frame.querySelector(".kiosk-fallback-paper")?.remove();
    cancelAnimationFrame(raf);
    raf = 0;
    runtime?.renderer.setReceipt(null);
  }

  function updateLabel(frame, stage, translate) {
    if (frame.dataset.shot !== stage) frame.dataset.shot = stage;
    const names = {
      plastic: ["Plastic bottle", "Plastik na bote"],
      metal: ["Metal can", "Latang metal"],
      paper: ["Folded paper", "Nakatuping papel"],
      glass: ["Glass jar", "Garapon na salamin"],
    };
    const [en, fil] = names[item] || ["Recyclable item", "Recyclable na item"];
    const labels = {
      ready: ["Kiosk intake is ready", "Handa nang tumanggap ang kiosk"],
      motion: [
        `${en} drops into the kiosk`,
        `Nahuhulog ang ${fil.toLowerCase()} sa loob ng kiosk`,
      ],
      scan: [
        `The kiosk scans the ${en.toLowerCase()} inside`,
        `Sinusuri ang ${fil.toLowerCase()} sa loob ng kiosk`,
      ],
      returning: ["Returning to the intake", "Bumabalik sa hulugan"],
      zoom: [
        "Moving toward the printer slot",
        "Lumalapit sa labasan ng voucher",
      ],
      print: [
        "Simulated voucher feeding from the printer",
        "Simulasyon ng paglabas ng voucher",
      ],
      fallback: [
        "Voucher available in the simulator",
        "Makikita ang voucher sa simulator",
      ],
    };
    frame.setAttribute("aria-label", translate(...labels[stage]));
  }

  function play(now) {
    raf = 0;
    const { frame, translate } = context;
    if (!frame.isConnected) {
      runtime?.renderer.dispose();
      runtime = null;
      return;
    }
    if (frame.closest("figure").hidden || scanAt === null) return;

    if (now - lastFrame >= 1000 / 31 || lastFrame === -Infinity) {
      lastFrame = now;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (intakeAt !== null) {
        const progress = reduced ? 1 : Math.min(1, (now - intakeAt) / timing.returnMs);
        updateLabel(frame, "returning", translate);
        runtime.renderer.render(0, 30, "return", "#76e5ae", { returnProgress: progress });
        if (progress < 1) raf = requestAnimationFrame(play);
        return;
      }
      const scanElapsed = now - scanAt;
      const zoomProgress = zoomAt === null ? 0 : Math.min(1, (now - zoomAt) / zoomDuration);
      const elapsed = zoomAt === null
        ? Math.min(scanElapsed, timing.zoomStartMs)
        : timing.zoomStartMs + zoomProgress * (timing.clipMs - timing.zoomStartMs);
      const atSlot = zoomProgress >= 1 || reduced;
      if (atSlot && accepted && receipt && feedAt === null) feedAt = now;
      const printMs =
        feedAt === null ? 0 : Math.max(0, now - feedAt - tinyPrintPause);
      const progress =
        feedAt === null ? 0 : reduced ? 1 : Math.min(1, printMs / feedDuration);
      const close =
        (reduced && feedAt !== null) || replayClose
          ? 1
          : smooth((printMs - feedDuration) / closerDuration);
      const stage =
        feedAt !== null
          ? "print"
          : zoomAt !== null
            ? "zoom"
            : elapsed < timing.dropMs
              ? "motion"
              : "scan";

      updateLabel(frame, stage, translate);
      frame.dataset.feed = progress.toFixed(3);
      frame.dataset.item = item;
      if (stage === "print") frame.dataset.voucherCode = receipt.code;
      const frameNumber = (Math.min(timing.clipMs, elapsed) * 30) / 1000;
      const shot = reduced ? (accepted ? "printer" : "scan") : "drop";
      runtime.renderer.render(frameNumber, 30, shot, "#76e5ae", {
        accepted,
        item,
        feed: progress,
        enlarge: close,
      });
      if (feedAt !== null && (reduced || (progress >= 1 && close >= 1))) return;
      if (!accepted && (reduced || scanElapsed >= timing.zoomStartMs)) return;
    }
    raf = requestAnimationFrame(play);
  }

  function prepare(frame) {
    if (runtime?.frame === frame) return;
    runtime?.renderer.dispose();
    const canvas = document.createElement("canvas");
    canvas.className = "kiosk-live-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const renderer = window.spicKioskMotion.create(canvas);
    runtime = { frame, canvas, renderer };
    frame.replaceChildren(canvas);
    // Compile and draw while idle, before the first action starts its timeline.
    renderer.render(0, 30, "ready", "#76e5ae");
  }

  function show({ stage, showPreview, available, translate, ticket }) {
    const frame = document.querySelector("#physical-frame");
    if (!frame) return;
    context = { frame, translate };
    frame.closest("figure").hidden = !showPreview || !available;
    const caption = frame.nextElementSibling;
    if (!showPreview || !available || stage === "start" || scanAt === null) {
      updateLabel(frame, "ready", translate);
      delete frame.dataset.feed;
      delete frame.dataset.item;
      delete frame.dataset.voucherCode;
      if (showPreview && available) {
        try {
          prepare(frame);
          runtime.canvas.hidden = false;
          runtime.renderer.render(0, 30, "ready", "#76e5ae");
        } catch {
          if (runtime?.frame === frame) runtime.canvas.hidden = true;
        }
      }
      caption.textContent = translate("Physical preview", "Preview ng kiosk");
      return;
    }

    caption.textContent = accepted
      ? translate(
          "Physical preview · Voucher printing",
          "Preview ng kiosk · Nagpi-print ng voucher",
        )
      : stage === "returning"
        ? translate("Physical preview · Returning to intake", "Preview ng kiosk · Bumabalik sa hulugan")
        : stage === "deposit"
        ? translate("Physical preview · Deposit", "Preview ng kiosk · Paghulog")
        : translate(
            "Physical preview · Internal scan",
            "Preview ng kiosk · Sinusuri sa loob",
          );

    try {
      if (accepted && ticket && !receipt) {
        receipt = window.spicKioskMotion?.receipt(ticket) ?? null;
      }
      prepare(frame);
      runtime.canvas.hidden = false;
      if (receipt) runtime.renderer.setReceipt(receipt.canvas);
      if (
        !raf &&
        (feedAt === null ||
          frame.dataset.shot !== "print" ||
          +frame.dataset.feed < 1)
      )
        play(performance.now());
    } catch (error) {
      if (runtime?.frame === frame) runtime.canvas.hidden = true;
      if (stage === "print" && ticket) {
        updateLabel(frame, "print", translate);
        frame.dataset.voucherCode = ticket.querySelector("#barcode + div").textContent.trim();
        if (!frame.querySelector(".kiosk-fallback-paper")) {
          const paper = document.createElement("div");
          paper.className = "kiosk-fallback-paper";
          paper.setAttribute("aria-hidden", "true");
          paper.append(...[...ticket.querySelectorAll("b, h1, #barcode")].map((node) => node.cloneNode(true)));
          paper.querySelector("svg").removeAttribute("id");
          frame.append(paper);
        }
      } else {
        updateLabel(frame, "fallback", translate);
        caption.textContent = translate(
          "3D preview unavailable on this device",
          "Hindi available ang 3D preview",
        );
      }
      console.warn("Kiosk preview unavailable", error);
    }
  }

  return {
    reset,
    show,
    startScan(fixture) {
      reset();
      item = fixture;
      scanAt = performance.now();
    },
    returnToIntake() {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || !runtime || scanAt === null)
        return 0;
      intakeAt = performance.now();
      lastFrame = -Infinity;
      return timing.returnMs;
    },
    finishDeposit(fixture) {
      item = fixture;
      zoomAt = performance.now();
      scanAt ??= zoomAt - timing.zoomStartMs;
      lastFrame = -Infinity;
      accepted = true;
    },
    requestPrint() {
      if (!accepted) return;
      context?.frame.querySelector(".kiosk-fallback-paper")?.remove();
      replayClose = Number(context?.frame.dataset.feed) === 1;
      zoomAt = performance.now() - zoomDuration;
      feedAt = null;
      lastFrame = -Infinity;
    },
  };
})();
