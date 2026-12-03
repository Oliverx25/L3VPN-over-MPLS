/**
 * Datos verificados exclusivamente contra MPLS-EMPRESARIAL-NOS.
 * Fuentes: mpls-nos.clab.yml, GUIA_NOS.md (2026-12-03), configs/*.rsc.
 * No mezclar con MPLS-CORP ni MPLS-EMPRESARIAL.
 */

export const nosLab = {
  id: "mpls-nos",
  folder: "MPLS-EMPRESARIAL-NOS",
  topologyFile: "mpls-nos.clab.yml",
  image: "mikrotik/chr:7.24.5",
  kind: "mikrotik_chr",
  management: {
    network: "mpls-nos-mgmt",
    subnet: "172.20.22.0/24",
  },
  grafana: "http://127.0.0.1:3001",
  nodes: {
    total: 12,
    routers: 8,
    endpoints: 4,
  },
  virtualization: {
    nested: "QEMU dentro de contenedor ContainerLab",
    acceleration: "TCG (sin /dev/kvm en el anfitrión documentado)",
    license: "CHR free · límite ~1 Mbit/s por interfaz",
  },
  protocolsImplemented: [
    "OSPF",
    "LDP",
    "MP-iBGP VPNv4",
    "eBGP PE–CE",
    "BFD",
  ],
  notImplemented: [
    "RSVP-TE",
    "Segment Routing / SR-MPLS (mencionado solo como evolución posible)",
    "Cifrado extremo a extremo",
    "Nokia SR OS",
  ],
  as: {
    core: 65000,
    ce: [65101, 65102, 65201, 65202],
  },
  loopbacks: {
    pe1: "10.255.255.1",
    p: "10.255.255.2",
    pe2: "10.255.255.3",
    p2: "10.255.255.4",
  },
  vrf: {
    cust: { rt: "65000:100", rd: "65000:1" },
    custB: { rt: "65000:200", rdPe1: "65000:201", rdPe2: "65000:202" },
  },
  overlappingLan: ["10.10.10.0/24", "10.20.20.0/24"],
  uniquePrefixB: "10.202.20.10/32",
  linkCosts: {
    primaryHops: [10, 10, 10],
    pe1P2: 60,
    pPe2: 90,
    rosMetricPrimary: 31,
    rosMetricBackup71: 71,
    rosMetricBackup101: 101,
  },
  bfd: {
    links: "Solo enlaces de costo 10",
    negotiated: {
      desiredTxMs: 200,
      requiredMinRxMs: 200,
      multiplier: 5,
      holdS: 1,
    },
    note: "RouterOS 7.24.5 no expone intervalo configurable como FRR 300 ms × 3",
  },
  mtu: {
    clabLink: 1600,
    chrActualEthernet: 1500,
  },
} as const;

export type NosLab = typeof nosLab;
