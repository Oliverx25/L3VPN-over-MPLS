export function TopologyEmpresa({ variant = "frr" }: { variant?: "frr" | "nos" }) {
  const title =
    variant === "frr"
      ? "MPLS-EMPRESARIAL · camino principal PE1→P1→P2→PE2 (costo 30)"
      : "MPLS-EMPRESARIAL-NOS · misma lógica; métricas RouterOS 31/71/101";

  return (
    <div className="topo-empresa" aria-label={title}>
      <p className="topo-caption">{title}</p>
      <svg viewBox="0 0 860 320" role="img" aria-labelledby="topo-title">
        <title id="topo-title">{title}</title>
        <defs>
          <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#627D98" />
          </marker>
        </defs>

        {/* Empresa A izquierda */}
        <rect x="20" y="40" width="110" height="48" rx="8" fill="#D9EEF7" stroke="#0B6E99" />
        <text x="75" y="68" textAnchor="middle" fontSize="14" fill="#102A43">
          pc-a
        </text>
        <rect x="20" y="230" width="110" height="48" rx="8" fill="#D9EEF7" stroke="#0B6E99" />
        <text x="75" y="258" textAnchor="middle" fontSize="14" fill="#102A43">
          pc-b
        </text>

        <rect x="160" y="40" width="90" height="48" rx="8" fill="#fff" stroke="#102A43" />
        <text x="205" y="68" textAnchor="middle" fontSize="14" fill="#102A43">
          ce1
        </text>
        <rect x="160" y="230" width="90" height="48" rx="8" fill="#fff" stroke="#102A43" />
        <text x="205" y="258" textAnchor="middle" fontSize="14" fill="#102A43">
          ce-b1
        </text>

        <rect x="290" y="120" width="100" height="56" rx="10" fill="#0B6E99" />
        <text x="340" y="153" textAnchor="middle" fontSize="16" fill="#fff">
          PE1
        </text>

        <rect x="440" y="40" width="90" height="48" rx="8" fill="#9B2C2C" />
        <text x="485" y="68" textAnchor="middle" fontSize="14" fill="#fff">
          P1
        </text>
        <rect x="440" y="210" width="90" height="48" rx="8" fill="#9B2C2C" />
        <text x="485" y="238" textAnchor="middle" fontSize="14" fill="#fff">
          P2
        </text>

        <rect x="580" y="120" width="100" height="56" rx="10" fill="#0B6E99" />
        <text x="630" y="153" textAnchor="middle" fontSize="16" fill="#fff">
          PE2
        </text>

        <rect x="720" y="40" width="90" height="48" rx="8" fill="#fff" stroke="#102A43" />
        <text x="765" y="68" textAnchor="middle" fontSize="14" fill="#102A43">
          ce2
        </text>
        <rect x="720" y="230" width="90" height="48" rx="8" fill="#fff" stroke="#102A43" />
        <text x="765" y="258" textAnchor="middle" fontSize="14" fill="#102A43">
          ce-b2
        </text>

        <rect x="720" y="100" width="110" height="40" rx="8" fill="#EEF2F6" stroke="#627D98" />
        <text x="775" y="124" textAnchor="middle" fontSize="13" fill="#102A43">
          srv-a
        </text>
        <rect x="720" y="280" width="110" height="28" rx="8" fill="#EEF2F6" stroke="#627D98" />
        <text x="775" y="299" textAnchor="middle" fontSize="13" fill="#102A43">
          srv-b
        </text>

        <g stroke="#627D98" strokeWidth="2" fill="none" markerEnd="url(#arrow)">
          <path d="M130 64 H160" />
          <path d="M250 64 H340 V120" />
          <path d="M130 254 H160" />
          <path d="M250 254 H340 V176" />
          <path d="M390 140 H440 64" />
          <path d="M390 156 H440 234" />
          <path d="M530 64 H580 140" />
          <path d="M530 234 H580 176" />
          <path d="M485 88 V210" />
          <path d="M680 140 H720 64" />
          <path d="M680 156 H720 254" />
        </g>
        <text x="460" y="36" fontSize="12" fill="#627D98">
          principal · costo 10+10+10
        </text>
      </svg>
    </div>
  );
}
