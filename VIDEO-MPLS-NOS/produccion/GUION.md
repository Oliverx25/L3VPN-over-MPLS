# Guion del prototipo

Locución: Paulina (español de México), `say -r 158`.
Las siglas se deletrean para que la voz no las lea como palabras. El subtítulo usa la forma escrita.

Duración medida del montaje: 57.5 s (1724 cuadros a 30 fps).

## 01 Apertura · `01-intro.wav` · 13.65 s

| Locución | Subtítulo | Imagen |
| --- | --- | --- |
| Eme pe ele ese conmuta por etiquetas. | MPLS conmuta por etiquetas. | Título MPLS. |
| El tránsito sigue una etiqueta corta y no consulta la red del cliente. | El tránsito sigue una etiqueta corta y no consulta la red del cliente. | Tesis en serif. |
| Esta secuencia usa la red real del laboratorio, con MikroTik ce hache erre. | Esta secuencia usa la red real del laboratorio, con MikroTik CHR. | Nombre del laboratorio y cabecera de 32 bits. |

La cabecera de esta escena es el modelo de RFC 3032. No es una etiqueta medida.

## 02 Topología · `02-topologia.wav` · 19.06 s

| Locución | Subtítulo | Imagen |
| --- | --- | --- |
| El pedido de la empresa A va de diez punto diez punto diez punto diez al servidor diez punto veinte punto veinte punto diez. | El pedido de la empresa A va de 10.10.10.10 al servidor 10.20.20.10. | Aparece el camino de A y un paquete lo recorre. |
| Con métrica treinta y uno, el camino pasa por pe e uno, pe uno, pe dos y pe e dos. | Con métrica 31, el camino pasa por PE1, P1, P2 y PE2. | Se rotula la métrica 31. |
| La empresa B repite esas direcciones en otra tabla. | La empresa B repite esas direcciones en otra tabla. | Entra la fila de la empresa B, con las mismas LAN. |

## 03 Operaciones · `03-operaciones.wav` · 25.53 s

| Locución | Subtítulo | Imagen |
| --- | --- | --- |
| El tres de diciembre de dos mil veintiséis, pe e uno impuso dos etiquetas. | El 3 de diciembre de 2026, PE1 impuso dos etiquetas. | La pila se forma sobre el IPv4, en PE1. |
| Transporte diecinueve y, debajo, la dieciséis. Eso es un push. | Transporte 19 y, debajo, la 16. Eso es un push. | PUSH. Transporte 19, S=0, TTL 62. VPN 16, S=1, TTL 62. |
| Pe uno cambia solo la externa, de diecinueve a veinte. Eso es un swap. | P1 cambia solo la externa, de 19 a 20. Eso es un swap. | La pila pasa a P1. 19 se vuelve 20 y el TTL externo, 61. |
| Pe dos retira el transporte porque pe e dos anunció la etiqueta tres. Es pe hache pe. | P2 retira el transporte porque PE2 anunció la etiqueta 3. Es PHP. | La etiqueta externa sale. El 3 no se dibuja: no viaja. |
| A pe e dos llega únicamente la dieciséis. | A PE2 llega únicamente la 16. | En PE2 queda la VPN 16 con S=1. |

## Lo que esta fase no narra

El video completo, después de aprobar el prototipo, cubre el problema previo a MPLS, los antecedentes, LDP, VRF, RD, RT, BFD, Wireshark y Grafana. Esos datos ya están verificados en `produccion/VALIDACION-TECNICA.md` y no entran en estos 57 segundos.
