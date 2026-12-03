/** Datos verificados contra los YAML y guías del repositorio L3VPN-over-MPLS. */

export type LabProject = {
  id: string;
  folder: string;
  topologyFile: string;
  objective: string;
  complexity: "referencia" | "exposición" | "variante NOS";
  nodes: number;
  management: string;
  nos: string;
  protocols: string[];
  features: string[];
  tests: string[];
  implemented: string[];
  notImplemented: string[];
  measured?: { label: string; value: string; source: string }[];
};

export const projects: LabProject[] = [
  {
    id: "corp",
    folder: "MPLS-CORP",
    topologyFile: "mpls-corp.clab.yml",
    objective:
      "Laboratorio mínimo de L3VPN: un cliente, dos sedes, un P. Enseña push, PHP y el aislamiento básico por VRF.",
    complexity: "referencia",
    nodes: 5,
    management: "172.20.20.0/24",
    nos: "FRRouting (PE/P) + Alpine (CE)",
    protocols: ["OSPF", "LDP", "MP-iBGP VPNv4", "rutas estáticas en VRF"],
    features: [
      "VRF CUST (tabla 100)",
      "RD 65000:1 · RT 65000:100",
      "Un solo P con PHP",
      "LAN en loopback de cada CE",
    ],
    tests: [
      "Vecinos OSPF Full",
      "Sesiones LDP",
      "Ruta VPNv4 importada",
      "Ping CE1↔CE2",
      "Captura: 2 etiquetas a la entrada de P, 1 a la salida",
    ],
    implemented: [
      "Topología de 5 nodos",
      "OSPF + LDP + VPNv4",
      "Una VRF",
      "Guía y glosario",
    ],
    notImplemented: [
      "Segunda empresa",
      "Camino de respaldo",
      "BFD",
      "Aplicación HTTP",
      "Grafana",
    ],
  },
  {
    id: "empresa",
    folder: "MPLS-EMPRESARIAL",
    topologyFile: "mpls-empresa.clab.yml",
    objective:
      "Exposición completa: dos empresas con LAN solapadas, segundo P, eBGP, BFD, API de pedidos y tablero Grafana.",
    complexity: "exposición",
    nodes: 12,
    management: "172.20.21.0/24",
    nos: "FRRouting (8 routers) + Python Alpine (PC/SRV)",
    protocols: ["OSPF", "LDP", "MP-iBGP VPNv4", "eBGP PE–CE", "BFD"],
    features: [
      "VRF CUST y CUST_B",
      "Camino principal costo 30 y respaldos 70/100",
      "API de pedidos con idempotencia",
      "Observabilidad Prometheus + Grafana",
    ],
    tests: ["CP-01 a CP-16 en GUIA_EJECUCION_Y_PRUEBAS.md", "ensayo-bfd.sh"],
    implemented: [
      "12 nodos Containerlab",
      "Dos VRF con IP idénticas",
      "BFD 300 ms × 3 en camino principal",
      "Grafana (puerto 3000)",
      "Capturas y casos documentados",
    ],
    notImplemented: [
      "QoS bajo congestión (opción B del plan)",
      "Doble acceso a dos PE",
      "Inter-AS",
      "Segment Routing",
    ],
    measured: [
      {
        label: "Cambio de ruta OSPF solo",
        value: "32 563 ms",
        source: "GUIA_EJECUCION_Y_PRUEBAS.md · CP-14 (30 nov 2026)",
      },
      {
        label: "Cambio de ruta OSPF+BFD",
        value: "1 051 ms",
        source: "GUIA_EJECUCION_Y_PRUEBAS.md · CP-14 (30 nov 2026)",
      },
      {
        label: "Recuperación /salud con BFD",
        value: "1 269 ms",
        source: "GUIA_EJECUCION_Y_PRUEBAS.md · CP-14",
      },
    ],
  },
  {
    id: "nos",
    folder: "MPLS-EMPRESARIAL-NOS",
    topologyFile: "mpls-nos.clab.yml",
    objective:
      "Misma lógica de servicio sobre MikroTik CHR 7.24.5. No sustituye al laboratorio FRR; demuestra portabilidad del diseño.",
    complexity: "variante NOS",
    nodes: 12,
    management: "172.20.22.0/24",
    nos: "MikroTik CHR 7.24.5 (8 routers) + Python Alpine",
    protocols: ["OSPF", "LDP", "MP-iBGP VPNv4", "eBGP", "BFD"],
    features: [
      "Misma topología lógica que EMPRESARIAL",
      "Grafana en 127.0.0.1:3001",
      "Licencia CHR free (1 Mbit/s por interfaz)",
      "Ejecución con TCG (sin /dev/kvm)",
    ],
    tests: [
      "cliente.py salud / sonda",
      "prefijo-no-autorizado.py",
      "ensayo-bfd.py",
      "Captura EtherType 0x8847 documentada (3 dic 2026)",
    ],
    implemented: [
      "YAML mpls-nos.clab.yml",
      "Configs .rsc",
      "Colector REST + Grafana",
      "Captura push/swap/PHP con etiquetas 19/20/16",
    ],
    notImplemented: [
      "Nokia SR OS / SR Linux (sin imagen ni licencia en la VM)",
      "KVM anidado",
      "SR-MPLS (mencionado como evolución posible)",
      "Temporizador BFD idéntico al de FRR",
    ],
    measured: [
      {
        label: "Cambio de ruta con BFD (3 muestras)",
        value: "1860 / 4665 / 2425 ms",
        source: "GUIA_NOS.md",
      },
      {
        label: "Mismo corte sin BFD (tras Full)",
        value: "31 191 ms",
        source: "GUIA_NOS.md",
      },
      {
        label: "Métricas OSPF principal / atajo / lejano",
        value: "31 / 71 / 101 (RouterOS suma +1 de loopback)",
        source: "GUIA_NOS.md",
      },
    ],
  },
];
