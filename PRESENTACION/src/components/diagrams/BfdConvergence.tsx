import { bfdConvergence } from "../../data/evidence";

const maxMs = bfdConvergence.withoutBfdMs;

export function BfdConvergence() {
  const bars = [
    ...bfdConvergence.samplesBfdMs.map((ms, i) => ({
      id: `bfd-${i + 1}`,
      label: `BFD #${i + 1}`,
      ms,
      kind: "bfd" as const,
    })),
    {
      id: "no-bfd",
      label: "Sin BFD",
      ms: bfdConvergence.withoutBfdMs,
      kind: "plain" as const,
    },
  ];

  return (
    <div className="bfd-wrap">
      <svg className="bfd-svg" viewBox="0 0 1400 420" role="img" aria-label="Convergencia BFD frente a sin BFD">
        {bars.map((bar, i) => {
          const x = 120 + i * 300;
          const h = Math.max(8, (bar.ms / maxMs) * 300);
          const y = 340 - h;
          const fill = bar.kind === "bfd" ? "var(--primary)" : "var(--warn)";
          return (
            <g key={bar.id}>
              <rect x={x} y={y} width={160} height={h} fill={fill} />
              <text x={x + 80} y={y - 14} textAnchor="middle" fontSize="22" fontFamily="IBM Plex Mono, monospace" fill="#111827">
                {(bar.ms / 1000).toFixed(3)} s
              </text>
              <text x={x + 80} y={372} textAnchor="middle" fontSize="20" fill="#64748b">
                {bar.label}
              </text>
            </g>
          );
        })}
        <line x1="80" y1="340" x2="1320" y2="340" stroke="#111827" strokeWidth="2" />
      </svg>

      <div className="bfd-stats">
        <article>
          <strong className="ok">~{(bfdConvergence.averageBfdMs / 1000).toFixed(2)} s</strong>
          <p style={{ margin: 0, color: "var(--muted)", fontSize: 22 }}>
            Promedio BFD ({bfdConvergence.samplesBfdMs.map((v) => `${(v / 1000).toFixed(3)}s`).join(", ")})
          </p>
        </article>
        <article>
          <strong>{bfdConvergence.reductionPct}%</strong>
          <p style={{ margin: 0, color: "var(--muted)", fontSize: 22 }}>
            Reducción frente a {(bfdConvergence.withoutBfdMs / 1000).toFixed(3)} s sin BFD · {bfdConvergence.source}
          </p>
        </article>
      </div>
      <p style={{ margin: 0, fontSize: 18, color: "var(--muted)", fontFamily: "var(--mono)" }}>
        {bfdConvergence.caveat}
      </p>
    </div>
  );
}
