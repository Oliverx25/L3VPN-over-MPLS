# Validación técnica del prototipo

Fuente única de la implementación: `MPLS-EMPRESARIAL-NOS`. No se usaron cifras de `MPLS-EMPRESARIAL` ni de `MPLS-BASICO`.

## Qué se abrió

| Dato en pantalla | Fuente leída |
| --- | --- |
| Nodos, enlaces, imagen `mikrotik/chr:7.24.5`, gestión `172.20.22.0/24` | `mpls-nos.clab.yml` |
| Loopbacks `10.255.255.1`–`.4` | `configs/pe1.rsc`, `p.rsc`, `pe2.rsc`, `p2.rsc` |
| LAN A y B `10.10.10.10` y `10.20.20.10` | `configs/ce1.rsc`, `ce2.rsc`, `ce-b1.rsc`, `ce-b2.rsc` y el README |
| AS 65101, 65102, 65201, 65202 y operador 65000 | los mismos `.rsc` |
| Costos OSPF 10, 60 y 90, y `use-bfd=yes` solo en los tres enlaces de costo 10 | plantillas OSPF de PE1, P1, P2 y PE2. Los dos extremos coinciden |
| Métrica instalada 31 por `10.0.12.1` en ether3 | `README.md`, `GLOSARIO_Y_EXPLICACION.md`, `resultados/aceptacion.txt` |
| Camino PE1 → P1 → P2 → PE2 | `README.md` |
| Push 19 + VPN 16 con S, swap a 20 + 16, PHP con solo 16 | `resultados/aceptacion.txt` líneas 30–33 y `GUIA_NOS.md` sección «Captura de etiquetas» |
| TTL externo 62 y, tras P1, 61. VPN 16 sin cambio de valor | `GUIA_NOS.md` |
| Implicit-null, etiqueta reservada 3, no viaja | `GLOSARIO_Y_EXPLICACION.md` y `GUIA_NOS.md`. Reserva definida en RFC 3032 |
| Etiquetas no fijas en los `.rsc` | `GUIA_NOS.md`: las asigna la imagen. Los `.rsc` no contienen 19, 20 ni 16 |

La empresa B, en la misma muestra del colector, llevó transporte 19 y VPN 17. El prototipo sigue solo el pedido de A. No se dibuja la 17.

## Qué no se rehízo en esta sesión

No hay `.pcap` ni `.pcapng` en el laboratorio. Los valores 19, 20, 16 y los TTL salen del registro escrito de la captura del 2026-12-03 (`GUIA_NOS.md` y `resultados/aceptacion.txt`), no de una decodificación nueva de tramas.

Tampoco se volvió a desplegar Containerlab ni se consultó Grafana en vivo. La observabilidad queda para la segunda fase.

## Distinción modelo / medición

| Escena | Qué es |
| --- | --- |
| Cabecera de 32 bits en la apertura | Modelo. RFC 3032. El campo de 3 bits se llama TC desde RFC 5462. |
| Topología, direcciones, costos, métrica 31 | Implementación configurada y métrica registrada. |
| 19, 20, 16, TTL 62 y 61 | Medición del 2026-12-03. Pueden cambiar si la imagen reasigna etiquetas. |

## Reservado para el video completo, ya leído y no mostrado aún

VRF `CUST` / `CUST_B`, RD `65000:1`, `65000:201`, `65000:202`, RT `65000:100` y `65000:200`, MP-iBGP entre `10.255.255.1` y `10.255.255.3`, LDP con LSR-ID en la loopback, BFD negociado a 200 ms × 5, cortes a métrica 71 en 1860 ms, 4665 ms y 2425 ms, y el corte sin BFD en 31191 ms. Esas cifras están en `GUIA_NOS.md` y `resultados/aceptacion.txt`. No aparecen en el prototipo.
