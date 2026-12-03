# Design system V2

Dirección: editorial suizo + Cisco Live + Keynote.

## Lienzo

- Resolución de diseño: **1920×1080**
- Escalado: `SlideCanvas` aplica `transform: scale(...)` proporcional al viewport
- No hay tarjeta flotante dentro de una UI de dashboard

## Color

| Token | Hex | Uso |
| --- | --- | --- |
| `--bg` | `#FAFAFA` | Fondo de proyección |
| `--ink` | `#111827` | Texto principal |
| `--muted` | `#64748B` | Secundario |
| `--primary` | `#2563EB` | Transporte / PE / énfasis |
| `--service` | `#0D9488` | VPN / acceso / servicio |
| `--labels` | `#D97706` | Etiquetas / P / alertas suaves |
| `--bg-dark` | `#111827` | Separadores de capítulo |

## Tipografía

- **Source Sans 3** — títulos y cuerpo
- **IBM Plex Mono** — métricas, comandos, refs
- Portada MPLS ~148px; títulos 56–68px; cuerpo 28–34px

## Prohibido

- Emojis
- Glassmorphism / degradados decorativos
- Sombras ornamentales
- Grids de 3 tarjetas `flex:1`
- Barras de navegación permanentes en modo exposición
- Estética dashboard

## Modo exposición

- Chrome oculto por defecto
- Mostrar con **H** o al acercar el cursor a los bordes
- Indicador mínimo `M01` / `A01`
- Notas del presentador: **N** (panel lateral, no tapa el lienzo a pantalla completa del stage)

## Contenido

- Una idea por slide
- ~20–50 palabras visibles en slides conceptuales
- Profundidad en `notes`
- Laboratorio exclusivo: **MPLS-EMPRESARIAL-NOS**
