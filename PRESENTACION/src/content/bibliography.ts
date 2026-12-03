export type Reference = {
  id: string;
  title: string;
  issuer: string;
  url: string;
  note?: string;
};

/** Solo fuentes oficiales usadas o citadas en la exposición. */
export const bibliography: Reference[] = [
  {
    id: "rfc3031",
    title: "RFC 3031 — Multiprotocol Label Switching Architecture",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc3031",
  },
  {
    id: "rfc3032",
    title: "RFC 3032 — MPLS Label Stack Encoding",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc3032",
  },
  {
    id: "rfc5462",
    title: "RFC 5462 — MPLS Label Stack Entry: EXP Field Renamed to Traffic Class Field",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc5462",
  },
  {
    id: "rfc3443",
    title: "RFC 3443 — TTL Processing in MPLS Networks",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc3443",
  },
  {
    id: "rfc5036",
    title: "RFC 5036 — LDP Specification",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc5036",
    note: "Obsoleta RFC 3036; LDP vigente en el laboratorio NOS.",
  },
  {
    id: "rfc4364",
    title: "RFC 4364 — BGP/MPLS IP Virtual Private Networks (VPNs)",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc4364",
    note: "Obsoleta RFC 2547.",
  },
  {
    id: "rfc8029",
    title: "RFC 8029 — Detecting MPLS Data-Plane Failures",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc8029",
    note: "OAM / LSP Ping; obsoleta RFC 4379.",
  },
  {
    id: "rfc4271",
    title: "RFC 4271 — A Border Gateway Protocol 4 (BGP-4)",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc4271",
  },
  {
    id: "rfc4760",
    title: "RFC 4760 — Multiprotocol Extensions for BGP-4",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc4760",
  },
  {
    id: "rfc2328",
    title: "RFC 2328 — OSPF Version 2",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc2328",
  },
  {
    id: "rfc3209",
    title: "RFC 3209 — RSVP-TE: Extensions to RSVP for LSP Tunnels",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc3209",
    note: "Citado como no implementado en el laboratorio NOS.",
  },
  {
    id: "rfc3270",
    title: "RFC 3270 — MPLS Support of Differentiated Services",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc3270",
  },
  {
    id: "rfc5920",
    title: "RFC 5920 — Security Framework for MPLS and GMPLS Networks",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc5920",
  },
  {
    id: "rfc8402",
    title: "RFC 8402 — Segment Routing Architecture",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc8402",
    note: "Evolución posible; no configurado en NOS.",
  },
  {
    id: "rfc8660",
    title: "RFC 8660 — Segment Routing with the MPLS Data Plane",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc8660",
  },
  {
    id: "rfc1953",
    title: "RFC 1953 — Ipsilon Flow Management Protocol Specification for IPv4 Version 1.0",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc1953",
  },
  {
    id: "rfc2105",
    title: "RFC 2105 — Cisco Systems' Tag Switching Architecture Overview",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc2105",
  },
  {
    id: "rfc2547",
    title: "RFC 2547 — BGP/MPLS VPNs",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc2547",
    note: "Obsoleto por RFC 4364; contexto histórico.",
  },
  {
    id: "rfc2702",
    title: "RFC 2702 — Requirements for Traffic Engineering Over MPLS",
    issuer: "IETF / RFC Editor",
    url: "https://www.rfc-editor.org/rfc/rfc2702",
  },
  {
    id: "containerlab",
    title: "Containerlab — documentación oficial",
    issuer: "srl-labs",
    url: "https://containerlab.dev/",
  },
  {
    id: "clab-chr",
    title: "Containerlab — kind mikrotik_chr",
    issuer: "srl-labs",
    url: "https://containerlab.dev/manual/kinds/mikrotik_chr/",
  },
  {
    id: "mikrotik-mpls",
    title: "MikroTik RouterOS — MPLS Overview",
    issuer: "MikroTik",
    url: "https://help.mikrotik.com/docs/spaces/ROS/pages/40992794/MPLS+Overview",
  },
  {
    id: "lab-repo",
    title: "L3VPN-over-MPLS — laboratorio NOS",
    issuer: "Repositorio del proyecto",
    url: "https://github.com/Oliverx25/L3VPN-over-MPLS",
  },
];
