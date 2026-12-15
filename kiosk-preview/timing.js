// Shared by the simulator and the Remotion composition; the drop completes
// before the scanner may start. All offsets are measured from Scan & weigh.
const kioskPreviewTiming = Object.freeze({
  returnMs: 750,
  intakeHoldMs: 450,
  dropMs: 1500,
  scanMs: 1150,
  weighMs: 850,
  zoomStartMs: 3500,
  clipMs: 5800,
});
if (typeof module !== "undefined") module.exports = kioskPreviewTiming;
