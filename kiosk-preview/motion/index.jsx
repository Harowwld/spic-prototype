import React from "react";
import {
  AbsoluteFill,
  Composition,
  Interactive,
  registerRoot,
  useVideoConfig,
} from "remotion";
import { KioskScene } from "./kiosk-scene";
import timing from "../timing.js";

const FPS = 30;
const SceneLayer = Interactive.create({
  Component: KioskScene,
  schema: {
    accent: { type: "color", default: "#76e5ae" },
    item: { type: "string", default: "plastic" },
  },
  layout: "absolute-fill",
});
const Action = ({ item }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <SceneLayer
        name="Kiosk drop and enclosed scan"
        from={0}
        durationInFrames={Math.round((fps * timing.clipMs) / 1000)}
        shot="drop"
        item={item}
        accent="#76e5ae"
      />
    </AbsoluteFill>
  );
};
const Still = ({ shot }) => <KioskScene shot={shot} />;
registerRoot(() => (
  <>
    <Composition
      id="DropAndScan"
      component={Action}
      defaultProps={{ item: "plastic" }}
      width={720}
      height={480}
      fps={FPS}
      durationInFrames={Math.round((FPS * timing.clipMs) / 1000)}
    />
    <Composition
      id="Ready"
      component={Still}
      defaultProps={{ shot: "ready" }}
      width={720}
      height={480}
      fps={FPS}
      durationInFrames={1}
    />
    <Composition
      id="EnclosedScan"
      component={Still}
      defaultProps={{ shot: "scan" }}
      width={720}
      height={480}
      fps={FPS}
      durationInFrames={1}
    />
    <Composition
      id="Printer"
      component={Still}
      defaultProps={{ shot: "printer" }}
      width={720}
      height={480}
      fps={FPS}
      durationInFrames={1}
    />
  </>
));
