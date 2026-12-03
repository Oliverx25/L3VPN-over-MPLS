import { useState } from "react";
import { forwardingModes, type ForwardingModeId } from "../../data/forwardingModes";

const nodes = ["A", "B", "C", "D", "E"];

function edgeStyle(mode: ForwardingModeId, index: number): { stroke: string; dash?: string; width: number; label: string } {
  switch (mode) {
    case "circuit":
      return { stroke: "var(--primary)", width: 4, label: "circuito" };
    case "ip":
      return {
        stroke: "var(--labels)",
        width: 3,
        dash: "4 8",
        label: `LPM ${index + 1}`,
      };
    case "fr":
      return { stroke: "#7c3aed", width: 3, label: `DLCI ${100 + index}` };
    case "atm":
      return { stroke: "#db2777", width: 3, label: `VPI/VCI ${index}/20` };
    case "mpls":
      return { stroke: "var(--service)", width: 5, label: `label ${16 + index}` };
  }
}

type Props = {
  initialMode?: ForwardingModeId;
};

export function ForwardingEvolution({ initialMode = "mpls" }: Props) {
  const [mode, setMode] = useState<ForwardingModeId>(initialMode);
  const current = forwardingModes.find((m) => m.id === mode)!;

  return (
    <div className="forward-wrap">
      <div className="forward-stage">
        <div className="tech-tabs" data-step-player>
          {forwardingModes.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === mode ? "is-active" : ""}
              onClick={() => setMode(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <svg className="forward-svg" viewBox="0 0 1100 220" role="img" aria-label={`Topología común · ${current.label}`}>
          {nodes.slice(0, -1).map((_, i) => {
            const x1 = 80 + i * 220;
            const x2 = x1 + 220;
            const style = edgeStyle(mode, i);
            return (
              <g key={i}>
                <line
                  x1={x1 + 40}
                  y1={110}
                  x2={x2 - 40}
                  y2={110}
                  stroke={style.stroke}
                  strokeWidth={style.width}
                  strokeDasharray={style.dash}
                />
                <text x={(x1 + x2) / 2} y={88} textAnchor="middle" fontSize="16" fill="#64748b" fontFamily="IBM Plex Mono, monospace">
                  {style.label}
                </text>
              </g>
            );
          })}
          {nodes.map((label, i) => {
            const x = 80 + i * 220;
            return (
              <g key={label}>
                <rect x={x - 36} y={84} width={72} height={52} fill="#fff" stroke="#111827" strokeWidth={2} />
                <text x={x} y={116} textAnchor="middle" fontSize="22" fontWeight="700" fill="#111827">
                  {label}
                </text>
              </g>
            );
          })}
        </svg>

        <p className="forward-caption" style={{ fontSize: 26, color: "var(--muted)", maxWidth: "46ch", margin: 0 }}>
          <strong style={{ color: "var(--ink)" }}>{current.label}</strong>
          {" · "}
          Identificador: <code>{current.identifier}</code>. {current.summary}
        </p>
        <p style={{ margin: 0, fontSize: 22, color: "var(--muted)" }}>{current.edgeNote}</p>
      </div>
    </div>
  );
}
