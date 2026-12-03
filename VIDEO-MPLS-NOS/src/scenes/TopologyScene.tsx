import { Audio } from "@remotion/media";
import type { Caption } from "@remotion/captions";
import { Interactive, interpolate, staticFile, useCurrentFrame } from "remotion";
import { CaptionBar } from "../components/CaptionBar";
import { RunningHead } from "../components/RunningHead";
import { TopologyDiagram } from "../components/TopologyDiagram";
import { mono, sans } from "../fonts";
import { theme } from "../theme";

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const TopologyInner = () => {
  const frame = useCurrentFrame();

  return (
    <>
      <Audio src={staticFile("narracion/prototipo/02-topologia.wav")} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: theme.bg,
          backgroundImage: "radial-gradient(ellipse at 50% 42%, #1b2433 0%, #111827 62%)",
        }}
      />
      <RunningHead section="02  Topología" />
      <Interactive.Div
        name="Sección"
        style={{
          position: "absolute",
          left: 96,
          top: 128,
          fontFamily: sans,
          fontSize: 26,
          fontWeight: 600,
          letterSpacing: "0.2em",
          color: theme.muted,
          opacity: interpolate(frame, [0, 24], [0, 1], clamp),
        }}
      >
        IMPLEMENTACIÓN
      </Interactive.Div>
      <Interactive.Div
        name="Métrica"
        style={{
          position: "absolute",
          right: 96,
          top: 118,
          textAlign: "right",
          fontFamily: mono,
          fontSize: 40,
          color: theme.ink,
          opacity: interpolate(frame, [243, 275], [0, 1], clamp),
        }}
      >
        métrica 31
      </Interactive.Div>
      <Interactive.Div
        name="Camino"
        style={{
          position: "absolute",
          right: 96,
          top: 168,
          textAlign: "right",
          fontFamily: sans,
          fontSize: 28,
          color: theme.muted,
          opacity: interpolate(frame, [255, 290], [0, 1], clamp),
        }}
      >
        PE1 → P1 → P2 → PE2
      </Interactive.Div>
      <TopologyDiagram />
      <CaptionBar
        captions={[
          {
            text: "El pedido de la empresa A va de 10.10.10.10 al servidor 10.20.20.10.",
            startMs: 280,
            endMs: 7986,
            timestampMs: 4133,
            confidence: 1,
          },
          {
            text: "Con métrica 31, el camino pasa por PE1, P1, P2 y PE2.",
            startMs: 8106,
            endMs: 14395,
            timestampMs: 11250,
            confidence: 1,
          },
          {
            text: "La empresa B repite esas direcciones en otra tabla.",
            startMs: 14515,
            endMs: 18389,
            timestampMs: 16452,
            confidence: 1,
          },
        ] satisfies Caption[]}
      />
    </>
  );
};

export const TopologyScene = Interactive.create({
  Component: TopologyInner,
  layout: "absolute-fill",
});
