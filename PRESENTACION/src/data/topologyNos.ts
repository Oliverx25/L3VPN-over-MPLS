/**
 * Topología MPLS-EMPRESARIAL-NOS derivada de mpls-nos.clab.yml + GUIA_NOS.md.
 * Coordenadas pensadas para SVG 1600×900 (área útil del lienzo).
 */

export type NosNodeRole = "pe" | "p" | "ce" | "pc" | "srv";

export type NosNode = {
  id: string;
  label: string;
  role: NosNodeRole;
  mgmt: string;
  x: number;
  y: number;
  company?: "A" | "B";
};

export type NosLink = {
  id: string;
  a: string;
  b: string;
  aPort: string;
  bPort: string;
  cost?: number;
  bfd?: boolean;
  layer: "access" | "core" | "lan";
  addrs?: string;
};

export const nosNodes: NosNode[] = [
  { id: "pc-a", label: "PC-A", role: "pc", mgmt: "172.20.22.31", x: 80, y: 220, company: "A" },
  { id: "ce1", label: "CE1", role: "ce", mgmt: "172.20.22.21", x: 260, y: 220, company: "A" },
  { id: "pe1", label: "PE1", role: "pe", mgmt: "172.20.22.11", x: 480, y: 320 },
  { id: "p", label: "P1", role: "p", mgmt: "172.20.22.12", x: 720, y: 200 },
  { id: "p2", label: "P2", role: "p", mgmt: "172.20.22.14", x: 960, y: 440 },
  { id: "pe2", label: "PE2", role: "pe", mgmt: "172.20.22.13", x: 1200, y: 320 },
  { id: "ce2", label: "CE2", role: "ce", mgmt: "172.20.22.22", x: 1420, y: 220, company: "A" },
  { id: "srv-a", label: "SRV-A", role: "srv", mgmt: "172.20.22.33", x: 1580, y: 220, company: "A" },
  { id: "pc-b", label: "PC-B", role: "pc", mgmt: "172.20.22.32", x: 80, y: 520, company: "B" },
  { id: "ce-b1", label: "CE-B1", role: "ce", mgmt: "172.20.22.23", x: 260, y: 520, company: "B" },
  { id: "ce-b2", label: "CE-B2", role: "ce", mgmt: "172.20.22.24", x: 1420, y: 520, company: "B" },
  { id: "srv-b", label: "SRV-B", role: "srv", mgmt: "172.20.22.34", x: 1580, y: 520, company: "B" },
];

export const nosLinks: NosLink[] = [
  {
    id: "pc-a-ce1",
    a: "pc-a",
    b: "ce1",
    aPort: "eth1",
    bPort: "ether3",
    layer: "lan",
    addrs: "10.10.10.10/24 — 10.10.10.1/24",
  },
  {
    id: "ce1-pe1",
    a: "ce1",
    b: "pe1",
    aPort: "ether2",
    bPort: "ether2",
    layer: "access",
    addrs: "192.168.1.1/31 — 192.168.1.0/31",
  },
  {
    id: "pe1-p",
    a: "pe1",
    b: "p",
    aPort: "ether3",
    bPort: "ether2",
    cost: 10,
    bfd: true,
    layer: "core",
    addrs: "10.0.12.0/31 — 10.0.12.1/31",
  },
  {
    id: "pe1-p2",
    a: "pe1",
    b: "p2",
    aPort: "ether4",
    bPort: "ether4",
    cost: 60,
    layer: "core",
    addrs: "10.0.14.0/31 — 10.0.14.1/31",
  },
  {
    id: "p-p2",
    a: "p",
    b: "p2",
    aPort: "ether4",
    bPort: "ether2",
    cost: 10,
    bfd: true,
    layer: "core",
    addrs: "10.0.24.0/31 — 10.0.24.1/31",
  },
  {
    id: "p-pe2",
    a: "p",
    b: "pe2",
    aPort: "ether3",
    bPort: "ether2",
    cost: 90,
    layer: "core",
    addrs: "10.0.23.0/31 — 10.0.23.1/31",
  },
  {
    id: "p2-pe2",
    a: "p2",
    b: "pe2",
    aPort: "ether3",
    bPort: "ether4",
    cost: 10,
    bfd: true,
    layer: "core",
    addrs: "10.0.43.0/31 — 10.0.43.1/31",
  },
  {
    id: "pe2-ce2",
    a: "pe2",
    b: "ce2",
    aPort: "ether3",
    bPort: "ether2",
    layer: "access",
    addrs: "192.168.2.0/31 — 192.168.2.1/31",
  },
  {
    id: "ce2-srv-a",
    a: "ce2",
    b: "srv-a",
    aPort: "ether3",
    bPort: "eth1",
    layer: "lan",
    addrs: "10.20.20.1/24 — 10.20.20.10/24",
  },
  {
    id: "pc-b-ce-b1",
    a: "pc-b",
    b: "ce-b1",
    aPort: "eth1",
    bPort: "ether3",
    layer: "lan",
    addrs: "10.10.10.10/24 — 10.10.10.1/24",
  },
  {
    id: "ce-b1-pe1",
    a: "ce-b1",
    b: "pe1",
    aPort: "ether2",
    bPort: "ether5",
    layer: "access",
    addrs: "192.168.11.1/31 — 192.168.11.0/31",
  },
  {
    id: "pe2-ce-b2",
    a: "pe2",
    b: "ce-b2",
    aPort: "ether5",
    bPort: "ether2",
    layer: "access",
    addrs: "192.168.12.0/31 — 192.168.12.1/31",
  },
  {
    id: "ce-b2-srv-b",
    a: "ce-b2",
    b: "srv-b",
    aPort: "ether3",
    bPort: "eth1",
    layer: "lan",
    addrs: "10.20.20.1/24 — 10.20.20.10/24",
  },
];

/** Camino principal documentado: PE1 → P1 → P2 → PE2 (métrica ROS 31). */
export const primaryCorePath = ["pe1", "p", "p2", "pe2"] as const;

/** Camino de captura de etiquetas empresa A: pc-a → … → srv-a */
export const labelCapturePath = ["pc-a", "ce1", "pe1", "p", "p2", "pe2", "ce2", "srv-a"] as const;
