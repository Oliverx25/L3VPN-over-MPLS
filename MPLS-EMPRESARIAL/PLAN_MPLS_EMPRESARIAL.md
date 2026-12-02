# L3VPN MPLS empresarial · Laboratorio terminado y plan de pruebas

Este documento describe el laboratorio tal como quedó construido, las decisiones que lo explican y cómo se prueba. Todo lo que aquí se describe está desplegado en esta carpeta: [`mpls-empresa.clab.yml`](mpls-empresa.clab.yml), [`configs/`](configs), [`scripts/`](scripts), [`apps/pedidos/`](apps/pedidos) y [`observabilidad/`](observabilidad/README.md). Los comandos de cada prueba, lo que debe verse en Grafana y los resultados registrados están en [GUIA_EJECUCION_Y_PRUEBAS.md](GUIA_EJECUCION_Y_PRUEBAS.md). Los conceptos y la lectura de los archivos están en [GLOSARIO_Y_EXPLICACION.md](GLOSARIO_Y_EXPLICACION.md).

## 1. Qué demuestra el laboratorio

Una cajera en una sucursal registra un pedido en el centro de datos de su empresa. Una segunda empresa usa exactamente las mismas direcciones IP para su propia aplicación. Las dos comparten el backbone del operador. Durante la exposición se elige un enlace del núcleo para simular su caída: el equipo predice el camino de respaldo, lo observa en Grafana y comprueba que cada pedido siguió llegando a su propio servidor.

