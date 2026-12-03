# Presentación web · MPLS y L3VPN (V2)

Exposición académica 16:9 con lienzo **1920×1080** escalado proporcionalmente.

Fuente de práctica exclusiva en la narrativa: **MPLS-EMPRESARIAL-NOS** (MikroTik CHR 7.24.5).

## Ejecutar

```bash
cd PRESENTACION
npm install
npm run dev
```

Build y preview:

```bash
npm run build
npm run preview
```

## Controles

| Tecla | Acción |
| --- | --- |
| ← → · Espacio · PageUp/Down | Navegar (ignorado si el foco está en controles del slide) |
| Home / End | Primera / última |
| F | Pantalla completa |
| H | Mostrar/ocultar chrome |
| I | Índice |
| N | Panel del presentador (notas + siguiente + timer) |
| A | Alternar anexo |

URL: `?mode=main|annex&slide=N`

## Captura de auditoría

Con el preview en marcha:

```bash
npm run preview -- --host 127.0.0.1 --port 4173
node scripts/capture-slides.mjs after http://127.0.0.1:4173
```

`audit/` está en `.gitignore`. No regenerar `audit/before/`.

## Estructura

```
src/content/chapters/   diapositivas por capítulo
src/data/               nosLab, topology, evidence
src/components/         Deck, SlideCanvas, diagramas
src/styles/             tokens, canvas, deck, layouts, diagrams
docs/                   design system, guion, verificación
```

## Documentación

- [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)
- [GUION_EXPOSICION.md](docs/GUION_EXPOSICION.md)
- [ASSETS.md](docs/ASSETS.md)
- [CAPTURAS_REQUERIDAS.md](docs/CAPTURAS_REQUERIDAS.md)
- [VERIFICATION.md](docs/VERIFICATION.md)
