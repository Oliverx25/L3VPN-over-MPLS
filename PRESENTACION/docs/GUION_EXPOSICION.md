# Guion de exposición · MPLS / L3VPN (V2)

Duración orientativa: 35–45 minutos + anexo bajo demanda.

Laboratorio exclusivo: **MPLS-EMPRESARIAL-NOS** (MikroTik CHR 7.24.5).

## Apertura (cap. 1)

1. Portada: problema del proveedor con LAN solapadas.
2. Objetivo: comprender / explicar / demostrar / limitar.
3. Pregunta guía: dos empresas, misma `10.20.20.10`.

## Evolución (cap. 2)

1. Separador oscuro.
2. **ForwardingEvolution** en vivo: circuitos → IP → FR → ATM → MPLS.
3. Timeline RFC (solo fechas documentadas).
4. Cierre: MPLS hoy = servicios, no solo velocidad.

## Fundamentos (cap. 3)

Vocabulario: FEC, LSP, LER/PE, LSR/P, RIB/FIB/LIB/LFIB, significado local.

## Funcionamiento (cap. 4)

1. Cabecera 32 bits.
2. PUSH / SWAP / POP.
3. **PacketJourney** conceptual.
4. PHP.
5. **PacketJourney NOS** con 19 / 20 / 16 (si el tiempo apremia, saltar a evidencias).

## Protocolos (cap. 5)

Stack NOS: OSPF + BFD, LDP, MP-iBGP, eBGP. RSVP-TE / SR fuera.

## L3VPN (cap. 6)

Modelo peer, animación VRF/RD/RT con datos NOS, seguridad (separación ≠ cifrado).

## Implementación NOS (cap. 7)

Topología completa, VRF, métricas 31/71/101, deploy, límites (TCG, free 1 Mbit/s).

## Evidencias (cap. 8)

1. Tabla de captura 2026-12-03.
2. Chart BFD: 1.860 / 4.665 / 2.425 s vs 31.191 s · ~90.4 %.

## Conclusiones (cap. 9)

Tres ideas + alcance + preguntas.

## Anexo (bajo demanda)

Deploy ContainerLab, acceso CHR (**no vtysh**), bibliografía.
