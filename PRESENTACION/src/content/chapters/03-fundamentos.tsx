import type { SlideDef } from "../types";
import { Body, ChapterMark, Kicker, Lead, Ref, SlideShell, Title } from "../../components/SlidePrimitives";
import { FecLspDiagram } from "../../components/diagrams/FecLspDiagram";

export const fundamentosSlides: SlideDef[] = [
  {
    id: "ch-3",
    section: "Fundamentos",
    title: "Capítulo 3",
    mode: "main",
    chapter: true,
    notes: "Definir vocabulario antes de animar el paquete.",
    content: (
      <div className="chapter-layout">
        <ChapterMark index="03" label="Fundamentos" />
        <Title>Arquitectura MPLS</Title>
        <Lead>Etiquetas locales, FEC, LSP y roles de borde frente a tránsito.</Lead>
      </div>
    ),
  },
  {
    id: "definition",
    section: "Fundamentos",
    title: "Definición MPLS",
    mode: "main",
    refs: ["rfc3031"],
    notes: "MPLS no es un protocolo de enrutamiento: reenvío por etiquetas apoyado en routing.",
    content: (
      <SlideShell>
        <Kicker>Fundamentos</Kicker>
        <Title>Definición y arquitectura</Title>
        <Lead>
          MPLS reenvía según etiquetas cortas asociadas a una Forwarding Equivalence Class. Un
          Label Distribution Protocol comunica su significado entre LSR.
        </Lead>
        <Body>
          No calcula la topología por sí mismo: se apoya en IGP y en distribución de etiquetas.
        </Body>
        <Ref>RFC 3031</Ref>
      </SlideShell>
    ),
  },
  {
    id: "layer25",
    section: "Fundamentos",
    title: "Capa 2.5",
    mode: "main",
    refs: ["rfc3032"],
    notes: "«Capa 2.5» es informal: posición en la trama, no estrato OSI normativo.",
    content: (
      <SlideShell>
        <Kicker>Fundamentos</Kicker>
        <Title>Relación con el modelo OSI</Title>
        <Lead>
          En Ethernet, la pila MPLS aparece después de la cabecera de enlace y antes del paquete de
          red. EtherType unicast típico: 0x8847.
        </Lead>
        <ul className="plain-list">
          <li>No sustituye a L2 ni a L3 en el modelo OSI</li>
          <li>Es una técnica de reenvío multiprotocolo</li>
          <li>Visible en Wireshark entre Eth e IP</li>
        </ul>
        <Ref>RFC 3032</Ref>
      </SlideShell>
    ),
  },
  {
    id: "fec-lsp",
    section: "Fundamentos",
    title: "FEC y LSP",
    mode: "main",
    refs: ["rfc3031"],
    notes: "FEC = mismo tratamiento. LSP unidireccional; el retorno es otra decisión.",
    content: (
      <SlideShell>
        <Kicker>Fundamentos</Kicker>
        <Title>FEC y LSP</Title>
        <FecLspDiagram />
        <Ref>RFC 3031</Ref>
      </SlideShell>
    ),
  },
  {
    id: "roles",
    section: "Fundamentos",
    title: "LER y LSR",
    mode: "main",
    notes: "PE ≈ LER; P ≈ LSR de tránsito. CE no participa en MPLS en el modelo L3VPN típico.",
    content: (
      <SlideShell>
        <Kicker>Fundamentos</Kicker>
        <Title>LER, LSR y roles SP</Title>
        <div className="fact-row">
          <article>
            <h3>LER / PE</h3>
            <p>Clasifica, impone o retira etiquetas; mantiene VRF.</p>
          </article>
          <article>
            <h3>LSR / P</h3>
            <p>Conmuta por etiqueta superior. Sin rutas VPN.</p>
          </article>
          <article>
            <h3>CE</h3>
            <p>Router del cliente. Entrega IP al PE (eBGP en NOS).</p>
          </article>
          <article>
            <h3>En NOS</h3>
            <p>8 CHR: PE1/PE2, P1/P2, CE×4.</p>
          </article>
        </div>
      </SlideShell>
    ),
  },
  {
    id: "tables",
    section: "Fundamentos",
    title: "RIB FIB LIB LFIB",
    mode: "main",
    notes: "Separar control y forwarding. En CHR: tablas/FIB vía API o terminal RouterOS.",
    content: (
      <SlideShell>
        <Kicker>Fundamentos</Kicker>
        <Title>Tablas de control y de reenvío</Title>
        <div className="timeline">
          <div className="timeline-row">
            <time>RIB</time>
            <p>Control · rutas aprendidas por protocolos</p>
          </div>
          <div className="timeline-row">
            <time>FIB</time>
            <p>Datos IP · entradas usadas para reenvío</p>
          </div>
          <div className="timeline-row">
            <time>LIB</time>
            <p>Control · asociaciones etiqueta–FEC</p>
          </div>
          <div className="timeline-row">
            <time>LFIB</time>
            <p>Datos MPLS · qué hacer con la etiqueta superior</p>
          </div>
        </div>
      </SlideShell>
    ),
  },
  {
    id: "planes",
    section: "Fundamentos",
    title: "Planos y significado local",
    mode: "main",
    refs: ["rfc3031"],
    notes: "La etiqueta 17 no es un ID global de empresa. Significado local entre peers.",
    content: (
      <SlideShell>
        <Kicker>Fundamentos</Kicker>
        <Title>Planos y significado local</Title>
        <div className="two-col">
          <div>
            <Lead>Control: IGP, LDP/BGP, políticas VRF. Construye bindings y rutas.</Lead>
          </div>
          <div>
            <Lead>Datos: push, swap, pop. El procesamiento mira la etiqueta superior.</Lead>
          </div>
        </div>
        <Body>Label stacking permite jerarquía: servicio debajo de transporte en muchas L3VPN.</Body>
        <Ref>RFC 3031 · RFC 4364</Ref>
      </SlideShell>
    ),
  },
];
