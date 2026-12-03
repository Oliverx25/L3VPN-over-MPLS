import type { SlideDef } from "../types";
import { ChapterMark, Kicker, Lead, Ref, SlideShell, Title } from "../../components/SlidePrimitives";
import { ForwardingEvolution } from "../../components/diagrams/ForwardingEvolution";

export const evolucionSlides: SlideDef[] = [
  {
    id: "ch-2",
    section: "Evolución histórica",
    title: "Capítulo 2",
    mode: "main",
    chapter: true,
    notes: "Insistir en coexistencia, no en una secuencia única de reemplazos.",
    content: (
      <div className="chapter-layout">
        <ChapterMark index="02" label="Evolución histórica" />
        <Title>Antes de MPLS</Title>
        <Lead>Circuitos, IP, Frame Relay y ATM coexistieron. MPLS hereda identificadores cortos ligados al routing.</Lead>
      </div>
    ),
  },
  {
    id: "history-modes",
    section: "Evolución histórica",
    title: "Evolución del reenvío",
    mode: "main",
    notes:
      "Usar las pestañas en vivo. Misma topología A–E; cambia el identificador que guía el transporte.",
    content: (
      <SlideShell>
        <Kicker>Evolución histórica</Kicker>
        <Title>Cómo se reenviaba el tráfico</Title>
        <ForwardingEvolution />
      </SlideShell>
    ),
  },
  {
    id: "circuit-packet",
    section: "Evolución histórica",
    title: "Circuitos y paquetes",
    mode: "main",
    notes:
      "Partir de ForwardingEvolution en modo Circuitos. Luego contrastar con IP: mismo grafo, distinto identificador.",
    content: (
      <SlideShell>
        <Kicker>Evolución histórica</Kicker>
        <Title>Conmutación de circuitos</Title>
        <Lead>Se establece un camino con recursos reservados antes de transmitir.</Lead>
        <ForwardingEvolution initialMode="circuit" />
        <div className="split-advantage">
          <div>
            <h3>Ventaja</h3>
            <p>Recursos predecibles durante la conexión.</p>
          </div>
          <div>
            <h3>Limitación</h3>
            <p>Recursos reservados incluso sin transmisión.</p>
          </div>
        </div>
      </SlideShell>
    ),
  },
  {
    id: "wan-vc",
    section: "Evolución histórica",
    title: "WAN de circuitos virtuales",
    mode: "main",
    notes: "Comparar LCN, DLCI, VPI/VCI con etiquetas MPLS: parecido local; distinto modelo de servicio.",
    content: (
      <SlideShell>
        <Kicker>Evolución histórica</Kicker>
        <Title>X.25, Frame Relay, ATM</Title>
        <div className="timeline">
          <div className="timeline-row">
            <time>X.25</time>
            <p>Canal lógico · recuperación en enlace ruidoso · mucho estado</p>
          </div>
          <div className="timeline-row">
            <time>FR</time>
            <p>DLCI · tramas variables · el cliente enruta sobre circuitos</p>
          </div>
          <div className="timeline-row">
            <time>ATM</time>
            <p>VPI/VCI · celdas fijas y QoS · IP sobre ATM dual</p>
          </div>
        </div>
      </SlideShell>
    ),
  },
  {
    id: "timeline",
    section: "Evolución histórica",
    title: "Línea de tiempo",
    mode: "main",
    refs: ["rfc1953", "rfc2105", "rfc2547", "rfc3031", "rfc4364"],
    notes: "Solo fechas de RFC. 1996 IFMP, 1997 Tag Switching, 1999 VPN/TE, 2001 arquitectura, 2006 L3VPN.",
    content: (
      <SlideShell>
        <Kicker>Evolución histórica</Kicker>
        <Title>Hacia el estándar MPLS</Title>
        <div className="timeline">
          <div className="timeline-row">
            <time>1996</time>
            <p>IFMP / IP Switching — RFC 1953</p>
          </div>
          <div className="timeline-row">
            <time>1997</time>
            <p>Tag Switching — RFC 2105; trabajo IETF MPLS</p>
          </div>
          <div className="timeline-row">
            <time>1999</time>
            <p>VPN BGP/MPLS — RFC 2547; requisitos TE — RFC 2702</p>
          </div>
          <div className="timeline-row">
            <time>2001</time>
            <p>Arquitectura y pila — RFC 3031/3032; LDP inicial</p>
          </div>
          <div className="timeline-row">
            <time>2006</time>
            <p>L3VPN — RFC 4364; LDP vigente — RFC 5036</p>
          </div>
        </div>
        <Ref>RFC 1953 · RFC 2105 · RFC 3031 · RFC 4364</Ref>
      </SlideShell>
    ),
  },
  {
    id: "mpls-today",
    section: "Evolución histórica",
    title: "Qué aporta hoy",
    mode: "main",
    notes: "Cerrar el bloque: MPLS no se justifica hoy solo como acelerador de lookups.",
    content: (
      <SlideShell>
        <Kicker>Evolución histórica</Kicker>
        <Title>MPLS hoy: servicios, no solo velocidad</Title>
        <div className="fact-row">
          <article>
            <h3>L3VPN</h3>
            <p>Separación de clientes sobre backbone IP/MPLS.</p>
          </article>
          <article>
            <h3>TE</h3>
            <p>LSP explícitos o políticas de camino.</p>
          </article>
          <article>
            <h3>Operación</h3>
            <p>Núcleo sin rutas de cliente; borde con VRF.</p>
          </article>
          <article>
            <h3>Evolución</h3>
            <p>SR-MPLS reutiliza el plano de datos (no en este lab).</p>
          </article>
        </div>
      </SlideShell>
    ),
  },
];
