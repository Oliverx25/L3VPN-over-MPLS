/**
 * Evidencias experimentales documentadas en GUIA_NOS.md (2026-12-03).
 * No inventar valores adicionales.
 */

export const labelCapture = {
  date: "2026-12-03",
  flow: "10.10.10.10 → 10.20.20.10 · camino principal",
  source: "GUIA_NOS.md · caso CP-10",
  hops: [
    {
      where: "PE1 eth2 (ether3 → P1)",
      operation: "PUSH",
      detail: "Etiqueta 19 (transporte) + etiqueta 16 (VPN, S=1), TTL 62",
      labels: [19, 16],
    },
    {
      where: "P1 eth3 (ether4 → P2)",
      operation: "SWAP",
      detail: "Externa 19 → 20, TTL 61; VPN 16 sin cambio",
      labels: [20, 16],
    },
    {
      where: "P2 eth2 (ether3 → PE2)",
      operation: "PHP",
      detail: "Solo queda etiqueta 16 con S=1 (impl-null de transporte)",
      labels: [16],
    },
  ],
  note: "Valores asignados por esta imagen CHR; el tablero los lee de la FIB en cada muestra.",
} as const;

export const bfdConvergence = {
  date: "2026-12-03",
  source: "GUIA_NOS.md · ensayo-bfd.py",
  samplesBfdMs: [1860, 4665, 2425],
  withoutBfdMs: 31191,
  averageBfdMs: 2983,
  reductionPct: 90.4,
  caveat:
    "Tres muestras de laboratorio; no constituyen SLA. Un intento de 304 ms se descartó porque apagar use-bfd ya había movido la ruta.",
} as const;

export const deployCommands = {
  deploy: "containerlab deploy -t mpls-nos.clab.yml",
  destroy: "containerlab destroy -t mpls-nos.clab.yml --cleanup",
  grafana: "cd observabilidad && docker compose up -d",
  healthA: "docker exec clab-mpls-nos-pc-a python3 /opt/pedidos/cliente.py salud",
  healthB: "docker exec clab-mpls-nos-pc-b python3 /opt/pedidos/cliente.py salud",
  bfdTrial: "python3 scripts/ensayo-bfd.py 3",
  noteAccess:
    "Los routers son MikroTik CHR: no usar vtysh. Gestión REST/API con admin/admin (o ROS_USUARIO/ROS_CLAVE).",
} as const;
