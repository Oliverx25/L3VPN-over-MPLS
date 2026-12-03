export function LabelHeader() {
  return (
    <div className="label-header" aria-label="Cabecera MPLS de 32 bits">
      <svg className="header-svg" viewBox="0 0 1600 180" role="img">
        <rect x="0" y="20" width="1000" height="100" fill="#dbeafe" stroke="#111827" strokeWidth="2" />
        <rect x="1000" y="20" width="150" height="100" fill="#ffedd5" stroke="#111827" strokeWidth="2" />
        <rect x="1150" y="20" width="50" height="100" fill="#ccfbf1" stroke="#111827" strokeWidth="2" />
        <rect x="1200" y="20" width="400" height="100" fill="#f1f5f9" stroke="#111827" strokeWidth="2" />

        <text x="500" y="70" textAnchor="middle" fontSize="28" fontWeight="700" fill="#111827">
          Label
        </text>
        <text x="500" y="100" textAnchor="middle" fontSize="20" fill="#64748b" fontFamily="IBM Plex Mono, monospace">
          20 bits
        </text>

        <text x="1075" y="70" textAnchor="middle" fontSize="26" fontWeight="700" fill="#111827">
          TC
        </text>
        <text x="1075" y="100" textAnchor="middle" fontSize="18" fill="#64748b" fontFamily="IBM Plex Mono, monospace">
          3
        </text>

        <text x="1175" y="70" textAnchor="middle" fontSize="26" fontWeight="700" fill="#111827">
          S
        </text>
        <text x="1175" y="100" textAnchor="middle" fontSize="18" fill="#64748b" fontFamily="IBM Plex Mono, monospace">
          1
        </text>

        <text x="1400" y="70" textAnchor="middle" fontSize="28" fontWeight="700" fill="#111827">
          TTL
        </text>
        <text x="1400" y="100" textAnchor="middle" fontSize="20" fill="#64748b" fontFamily="IBM Plex Mono, monospace">
          8 bits
        </text>
      </svg>
      <p style={{ margin: "12px 0 0", fontSize: 24, color: "var(--muted)", maxWidth: "52ch" }}>
        Codificación RFC 3032. El campo de 3 bits se denomina Traffic Class tras RFC 5462 (antes EXP).
        S=1 marca el fondo de la pila. TTL: RFC 3443.
      </p>
    </div>
  );
}
