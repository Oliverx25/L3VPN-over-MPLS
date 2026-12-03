import type { SlideDef } from "../types";
import { ChapterMark, Kicker, Lead, Ref, SlideShell, Title } from "../../components/SlidePrimitives";
import { LabelHeader } from "../../components/diagrams/LabelHeader";
import { PacketJourney } from "../../components/diagrams/PacketJourney";
import { StepPlayer } from "../../components/StepPlayer";

export const funcionamientoSlides: SlideDef[] = [
  {
    id: "ch-4",
    section: "Funcionamiento",
    title: "Capítulo 4",
    mode: "main",
    chapter: true,
    notes: "Cabecera, operaciones y recorrido del paquete. Después: demo con etiquetas reales NOS.",
    content: (
      <div className="chapter-layout">
        <ChapterMark index="04" label="Funcionamiento" />
        <Title>Del borde al núcleo</Title>
        <Lead>Cabecera de 32 bits, PUSH/SWAP/POP/PHP y el viaje del paquete.</Lead>
      </div>
    ),
  },
  {
    id: "header",
    section: "Funcionamiento",
    title: "Cabecera 32 bits",
    mode: "main",
    refs: ["rfc3032", "rfc5462", "rfc3443"],
    notes: "Implicit-null = 3, explicit-null = 0 en la arquitectura habitual.",
    content: (
      <SlideShell>
        <Kicker>Funcionamiento</Kicker>
        <Title>Estructura de la cabecera MPLS</Title>
        <LabelHeader />
        <Ref>RFC 3032 · RFC 5462 · RFC 3443</Ref>
      </SlideShell>
    ),
  },
  {
    id: "ops",
    section: "Funcionamiento",
    title: "PUSH SWAP POP",
    mode: "main",
    notes: "Fijar vocabulario antes del journey completo.",
    content: (
      <SlideShell>
        <Kicker>Funcionamiento</Kicker>
        <Title>Operaciones sobre la pila</Title>
        <StepPlayer
          steps={[
            {
              title: "PUSH",
              detail: "Se añaden una o más etiquetas en el LSR de entrada.",
              visual: (
                <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: "-0.05em", color: "var(--primary)" }}>
                  PUSH
                </div>
              ),
            },
            {
              title: "SWAP",
              detail: "Se reemplaza la etiqueta superior según la LFIB.",
              visual: (
                <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: "-0.05em", color: "var(--labels)" }}>
                  SWAP
                </div>
              ),
            },
            {
              title: "POP / PHP",
              detail: "Se retira la etiqueta superior; PHP es el caso del penúltimo salto.",
              visual: (
                <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: "-0.05em", color: "var(--service)" }}>
                  POP
                </div>
              ),
            },
          ]}
        />
      </SlideShell>
    ),
  },
  {
    id: "journey",
    section: "Funcionamiento",
    title: "Recorrido del paquete",
    mode: "main",
    refs: ["rfc3031", "rfc4364"],
    notes: "Demo conceptual en vivo. Dos etiquetas son frecuentes en L3VPN, no universales.",
    content: (
      <SlideShell>
        <Kicker>Funcionamiento</Kicker>
        <Title>Recorrido controlado del paquete</Title>
        <PacketJourney variant="conceptual" />
      </SlideShell>
    ),
  },
  {
    id: "php",
    section: "Funcionamiento",
    title: "PHP e implicit-null",
    mode: "main",
    notes: "PHP evita doble lookup en el PE de salida. Explicit-null preserva TC/TTL.",
    content: (
      <SlideShell>
        <Kicker>Funcionamiento</Kicker>
        <Title>PHP, Implicit Null y Explicit Null</Title>
        <div className="fact-row">
          <article>
            <h3>PHP</h3>
            <p>El penúltimo salto retira la etiqueta de transporte.</p>
          </article>
          <article>
            <h3>Implicit Null</h3>
            <p>Señal para pedir PHP: el egress no quiere recibir esa etiqueta.</p>
          </article>
          <article>
            <h3>Explicit Null</h3>
            <p>Mantiene etiqueta especial para preservar TC/TTL.</p>
          </article>
          <article>
            <h3>En NOS</h3>
            <p>P2 hace PHP; queda VPN 16 hacia PE2.</p>
          </article>
        </div>
      </SlideShell>
    ),
  },
  {
    id: "journey-nos",
    section: "Funcionamiento",
    title: "Journey con etiquetas NOS",
    mode: "main",
    notes: "Segunda demo: 19+16 en PE1, swap 19→20 en P1, PHP deja 16 en P2. Captura 2026-12-03.",
    content: (
      <SlideShell>
        <Kicker>Funcionamiento · evidencia NOS</Kicker>
        <Title>Push 19+16 · swap 20 · PHP 16</Title>
        <Lead>Camino principal documentado el 2026-12-03.</Lead>
        <PacketJourney variant="nos" />
      </SlideShell>
    ),
  },
];
