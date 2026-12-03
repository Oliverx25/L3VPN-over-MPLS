import { nosLinks, nosNodes } from "../../data/topologyNos";

const roleFill: Record<string, string> = {
  pe: "var(--primary)",
  p: "var(--labels)",
  ce: "var(--service)",
  pc: "#64748b",
  srv: "#334155",
};

type Props = {
  highlightPath?: readonly string[];
  showLegend?: boolean;
};

export function TopologyNOS({ highlightPath = [], showLegend = true }: Props) {
  const byId = Object.fromEntries(nosNodes.map((n) => [n.id, n]));
  const pathSet = new Set(highlightPath);

  return (
    <div className="topo-wrap">
      <svg className="topo-svg" viewBox="0 0 1680 700" role="img" aria-label="Topología MPLS-EMPRESARIAL-NOS">
        {nosLinks.map((link) => {
          const a = byId[link.a];
          const b = byId[link.b];
          if (!a || !b) return null;
          const onPath = pathSet.has(link.a) && pathSet.has(link.b);
          const stroke =
            link.layer === "core"
              ? onPath || link.cost === 10
                ? "var(--primary)"
                : "#94a3b8"
              : link.layer === "access"
                ? "var(--service)"
                : "#cbd5e1";
          const dash = link.cost && link.cost > 10 ? "7 6" : undefined;
          const midX = (a.x + b.x) / 2;
          const midY = (a.y + b.y) / 2;
          return (
            <g key={link.id}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={stroke}
                strokeWidth={onPath || link.bfd ? 3.5 : 2}
                strokeDasharray={dash}
              />
              {link.cost != null ? (
                <text x={midX} y={midY - 8} textAnchor="middle" fontSize="13" fill="#64748b" fontFamily="IBM Plex Mono, monospace">
                  c={link.cost}
                  {link.bfd ? " · BFD" : ""}
                </text>
              ) : null}
            </g>
          );
        })}

        {nosNodes.map((node) => {
          const onPath = pathSet.size === 0 || pathSet.has(node.id);
          const w = node.role === "pc" || node.role === "srv" ? 88 : 96;
          const h = 44;
          return (
            <g key={node.id}>
              <rect
                x={node.x - w / 2}
                y={node.y - h / 2}
                width={w}
                height={h}
                fill={onPath ? "#fff" : "#f8fafc"}
                stroke={roleFill[node.role] ?? "#111827"}
                strokeWidth={onPath && pathSet.size > 0 ? 3.5 : 2.5}
              />
              <text x={node.x} y={node.y - 2} textAnchor="middle" fontSize="16" fontWeight="700" fill="#111827">
                {node.label}
              </text>
              <text x={node.x} y={node.y + 16} textAnchor="middle" fontSize="11" fill="#64748b" fontFamily="IBM Plex Mono, monospace">
                {node.company ? `${node.company} · ` : ""}
                {node.mgmt.replace("172.20.22.", ".")}
              </text>
            </g>
          );
        })}
      </svg>
      {showLegend ? (
        <div className="topo-legend">
          <span>
            <i className="swatch core" /> Núcleo (costo 10 + BFD)
          </span>
          <span>
            <i className="swatch access" /> Acceso PE–CE
          </span>
          <span>
            <i className="swatch client-a" /> Empresa A
          </span>
          <span>
            <i className="swatch client-b" /> Empresa B
          </span>
          <span>Atajos c=60 / c=90 en discontinua</span>
        </div>
      ) : null}
    </div>
  );
}
