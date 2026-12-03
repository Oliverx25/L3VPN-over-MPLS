# Referencias

Las cuatro primeras las cita el propio laboratorio. Las de la cabecera MPLS las usa la presentación en `LabelHeader.tsx` y coinciden con el texto de los RFC.

## IETF

- [RFC 2328](https://www.rfc-editor.org/rfc/rfc2328) — OSPF versión 2.
- [RFC 3031](https://www.rfc-editor.org/rfc/rfc3031) — Arquitectura MPLS. LSR, LER, FEC, LSP y penultimate hop popping.
- [RFC 3032](https://www.rfc-editor.org/rfc/rfc3032) — Codificación de la pila. 20 bits de etiqueta, EXP (hoy TC), S y TTL. La etiqueta 3 es implicit null.
- [RFC 3443](https://www.rfc-editor.org/rfc/rfc3443) — Procesamiento del TTL en MPLS.
- [RFC 4364](https://www.rfc-editor.org/rfc/rfc4364) — BGP/MPLS IP VPN. VRF, RD y RT.
- [RFC 5036](https://www.rfc-editor.org/rfc/rfc5036) — LDP.
- [RFC 5462](https://www.rfc-editor.org/rfc/rfc5462) — El campo de 3 bits pasa a llamarse Traffic Class.
- [RFC 5880](https://www.rfc-editor.org/rfc/rfc5880) — BFD.

## Implementación

- [MPLS en RouterOS](https://help.mikrotik.com/docs/spaces/ROS/pages/51200015/MPLS) — MikroTik. LDP, implicit null y la tabla de reenvío en CHR 7.
- [Containerlab](https://containerlab.dev/docs/) — topología, `startup-config` y veth. El YAML de este laboratorio fija `mikrotik/chr:7.24.5`.

## Del repositorio

- `MPLS-EMPRESARIAL-NOS/mpls-nos.clab.yml`
- `MPLS-EMPRESARIAL-NOS/configs/*.rsc`
- `MPLS-EMPRESARIAL-NOS/README.md`
- `MPLS-EMPRESARIAL-NOS/GLOSARIO_Y_EXPLICACION.md`
- `MPLS-EMPRESARIAL-NOS/GUIA_NOS.md`
- `MPLS-EMPRESARIAL-NOS/resultados/aceptacion.txt`
- `PRESENTACION/src/styles/tokens.css` — paleta reutilizada.
