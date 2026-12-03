/** Relación visual FEC → etiqueta → LSP (RFC 3031). */

export function FecLspDiagram() {
  return (
    <div className="fec-diagram">
      <svg viewBox="0 0 1600 520" className="topo-svg" role="img" aria-label="FEC y LSP">
        <text x="80" y="48" fontSize="22" fill="#64748b" letterSpacing="2">
          CLASIFICACIÓN EN EL BORDE
        </text>
        <rect x="80" y="72" width="320" height="120" fill="#fff" stroke="#111827" strokeWidth="2" />
        <text x="100" y="120" fontSize="28" fontWeight="700" fill="#111827">
          FEC
        </text>
        <text x="100" y="158" fontSize="20" fill="#64748b">
          mismo tratamiento de reenvío
        </text>

        <path d="M420 132 H520" stroke="#2563EB" strokeWidth="3" markerEnd="url(#arrow)" />
        <text x="430" y="112" fontSize="18" fill="#2563EB" fontFamily="IBM Plex Mono, monospace">
          label bind
        </text>

        <rect x="520" y="72" width="280" height="120" fill="#fff" stroke="#D97706" strokeWidth="2" />
        <text x="540" y="120" fontSize="28" fontWeight="700" fill="#111827">
          Etiqueta
        </text>
        <text x="540" y="158" fontSize="20" fill="#64748b">
          significado local por enlace
        </text>

        <path d="M820 132 H920" stroke="#2563EB" strokeWidth="3" markerEnd="url(#arrow)" />

        <rect x="920" y="72" width="520" height="120" fill="#fff" stroke="#0D9488" strokeWidth="2" />
        <text x="940" y="120" fontSize="28" fontWeight="700" fill="#111827">
          LSP
        </text>
        <text x="940" y="158" fontSize="20" fill="#64748b">
          camino conmutado en un sentido
        </text>

        <text x="80" y="280" fontSize="22" fill="#64748b" letterSpacing="2">
          EJEMPLO DE CAMINO
        </text>
        {["LER ingreso", "LSR", "LSR", "LER egreso"].map((label, i) => {
          const x = 120 + i * 360;
          return (
            <g key={label}>
              <rect x={x} y="310" width="200" height="72" fill="#fff" stroke="#111827" strokeWidth="2" />
              <text x={x + 100} y="354" textAnchor="middle" fontSize="24" fontWeight="700" fill="#111827">
                {label}
              </text>
              {i < 3 ? (
                <>
                  <line x1={x + 200} y1="346" x2={x + 360} y2="346" stroke="#2563EB" strokeWidth="4" />
                  <text
                    x={x + 280}
                    y="328"
                    textAnchor="middle"
                    fontSize="18"
                    fill="#D97706"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    L{i + 1}
                  </text>
                </>
              ) : null}
            </g>
          );
        })}

        <defs>
          <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#2563EB" />
          </marker>
        </defs>
      </svg>
    </div>
  );
}
