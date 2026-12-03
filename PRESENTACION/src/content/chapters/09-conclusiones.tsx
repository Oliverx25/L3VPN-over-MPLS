import type { SlideDef } from "../types";
import { Body, ChapterMark, Kicker, Lead, SlideShell, Title } from "../../components/SlidePrimitives";

export const conclusionesSlides: SlideDef[] = [
  {
    id: "ch-9",
    section: "Conclusiones",
    title: "Capítulo 9",
    mode: "main",
    chapter: true,
    notes: "Cerrar con mensaje único: MPLS habilita servicio SP; el lab NOS lo hace visible.",
    content: (
      <div className="chapter-layout">
        <ChapterMark index="09" label="Conclusiones" />
        <Title>Qué queda</Title>
        <Lead>Arquitectura, servicio L3VPN y evidencia reproducible en CHR.</Lead>
      </div>
    ),
  },
  {
    id: "takeaways",
    section: "Conclusiones",
    title: "Mensajes clave",
    mode: "main",
    notes: "Tres ideas: borde clasifica, núcleo conmuta, VPN es política + etiquetas.",
    content: (
      <SlideShell>
        <Kicker>Conclusiones</Kicker>
        <Title>Ideas para recordar</Title>
        <div className="fact-row">
          <article>
            <h3>01</h3>
            <p>El PE aporta el contexto de cliente; el P no necesita rutas VPN.</p>
          </article>
          <article>
            <h3>02</h3>
            <p>L3VPN separa con VRF/RD/RT; MPLS transporta la decisión.</p>
          </article>
          <article>
            <h3>03</h3>
            <p>BFD acelera la detección; las etiquetas 19/20/16 lo hacen visible en el cable.</p>
          </article>
          <article>
            <h3>04</h3>
            <p>Separación lógica no es cifrado.</p>
          </article>
        </div>
      </SlideShell>
    ),
  },
  {
    id: "scope",
    section: "Conclusiones",
    title: "Alcance y siguientes pasos",
    mode: "main",
    notes: "Fuera: RSVP-TE, SR-MPLS, Nokia, caudal. Posible evolución: SR-MPLS en otra topología.",
    content: (
      <SlideShell>
        <Kicker>Conclusiones</Kicker>
        <Title>Alcance del laboratorio</Title>
        <div className="two-col">
          <div>
            <Lead>Implementado: OSPF, LDP, VPNv4, eBGP, BFD, dos VRF, Grafana, capturas.</Lead>
          </div>
          <div>
            <Lead>Fuera: RSVP-TE, SR-MPLS, SR OS, KVM, pruebas de caudal &gt; 1 Mbit/s.</Lead>
          </div>
        </div>
        <Body>Anexo: despliegue ContainerLab solo NOS y bibliografía RFC.</Body>
      </SlideShell>
    ),
  },
  {
    id: "closing",
    section: "Conclusiones",
    title: "Cierre",
    mode: "main",
    notes: "Preguntas. Remitir al anexo para comandos y a GUIA_NOS.md para el procedimiento completo.",
    content: (
      <SlideShell>
        <Kicker>Administración de Servicios en Red</Kicker>
        <Title>Preguntas</Title>
        <Lead>MPLS-EMPRESARIAL-NOS · ContainerLab · MikroTik CHR 7.24.5</Lead>
        <Body>Repositorio L3VPN-over-MPLS · notas del presentador con tecla N · anexo con A</Body>
      </SlideShell>
    ),
  },
];
