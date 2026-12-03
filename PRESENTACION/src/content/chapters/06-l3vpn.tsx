import type { SlideDef } from "../types";
import { Body, ChapterMark, Kicker, Lead, Ref, SlideShell, Title } from "../../components/SlidePrimitives";
import { VrfIsolation } from "../../components/diagrams/VrfIsolation";

export const l3vpnSlides: SlideDef[] = [
  {
    id: "ch-6",
    section: "L3VPN",
    title: "Capítulo 6",
    mode: "main",
    chapter: true,
    notes: "Modelo peer RFC 4364. Demostrar VRF/RD/RT con datos NOS.",
    content: (
      <div className="chapter-layout">
        <ChapterMark index="06" label="L3VPN" />
        <Title>Servicio BGP/MPLS VPN</Title>
        <Lead>VRF, RD y RT: cómo el operador separa clientes con LAN solapadas.</Lead>
      </div>
    ),
  },
  {
    id: "l3vpn-model",
    section: "L3VPN",
    title: "Modelo L3VPN",
    mode: "main",
    refs: ["rfc4364"],
    notes: "Modelo peer: CE entrega rutas al PE. No hay overlay visible entre CE vía routing del cliente.",
    content: (
      <SlideShell>
        <Kicker>L3VPN</Kicker>
        <Title>BGP/MPLS IP VPN</Title>
        <Lead>
          El proveedor ofrece conectividad IP privada entre sedes. Los PE mantienen VRF, intercambian
          rutas VPN con MP-BGP y usan MPLS para atravesar el backbone.
        </Lead>
        <Ref>RFC 4364</Ref>
      </SlideShell>
    ),
  },
  {
    id: "vrf-rd-rt",
    section: "L3VPN",
    title: "VRF, RD, RT",
    mode: "main",
    refs: ["rfc4364"],
    notes: "RD ≠ identidad de VPN. RT controla import/export. Datos de MPLS-EMPRESARIAL-NOS.",
    content: (
      <SlideShell>
        <Kicker>L3VPN</Kicker>
        <Title>VRF, Route Distinguisher y Route Target</Title>
        <VrfIsolation />
        <Ref>RFC 4364 · GUIA_NOS.md</Ref>
      </SlideShell>
    ),
  },
  {
    id: "security",
    section: "L3VPN",
    title: "Seguridad y límites",
    mode: "main",
    refs: ["rfc5920"],
    notes: "Separación ≠ cifrado. Citar RFC 5920 sin dramatizar.",
    content: (
      <SlideShell>
        <Kicker>L3VPN</Kicker>
        <Title>Separación lógica, no cifrado</Title>
        <div className="two-col">
          <div>
            <Lead>Aporta aislamiento de tablas, control de prefijos y separación en el backbone.</Lead>
          </div>
          <div>
            <Lead>
              No implica confidencialidad frente a quien captura el enlace, ni sustituye IPsec/TLS.
            </Lead>
          </div>
        </div>
        <Ref>RFC 5920</Ref>
      </SlideShell>
    ),
  },
  {
    id: "alternatives",
    section: "L3VPN",
    title: "Complementos",
    mode: "main",
    refs: ["rfc8402", "rfc8660"],
    notes: "No presentar SD-WAN/SR como reemplazo universal.",
    content: (
      <SlideShell>
        <Kicker>L3VPN</Kicker>
        <Title>Complementos y alternativas</Title>
        <div className="timeline">
          <div className="timeline-row">
            <time>IPsec</time>
            <p>Overlay cifrado · complementa confidencialidad</p>
          </div>
          <div className="timeline-row">
            <time>SD-WAN</time>
            <p>Política sobre múltiples transportes · puede usar o rodear MPLS</p>
          </div>
          <div className="timeline-row">
            <time>SR-MPLS</time>
            <p>Mismo plano de datos · otro control (RFC 8402/8660) · no en este lab</p>
          </div>
        </div>
        <Ref>RFC 8402 · RFC 8660</Ref>
      </SlideShell>
    ),
  },
  {
    id: "qos-te",
    section: "L3VPN",
    title: "QoS, TE y HA",
    mode: "main",
    refs: ["rfc3270", "rfc2702"],
    notes: "En NOS, TE se ilustra con costos OSPF. QoS bajo congestión no ensayada. HA: BFD + respaldos.",
    content: (
      <SlideShell>
        <Kicker>L3VPN</Kicker>
        <Title>QoS, ingeniería de tráfico y resiliencia</Title>
        <div className="fact-row">
          <article>
            <h3>QoS</h3>
            <p>Campo TC / DiffServ sobre MPLS. Sin ensayo de congestión en NOS.</p>
          </article>
          <article>
            <h3>TE</h3>
            <p>Preferencia por métricas OSPF (31 / 71 / 101).</p>
          </article>
          <article>
            <h3>HA</h3>
            <p>Atajos + BFD en costo 10.</p>
          </article>
          <article>
            <h3>Límite</h3>
            <p>CHR free: ~1 Mbit/s; no sirve para caudal.</p>
          </article>
        </div>
        <Body>Fuente de métricas y BFD: GUIA_NOS.md (2026-12-03).</Body>
      </SlideShell>
    ),
  },
];
