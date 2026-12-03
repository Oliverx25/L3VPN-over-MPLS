import type { SlideDef } from "../types";
import { Body, ChapterMark, Kicker, Lead, Ref, SlideShell, Title } from "../../components/SlidePrimitives";

export const introSlides: SlideDef[] = [
  {
    id: "cover",
    section: "Introducción",
    title: "Portada",
    mode: "main",
    notes:
      "Abrir con el problema del operador: sedes de varios clientes sobre un backbone compartido. La práctica vive en MPLS-EMPRESARIAL-NOS (MikroTik CHR) con ContainerLab.",
    content: (
      <div className="cover-layout">
        <div className="cover-copy">
          <div className="cover-topline">
            <Kicker>Administración de Servicios en Red</Kicker>
            <p className="cover-org">ESCOM · IPN</p>
          </div>
          <h1 className="cover-hero">MPLS</h1>
          <p className="cover-sub">Multiprotocol Label Switching</p>
          <p className="cover-desc">Arquitectura, funcionamiento y servicios L3VPN.</p>
          <div className="cover-foot">
            <div>
              <strong>Implementación empresarial con ContainerLab</strong>
              MPLS-EMPRESARIAL-NOS
            </div>
            <div>
              <strong>Equipo</strong>
              Exposición académica
            </div>
          </div>
        </div>
        <div className="cover-art" aria-hidden>
          <svg width="560" height="560" viewBox="0 0 560 560">
            <g fill="none" stroke="#2563EB" strokeWidth="2.5" opacity="0.9">
              <polygon points="280,48 420,128 420,288 280,368 140,288 140,128" />
              <polygon points="280,120 372,172 372,276 280,328 188,276 188,172" />
              <circle cx="280" cy="48" r="8" fill="#2563EB" stroke="none" />
              <circle cx="420" cy="128" r="8" fill="#2563EB" stroke="none" />
              <circle cx="420" cy="288" r="8" fill="#0D9488" stroke="none" />
              <circle cx="280" cy="368" r="8" fill="#2563EB" stroke="none" />
              <circle cx="140" cy="288" r="8" fill="#0D9488" stroke="none" />
              <circle cx="140" cy="128" r="8" fill="#2563EB" stroke="none" />
              <circle cx="280" cy="224" r="10" fill="#D97706" stroke="none" />
              <path d="M80 430 H200 M360 430 H480" stroke="#94A3B8" strokeWidth="2" />
              <rect x="56" y="450" width="72" height="44" stroke="#64748B" />
              <rect x="432" y="450" width="72" height="44" stroke="#64748B" />
              <path d="M92 450 V368 M468 450 V368" stroke="#94A3B8" strokeWidth="2" />
            </g>
          </svg>
        </div>
      </div>
    ),
  },
  {
    id: "ch-1",
    section: "Introducción",
    title: "Capítulo 1",
    mode: "main",
    chapter: true,
    notes: "Separador. Anunciar: problema SP → motivación → laboratorio NOS como hilo conductor.",
    content: (
      <div className="chapter-layout">
        <ChapterMark index="01" label="Introducción" />
        <Title>El problema del proveedor</Title>
        <Lead>Conectar sedes de muchos clientes sobre un backbone compartido, con aislamiento y escala.</Lead>
      </div>
    ),
  },
  {
    id: "objective",
    section: "Introducción",
    title: "Objetivo",
    mode: "main",
    notes:
      "No es un tutorial de comandos: narrativa técnica con evidencia NOS. Detalle operativo en notas y anexo.",
    content: (
      <SlideShell>
        <Kicker>Introducción</Kicker>
        <Title>Objetivo de la exposición</Title>
        <div className="fact-row">
          <article>
            <h3>Comprender</h3>
            <p>Por qué aparece MPLS frente a IP puro y WAN clásicas.</p>
          </article>
          <article>
            <h3>Explicar</h3>
            <p>Arquitectura, planos, L3VPN, VRF, RD y RT.</p>
          </article>
          <article>
            <h3>Demostrar</h3>
            <p>Qué está implementado y medido en MPLS-EMPRESARIAL-NOS.</p>
          </article>
          <article>
            <h3>Limitar</h3>
            <p>Qué queda fuera: RSVP-TE, SR-MPLS, Nokia, cifrado.</p>
          </article>
        </div>
      </SlideShell>
    ),
  },
  {
    id: "context",
    section: "Introducción",
    title: "Contexto SP",
    mode: "main",
    notes:
      "Rol del proveedor: muchos clientes, acceso heterogéneo, separación lógica, núcleo sin conocer cada LAN.",
    content: (
      <SlideShell>
        <Kicker>Introducción</Kicker>
        <Title>Contexto de redes de telecomunicaciones</Title>
        <div className="two-col">
          <div>
            <Lead>
              Un proveedor concentra accesos de muchas empresas sobre un backbone compartido. El valor
              es aislamiento, escala y operación.
            </Lead>
            <ul className="plain-list">
              <li>Sedes geográficamente dispersas</li>
              <li>Direccionamiento que se solapa entre clientes</li>
              <li>Núcleo que reenvía sin todas las rutas de cliente</li>
            </ul>
          </div>
          <div>
            <Body>
              Pregunta guía: si dos empresas usan <code>10.20.20.10</code>, ¿cómo decide el operador a
              qué servidor entregar el pedido?
            </Body>
          </div>
        </div>
      </SlideShell>
    ),
  },
  {
    id: "motivation",
    section: "Introducción",
    title: "Motivación de MPLS",
    mode: "main",
    refs: ["rfc3031", "rfc2702", "rfc4364"],
    notes:
      "«MPLS solo para ir más rápido» es incompleto. Hoy importan VPN, TE y operación SP.",
    content: (
      <SlideShell>
        <Kicker>Introducción</Kicker>
        <Title>Problemas que motivaron MPLS</Title>
        <div className="fact-row">
          <article>
            <h3>Escala</h3>
            <p>Separar decisión de borde y conmutación en el backbone.</p>
          </article>
          <article>
            <h3>Servicios</h3>
            <p>VPN y políticas sin malla completa de circuitos al cliente.</p>
          </article>
          <article>
            <h3>TE</h3>
            <p>Guiar flujos según recursos, no solo el camino IP más corto.</p>
          </article>
          <article>
            <h3>Operación</h3>
            <p>Núcleo libre de rutas VPN; borde con contexto VRF.</p>
          </article>
        </div>
        <Ref>RFC 3031 · RFC 2702 · RFC 4364</Ref>
      </SlideShell>
    ),
  },
];
