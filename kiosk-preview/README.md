# Kiosk-1A physical preview

Open the simulator at `/#kiosk` and select **Scan & weigh** once. Random
recyclable is the default: each deposit picks one plastic bottle, metal can,
folded paper packet, or glass jar. Use Demo Controls to choose a fixture
manually. The same selected fixture drives the 3D drop, sensor readings,
and voucher; the shutter closes before the kiosk scans inside. Accepted scans accumulate in the session. **Finish & print voucher** issues and prints one voucher with all accepted items. **Replay print**
repeats the same voucher; **Finish** resets. Invalid test fixtures are rejected without an accepted animation. Kiosk printing does not open the browser print dialog.

The live view and the Remotion composition share the same Three.js scene
(`motion/kiosk-renderer.js`). One WebGL canvas stays mounted for the whole
drop, internal scan, camera zoom, and paper feed. The animated receipt is a textured mesh in that scene. The camera holds on the scanner after each accepted item. Add another item moves it back to the intake, briefly holds the original starting frame, and starts scanning and weighing the next item. Choose a fixture in Demo Controls before clicking Add another item to test a specific material. Finish & print moves to the printer and then feeds the paper. Replay print feeds the same voucher from the printer view. The simulator draws its texture from the current app
voucher, including the stored code and barcode. The app's original voucher
remains available as accessible HTML. Reduced motion uses static views;
without WebGL a 2D paper feed shows the voucher and barcode.

From `kiosk-preview/motion/` with Node 22+:

```sh
npm ci
npm run build:kiosk
npm run studio -- --no-open
```

Commit the rebuilt bundle alongside changes to the scene or browser entry.
For automated local verification, start `python3 -m http.server 18743 --bind
127.0.0.1` from the project root, then run `node kiosk-preview/verify.cjs`
with Playwright Chromium and WebKit installed. When Playwright is external,
set `NODE_PATH` to its `node_modules`. Set `QA_OUTPUT` for in-app frames.

This is simulated hardware, not a fabrication design or a report from a
physical thermal printer.
