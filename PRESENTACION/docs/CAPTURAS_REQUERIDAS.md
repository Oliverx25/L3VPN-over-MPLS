# Capturas requeridas (pendientes de laboratorio)

La exposición usa **solo** evidencias ya documentadas en `MPLS-EMPRESARIAL-NOS/GUIA_NOS.md` (2026-12-03).

## Ya disponibles (citadas)

- Etiquetas: PE1 push 19+16; P1 swap 19→20; P2 PHP deja 16
- BFD: 1860 / 4665 / 2425 ms; sin BFD 31191 ms

## Pendientes si se quiere enriquecer el anexo visual

Estas capturas **no** se inventaron ni se muestran como hechas:

1. PNG/Wireshark de PE1 `eth2` con EtherType `0x8847` y stack 19/16
2. PNG/Wireshark de P1 `eth3` con swap 19→20
3. PNG/Wireshark de P2 `eth2` tras PHP (solo 16)
4. Captura de pantalla Grafana `:3001` (Operación) con FIB de etiquetas
5. Salida REST de `/routing/bfd` mostrando sesión Up en enlace costo 10
6. Foto/log de `RouterOS ready` en los ocho CHR tras `containerlab deploy`

Procedimiento: casos CP-10 y ensayo BFD en `GUIA_EJECUCION_Y_PRUEBAS.md` / `GUIA_NOS.md`.
