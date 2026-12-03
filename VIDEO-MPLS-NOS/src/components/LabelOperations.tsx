import { Easing, interpolate, useCurrentFrame } from "remotion";
import { mono, sans, serif } from "../fonts";
import { theme } from "../theme";

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const ease = Easing.bezier(0.45, 0, 0.2, 1);

/**
 * Etiquetas de la ida de A, medidas el 2026-12-03.
 * resultados/aceptacion.txt y GUIA_NOS.md: 19/16 en PE1 eth2,
 * 20/16 en P1 eth3, solo 16 en P2 eth2. TTL 62 y luego 61 en la externa.
 * El valor 3 es implicit-null: no se dibuja dentro de la trama.
 */
const hops = [
  { x: 300, name: "PE1", detail: "10.255.255.1" },
  { x: 700, name: "P1", detail: "10.255.255.2" },
  { x: 1100, name: "P2", detail: "10.255.255.4" },
  { x: 1500, name: "PE2", detail: "10.255.255.3" },
] as const;

const stackX = (frame: number) =>
  interpolate(frame, [0, 300, 360, 490, 545, 640, 700], [300, 300, 700, 700, 1100, 1100, 1500], {
    ...clamp,
    easing: ease,
  });

export const LabelOperations = () => {
  const frame = useCurrentFrame();
  const x = stackX(frame);
  const imposed = interpolate(frame, [48, 150], [0, 1], { ...clamp, easing: ease });
  const pop = interpolate(frame, [555, 630], [0, 1], { ...clamp, easing: ease });
  const swap = interpolate(frame, [386, 404], [0, 1], clamp);
  const activeIndex = x < 500 ? 0 : x < 900 ? 1 : x < 1300 ? 2 : 3;

  const transportY = -28 * (1 - imposed) - 78 * pop;
  const transportOpacity = imposed * (1 - pop);
  const vpnY = 84 * (1 - pop);
  const ipY = 84 * imposed * (1 - pop) + 84 * imposed;

  const pushOpacity = interpolate(frame, [145, 162, 332, 350], [0, 1, 1, 0], clamp);
  const swapOpacity = interpolate(frame, [338, 356, 500, 520], [0, 1, 1, 0], clamp);
  const phpOpacity = interpolate(frame, [508, 528], [0, 1], clamp);

  return (
    <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <text x={100} y={250} fill={theme.ink} fontFamily={serif} fontSize={132} fontWeight={600} opacity={pushOpacity}>
        PUSH
      </text>
      <text x={100} y={250} fill={theme.ink} fontFamily={serif} fontSize={132} fontWeight={600} opacity={swapOpacity}>
        SWAP
      </text>
      <text x={100} y={250} fill={theme.ink} fontFamily={serif} fontSize={132} fontWeight={600} opacity={phpOpacity}>
        PHP
      </text>
      <text x={100} y={310} fill={theme.muted} fontFamily={sans} fontSize={32} opacity={pushOpacity}>
        PE1 impone transporte y VPN
      </text>
      <text x={100} y={310} fill={theme.muted} fontFamily={sans} fontSize={32} opacity={swapOpacity}>
        P1 cambia solo la etiqueta externa
      </text>
      <text x={100} y={310} fill={theme.muted} fontFamily={sans} fontSize={32} opacity={phpOpacity}>
        P2 retira el transporte. El 3 no viaja.
      </text>

      <g opacity={interpolate(frame, [20, 50], [0, 1], clamp)}>
        <line x1={220} y1={760} x2={1620} y2={760} stroke={theme.line} strokeWidth={2} />
        {hops.map((hop, index) => {
          const on = index === activeIndex ? 1 : 0.38;
          return (
            <g key={hop.name} opacity={on}>
              <rect x={hop.x - 58} y={734} width={116} height={52} rx={2} fill={theme.chassis} stroke={index === 0 || index === 3 ? theme.ink : theme.transport} strokeWidth={2} />
              <text x={hop.x} y={766} textAnchor="middle" fill={theme.ink} fontFamily={sans} fontSize={24} fontWeight={600}>
                {hop.name}
              </text>
              <text x={hop.x} y={820} textAnchor="middle" fill={theme.muted} fontFamily={mono} fontSize={18}>
                {hop.detail}
              </text>
            </g>
          );
        })}
      </g>

      <g transform={`translate(${x - 250} 360)`}>
        <g opacity={transportOpacity} transform={`translate(0 ${transportY})`}>
          <rect width={500} height={72} fill="#3b2a14" stroke={theme.transport} strokeWidth={1.5} />
          <text x={28} y={46} fill={theme.ink} fontFamily={serif} fontSize={36} fontWeight={600} opacity={1 - swap}>
            19
          </text>
          <text x={28} y={46} fill={theme.ink} fontFamily={serif} fontSize={36} fontWeight={600} opacity={swap}>
            20
          </text>
          <text x={110} y={46} fill="#fbbf24" fontFamily={sans} fontSize={24}>
            transporte
          </text>
          <text x={280} y={46} fill={theme.ink} fontFamily={mono} fontSize={20}>
            S=0
          </text>
          <text x={360} y={46} fill={theme.ink} fontFamily={mono} fontSize={20} opacity={1 - swap}>
            TTL 62
          </text>
          <text x={360} y={46} fill={theme.ink} fontFamily={mono} fontSize={20} opacity={swap}>
            TTL 61
          </text>
        </g>

        <g opacity={imposed} transform={`translate(0 ${vpnY})`}>
          <rect width={500} height={72} fill="#042f2e" stroke={theme.vpn} strokeWidth={1.5} />
          <text x={28} y={46} fill={theme.ink} fontFamily={serif} fontSize={36} fontWeight={600}>
            16
          </text>
          <text x={110} y={46} fill={theme.vpn} fontFamily={sans} fontSize={24}>
            VPN
          </text>
          <text x={280} y={46} fill={theme.ink} fontFamily={mono} fontSize={20}>
            S=1
          </text>
          <text x={360} y={46} fill={theme.ink} fontFamily={mono} fontSize={20}>
            TTL 62
          </text>
        </g>

        <g transform={`translate(0 ${ipY})`}>
          <rect width={500} height={72} fill="#172033" stroke={theme.line} strokeWidth={1.5} />
          <text x={28} y={46} fill={theme.muted} fontFamily={mono} fontSize={22}>
            IPv4
          </text>
          <text x={130} y={46} fill={theme.ink} fontFamily={mono} fontSize={22}>
            10.10.10.10 → 10.20.20.10
          </text>
        </g>
      </g>
    </svg>
  );
};
