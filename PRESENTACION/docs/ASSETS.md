# Assets

## Tipografías

- `@fontsource/source-sans-3` (400/600/700)
- `@fontsource/ibm-plex-mono` (400/500)

Empaquetadas con Vite; no se cargan desde Google Fonts en runtime.

## Iconografía

| Archivo | Procedencia |
| --- | --- |
| `src/assets/icons/node-pe.svg` | SVG propio (rectángulo PE) |
| `src/assets/icons/node-p.svg` | SVG propio (rectángulo P) |
| `src/assets/icons/node-ce.svg` | SVG propio (rectángulo CE) |
| `src/components/diagrams/NetworkIcons.tsx` | Iconos inline propios |
| Diagramas SVG en `TopologyNOS`, `BfdConvergence`, `LabelHeader`, `ForwardingEvolution` | Generados para esta presentación |

No se usan packs de iconos de terceros ni emojis.

## Capturas de auditoría

- `audit/before/` — baseline previo al rediseño V2 (no regenerar)
- `audit/after/` — capturas tras el rediseño (`node scripts/capture-slides.mjs after`)
