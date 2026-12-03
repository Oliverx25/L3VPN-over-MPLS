# MPLS-EMPRESARIAL-NOS · video

Prototipo audiovisual del laboratorio MikroTik CHR. Remotion 4, React y TypeScript. La narración sale de la voz Paulina de macOS. No usa APIs de video ni de voz de pago.

Esta fase es un corte de 57.5 segundos: apertura, topología real y las operaciones push, swap y PHP con las etiquetas medidas el 2026-12-03. El video de 8 a 12 minutos se produce después de aprobar este corte.

## Requisitos

- Node.js 20.19 o superior.
- macOS, solo si se vuelve a generar la voz (`say`, `afconvert`, `ffmpeg`).
- Unos 8 GB de RAM. El render del prototipo usa dos procesos.

## Comandos

```bash
npm install
npm run studio
```

En Studio, la composición del corte es `MPLSNOS`. Las tres escenas también se abren solas: `MPLSNOS-Intro`, `MPLSNOS-Topologia` y `MPLSNOS-Operaciones`.

```bash
npm run render:prototipo
```

Ese comando escribe `out/MPLS-EMPRESARIAL-NOS-prototipo.mp4` (H.264, 1920×1080, 30 fps). El nombre `out/MPLS-EMPRESARIAL-NOS.mp4` queda reservado para el video completo.

## Narración y subtítulos

| Pieza | Ruta |
| --- | --- |
| Voz por escena | `public/narracion/prototipo/` |
| Subtítulos del montaje | `public/subtitulos/prototipo.srt` |
| Guion, storyboard, diseño, validación y referencias | `produccion/` |
| Volver a sintetizar la voz | `scripts/narrar-prototipo.sh` |

Los subtítulos también van quemados en el cuadro. El SRT usa los mismos textos, con el tiempo ya corrido al montaje, descontando los dos fundidos de 12 cuadros.

## Qué no se toca

Los laboratorios y `PRESENTACION/` no forman parte de este proyecto. Los datos de pantalla salen de `MPLS-EMPRESARIAL-NOS` y están anotados en `produccion/VALIDACION-TECNICA.md`.
