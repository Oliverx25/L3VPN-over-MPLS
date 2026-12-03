# Sistema de diseño

Documental técnico, no tablero. Mucho campo vacío, un solo sujeto por escena, tipografía grande y diagramas de línea.

## Color

Tomados de `PRESENTACION/src/styles/tokens.css`, con un ajuste: en la presentación el PE y la empresa A comparten el azul. En el video el PE es tinta clara, para que el azul nombre solo al cliente.

| Uso | Hex | Dónde |
| --- | --- | --- |
| Fondo | `#111827` | Campo de cada escena |
| Tinta | `#fafafa` | Títulos y PE |
| Texto secundario | `#94a3b8` | Créditos, loopbacks |
| Empresa A | `#2563eb` | Acceso, LAN y el paquete A |
| Empresa B | `#0d9488` | Acceso y LAN de B |
| Transporte | `#d97706` | Etiqueta externa y routers P |
| VPN | `#2dd4bf` | Etiqueta de servicio |
| Chasis | `#0f172a` | Relleno del equipo |

No hay gradientes de estado, semáforos ni tarjetas. El único fondo es un resplandor radial muy bajo, para que el campo no quede plano.

## Tipografía

Cargadas con `@remotion/google-fonts`, subconjunto latino.

| Papel | Familia | Uso |
| --- | --- | --- |
| Título | Source Serif 4, 600 | MPLS, PUSH, SWAP, PHP |
| Tesis | Source Serif 4, itálica 400 | Una frase, no un párrafo |
| Texto | Source Sans 3 | Kickers y subtítulos |
| Dato | IBM Plex Mono | Direcciones, métrica, bits |

El título de apertura va a 188 px. Las operaciones, a 132 px. El subtítulo quemado, a 40 px, sin caja.

## Equipos

El ícono es un chasis vectorial: rectángulo, puertos y un indicador. El host y el servidor llevan un recuadro interior en lugar de puertos. Los trazos están en `src/components/TopologyDiagram.tsx` y, como archivo suelto, en `public/graficos/`.

## Movimiento

Entradas con curva `0.16, 1, 0.3, 1`. El viaje de la pila y del paquete es continuo, sin rebotes. El cambio 19 → 20 es un corte de dos cuadros: no se muestran etiquetas intermedias que la red no usa.

Los fundidos entre escenas duran 12 cuadros. El audio no se monta porque cada WAV tiene cola de silencio mayor que el fundido.

## Qué no entra

Emojis, iconos de stock, imágenes generadas, sombras largas, blur y tableros. Grafana y Wireshark se reservan para el video completo, con las capturas reales, no con una imitación.
