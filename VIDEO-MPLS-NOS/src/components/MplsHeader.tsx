import { Easing, interpolate, useCurrentFrame } from "remotion";
import { mono, sans } from "../fonts";
import { theme } from "../theme";

const fields = [
  { name: "Etiqueta", bits: "20 bits", flex: 20, fill: "#3b2a14", stroke: theme.transport },
  { name: "TC", bits: "3", flex: 3, fill: "#1e293b", stroke: theme.muted },
  { name: "S", bits: "1", flex: 1, fill: "#042f2e", stroke: theme.vpn },
  { name: "TTL", bits: "8 bits", flex: 8, fill: "#172033", stroke: "#cbd5e1" },
] as const;

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

/** Cabecera de 32 bits. Modelo de RFC 3032, no una etiqueta medida. */
export const MplsHeader = () => {
  const frame = useCurrentFrame();
  const reveal = interpolate(frame, [36, 90], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const width = 680;
  const height = 86;

  let cursor = 0;

  return (
    <svg
      viewBox={`0 0 ${width} 210`}
      width={width}
      height={210}
      style={{
        position: "absolute",
        right: 110,
        top: 300,
        opacity: reveal,
        translate: interpolate(frame, [36, 90], ["24px 0px", "0px 0px"], clamp),
      }}
    >
      {fields.map((field) => {
        const segment = (field.flex / 32) * width;
        const x = cursor;
        cursor += segment;
        const labelSize = field.flex === 1 ? 20 : 26;
        return (
          <g key={field.name}>
            <rect x={x} y={8} width={segment} height={height} fill={field.fill} stroke={field.stroke} strokeWidth={1.5} />
            <text
              x={x + segment / 2}
              y={138}
              textAnchor="middle"
              fill={theme.ink}
              fontFamily={sans}
              fontSize={labelSize}
              fontWeight={600}
            >
              {field.name}
            </text>
            <text
              x={x + segment / 2}
              y={168}
              textAnchor="middle"
              fill={theme.muted}
              fontFamily={mono}
              fontSize={18}
            >
              {field.bits}
            </text>
          </g>
        );
      })}
      <text x={0} y={204} fill={theme.faint} fontFamily={mono} fontSize={18}>
        MODELO · RFC 3032 · TC según RFC 5462
      </text>
    </svg>
  );
};
