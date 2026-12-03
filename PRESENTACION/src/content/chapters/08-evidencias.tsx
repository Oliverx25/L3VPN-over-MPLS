import type { SlideDef } from "../types";
import { Body, ChapterMark, Kicker, Lead, Ref, SlideShell, Title } from "../../components/SlidePrimitives";
import { BfdConvergence } from "../../components/diagrams/BfdConvergence";
import { PacketJourney } from "../../components/diagrams/PacketJourney";
import { labelCapture, bfdConvergence } from "../../data/evidence";

export const evidenciasSlides: SlideDef[] = [
  {
    id: "ch-8",
    section: "Evidencias",
    title: "Capítulo 8",
    mode: "main",
    chapter: true,
    notes: "Solo cifras y capturas de GUIA_NOS.md 2026-12-03. No inventar.",
    content: (
      <div className="chapter-layout">
        <ChapterMark index="08" label="Evidencias" />
        <Title>Lo que se midió</Title>
        <Lead>Etiquetas 19 / 20 / 16 y convergencia BFD frente a OSPF solo.</Lead>
      </div>
    ),
  },
  {
    id: "ev-labels",
    section: "Evidencias",
    title: "Captura de etiquetas",
    mode: "main",
    notes: "PE1 push 19+16, P1 swap 19→20, P2 PHP deja 16. EtherType 0x8847.",
    content: (
      <SlideShell>
        <Kicker>Evidencias · {labelCapture.date}</Kicker>
        <Title>Plano de datos observado</Title>
        <Lead>{labelCapture.flow}</Lead>
        <div className="fact-row">
          {labelCapture.hops.map((hop) => (
            <article key={hop.where}>
              <h3>{hop.operation}</h3>
              <p style={{ fontSize: 28 }}>{hop.labels.join(" / ")}</p>
              <p style={{ fontSize: 18, color: "var(--muted)", marginTop: 8 }}>{hop.where}</p>
            </article>
          ))}
          <article>
            <h3>Fuente</h3>
            <p style={{ fontSize: 22 }}>{labelCapture.source}</p>
          </article>
        </div>
        <Body>{labelCapture.note}</Body>
      </SlideShell>
    ),
  },
  {
    id: "ev-journey",
    section: "Evidencias",
    title: "Recorrido con labels reales",
    mode: "main",
    notes: "Repetir journey NOS si el público lo pide; si no, pasar al chart BFD.",
    content: (
      <SlideShell>
        <Kicker>Evidencias</Kicker>
        <Title>Demo: etiquetas 19 · 20 · 16</Title>
        <PacketJourney variant="nos" />
      </SlideShell>
    ),
  },
  {
    id: "ev-bfd",
    section: "Evidencias",
    title: "Convergencia BFD",
    mode: "main",
    notes: `Muestras ${bfdConvergence.samplesBfdMs.join(", ")} ms; sin BFD ${bfdConvergence.withoutBfdMs} ms; ~${bfdConvergence.reductionPct}% menos.`,
    content: (
      <SlideShell>
        <Kicker>Evidencias · {bfdConvergence.date}</Kicker>
        <Title>BFD frente a sin BFD</Title>
        <BfdConvergence />
        <Ref>{bfdConvergence.source}</Ref>
      </SlideShell>
    ),
  },
];
