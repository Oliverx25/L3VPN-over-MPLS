type Role = "pe" | "p" | "ce" | "host" | "server";

type IconProps = {
  label: string;
  role: Role;
  active?: boolean;
  sub?: string;
};

const stroke: Record<Role, string> = {
  pe: "var(--primary)",
  p: "var(--labels)",
  ce: "var(--service)",
  host: "#64748b",
  server: "#334155",
};

export function NetNode({ label, role, active, sub }: IconProps) {
  return (
    <div
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        minWidth: 96,
        color: stroke[role],
        opacity: active === false ? 0.4 : 1,
      }}
      title={label}
    >
      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden>
        {role === "host" || role === "server" ? (
          <rect x="6" y="8" width="28" height="24" fill={active ? "currentColor" : "#fff"} stroke="currentColor" strokeWidth="2.5" />
        ) : (
          <rect x="4" y="10" width="32" height="20" fill={active ? "currentColor" : "#fff"} stroke="currentColor" strokeWidth="2.5" />
        )}
      </svg>
      <strong style={{ fontSize: 18, color: "var(--ink)" }}>{label}</strong>
      {sub ? (
        <span style={{ fontFamily: "var(--mono)", fontSize: 13, color: "var(--muted)" }}>{sub}</span>
      ) : null}
    </div>
  );
}

export function LinkArrow({ label }: { label?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flex: 1, minWidth: 48 }}>
      <div style={{ width: "100%", height: 3, background: "var(--line-strong)" }} />
      {label ? (
        <em style={{ fontStyle: "normal", fontFamily: "var(--mono)", fontSize: 14, color: "var(--muted)" }}>{label}</em>
      ) : null}
    </div>
  );
}
