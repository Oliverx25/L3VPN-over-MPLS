/**
 * Tokens heredados de PRESENTACION/src/styles/tokens.css.
 * El video separa al operador (tinta) de los clientes: en la presentación
 * el PE usa el mismo azul que la empresa A. Aquí el PE es tinta clara
 * y el azul queda solo para A, para no confundir el borde con el cliente.
 */
export const theme = {
  bg: "#111827",
  bgLift: "#1b2433",
  ink: "#fafafa",
  muted: "#94a3b8",
  faint: "#64748b",
  line: "#334155",
  clientA: "#2563eb",
  clientB: "#0d9488",
  transport: "#d97706",
  vpn: "#2dd4bf",
  chassis: "#0f172a",
} as const;
