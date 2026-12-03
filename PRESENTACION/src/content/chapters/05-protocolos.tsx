import type { SlideDef } from "../types";
import { Body, ChapterMark, Kicker, Lead, Ref, SlideShell, Title } from "../../components/SlidePrimitives";
import { ProtocolStack } from "../../components/diagrams/ProtocolStack";
import { nosLab } from "../../data/nosLab";

export const protocolosSlides: SlideDef[] = [
  {
    id: "ch-5",
    section: "Protocolos",
    title: "Capítulo 5",
    mode: "main",
    chapter: true,
    notes: "Mapa de protocolos solo del lab NOS. RSVP-TE y SR no implementados.",
    content: (
      <div className="chapter-layout">
        <ChapterMark index="05" label="Protocolos" />
        <Title>Quién hace qué</Title>
        <Lead>OSPF, LDP, MP-BGP, eBGP y BFD en el laboratorio NOS.</Lead>
      </div>
    ),
  },
  {
    id: "proto-map",
    section: "Protocolos",
    title: "Mapa de protocolos",
    mode: "main",
    notes: "MPLS no es el IGP. Separar qué resuelve cada protocolo en NOS.",
    content: (
      <SlideShell>
        <Kicker>Protocolos</Kicker>
        <Title>Stack en MPLS-EMPRESARIAL-NOS</Title>
        <ProtocolStack />
      </SlideShell>
    ),
  },
  {
    id: "ospf-ldp",
    section: "Protocolos",
    title: "OSPF y LDP",
    mode: "main",
    refs: ["rfc2328", "rfc5036"],
    notes: "Sin IGP sano, LDP no tiene next-hop útil. Costos: 10+10+10 → métrica ROS 31.",
    content: (
      <SlideShell>
        <Kicker>Protocolos</Kicker>
        <Title>OSPF y LDP</Title>
        <div className="two-col">
          <div>
            <Lead>
              OSPF calcula rutas a loopbacks. Principal costo 10+10+10 (métrica RouterOS 31); atajos
              60 y 90.
            </Lead>
          </div>
          <div>
            <Lead>LDP intercambia bindings FEC↔etiqueta. Hello UDP/646, sesión TCP/646.</Lead>
          </div>
        </div>
        <Ref>RFC 2328 · RFC 5036</Ref>
      </SlideShell>
    ),
  },
  {
    id: "bgp-mpbgp",
    section: "Protocolos",
    title: "BGP y MP-BGP",
    mode: "main",
    refs: ["rfc4271", "rfc4760", "rfc4364"],
    notes: "P1/P2 no corren BGP (BGP-free core). VPNv4 entre PE por loopbacks.",
    content: (
      <SlideShell>
        <Kicker>Protocolos</Kicker>
        <Title>BGP y extensiones multiprotocolo</Title>
        <Lead>
          MP-BGP transporta VPNv4 entre PE (AS {nosLab.as.core}). Los P no participan en BGP.
        </Lead>
        <Body>eBGP PE–CE importa/exporta prefijos de cliente hacia las VRF.</Body>
        <Ref>RFC 4271 · RFC 4760 · RFC 4364</Ref>
      </SlideShell>
    ),
  },
  {
    id: "bfd-rsvp",
    section: "Protocolos",
    title: "BFD y lo no implementado",
    mode: "main",
    refs: ["rfc3209"],
    notes:
      "BFD solo en costo 10. Negociado 200 ms × 5. RSVP-TE y SR-MPLS fuera de alcance en este lab.",
    content: (
      <SlideShell>
        <Kicker>Protocolos</Kicker>
        <Title>BFD activo · RSVP-TE fuera</Title>
        <div className="two-col">
          <div>
            <Lead>
              BFD en enlaces costo 10: desired-tx 200 ms, required-min-rx 200 ms, multiplicador 5,
              hold 1 s.
            </Lead>
          </div>
          <div>
            <Lead>
              RSVP-TE (RFC 3209) y SR-MPLS: no configurados. Evolución posible documentada, no
              desplegada.
            </Lead>
          </div>
        </div>
        <Ref>RFC 3209 · GUIA_NOS.md</Ref>
      </SlideShell>
    ),
  },
];
