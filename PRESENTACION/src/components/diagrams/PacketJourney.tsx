import { StepPlayer, type Step } from "../StepPlayer";
import { labelCapture } from "../../data/evidence";

type Frame = {
  router: string;
  role: "ce" | "pe" | "p";
  operation: string;
  inLabel: string;
  outLabel: string;
  table: string;
  nextHop: string;
  stack: string[];
  explain: string;
};

const path = ["CE1", "PE1", "P1", "P2", "PE2", "CE2"] as const;

function JourneyVisual({
  activeIndex,
  frame,
}: {
  activeIndex: number;
  frame: Frame;
}) {
  return (
    <div className="journey-layout">
      <div className="pj-topo" style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {path.map((node, i) => (
          <div key={node} style={{ display: "contents" }}>
            <div
              className={`pj-node${i === activeIndex ? " is-active" : ""}`}
              style={{
                minWidth: 100,
                textAlign: "center",
                padding: "12px 10px",
                border: `2px solid ${i === activeIndex ? "var(--primary)" : "var(--line-strong)"}`,
                background: i === activeIndex ? "#eff6ff" : "#fff",
              }}
            >
              <strong style={{ display: "block", fontSize: 22 }}>{node}</strong>
              <span style={{ fontFamily: "var(--mono)", fontSize: 14, color: "var(--muted)" }}>
                {i === 0 || i === path.length - 1 ? "cliente" : i === 1 || i === 4 ? "PE" : "P"}
              </span>
            </div>
            {i < path.length - 1 ? (
              <div
                style={{
                  flex: 1,
                  height: 3,
                  background: i < activeIndex ? "var(--primary)" : "var(--line)",
                }}
              />
            ) : null}
          </div>
        ))}
      </div>

      <div className="journey-panels">
        <div>
          <div className="packet-stack" aria-label="Pila de encapsulación">
            {frame.stack.map((layer) => {
              const cls =
                layer.startsWith("Eth")
                  ? "eth"
                  : layer.startsWith("T") || layer.includes("19") || layer.includes("20")
                    ? "transport"
                    : layer.startsWith("VPN") || layer.includes("16")
                      ? "vpn"
                      : layer.startsWith("IP")
                        ? "ip"
                        : "payload";
              return (
                <span key={layer} className={cls}>
                  {layer}
                </span>
              );
            })}
          </div>
          <p style={{ margin: "16px 0 0", fontSize: 22, color: "var(--muted)", maxWidth: "42ch" }}>
            {frame.explain}
          </p>
        </div>

        <dl className="kv-grid">
          <div>
            <dt>Router</dt>
            <dd>{frame.router}</dd>
          </div>
          <div>
            <dt>Operación</dt>
            <dd>{frame.operation}</dd>
          </div>
          <div>
            <dt>In label</dt>
            <dd>{frame.inLabel}</dd>
          </div>
          <div>
            <dt>Out label</dt>
            <dd>{frame.outLabel}</dd>
          </div>
          <div>
            <dt>Tabla</dt>
            <dd>{frame.table}</dd>
          </div>
          <div>
            <dt>Next-hop</dt>
            <dd>{frame.nextHop}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

const conceptual: Frame[] = [
  {
    router: "CE1",
    role: "ce",
    operation: "IP forward",
    inLabel: "—",
    outLabel: "—",
    table: "RIB/FIB CE",
    nextHop: "PE1 (acceso)",
    stack: ["Eth", "IPv4", "datos"],
    explain: "El CE entrega un datagrama IPv4 al PE. No participa en MPLS.",
  },
  {
    router: "PE1",
    role: "pe",
    operation: "PUSH",
    inLabel: "—",
    outLabel: "T + VPN",
    table: "VRF → VPNv4 + LFIB",
    nextHop: "P1 (transporte)",
    stack: ["Eth", "T", "VPN", "IPv4", "datos"],
    explain: "La interfaz selecciona la VRF. El PE impone etiqueta de servicio y de transporte.",
  },
  {
    router: "P1",
    role: "p",
    operation: "SWAP",
    inLabel: "T",
    outLabel: "T′",
    table: "LFIB",
    nextHop: "P2",
    stack: ["Eth", "T′", "VPN", "IPv4", "datos"],
    explain: "El P solo mira la etiqueta superior. No necesita rutas del cliente.",
  },
  {
    router: "P2",
    role: "p",
    operation: "PHP",
    inLabel: "T′",
    outLabel: "VPN",
    table: "LFIB (impl-null)",
    nextHop: "PE2",
    stack: ["Eth", "VPN", "IPv4", "datos"],
    explain: "Penúltimo salto: retira el transporte si el egress anunció implicit-null.",
  },
  {
    router: "PE2",
    role: "pe",
    operation: "POP VPN",
    inLabel: "VPN",
    outLabel: "—",
    table: "etiqueta VPN → VRF",
    nextHop: "CE2",
    stack: ["Eth", "IPv4", "datos"],
    explain: "El PE de salida interpreta la etiqueta de servicio y entrega IP a la VRF.",
  },
  {
    router: "CE2",
    role: "ce",
    operation: "IP deliver",
    inLabel: "—",
    outLabel: "—",
    table: "FIB CE",
    nextHop: "LAN / servidor",
    stack: ["Eth", "IPv4", "datos"],
    explain: "El CE recibe IP nativo hacia la LAN o el servidor de la sede.",
  },
];

const nosFrames: Frame[] = [
  {
    router: "CE1",
    role: "ce",
    operation: "IP forward",
    inLabel: "—",
    outLabel: "—",
    table: "RIB CE",
    nextHop: "192.168.1.0 (PE1)",
    stack: ["Eth", "IP 10.10.10.10→10.20.20.10", "datos"],
    explain: "Flujo documentado empresa A, camino principal. Fuente: GUIA_NOS.md CP-10.",
  },
  {
    router: "PE1",
    role: "pe",
    operation: "PUSH",
    inLabel: "—",
    outLabel: "19 / 16",
    table: "VRF CUST + LFIB",
    nextHop: "10.0.12.1 (P1)",
    stack: ["Eth", "T 19", "VPN 16 S=1", "IPv4", "datos"],
    explain: labelCapture.hops[0].detail,
  },
  {
    router: "P1",
    role: "p",
    operation: "SWAP",
    inLabel: "19",
    outLabel: "20",
    table: "LFIB",
    nextHop: "P2 (10.0.24.x)",
    stack: ["Eth", "T 20", "VPN 16", "IPv4", "datos"],
    explain: labelCapture.hops[1].detail,
  },
  {
    router: "P2",
    role: "p",
    operation: "PHP",
    inLabel: "20",
    outLabel: "16",
    table: "LFIB · impl-null",
    nextHop: "PE2",
    stack: ["Eth", "VPN 16 S=1", "IPv4", "datos"],
    explain: labelCapture.hops[2].detail,
  },
  {
    router: "PE2",
    role: "pe",
    operation: "POP VPN",
    inLabel: "16",
    outLabel: "—",
    table: "etiqueta VPN → CUST",
    nextHop: "CE2",
    stack: ["Eth", "IPv4", "datos"],
    explain: "PE2 entrega el datagrama IP hacia la VRF CUST y el CE de la sede remota.",
  },
  {
    router: "CE2",
    role: "ce",
    operation: "IP deliver",
    inLabel: "—",
    outLabel: "—",
    table: "FIB CE",
    nextHop: "10.20.20.10 (SRV-A)",
    stack: ["Eth", "IPv4", "datos"],
    explain: "Llegada a srv-a en 10.20.20.10. Etiquetas 19/20/16 son de esta imagen CHR.",
  },
];

function toSteps(frames: Frame[]): Step[] {
  return frames.map((frame, index) => ({
    title: `${frame.router} · ${frame.operation}`,
    detail: frame.explain,
    visual: <JourneyVisual activeIndex={index} frame={frame} />,
  }));
}

type Props = {
  variant?: "conceptual" | "nos";
};

export function PacketJourney({ variant = "conceptual" }: Props) {
  const frames = variant === "nos" ? nosFrames : conceptual;
  return (
    <StepPlayer
      steps={toSteps(frames)}
      intervalMs={2200}
      caption={
        variant === "nos"
          ? `${labelCapture.source} · ${labelCapture.date} · ${labelCapture.flow}`
          : "Modelo ilustrativo RFC 3031 / RFC 4364. Valores concretos dependen del despliegue."
      }
    />
  );
}
