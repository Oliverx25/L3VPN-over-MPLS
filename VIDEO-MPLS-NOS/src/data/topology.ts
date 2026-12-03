/**
 * Posiciones de la topología real de mpls-nos.clab.yml.
 * Direcciones y AS salen de configs/*.rsc. Costos OSPF, de las plantillas
 * de interfaz (los dos extremos coinciden). No incluye el laboratorio FRR.
 */
export type NodeRole = "pe" | "p" | "ce" | "pc" | "srv";

export type TopoNode = {
  id: string;
  label: string;
  role: NodeRole;
  company?: "A" | "B";
  x: number;
  y: number;
  sub: string;
};

export const topoNodes: TopoNode[] = [
  { id: "pc-a", label: "PC-A", role: "pc", company: "A", x: 80, y: 72, sub: "10.10.10.10" },
  { id: "ce1", label: "CE1", role: "ce", company: "A", x: 270, y: 72, sub: "AS 65101" },
  { id: "pe1", label: "PE1", role: "pe", x: 490, y: 292, sub: "10.255.255.1" },
  { id: "p", label: "P1", role: "p", x: 760, y: 292, sub: "10.255.255.2" },
  { id: "p2", label: "P2", role: "p", x: 1030, y: 292, sub: "10.255.255.4" },
  { id: "pe2", label: "PE2", role: "pe", x: 1300, y: 292, sub: "10.255.255.3" },
  { id: "ce2", label: "CE2", role: "ce", company: "A", x: 1500, y: 72, sub: "AS 65102" },
  { id: "srv-a", label: "SRV-A", role: "srv", company: "A", x: 1680, y: 72, sub: "10.20.20.10" },
  { id: "pc-b", label: "PC-B", role: "pc", company: "B", x: 80, y: 530, sub: "10.10.10.10" },
  { id: "ce-b1", label: "CE-B1", role: "ce", company: "B", x: 270, y: 530, sub: "AS 65201" },
  { id: "ce-b2", label: "CE-B2", role: "ce", company: "B", x: 1500, y: 530, sub: "AS 65202" },
  { id: "srv-b", label: "SRV-B", role: "srv", company: "B", x: 1680, y: 530, sub: "10.20.20.10" },
];

export type LinkTone = "a" | "b" | "core";

export type StraightLink = {
  id: string;
  a: string;
  b: string;
  tone: LinkTone;
  label?: string;
};

export const straightLinks: StraightLink[] = [
  { id: "pca-ce1", a: "pc-a", b: "ce1", tone: "a" },
  { id: "ce1-pe1", a: "ce1", b: "pe1", tone: "a" },
  { id: "pe1-p", a: "pe1", b: "p", tone: "core", label: "10 · BFD" },
  { id: "p-p2", a: "p", b: "p2", tone: "core", label: "10 · BFD" },
  { id: "p2-pe2", a: "p2", b: "pe2", tone: "core", label: "10 · BFD" },
  { id: "pe2-ce2", a: "pe2", b: "ce2", tone: "a" },
  { id: "ce2-srva", a: "ce2", b: "srv-a", tone: "a" },
  { id: "pcb-ceb1", a: "pc-b", b: "ce-b1", tone: "b" },
  { id: "ceb1-pe1", a: "ce-b1", b: "pe1", tone: "b" },
  { id: "pe2-ceb2", a: "pe2", b: "ce-b2", tone: "b" },
  { id: "ceb2-srvb", a: "ce-b2", b: "srv-b", tone: "b" },
];

/** Atajos que no usa el camino de métrica 31. */
export const bypassLinks = [
  { id: "pe1-p2", a: "pe1", b: "p2", cost: "60", dy: 118 },
  { id: "p-pe2", a: "p", b: "pe2", cost: "90", dy: -118 },
] as const;

export const pathA = ["pc-a", "ce1", "pe1", "p", "p2", "pe2", "ce2", "srv-a"] as const;

export const nodeById = Object.fromEntries(topoNodes.map((node) => [node.id, node]));
