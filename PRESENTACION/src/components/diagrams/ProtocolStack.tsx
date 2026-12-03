import { nosLab } from "../../data/nosLab";

const rows = [
  { name: "Aplicación", detail: "cliente.py / API de pedidos en pc-a·pc-b → srv-a·srv-b" },
  { name: "eBGP PE–CE", detail: `AS cliente ${nosLab.as.ce.join(", ")} · filtro de prefijos en PE` },
  { name: "MP-iBGP VPNv4", detail: `Entre loopbacks PE · AS ${nosLab.as.core}` },
  { name: "LDP", detail: "Etiquetas de transporte en el núcleo" },
  { name: "OSPF + BFD", detail: "Alcance a loopbacks · BFD solo en enlaces costo 10" },
  { name: "Enlace", detail: "Ethernet · EtherType MPLS 0x8847 en capturas" },
];

export function ProtocolStack() {
  return (
    <div className="protocol-stack" style={{ display: "grid", gap: 10, marginTop: 12, maxWidth: 860 }}>
      {rows.map((row) => (
        <div
          key={row.name}
          style={{
            display: "grid",
            gridTemplateColumns: "220px 1fr",
            gap: 20,
            padding: "16px 18px",
            border: "1px solid var(--line)",
            background: "#fff",
            fontSize: 24,
          }}
        >
          <strong style={{ color: "var(--primary)" }}>{row.name}</strong>
          <span style={{ color: "var(--muted)" }}>{row.detail}</span>
        </div>
      ))}
    </div>
  );
}