El escenario representa **un ISP con dos puntos de presencia**, dos empresas y dos sedes por empresa. Se puede evaluar desde dos perspectivas: qué experimentó el usuario (respuestas HTTP con su empresa y su folio) y qué evidencia tiene el operador para explicarlo (rutas por VRF, etiquetas, vecinos, capturas y el tablero). La oferta pública de RPV de Telmex sirve de contexto comercial; los costos, temporizadores y objetivos son decisiones del laboratorio. [RPV empresarial de Telmex](https://telmex.com/web/empresas/rpv-red-privada-virtual)

## 2. Del laboratorio base al laboratorio final

El punto de partida fue [MPLS-CORP](../MPLS-CORP/README.md): cinco nodos, un solo cliente y rutas estáticas. MPLS-EMPRESARIAL es una variante independiente, con su propio YAML, sus configuraciones y su red de gestión (`172.20.21.0/24`, distinta de `172.20.20.0/24`), para poder volver a la referencia de cinco nodos.

| Elemento | MPLS-CORP (base) | MPLS-EMPRESARIAL (final) |
| --- | --- | --- |
| Extremos | `ce1` y `ce2` Alpine con las LAN en `lo` | PCs y servidores independientes (`pc-a`, `pc-b`, `srv-a`, `srv-b`) detrás de su CE |
| Acceso CE–PE | Rutas estáticas | eBGP por VRF con `prefix-list` y `route-map` en los dos sentidos |
| Núcleo | `pe1 – p – pe2` | Dos P y cinco enlaces, con costos OSPF que definen principal y respaldos |
| VPN | Una VRF `CUST` | `CUST` (empresa A) y `CUST_B` (empresa B), con LAN superpuestas |
| Detección de fallos | Dead interval de OSPF | BFD en los tres enlaces del camino principal |
| Evidencia | Ping y captura | API de pedidos con folios, capturas, ensayo de BFD y tablero Grafana |

## 3. Topología final

Doce contenedores en una VM Ubuntu x86_64: ocho routers FRR y cuatro terminales Python.

```mermaid
flowchart LR
  PCA["pc-a<br/>10.10.10.10"] --- CE1["ce1<br/>AS 65101"] --- PE1["pe1<br/>10.255.255.1"]
  PCB["pc-b<br/>10.10.10.10"] --- CEB1["ce-b1<br/>AS 65201"] --- PE1
  PE1 ---|"10 · BFD"| P1["p (P1)<br/>10.255.255.2"]
  PE1 ---|"60"| P2["p2 (P2)<br/>10.255.255.4"]
  P1 ---|"10 · BFD"| P2
  P1 ---|"90"| PE2["pe2<br/>10.255.255.3"]
  P2 ---|"10 · BFD"| PE2
  PE2 --- CE2["ce2<br/>AS 65102"] --- SRVA["srv-a<br/>10.20.20.10"]
  PE2 --- CEB2["ce-b2<br/>AS 65202"] --- SRVB["srv-b<br/>10.20.20.10<br/>+ 10.202.20.10/32"]
```

### Acceso de las dos empresas

| Empresa y sede | Terminal | Gateway en el CE | CE → PE | Enlace PE / CE | VRF |
| --- | --- | --- | --- | --- | --- |
| A, sucursal | `pc-a` `10.10.10.10/24` | `ce1:eth2` `10.10.10.1` | `ce1:eth1 → pe1:eth1` | `192.168.1.0/31` / `.1` | `CUST` |
| A, centro de datos | `srv-a` `10.20.20.10/24` | `ce2:eth2` `10.20.20.1` | `ce2:eth1 → pe2:eth2` | `192.168.2.0/31` / `.1` | `CUST` |
| B, sucursal | `pc-b` `10.10.10.10/24` | `ce-b1:eth2` `10.10.10.1` | `ce-b1:eth1 → pe1:eth4` | `192.168.11.0/31` / `.1` | `CUST_B` |
| B, centro de datos | `srv-b` `10.20.20.10/24` | `ce-b2:eth2` `10.20.20.1` | `ce-b2:eth1 → pe2:eth4` | `192.168.12.0/31` / `.1` | `CUST_B` |

Las IP coinciden a propósito en las LAN de A y B: son cuatro segmentos independientes. En las terminales `eth1` es datos y `eth0` gestión. No hay NAT.

| VRF | Tabla Linux | RT | RD en PE1 | RD en PE2 | Prefijos contratados |
| --- | --- | --- | --- | --- | --- |
| `CUST` (A) | 100 | `65000:100` | `65000:1` | `65000:1` | `10.10.10.0/24` y `10.20.20.0/24` |
| `CUST_B` (B) | 200 | `65000:200` | `65000:201` | `65000:202` | Los mismos, más `10.202.20.10/32` en el centro de datos |

### Núcleo del operador

| Enlace | Direcciones | Costo OSPF | BFD |
| --- | --- | ---: | --- |
| `pe1:eth2 ↔ p:eth1` | `10.0.12.0/31 ↔ 10.0.12.1/31` | 10 | Sí |
| `p:eth3 ↔ p2:eth1` | `10.0.24.0/31 ↔ 10.0.24.1/31` | 10 | Sí |
| `p2:eth2 ↔ pe2:eth3` | `10.0.43.0/31 ↔ 10.0.43.1/31` | 10 | Sí |
| `pe1:eth3 ↔ p2:eth3` | `10.0.14.0/31 ↔ 10.0.14.1/31` | 60 | No |
| `p:eth2 ↔ pe2:eth1` | `10.0.23.0/31 ↔ 10.0.23.1/31` | 90 | No |

Las loopbacks son `10.255.255.1/32` (PE1), `.2` (P1), `.3` (PE2) y `.4` (P2). OSPF área 0 y LDP corren en los cuatro routers del operador; la sesión MP-iBGP VPNv4 va entre las loopbacks de los PE, AS 65000. Los P no tienen BGP ni conocen las LAN de los clientes. El recorrido normal de un pedido de A es **PC-A → CE1 → PE1 → P1 → P2 → PE2 → CE2 → SRV-A**. [Arquitectura BGP/MPLS L3VPN, RFC 4364](https://datatracker.ietf.org/doc/html/rfc4364)

| Evento | Camino de PE1 a PE2 | Métrica en PE1 |
| --- | --- | ---: |
| Normal | PE1 → P1 → P2 → PE2 | 30 |
| Cae P1–P2 | PE1 → P2 → PE2 | 70 |
| Cae PE1–P1 | PE1 → P2 → PE2 | 70 |
| Cae P2–PE2 | PE1 → P1 → PE2 | 100 |
| Cae P1–PE2 o PE1–P2 | PE1 → P1 → P2 → PE2 | 30 |

La redundancia está en el núcleo. Los CE, los PE y la última milla de cada sede siguen teniendo un solo enlace.

## 4. Fases implementadas

El laboratorio se construyó por fases. Cada una tiene un criterio de aceptación que hoy se comprueba con un caso de prueba de la guía.

| Fase | Qué se implementó | Cómo quedó en el laboratorio | Casos de prueba |
| --- | --- | --- | --- |
| 0 · Referencia | Registro de versiones y línea base | FRR 8.4_git (`frrouting/frr:latest` ya presente en el host, no se actualiza antes de exponer), Containerlab 0.83.0 | CP-01 |
| 1 · LAN reales y transacción | PC y servidor de A, API de pedidos | `server.py` (biblioteca estándar de Python y SQLite) con `GET /salud`, `POST /pedidos` con `Idempotency-Key` y `GET /pedidos/{folio}`. `cliente.py` fija el origen `10.10.10.10` | CP-06, CP-07 |
| 2 · Dos empresas con las mismas IP | `CUST_B`, CE y terminales de B, `/32` exclusivo | RD distintos para el mismo prefijo, RT por empresa, `10.202.20.10/32` solo en B | CP-04, CP-07, CP-08 |
| 3 · Segundo P y cortes | `p2`, tres enlaces nuevos, costos | Camino principal de costo 30 y respaldos de 70 y 100. Swap en P1 y PHP en P2 | CP-02, CP-03, CP-10, CP-11, CP-12 |
| 4 · eBGP en el acceso | CE con FRR y políticas de prefijos | Un AS privado por sede, `route-map` de entrada y salida en PE y CE. Las estáticas de cliente se retiraron; solo queda en `ce1` la del `/32` de prueba y en `ce-b2` la que apunta al servidor | CP-05, CP-09 |
| 5 · Experimento de rendimiento | Opción A: detección con BFD | `ip ospf bfd` en el camino principal (300 ms × 3) y `scripts/ensayo-bfd.sh` para comparar con OSPF solo | CP-14 |
| 6 · Operación | Grafana, Prometheus y colector | Tres dashboards aprovisionados, colector de solo lectura cada 15 s, recursos cada 45 s | CP-11 a CP-15 |
| Robustez | Rearranque sin intervención | `arranque.sh` como proceso principal de cada nodo y `vigilar-enlaces.sh` como servicio systemd | CP-01, CP-16 |

La opción B de la fase 5 (calidad de servicio bajo congestión) no se implementó. Queda descrita en la [sección 10](#10-siguiente-evolución) como ampliación.

## 5. Cómo arranca y se mantiene el laboratorio

1. `containerlab deploy` crea los doce contenedores. El proceso principal de cada uno es [`arranque.sh`](scripts/arranque.sh).
2. `arranque.sh` espera a que Containerlab conecte las interfaces de datos, aplica `rp_filter`, MPLS de entrada, VRF y direcciones, y arranca FRR (routers) o la API (servidores). [`esperar-frr.sh`](scripts/esperar-frr.sh) comprueba que FRR responde y lo reinicia si se atasca.
3. Después, `arranque.sh` se queda en un bucle que vuelve a aplicar la red cada 2 s. Si un cable se recrea, el nodo recupera MPLS y su VRF. Efecto secundario: un `ip link set ... down` dura menos de 2 s, por eso los cortes se simulan con `netem`.
4. En el host, [`vigilar-enlaces.sh`](scripts/vigilar-enlaces.sh) (servicio `mpls-empresa`) vuelve a desplegar la topología cuando Docker reinicia un nodo o la VM, porque Docker no conserva los veth de datos.
5. La observabilidad se levanta aparte con `docker compose -f observabilidad/compose.yml up -d` y no es necesaria para que la VPN reenvíe tráfico.

## 6. Cómo se realizan las pruebas

Las pruebas están en la sección 5 de la [guía](GUIA_EJECUCION_Y_PRUEBAS.md#5-casos-de-prueba-paso-a-paso) como dieciséis casos (CP-01 a CP-16). Todos siguen el mismo método:

1. **Punto de partida conocido.** Antes de cada caso, PE1 tiene `10.255.255.3/32` con métrica 30 por `10.0.12.1` y las dos sondas responden `200`. Grafana lo confirma con «Principal» y «Disponible».
2. **Una capa a la vez.** Primero el control del núcleo (OSPF, LDP), después las VRF y BGP, después la aplicación. Un pedido fallido con la VRF vacía no dice nada de la aplicación.
3. **Dos fuentes de evidencia.** Cada caso indica la salida esperada de la línea de comandos (`vtysh`, `ip`, el cliente HTTP) y lo que debe mostrar Grafana. Las dos tienen que contar la misma historia.
4. **Un solo fallo a la vez.** Los cortes se hacen con `containerlab tools netem set ... --loss 100` en los dos extremos del enlace, sin apagar la interfaz. Se observa el camino nuevo, se restaura con `netem reset` y se espera la métrica 30 antes del siguiente.
5. **Medición separada de la observación.** Grafana muestrea cada 15 s y sirve para enseñar la secuencia y los totales del intervalo. La medida fina de convergencia es `scripts/ensayo-bfd.sh`, que registra en milisegundos el cambio de ruta y la recuperación HTTP.
6. **Registro.** Los resultados se anotan en la sección 8 de la guía, con fecha, valores de CLI y lo que mostró el tablero. Los números de etiqueta y folio cambian entre despliegues; lo que debe repetirse es el patrón.

| Grupo de casos | Pregunta que responden |
| --- | --- |
| CP-01 a CP-03 | ¿El núcleo está arriba, elige el camino de costo 30 y conmuta etiquetas? |
| CP-04 a CP-05 | ¿Cada empresa tiene solo sus rutas y el operador controla los prefijos? |
| CP-06 a CP-08 | ¿La aplicación funciona, la misma URL lleva a dos servidores distintos y A no llega a lo que solo contrató B? |
| CP-09 | ¿El PE rechaza un prefijo que el cliente no contrató? |
| CP-10 | ¿Se ve en la captura quién impone, cambia y retira cada etiqueta? |
| CP-11 a CP-12 | ¿El camino de respaldo coincide con la suma de costos y el servicio sigue? |
| CP-13 | ¿El tablero distingue una muestra que no llegó de una caída? |
| CP-14 | ¿Cuánto mejora BFD la detección frente a OSPF solo? |
| CP-15 a CP-16 | ¿Cabe en la VM y se recupera solo tras reiniciar un nodo? |

### Resultados de referencia

En la corrida completa del 30 de noviembre de 2026 todos los casos cumplieron. El ensayo de BFD (una repetición) dio:

| Modo | Cambio de ruta en PE1 | Recuperación de `/salud` en las dos PC |
| --- | ---: | ---: |
| OSPF solo | 32 563 ms | 32 847 ms |
| OSPF+BFD | 1 051 ms | 1 269 ms |

La verificación del 2 de diciembre de 2026 confirmó en vivo el núcleo, las VRF, la aplicación y el tablero, con «Operativas 10 / 10, 10 / 10, 1 / 1 y 4 / 4» y «Operativo 00:15:00» para las 31 observaciones. El detalle está en la [sección 8 de la guía](GUIA_EJECUCION_Y_PRUEBAS.md#8-resultados).

## 7. Evidencia operativa: el tablero

[Grafana](observabilidad/README.md) responde a las preguntas del operador sin entrar a cada router. Un colector de solo lectura consulta `vtysh` en JSON, los contadores del kernel y `/salud` desde dentro de cada PC; Prometheus guarda 6 h. srl-telemetry-lab sirvió de modelo de aprovisionamiento, pero FRR 8.4 no habla gNMI, por eso la fuente es el colector.

| Dashboard | Qué responde |
| --- | --- |
| Operación de la L3VPN empresarial | ¿Tiene servicio cada empresa? ¿Por dónde va el tráfico? ¿Están completos OSPF, LDP, VPNv4 y eBGP? ¿Qué pasó en el intervalo? |
| Detalle de protocolos | ¿Qué vecino exacto falla, desde qué router y desde cuándo? ¿Cuánto tiempo medio por sesión estuvo operativo el filtro elegido? |
| Recursos de la VM | ¿Cabe el laboratorio? ¿Qué grupo de contenedores consume más? |

| Pregunta del evaluador | Comprobación | Evidencia de aceptación |
| --- | --- | --- |
| ¿El tráfico realmente salió de la PC? | `ip route get` y captura en LAN y núcleo durante un pedido | Origen `10.10.10.10`, gateway del CE y la misma conexión TCP en ambos puntos |
| ¿Cómo distingue el operador dos destinos idénticos? | VPNv4 y las tablas de `CUST` y `CUST_B`; tabla de ruta en Grafana | Mismo prefijo con RD distintos y etiqueta VPN distinta por empresa |
| ¿Qué sabe un router del núcleo sobre la empresa? | OSPF, LDP, tabla IP global y tabla MPLS del P | Llega a las loopbacks de los PE, conmuta la etiqueta externa y no tiene las LAN |
| ¿Dónde empezaría el diagnóstico si solo falla B? | Tarjeta de B, detalle filtrado por VRF `CUST_B`, rutas de la VRF | La primera capa que pierde el resultado esperado |
| ¿Cuánto afectó un corte? | Cronología, resúmenes del intervalo y `ensayo-bfd.sh` | Tiempo en Respaldo, sondas Disponibles y milisegundos medidos |

No se extrapola una disponibilidad anual de una demostración de minutos. La VRF separa rutas, no cifra: si se requiriera confidencialidad de los pedidos en tránsito habría que usar HTTPS, y aun así se verían las cabeceras MPLS y TCP.

## 8. Plataforma y capacidad

La VM es Ubuntu Server x86_64 alojada en TrueNAS Scale: 4 vCPU, 7,7 GiB de RAM, disco virtual de 50 GB (46,9 GB útiles) y Containerlab 0.83.0. No hay `/dev/kvm`. Con los doce nodos y la observabilidad, la VM usa unos 3,9 GiB y el swap sigue en cero. Cada PE ocupa unos 33–35 MiB, cada P unos 21 MiB, cada CE unos 17 MiB, cada servidor unos 13 MiB y cada PC entre 2 y 5 MiB. En la observabilidad, Grafana ocupa unos 75–80 MiB, Prometheus unos 30–38 MiB y el colector unos 15 MiB. Conviene no levantar MPLS-CORP a la vez si se van a medir tiempos.

**Por qué FRR.** Un cambio de sistema operativo obligaría a reescribir las ocho configuraciones y no cabe en esta VM:

- Nokia SR Linux pide unos 2 GB por nodo; ocho routers superan la RAM disponible y el dataplane MPLS exige chasis y licencia concretos.
- Nokia SR OS (vSIM) y Cisco XRd necesitan varios GB por nodo y `/dev/kvm`.
- Cisco IOL cabe mejor en memoria, pero el binario sale de CML y ocho nodos dejan el host sin margen para capturas.

Si la VM pasara a unos 32 GB con `/dev/kvm`, el candidato de industria sería SR Linux en los PE y los P.

## 9. Guion de defensa de ocho minutos

| Tiempo | Acción en vivo | Qué debería entender el profesor |
| --- | --- | --- |
| 0:00–1:00 | Presentar el problema de dos empresas con las mismas IP. Mostrar la topología y la ruta que elige la PC | Dónde termina la LAN, dónde empieza el servicio del operador y qué transporta |
| 1:00–2:15 | Registrar desde las dos PCs un pedido en la misma URL. Mostrar empresa y folio de cada respuesta | Cómo se manifiesta el aislamiento para los usuarios |
| 2:15–3:45 | Seguir un segmento TCP por PE1, P1 y P2 en Wireshark junto a `show mpls table` y la tabla de ruta de Grafana | Quién impone la pila, quién hace swap y quién retira la etiqueta de transporte |
| 3:45–5:30 | Pedir al profesor que elija un enlace del camino principal. Predecir la alternativa, aplicar `netem` y mirar Grafana | Que el camino surge de costos explicables, que BFD lo detecta en cerca de un segundo y que el servicio sigue |
| 5:30–6:45 | Consultar el folio anterior y emitir una operación nueva por el camino de respaldo | Que la empresa recuperó su función de negocio con el resultado correcto |
| 6:45–8:00 | Restaurar, mostrar los resúmenes del intervalo y la tabla del ensayo de BFD | Qué fallos cubre el diseño, cuánto se midió y qué seguiría fallando si se pierde un PE |

Como respaldo, conservar una captura y una corrida completa del ensayo con fecha. El material grabado debe mostrar su fecha si se utiliza.

## 10. Siguiente evolución

| Ampliación | Cuándo aporta | Qué demostraría |
| --- | --- | --- |
| Calidad de servicio bajo congestión (opción B de la fase 5) | Si se quiere explicar cómo el operador protege aplicaciones sensibles | Limitar el acceso del CE (por ejemplo 10 Mbit/s), generar un respaldo TCP y un flujo UDP marcado EF con `iperf3`, y comparar pérdida y jitter con una cola común frente a colas diferenciadas. Una marca DSCP o TC visible no prueba priorización por sí sola. [DiffServ y MPLS, RFC 9435](https://www.rfc-editor.org/rfc/rfc9435.html#section-5.2) |
| Sucursal con doble acceso a dos PE | Cuando la pregunta sea la caída de un PE o de la última milla | Segundo acceso, preferencia primaria/secundaria y continuidad desde la misma PC |
| Tercer sitio y hub-and-spoke | Para profundizar en RT y políticas | Dos sucursales llegan al centro de datos sin verse entre sí |
| Segundo ISP | Para hablar de interoperabilidad | Interconexión por VRF en routers de frontera (Inter-AS opción A) |
