# Storyboard del prototipo

Composición `MPLSNOS`. 1920×1080, 30 fps, 1724 cuadros, 57.5 s.
Dos fundidos de 12 cuadros. El audio de cada escena incluye 0.28 s de entrada y 0.46 s de cola, así el fundido no monta dos voces.

Los cuadros de la composición completa no coinciden con los de la escena suelta: la topología empieza en el cuadro 398 y las operaciones en el 958.

## 01 Apertura · cuadros 0–409

Fondo `#111827` con un resplandor suave a la derecha. Filete ámbar a la izquierda.

1. Entra el kicker «CONMUTACIÓN POR ETIQUETAS».
2. El título «MPLS» ocupa el tercio izquierdo, en serif de 188 px.
3. La tesis y el nombre del laboratorio aparecen debajo, con aire.
4. A la derecha se muestra la cabecera de 32 bits, marcada como modelo RFC 3032, no como medición.

## 02 Topología · cuadros 398–957 de la composición

El diagrama es el sujeto. No hay párrafo.

1. Entran PE1, P1, P2 y PE2, con el tramo de costo 10 y BFD en línea continua.
2. Los atajos 60 y 90 se dibujan en arco discontinuo, por debajo y por encima.
3. Entra la fila de la empresa A. Un disco azul con la letra A recorre PC-A, CE1, PE1, P1, P2, PE2, CE2 y SRV-A.
4. Al nombrarse la métrica, aparece «métrica 31» y el camino PE1 → P1 → P2 → PE2.
5. La empresa B entra en verde azulado, con las mismas direcciones de LAN.

## 03 Push, swap y PHP · cuadros 958–1723

Cuatro routers en la base: PE1, P1, P2, PE2, con su loopback.

La pila viaja encima del router activo. Tres filas: transporte (ámbar), VPN (verde) e IPv4.

1. Solo se ve el IPv4 `10.10.10.10 → 10.20.20.10`.
2. PUSH. Caen 19 (S=0, TTL 62) y 16 (S=1, TTL 62).
3. La pila se desliza a P1. SWAP. El 19 pasa a 20 y el TTL externo a 61. La VPN no cambia.
4. La pila se desliza a P2. PHP. La fila de transporte sube y desaparece. El rótulo dice que el 3 no viaja.
5. La pila llega a PE2 con una sola etiqueta, la 16, y S=1.

El ángulo superior derecho permanece en «MEDICIÓN · 2026-12-03» para no confundir esta escena con el modelo de la apertura.

## Audio y subtítulos

| Archivo | Cuadros de la escena |
| --- | --- |
| `public/narracion/prototipo/01-intro.wav` | 410 |
| `public/narracion/prototipo/02-topologia.wav` | 572 |
| `public/narracion/prototipo/03-operaciones.wav` | 766 |
| `public/subtitulos/prototipo.srt` | tiempos ya desplazados al montaje completo |
