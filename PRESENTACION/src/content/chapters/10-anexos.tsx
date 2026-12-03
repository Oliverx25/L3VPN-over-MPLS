import type { SlideDef } from "../types";
import { ChapterMark, Kicker, Lead, Ref, SlideShell, Title } from "../../components/SlidePrimitives";
import { bibliography } from "../bibliography";
import { deployCommands } from "../../data/evidence";
import { nosLab } from "../../data/nosLab";
import { TopologyNOS } from "../../components/diagrams/TopologyNOS";

export const anexosSlides: SlideDef[] = [
  {
    id: "ax-cover",
    section: "Anexo",
    title: "Anexo ContainerLab",
    mode: "annex",
    chapter: true,
    notes: "Solo NOS. No vtysh. API admin/admin o terminal RouterOS.",
    content: (
      <div className="chapter-layout">
        <ChapterMark index="A" label="Anexo" />
        <Title>ContainerLab · NOS</Title>
        <Lead>Despliegue, acceso CHR y bibliografía. Sin comparar otros labs.</Lead>
      </div>
    ),
  },
  {
    id: "ax-topo",
    section: "Anexo",
    title: "Topología NOS",
    mode: "annex",
    notes: "Repetir topo si hace falta durante preguntas.",
    content: (
      <SlideShell>
        <Kicker>Anexo</Kicker>
        <Title>Topología mpls-nos</Title>
        <TopologyNOS />
      </SlideShell>
    ),
  },
  {
    id: "ax-deploy",
    section: "Anexo",
    title: "Comandos de despliegue",
    mode: "annex",
    notes: "Esperar RouterOS ready en 8 logs. Destroy con --cleanup antes de redeploy si falló import.",
    content: (
      <SlideShell>
        <Kicker>Anexo</Kicker>
        <Title>Despliegue y verificación</Title>
        <div className="command-list">
          <pre>{`cd ${nosLab.folder}\n${deployCommands.deploy}`}</pre>
          <pre>{deployCommands.destroy}</pre>
          <pre>{deployCommands.grafana}</pre>
          <pre>{deployCommands.bfdTrial}</pre>
        </div>
      </SlideShell>
    ),
  },
  {
    id: "ax-access",
    section: "Anexo",
    title: "Acceso a CHR",
    mode: "annex",
    notes: "Insistir: no hay vtysh. REST/API o consola RouterOS.",
    content: (
      <SlideShell>
        <Kicker>Anexo</Kicker>
        <Title>Cómo entrar a los routers</Title>
        <Lead>{deployCommands.noteAccess}</Lead>
        <ul className="plain-list">
          <li>Kind ContainerLab: {nosLab.kind}</li>
          <li>Imagen: {nosLab.image}</li>
          <li>Gestión: {nosLab.management.subnet}</li>
          <li>Grafana anónimo: {nosLab.grafana}</li>
          <li>Licencia: {nosLab.virtualization.license}</li>
          <li>Virtualización: {nosLab.virtualization.acceleration}</li>
        </ul>
      </SlideShell>
    ),
  },
  {
    id: "ax-bib-1",
    section: "Anexo",
    title: "Bibliografía I",
    mode: "annex",
    notes: "Citar solo RFC verificados en bibliography.ts.",
    content: (
      <SlideShell>
        <Kicker>Anexo</Kicker>
        <Title>Referencias (1/2)</Title>
        <ul className="bib-list">
          {bibliography.slice(0, Math.ceil(bibliography.length / 2)).map((ref) => (
            <li key={ref.id}>
              <code>{ref.id}</code>
              <span>
                {ref.title}
                <br />
                <span style={{ color: "var(--muted)" }}>{ref.issuer}</span>
              </span>
            </li>
          ))}
        </ul>
      </SlideShell>
    ),
  },
  {
    id: "ax-bib-2",
    section: "Anexo",
    title: "Bibliografía II",
    mode: "annex",
    notes: "Segunda página de bibliografía + repo.",
    content: (
      <SlideShell>
        <Kicker>Anexo</Kicker>
        <Title>Referencias (2/2)</Title>
        <ul className="bib-list">
          {bibliography.slice(Math.ceil(bibliography.length / 2)).map((ref) => (
            <li key={ref.id}>
              <code>{ref.id}</code>
              <span>
                {ref.title}
                <br />
                <span style={{ color: "var(--muted)" }}>{ref.issuer}</span>
              </span>
            </li>
          ))}
        </ul>
        <Ref>https://github.com/Oliverx25/L3VPN-over-MPLS</Ref>
      </SlideShell>
    ),
  },
];
