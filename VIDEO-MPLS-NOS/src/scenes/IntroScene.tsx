import { Audio } from "@remotion/media";
import type { Caption } from "@remotion/captions";
import { Easing, Interactive, interpolate, staticFile, useCurrentFrame } from "remotion";
import { CaptionBar } from "../components/CaptionBar";
import { MplsHeader } from "../components/MplsHeader";
import { RunningHead } from "../components/RunningHead";
import { sans, serif, serifItalic } from "../fonts";
import { theme } from "../theme";

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const IntroInner = () => {
  const frame = useCurrentFrame();
  const rise = interpolate(frame, [10, 42], [28, 0], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <>
      <Audio src={staticFile("narracion/prototipo/01-intro.wav")} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: theme.bg,
          backgroundImage: "radial-gradient(ellipse at 72% 42%, #1b2433 0%, #111827 58%)",
        }}
      />
      <RunningHead section="01  Apertura" />
      <div
        style={{
          position: "absolute",
          left: 108,
          top: 210,
          width: 2,
          backgroundColor: theme.transport,
          height: interpolate(frame, [12, 56], [0, 340], clamp),
        }}
      />
      <Interactive.Div
        name="Kicker"
        style={{
          position: "absolute",
          left: 150,
          top: 210,
          fontFamily: sans,
          fontSize: 26,
          fontWeight: 600,
          letterSpacing: "0.22em",
          color: theme.muted,
          opacity: interpolate(frame, [8, 28], [0, 1], clamp),
        }}
      >
        CONMUTACIÓN POR ETIQUETAS
      </Interactive.Div>
      <Interactive.Div
        name="Título"
        style={{
          position: "absolute",
          left: 146,
          top: 268 + rise,
          fontFamily: serif,
          fontWeight: 600,
          fontSize: 188,
          lineHeight: 0.9,
          color: theme.ink,
          letterSpacing: "-0.04em",
          opacity: interpolate(frame, [12, 40], [0, 1], clamp),
        }}
      >
        MPLS
      </Interactive.Div>
      <Interactive.Div
        name="Tesis"
        style={{
          position: "absolute",
          left: 152,
          top: 500,
          fontFamily: serifItalic,
          fontSize: 46,
          color: "#e5e7eb",
          opacity: interpolate(frame, [36, 64], [0, 1], clamp),
        }}
      >
        El tránsito sigue la etiqueta.
      </Interactive.Div>
      <Interactive.Div
        name="Laboratorio"
        style={{
          position: "absolute",
          left: 152,
          top: 600,
          fontFamily: sans,
          fontSize: 36,
          fontWeight: 600,
          color: theme.transport,
          opacity: interpolate(frame, [70, 100], [0, 1], clamp),
        }}
      >
        MPLS-EMPRESARIAL-NOS
      </Interactive.Div>
      <Interactive.Div
        name="Plataforma"
        style={{
          position: "absolute",
          left: 152,
          top: 656,
          fontFamily: sans,
          fontSize: 30,
          color: theme.muted,
          opacity: interpolate(frame, [88, 118], [0, 1], clamp),
        }}
      >
        MikroTik CHR 7.24.5 · Containerlab
      </Interactive.Div>
      <MplsHeader />
      <CaptionBar
        captions={[
          {
            text: "MPLS conmuta por etiquetas.",
            startMs: 280,
            endMs: 2971,
            timestampMs: 1625,
            confidence: 1,
          },
          {
            text: "El tránsito sigue una etiqueta corta y no consulta la red del cliente.",
            startMs: 3091,
            endMs: 7697,
            timestampMs: 5394,
            confidence: 1,
          },
          {
            text: "Esta secuencia usa la red real del laboratorio, con MikroTik CHR.",
            startMs: 7817,
            endMs: 12981,
            timestampMs: 10399,
            confidence: 1,
          },
        ] satisfies Caption[]}
      />
    </>
  );
};

export const IntroScene = Interactive.create({
  Component: IntroInner,
  layout: "absolute-fill",
});
