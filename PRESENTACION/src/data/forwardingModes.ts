export type ForwardingModeId = "circuit" | "ip" | "fr" | "atm" | "mpls";

export type ForwardingMode = {
  id: ForwardingModeId;
  label: string;
  identifier: string;
  summary: string;
  edgeNote: string;
};

export const forwardingModes: ForwardingMode[] = [
  {
    id: "circuit",
    label: "Circuitos",
    identifier: "extremos contratados",
    summary: "Camino dedicado durante la sesión. Predecible, rígido al crecer la malla.",
    edgeNote: "Cada sucursal nueva exige otro circuito o estrella hacia la central.",
  },
  {
    id: "ip",
    label: "IP hop-by-hop",
    identifier: "prefijo más largo",
    summary: "Cada salto consulta el destino. Escala en Internet; no distingue clientes con el mismo prefijo.",
    edgeNote: "Sin VRF, dos empresas con 10.20.20.0/24 colisionan en una sola tabla.",
  },
  {
    id: "fr",
    label: "Frame Relay",
    identifier: "DLCI",
    summary: "Circuito virtual con identificador local. El cliente organiza rutas sobre los DLCI disponibles.",
    edgeNote: "El operador provisiona PVC; el enrutamiento de empresa vive sobre esos circuitos.",
  },
  {
    id: "atm",
    label: "ATM",
    identifier: "VPI/VCI",
    summary: "Celdas fijas y QoS fina. IP sobre ATM exigía coordinar dos mapas de la misma red.",
    edgeNote: "Un enlace «directo» para IP podía atravesar varios conmutadores ATM.",
  },
  {
    id: "mpls",
    label: "MPLS",
    identifier: "etiqueta local",
    summary: "Clasificación en el borde; el núcleo conmuta por etiqueta. Habilita L3VPN y TE.",
    edgeNote: "El PE aporta contexto VRF; los P reenvían sin rutas de cliente.",
  },
];
