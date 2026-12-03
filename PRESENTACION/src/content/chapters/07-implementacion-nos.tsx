import type { SlideDef } from "../types";
import { Body, ChapterMark, Kicker, Lead, Ref, SlideShell, Title } from "../../components/SlidePrimitives";
import { TopologyNOS } from "../../components/diagrams/TopologyNOS";
import { nosLab } from "../../data/nosLab";
import { deployCommands } from "../../data/evidence";
import { primaryCorePath } from "../../data/topologyNos";

export const implementacionSlides: SlideDef[] = [
  {
    id: "ch-7",
    section: "Implementación NOS",
    title: "Capítulo 7",
    mode: "main",
    chapter: true,
    notes: "Capítulo largo. Solo MPLS-EMPRESARIAL-NOS. No comparar con CORP/EMPRESARIAL.",
    content: (
      <div className="chapter-layout">
        <ChapterMark index="07" label="Implementación NOS" />
        <Title>Laboratorio MikroTik CHR</Title>
        <Lead>12 nodos, ContainerLab, evidencia reproducible en RouterOS 7.24.5.</Lead>
      </div>
    ),
  },
  {
    id: "nos-overview",
    section: "Implementación NOS",
    title: "Visión general",
    mode: "main",
    notes: "mikrotik/chr:7.24.5, 8 routers + 4 linux. Gestión 172.20.22.0/24. Grafana :3001.",
    content: (
      <SlideShell>
        <Kicker>MPLS-EMPRESARIAL-NOS</Kicker>
        <Title>Hechos del laboratorio</Title>
        <div className="fact-row">
          <article>
            <h3>Imagen</h3>
            <p>{nosLab.image}</p>
          </article>
          <article>
            <h3>Nodos</h3>
            <p>
              {nosLab.nodes.total} · {nosLab.nodes.routers} CHR + {nosLab.nodes.endpoints} linux
            </p>
          </article>
          <article>
            <h3>Gestión</h3>
            <p>{nosLab.management.subnet}</p>
          </article>
          <article>
            <h3>Grafana</h3>
            <p>:3001</p>
          </article>
        </div>
        <ul className="plain-list">
          {nosLab.protocolsImplemented.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </SlideShell>
    ),
  },
  {
    id: "nos-topo",
    section: "Implementación NOS",
    title: "Topología",
    mode: "main",
    notes: "Mostrar todos los enlaces incl. srv. Camino principal PE1→P1→P2→PE2.",
    content: (
      <SlideShell>
        <Kicker>MPLS-EMPRESARIAL-NOS</Kicker>
        <Title>Topología completa</Title>
        <TopologyNOS highlightPath={[...primaryCorePath]} />
      </SlideShell>
    ),
  },
  {
    id: "nos-vrf",
    section: "Implementación NOS",
    title: "VRF y empresas",
    mode: "main",
    notes: "CUST RT 65000:100 RD 65000:1. CUST_B RT 65000:200 RD 201/202. LAN solapadas.",
    content: (
      <SlideShell>
        <Kicker>MPLS-EMPRESARIAL-NOS</Kicker>
        <Title>Dos empresas, LAN solapadas</Title>
        <div className="two-col">
          <div>
            <Lead>
              CUST · RT {nosLab.vrf.cust.rt} · RD {nosLab.vrf.cust.rd}
            </Lead>
            <Body>pc-a / ce1 / pe1 · pe2 / ce2 / srv-a</Body>
          </div>
          <div>
            <Lead>
              CUST_B · RT {nosLab.vrf.custB.rt} · RD {nosLab.vrf.custB.rdPe1}/{nosLab.vrf.custB.rdPe2}
            </Lead>
            <Body>pc-b / ce-b1 · ce-b2 / srv-b · prefijo solo B {nosLab.uniquePrefixB}</Body>
          </div>
        </div>
      </SlideShell>
    ),
  },
  {
    id: "nos-costs",
    section: "Implementación NOS",
    title: "Costos y caminos",
    mode: "main",
    notes: "RouterOS suma +1 de loopback. Preferencia igual que el diseño: 31, 71, 101.",
    content: (
      <SlideShell>
        <Kicker>MPLS-EMPRESARIAL-NOS</Kicker>
        <Title>Métricas OSPF en RouterOS</Title>
        <div className="timeline">
          <div className="timeline-row">
            <time>31</time>
            <p>PE1 → P1 → P2 → PE2 · costos 10+10+10 (+1 loopback)</p>
          </div>
          <div className="timeline-row">
            <time>71</time>
            <p>PE1 → P2 → PE2 · atajo costo 60</p>
          </div>
          <div className="timeline-row">
            <time>101</time>
            <p>PE1 → P1 → PE2 · respaldo lejano costo 90</p>
          </div>
        </div>
        <Body>BFD solo en los tres enlaces de costo 10.</Body>
      </SlideShell>
    ),
  },
  {
    id: "nos-deploy",
    section: "Implementación NOS",
    title: "Despliegue",
    mode: "main",
    notes: "Esperar 'RouterOS ready' en los 8 logs. No vtysh: API admin/admin o terminal ROS.",
    content: (
      <SlideShell>
        <Kicker>MPLS-EMPRESARIAL-NOS</Kicker>
        <Title>Despliegue ContainerLab</Title>
        <div className="command-list">
          <pre>{deployCommands.deploy}</pre>
          <pre>{deployCommands.grafana}</pre>
          <pre>{deployCommands.healthA}</pre>
        </div>
        <Body>{deployCommands.noteAccess}</Body>
      </SlideShell>
    ),
  },
  {
    id: "nos-limits",
    section: "Implementación NOS",
    title: "Límites declarados",
    mode: "main",
    notes: "TCG sin KVM; licencia free 1 Mbit/s; sin Nokia; BFD distinto a FRR; SR no configurado.",
    content: (
      <SlideShell>
        <Kicker>MPLS-EMPRESARIAL-NOS</Kicker>
        <Title>Límites honestos</Title>
        <ul className="plain-list">
          <li>{nosLab.virtualization.acceleration}</li>
          <li>{nosLab.virtualization.license}</li>
          <li>{nosLab.bfd.note}</li>
          {nosLab.notImplemented.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <Ref>GUIA_NOS.md</Ref>
      </SlideShell>
    ),
  },
];
