import React, { useLayoutEffect, useRef } from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  delayRender,
  continueRender,
  cancelRender,
} from "remotion";
import { buildKiosk } from "./kiosk-renderer";

export function KioskScene({
  shot = "drop",
  accent = "#76e5ae",
  item = "plastic",
}) {
  const frame = useCurrentFrame(),
    { width, height, fps } = useVideoConfig();
  const canvas = useRef(null),
    state = useRef(null);
  useLayoutEffect(() => {
    const gate = delayRender("Initialize modeled kiosk");
    try {
      state.current = buildKiosk(canvas.current, width, height);
      state.current.render(frame, fps, shot, accent, { item });
      continueRender(gate);
    } catch (error) {
      cancelRender(error);
    }
    return () => {
      state.current?.dispose();
      state.current = null;
    };
  }, [width, height]);
  useLayoutEffect(() => {
    state.current?.render(frame, fps, shot, accent, { item });
  }, [frame, fps, shot, accent, item]);
  return (
    <AbsoluteFill>
      <canvas
        ref={canvas}
        style={{ width: "100%", height: "100%", display: "block" }}
      />
    </AbsoluteFill>
  );
}
