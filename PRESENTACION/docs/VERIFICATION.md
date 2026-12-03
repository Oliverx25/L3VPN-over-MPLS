# Verificación (ejecutada)

Fecha: 2026-12-03

## Auditoría previa

- Preview V1 en `:4173`
- Capturas `audit/before/{1920x1080,1280x720}/` (39 main + 7 annex)
- Contact sheets HTML
- Informe: `audit/before/AUDIT_REPORT.md`
- Inspección visual de capturas renderizadas (portada, objetivos, evolución, PHP, anexo)

## Validación V2

| Comando | Resultado |
| --- | --- |
| `npm run build` | OK |
| `npm run lint` | OK (`oxlint`) |
| `npm run preview -- --host 127.0.0.1 --port 4173` | OK |
| `node scripts/capture-slides.mjs after …` | OK → `audit/after/` |

## Conteos

| Modo | Slides |
| --- | ---: |
| Main | 50 |
| Annex | 6 |

## Inspección visual after (muestra leída con capturas 1920×1080)

| Slide | Observación |
| --- | --- |
| `main-01` | Portada a pantalla completa; MPLS dominante; ESCOM·IPN; sin meta 16:9; malla vectorial |
| `main-02` | Separador de capítulo oscuro |
| `main-08` | ForwardingEvolution en modo circuitos + ventaja/limitación |
| `main-15` | Diagrama FEC → etiqueta → LSP |
| `main-22` | PacketJourney: topo + stack + tabla + controles |
| `main-38` | TopologyNOS con 12 nodos, costos, BFD y enlaces srv |
| `main-46` | Gráfica BFD con cifras GUIA_NOS.md y caveat |
| `annex-03` | Solo comandos `mpls-nos.clab.yml` (sin vtysh/FRR) |

## No ejecutado

- Despliegue ContainerLab / ensayos en routers CHR
- Regeneración de `audit/before/`
- Ventana presentador en segundo monitor (panel lateral sí)
