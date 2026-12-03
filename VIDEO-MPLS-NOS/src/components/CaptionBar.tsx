import type { Caption } from "@remotion/captions";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { sans } from "../fonts";

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

/**
 * Subtítulo de una línea, sin caja. Los tiempos son los de la locución medida.
 */
export const CaptionBar = ({ captions }: { captions: Caption[] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const active = captions.find((caption) => ms >= caption.startMs && ms < caption.endMs);

  if (!active) {
    return null;
  }

  const fadeIn = interpolate(ms, [active.startMs, active.startMs + 80], [0, 1], clamp);

  return (
    <div
      style={{
        position: "absolute",
        left: 140,
        right: 140,
        bottom: 52,
        textAlign: "center",
        fontFamily: sans,
        fontSize: 40,
        lineHeight: 1.25,
        fontWeight: 500,
        color: "#f8fafc",
        opacity: fadeIn,
        textShadow: "0 2px 16px rgba(0, 0, 0, 0.85)",
      }}
    >
      {active.text}
    </div>
  );
};
