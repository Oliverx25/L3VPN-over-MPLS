import { Audio } from "@remotion/media";
import type { Caption } from "@remotion/captions";
import { Interactive, interpolate, staticFile, useCurrentFrame } from "remotion";
import { CaptionBar } from "../components/CaptionBar";
import { LabelOperations } from "../components/LabelOperations";
import { RunningHead } from "../components/RunningHead";
import { mono } from "../fonts";
import { theme } from "../theme";

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const LabelOpsInner = () => {
  const frame = useCurrentFrame();

  return (
    <>
      <Audio src={staticFile("narracion/prototipo/03-operaciones.wav")} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: theme.bg,
          backgroundImage: "radial-gradient(ellipse at 50% 38%, #1b2433 0%, #111827 60%)",
        }}
      />
      <RunningHead section="03  Push, swap, PHP" />
      <div
        style={{
          position: "absolute",
          right: 96,
          top: 128,
          fontFamily: mono,
          fontSize: 24,
          letterSpacing: "0.08em",
          color: theme.transport,
          textAlign: "right",
          opacity: interpolate(frame, [8, 30], [0, 1], clamp),
        }}
      >
        MEDICIÓN · 2026-12-03
      </div>
      <LabelOperations />
      <CaptionBar
        captions={[
          {
            text: "El 3 de diciembre de 2026, PE1 impuso dos etiquetas.",
            startMs: 280,
            endMs: 5490,
            timestampMs: 2885,
            confidence: 1,
          },
          {
            text: "Transporte 19 y, debajo, la 16. Eso es un push.",
            startMs: 5610,
            endMs: 10649,
            timestampMs: 8129,
            confidence: 1,
          },
          {
            text: "P1 cambia solo la externa, de 19 a 20. Eso es un swap.",
            startMs: 10769,
            endMs: 15854,
            timestampMs: 13311,
            confidence: 1,
          },
          {
            text: "P2 retira el transporte porque PE2 anunció la etiqueta 3. Es PHP.",
            startMs: 15974,
            endMs: 21779,
            timestampMs: 18876,
            confidence: 1,
          },
          {
            text: "A PE2 llega únicamente la 16.",
            startMs: 21899,
            endMs: 24822,
            timestampMs: 23360,
            confidence: 1,
          },
        ] satisfies Caption[]}
      />
    </>
  );
};

export const LabelOpsScene = Interactive.create({
  Component: LabelOpsInner,
  layout: "absolute-fill",
});
