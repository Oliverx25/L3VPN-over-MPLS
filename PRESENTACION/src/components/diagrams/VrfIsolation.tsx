import { nosLab } from "../../data/nosLab";
import { StepPlayer, type Step } from "../StepPlayer";

const steps: Step[] = [
  {
    title: "Misma IP, dos empresas",
    detail: "A y B usan 10.20.20.10. Sin contexto de VRF, una sola tabla IP no distingue el destino.",
    visual: (
      <div style={{ display: "flex", gap: 24, justifyContent: "center", alignItems: "center", width: "100%" }}>
        <div style={{ border: "2px solid var(--primary)", padding: "28px 32px", fontSize: 28 }}>Empresa A · pc-a</div>
        <div style={{ border: "2px solid var(--service)", padding: "28px 32px", fontSize: 28 }}>Empresa B · pc-b</div>
        <div
          style={{
            border: "2px solid var(--labels)",
            padding: "28px 32px",
            fontSize: 28,
            fontFamily: "var(--mono)",
            color: "var(--labels)",
          }}
        >
          10.20.20.10
        </div>
      </div>
    ),
  },
  {
    title: "VRF en el PE",
    detail: "La interfaz de acceso asocia el tráfico a CUST o CUST_B. Cada VRF tiene su propia tabla.",
    visual: (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28, width: "100%" }}>
        <div style={{ border: "2px solid var(--primary)", padding: 28, textAlign: "center" }}>
          <strong style={{ display: "block", fontSize: 32, marginBottom: 8 }}>CUST</strong>
          <span style={{ fontFamily: "var(--mono)", fontSize: 22, color: "var(--muted)" }}>
            RT {nosLab.vrf.cust.rt}
          </span>
        </div>
        <div style={{ border: "2px solid var(--service)", padding: 28, textAlign: "center" }}>
          <strong style={{ display: "block", fontSize: 32, marginBottom: 8 }}>CUST_B</strong>
          <span style={{ fontFamily: "var(--mono)", fontSize: 22, color: "var(--muted)" }}>
            RT {nosLab.vrf.custB.rt}
          </span>
        </div>
      </div>
    ),
  },
  {
    title: "RD hace únicas las rutas",
    detail: "El Route Distinguisher convierte el mismo prefijo IPv4 en rutas VPNv4 distintas para BGP.",
    visual: (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28, width: "100%" }}>
        <div style={{ border: "2px solid var(--primary)", padding: 28, textAlign: "center", fontFamily: "var(--mono)", fontSize: 24 }}>
          {nosLab.vrf.cust.rd}:10.20.20.0/24
        </div>
        <div style={{ border: "2px solid var(--service)", padding: 28, textAlign: "center", fontFamily: "var(--mono)", fontSize: 24 }}>
          {nosLab.vrf.custB.rdPe1}:10.20.20.0/24
        </div>
      </div>
    ),
  },
  {
    title: "Resultado en NOS",
    detail: "Misma URL de pedidos responde por empresa. Prefijo solo de B: 10.202.20.10/32. Fuente: GUIA_NOS.md.",
    visual: (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28, width: "100%" }}>
        <div style={{ border: "2px solid var(--primary)", padding: 28, textAlign: "center" }}>
          <strong style={{ display: "block", fontSize: 32 }}>srv-a</strong>
          <span style={{ color: "var(--muted)", fontSize: 22 }}>LAN solapada · empresa A</span>
        </div>
        <div style={{ border: "2px solid var(--service)", padding: 28, textAlign: "center" }}>
          <strong style={{ display: "block", fontSize: 32 }}>srv-b</strong>
          <span style={{ color: "var(--muted)", fontSize: 22 }}>LAN solapada · empresa B</span>
        </div>
      </div>
    ),
  },
];

export function VrfIsolation() {
  return (
    <StepPlayer
      steps={steps}
      caption={`NOS · CUST RD ${nosLab.vrf.cust.rd} / CUST_B RD ${nosLab.vrf.custB.rdPe1}·${nosLab.vrf.custB.rdPe2}`}
    />
  );
}
