# MPLS-EMPRESARIAL · Redes desde cero, glosario y archivos explicados

Una PC de sucursal crea un pedido en su centro de datos. Otra empresa usa exactamente las mismas IP. ¿Cómo consigue el operador que cada pedido llegue a su propio servidor, y qué cambia si cae un enlace?

Este documento explica el laboratorio tal como está desplegado: CE con FRR y eBGP, dos VRF, dos P, BFD en el camino principal y un tablero Grafana.

**Ruta de lectura.**

1. Para una primera explicación, lee [los fundamentos](#1-leer-una-red-por-primera-vez), [los protocolos](#2-qué-protocolos-preparan-el-viaje) y [los bytes](#3-anatomía-de-una-trama-byte-por-byte).
2. Sigue con [el recorrido de un pedido](#4-seguir-un-pedido-desde-la-pc-hasta-la-base-de-datos) y [qué pasa en un corte](#5-qué-pasa-cuando-cae-un-enlace).
3. Usa el [glosario](#6-glosario-de-consulta) mientras lees.
4. La [lectura de los archivos](#7-lectura-de-los-archivos) explica cada bloque del YAML, de `configs/`, de los scripts y de la aplicación. Los mismos bloques llevan comentarios dentro de cada archivo.
5. La [observabilidad](#8-observabilidad-cómo-se-construye-cada-cifra) explica de dónde sale cada número de Grafana.

Para ejecutar las pruebas, usa la [guía de ejecución](GUIA_EJECUCION_Y_PRUEBAS.md).

## 1. Leer una red por primera vez

Una **sede** es un lugar donde hay equipos de una organización. Una **interfaz** es el punto por el que entra o sale información, como el puerto de un router. Un **enlace** une dos interfaces. Aquí son virtuales (pares *veth*), pero el sistema operativo puede enviar, recibir y capturar bytes en cada extremo. Un **router** decide por qué interfaz continuar cuando el destino está en otra red. Una **ruta** combina un conjunto de destinos, una salida y, a menudo, el vecino al que se entregarán los datos.

Imagina que estás en la sede con direcciones `10.10.10.x` y quieres llegar a `10.20.20.x`. Hay dos preguntas distintas:

- **¿A qué máquina va el mensaje completo?** A la dirección IP de destino.
- **¿A quién entrego el siguiente tramo?** Al vecino que indica la ruta.

Por eso la dirección IP final y la dirección Ethernet del destinatario inmediato suelen identificar equipos distintos. La *puerta de enlace* o *gateway* es el router vecino al que se delega la entrega. El viaje de regreso necesita sus propias rutas.

| Unidad | Cómo reconocerla | Qué delimita |
| --- | --- | --- |
| Bit y byte | Un bit vale 0 o 1. Ocho bits forman un byte u octeto. Dos dígitos hexadecimales expresan un byte, de `00` a `ff` | Permiten medir y leer los campos que muestra Wireshark |
| Trama Ethernet, capa 2 (L2) | Empieza por dos direcciones MAC | Una entrega en un enlace. Cada router construye otra trama para el enlace siguiente |
| Paquete IPv4, capa 3 (L3) | Contiene IP de origen y destino | Una entrega entre redes. Viaja dentro de varias tramas sucesivas |
| Segmento TCP o datagrama UDP, capa 4 | Tiene dos números de puerto | Comunicación entre programas. El puerto TCP 8080 es un número lógico; `eth1` es una interfaz, otro concepto |
| Mensaje de aplicación | Por ejemplo, una petición HTTP | Acción que entiende el programa. Puede ocupar varios segmentos TCP |

**Cómo leer una dirección.** IPv4 tiene 32 bits. En `10.10.10.1/24`, los primeros 24 identifican la red y quedan 8 para las direcciones del segmento: el prefijo es `10.10.10.0/24` y la máscara `255.255.255.0`. En un enlace punto a punto `192.168.1.0/31`, los dos extremos utilizables son `.0` y `.1`. Una ruta `/32` identifica exactamente una dirección. Si dos rutas de la misma tabla coinciden, gana la más específica. Una *loopback* (`lo`) es una interfaz lógica local que mantiene la identidad del router aunque cambie el enlace físico elegido. [Direcciones /31 en enlaces punto a punto](https://www.rfc-editor.org/rfc/rfc3021.html)

**Tres planos.**

- Por **gestión** entras desde Cursor por SSH a la VM y ejecutas comandos. Dentro de cada contenedor, `eth0` es la red de gestión `172.20.21.0/24`.
- Por el **plano de control** los routers aprenden qué destinos existen y qué etiquetas usar (OSPF, LDP, BGP, BFD).
- Por el **plano de datos** pasa el tráfico del cliente, por `eth1` en adelante.

Un ping por la IP de gestión probaría otra red. Por eso el cliente de pedidos fija el origen `10.10.10.10`.

## 2. Qué protocolos preparan el viaje

| Protocolo o mecanismo | Qué pregunta resuelve | Qué intercambia y dónde se ve | Por qué se eligió aquí |
| --- | --- | --- | --- |
| Ethernet II y ARP | ¿A qué dirección del enlace envío la trama? | ARP pregunta por una IPv4 local mediante difusión y el dueño contesta con su MAC | Los veth permiten observar cabeceras reales y vecinos dinámicos |
| IPv4 | ¿A qué destino final va el paquete? | Cabecera con origen, destino, longitud, protocolo y TTL | Los dos proyectos transportan prefijos IPv4 |
| OSPFv2 | ¿Cómo llego a la loopback del otro PE por el núcleo? | IP protocolo 89. Hello descubre vecinos, se sincronizan las bases de estado de enlace y se calcula el camino de menor costo. En punto a punto no hay router designado | Descubre cambios y permite explicar el camino con costos. IS-IS también serviría |
| BFD | ¿Sigue viva la comunicación con el vecino, ahora mismo? | Paquetes UDP pequeños (puerto 3784) cada 300 ms. Tres perdidos declaran la sesión caída y avisan a OSPF | El dead interval de OSPF tarda unos 40 s; BFD reduce la detección a cerca de un segundo |
| LDP sobre UDP y TCP | ¿Qué etiqueta de transporte espera mi próximo salto para llegar a cada loopback? | Hello UDP/646 en los enlaces habilitados y sesión TCP/646 entre loopbacks para intercambiar asociaciones FEC → etiqueta | Aprovecha el camino que eligió OSPF. RSVP-TE o Segment Routing añadirían señalización que aquí no hace falta |
| MP-iBGP VPNv4 | ¿Qué LAN de cada empresa hay detrás del PE remoto y con qué etiqueta de servicio? | TCP/179 entre las loopbacks de los PE. Cada anuncio lleva RD + prefijo, etiqueta VPN, próximo salto y RT | Transporta rutas privadas con direcciones repetidas y políticas de importación, sin que los P las conozcan |
| eBGP PE–CE | ¿Qué LAN anuncia cada sede y qué acepta el operador? | TCP/179 entre el CE y el PE, dentro de la VRF del cliente. `prefix-list` y `route-map` filtran en los dos sentidos | El cliente puede dar de alta o retirar una LAN sin pedir cambios al operador, y el operador solo acepta lo contratado |
| MPLS en el plano de datos | ¿Qué operación ejecuto al recibir esta etiqueta? | El borde añade etiquetas (*push*), un P sustituye la externa (*swap*) y el penúltimo salto la retira (*pop*, PHP) | El núcleo transporta VPN sin instalar las LAN de cada cliente |
| VRF | ¿En qué tabla busco el destino de este paquete? | En Linux, un dispositivo `vrf` ligado a una tabla (100 o 200). Las interfaces de acceso son esclavas de su VRF | Permite rutas iguales para empresas distintas en el mismo PE |
| ICMP Echo | ¿El destino puede devolver una respuesta IP? | IPv4 protocolo 1. Echo Request tipo 8 y Echo Reply tipo 0 | Prueba alcance antes de investigar el servicio TCP |

**Dependencia, paso a paso.**

1. CE2 anuncia `10.20.20.0/24` por eBGP a PE2. PE2 lo acepta porque su `route-map CUST-IN` lo permite y lo instala en `CUST`.
2. PE2 exporta la ruta a VPNv4 con RD `65000:1`, RT `65000:100` y una etiqueta VPN (por ejemplo 80).
3. PE1 recibe el anuncio, comprueba el RT y lo importa en `CUST`. Para llegar al próximo salto BGP (la loopback de PE2) resuelve el camino con OSPF y la etiqueta externa con LDP.
4. PE1 anuncia la ruta por eBGP a CE1, que la acepta con su `route-map DESDE-PE`.

Los mensajes OSPF, LDP y BGP son paquetes de control separados del pedido. Un estado BGP `Established` solo confirma la sesión: falta comprobar la ruta importada y el reenvío en el kernel.

**Qué tabla mirar.** La RIB contiene rutas aprendidas y su procedencia. La FIB contiene lo instalado para reenviar IP. La LIB guarda las asociaciones de etiquetas aprendidas por LDP. La LFIB indica qué hacer con una etiqueta entrante (`show mpls table` en FRR, `ip -f mpls route show` en Linux). FRR calcula; Zebra pide al kernel que instale. [OSPFv2](https://www.rfc-editor.org/rfc/rfc2328.html) · [LDP](https://www.rfc-editor.org/rfc/rfc5036.html) · [BGP/MPLS L3VPN](https://www.rfc-editor.org/rfc/rfc4364.html) · [BFD](https://www.rfc-editor.org/rfc/rfc5880.html)

## 3. Anatomía de una trama, byte por byte

La tabla usa desplazamientos en decimal desde el primer byte de la MAC destino. Corresponde a Ethernet II sin VLAN, con dos etiquetas y un paquete IPv4 sin opciones.

| Bytes | Campo | Qué significa |
| --- | --- | --- |
| 0–5 | MAC destino | Interfaz del vecino que recibe esta trama |
| 6–11 | MAC origen | Interfaz que transmite en este enlace |
| 12–13 | EtherType | `0x8847` indica MPLS unicast. En el acceso, `0x0800` es IPv4. ARP usa `0x0806` |
| 14–17 | Primera entrada MPLS | Etiqueta de transporte, con S=0 porque debajo hay otra |
| 18–21 | Segunda entrada MPLS | Etiqueta VPN, con S=1 porque debajo empieza la carga |
| 22–41 | Cabecera IPv4 mínima | El primer byte suele ser `45`: versión 4 e IHL=5 palabras de 4 bytes |
| 42 en adelante | Carga de IPv4 | TCP si protocolo=6, UDP si =17, ICMP si =1, OSPF si =89 |
| Final | FCS de 4 bytes en Ethernet físico | Las capturas en interfaces virtuales suelen omitirlo |

**Una etiqueta MPLS por dentro.** Cada entrada usa 20 bits de etiqueta, 3 de TC (clase de tráfico), 1 de S (fondo de pila) y 8 de TTL: `(etiqueta << 12) | (TC << 9) | (S << 8) | TTL`. Por ejemplo, 19/TC0/S0/TTL63 da `00 01 30 3f`, y 80/TC0/S1/TTL63 da `00 05 01 3f`. Son los valores que FRR asignó en la verificación del 2 de diciembre; en otro despliegue pueden ser otros. La etiqueta solo tiene significado para quien la recibe, por eso un *swap* puede dejar el mismo número si dos routers lo eligieron por separado (en este laboratorio P1 recibe 19 y envía 19). [Formato MPLS](https://www.rfc-editor.org/rfc/rfc3032.html) · [Campo TC](https://www.rfc-editor.org/rfc/rfc5462.html)

```mermaid
packet
0-19: "Etiqueta de transporte"
20-22: "TC"
23: "S=0"
24-31: "TTL"
32-51: "Etiqueta VPN"
52-54: "TC"
55: "S=1"
56-63: "TTL"
```

| Dentro de IPv4, desde el inicio de su cabecera | Ancho | Cómo se interpreta |
| --- | --- | --- |
| Byte 0 | 4 + 4 bits | Versión e IHL |
| Byte 1 | 6 + 2 bits | DSCP (clase de servicio) y ECN (congestión) |
| Bytes 2–3 | 16 bits | Longitud total del paquete IP. Las etiquetas MPLS no cuentan |
| Bytes 4–7 | 16 + 3 + 13 bits | Identificación, banderas y posición de fragmento |
| Bytes 8–11 | 8 + 8 + 16 bits | TTL, protocolo y suma de comprobación |
| Bytes 12–19 | 32 + 32 bits | Origen y destino finales. No cambian en el recorrido: no hay NAT |

**Qué cambia al avanzar.** Con una sola etiqueta, IPv4 empieza en el byte 18; sin etiquetas, en el 14. En cada enlace cambian las MAC. El valor reservado 3 (*implicit-null*) no viaja en los datos: es lo que PE2 anuncia por LDP para pedir a P2 que retire la etiqueta de transporte. El RD y el RT tampoco ocupan bytes en la trama de datos; solo existen en BGP.

**MTU.** Cada etiqueta agrega 4 bytes. Un paquete IP de 1500 bytes con dos etiquetas necesita 1508 bytes de carga Ethernet. Un ping pequeño puede funcionar aunque un paquete grande no quepa.

### Paquetes de control que puedes reconocer en Wireshark

| Filtro de visualización | Encapsulación | Qué buscar | Qué concluyes |
| --- | --- | --- | --- |
| `arp` | Ethernet → ARP | Operación 1 (petición) y 2 (respuesta) con la MAC de quien posee la IP | Se resolvió un vecino en ese enlace |
| `ospf` | IPv4 protocolo 89 | Hello, Database Description, LS Request, LS Update y LS Ack | Dos routers sincronizan su vista del núcleo |
| `bfd` | UDP 3784 | Estado (Up, Down), intervalos y multiplicador | La sesión rápida de detección está viva |
| `udp.port == 646 \|\| tcp.port == 646` | UDP o TCP → LDP | Hello, KeepAlive y Label Mapping con la FEC de cada loopback | Hellos sin sesión no bastan para tener camino etiquetado |
| `tcp.port == 179` | TCP → BGP | OPEN, KEEPALIVE y UPDATE. En VPNv4, MP_REACH_NLRI con RD, etiqueta y RT | El PE recibió el anuncio; falta ver si lo importó e instaló |

## 4. Seguir un pedido desde la PC hasta la base de datos

Hay doce máquinas: dos PCs, dos servidores, cuatro CE, dos PE y dos P. Ambas PCs tienen `10.10.10.10` y ambos servidores `10.20.20.10`, cada uno en su propio segmento. En PE1, `eth1` entra en `CUST` (A) y `eth4` en `CUST_B` (B). En PE2, `eth2` y `eth4`.

| Tramo de A, sentido de ida | Encapsulación | Qué ocurre |
| --- | --- | --- |
| `pc-a eth1 → ce1 eth2` | Ethernet / IPv4 / TCP | La PC usa su ruta a `10.20.20.0/24` por `10.10.10.1` y entrega a la MAC del CE |
| `ce1 eth1 → pe1 eth1` | Ethernet / IPv4 / TCP | CE1 tiene `10.20.20.0/24` aprendida por eBGP con salto `192.168.1.0`. PE1 sabe que es A porque llegó por `eth1`, que pertenece a `CUST` |
| `pe1 eth2 → p eth1` | Ethernet / transporte / VPN / IPv4 / TCP | La tabla 100 tiene la LAN remota. PE1 impone la etiqueta VPN de PE2 y encima la de transporte que P1 anunció para llegar a PE2 |
| `p eth3 → p2 eth1` | Ethernet / transporte / VPN / IPv4 / TCP | P1 hace swap de la externa según su LFIB. No lee la IP del cliente |
| `p2 eth2 → pe2 eth3` | Ethernet / VPN / IPv4 / TCP | P2 hace PHP porque PE2 anunció implicit-null. Queda la etiqueta VPN |
| `pe2 eth2 → ce2 eth1` | Ethernet / IPv4 / TCP | La etiqueta VPN dice a PE2 «busca en `CUST`». Entrega hacia `192.168.2.1` |
| `ce2 eth2 → srv-a eth1` | Ethernet / IPv4 / TCP | CE2 tiene la LAN conectada. El servidor recibe en el puerto 8080 |

Para B cambian los CE, la VRF (`CUST_B`), los enlaces de acceso y la etiqueta VPN. El camino del núcleo y la etiqueta de transporte son los mismos.

**Del SYN al folio.** TCP abre la conexión con SYN, SYN+ACK y ACK. Después llegan `POST /pedidos`, las cabeceras (con `Idempotency-Key`) y el JSON. El servidor valida, escribe en su SQLite y responde:

- **201**: pedido nuevo, con `empresa`, `folio` y `solicitud`.
- **200**: consulta correcta, o una clave ya usada (devuelve el folio anterior sin duplicar).
- **404**: el servidor contestó, pero el folio no existe en esa empresa.

[TCP](https://www.rfc-editor.org/rfc/rfc9293.html) · [Semántica HTTP](https://www.rfc-editor.org/rfc/rfc9110.html)

**Cómo se aísla B.** PE2 anuncia la misma LAN `10.20.20.0/24` en VPNv4 dos veces: con RD `65000:1` (A) y con RD `65000:202` (B). PE1 importa en `CUST` lo que lleva RT `65000:100` y en `CUST_B` lo que lleva RT `65000:200`. El prefijo `10.202.20.10/32` solo lo anuncia `ce-b2`, así que solo existe en `CUST_B`. Desde A, `pc-a` y `ce1` sí envían la prueba hacia PE1 (hay rutas para ello), pero `CUST` no tiene ruta para ese `/32` y PE1 descarta el paquete. La identidad de empresa la pone el servidor; la red decide a qué servidor se llega.

**Por qué dos P y cinco enlaces.** Los costos OSPF son 10 en PE1–P1, P1–P2 y P2–PE2; 60 en PE1–P2 y 90 en P1–PE2. El camino normal suma 30. Al perder P1–P2 o PE1–P1, PE1–P2–PE2 suma 70. Al perder P2–PE2, PE1–P1–PE2 suma 100. Con dos P se puede enseñar el swap (en P1) antes del PHP (en P2).

**LDP entre routers que no son vecinos directos por el mejor camino.** Los Hello LDP van por el cable directo, pero la sesión TCP va entre loopbacks por el camino que OSPF prefiera. Entre PE1 y P2 el cable directo cuesta 60 y el camino por P1 cuesta 20, así que la sesión llega con más de un salto. Los cuatro routers llevan `ttl-security disable` para aceptarla. Esto no afecta al TTL de las etiquetas de los pedidos. [LDP en FRR](https://docs.frrouting.org/en/latest/ldpd.html)

**Ver el pedido en la captura.** Para seguir el mismo SYN en el núcleo filtra `mpls && tcp.dstport == 8080 && tcp.flags.syn == 1 && tcp.flags.ack == 0`. Para ver el contenido usa `tcp.port == 8080` y **Follow TCP Stream** en un enlace de acceso. La aplicación usa HTTP sin TLS.

## 5. Qué pasa cuando cae un enlace

Ejemplo: pérdida total en P1–P2, aplicada con `netem` en `p eth3` y `p2 eth1`.

1. **Detección.** BFD entre P1 y P2 deja de recibir paquetes. Tras tres intervalos de 300 ms declara la sesión caída y avisa a OSPF en los dos extremos.
2. **OSPF.** P1 y P2 retiran la adyacencia, inundan LSA nuevos y todos recalculan. PE1 elige `10.0.14.1` por `eth3` (costo 70).
3. **LDP.** PE1 ya tenía la etiqueta que P2 anunció para PE2 (LDP aprende de todos sus vecinos), así que cambia la etiqueta de transporte en cuanto cambia la ruta. La sesión LDP P1–P2 cae unos 15 s después, cuando vence el tiempo de espera de sus Hello.
4. **BGP.** La sesión VPNv4 entre loopbacks sigue arriba: PE1 y PE2 siguen alcanzándose por otro camino. Las rutas VPN no cambian; solo cambia cómo se llega al próximo salto BGP.
5. **Servicio.** Las sondas HTTP pueden perder como mucho una respuesta durante el cambio. El ensayo midió 1 051 ms de cambio de ruta con BFD frente a 32 563 ms con OSPF solo.

Sin BFD (enlaces PE1–P2 y P1–PE2, o el ensayo en modo «ospf»), la detección espera el dead interval de OSPF, unos 40 s.

**Por qué `netem` y no `ip link set down`.** `arranque.sh` vuelve a subir las interfaces cada 2 s. Además, apagar la interfaz da una señal local inmediata, que no es lo que pasa cuando falla el medio. `netem` con pérdida del 100 % deja la interfaz arriba y obliga a detectar el fallo por protocolo, que es justo lo que BFD mejora. [netem en Containerlab](https://containerlab.dev/cmd/tools/netem/set/)

## 6. Glosario de consulta

| Sigla o término | Nombre completo o significado | Qué hace en esta red |
| --- | --- | --- |
| LAN / WAN | Local / Wide Area Network | La LAN agrupa equipos de una sede. La WAN las conecta mediante el operador |
| ISP / PoP | Internet Service Provider / Point of Presence | El operador presta el servicio privado. Cada PE es un punto de presencia |
| CE / PE / P | Customer Edge / Provider Edge / Provider | CE es el router de la sede, PE el borde que separa clientes, P el tránsito del núcleo |
| PC / SRV | Personal Computer / server | `pc-a`, `pc-b` (cajas de sucursal) y `srv-a`, `srv-b` (centros de datos) |
| `CUST` / `CUST_B` | Nombres de las VRF | `CUST` es la empresa A y `CUST_B` la empresa B. Son nombres elegidos, no protocolos |
| IP / IPv4 / CIDR | Internet Protocol / versión 4 / Classless Inter-Domain Routing | Una dirección identifica un extremo; la longitud de prefijo agrupa destinos |
| MAC / ARP | Media Access Control / Address Resolution Protocol | Dirección de enlace y mecanismo para averiguarla a partir de una IPv4 |
| MTU / FCS | Maximum Transmission Unit / Frame Check Sequence | Límite de tamaño y campo de verificación de trama |
| ICMP / RTT | Internet Control Message Protocol / Round-Trip Time | Mensajes de diagnóstico (ping) y tiempo de ida y vuelta |
| TCP / UDP | Transmission Control Protocol / User Datagram Protocol | TCP: flujo ordenado con confirmaciones. UDP: datagramas sin garantía |
| SYN / ACK / FIN / RST | Banderas TCP | Abrir, confirmar, cerrar o restablecer una conexión |
| IGP / OSPF / SPF | Interior Gateway Protocol / Open Shortest Path First / Shortest Path First | Protocolo interno del núcleo y cálculo del camino de menor costo |
| LSA / LSDB / RID | Link-State Advertisement / Database / Router ID | Descripción de enlaces, base que las reúne e identificador del router |
| Dead interval | Tiempo de espera de OSPF | Sin Hello durante ese tiempo (40 s por defecto) el vecino se da por caído |
| BFD | Bidirectional Forwarding Detection | Detección rápida de pérdida entre vecinos. Aquí 300 ms × 3 en el camino principal |
| MPLS / LSR / LER | Multiprotocol Label Switching / Label Switching Router / Label Edge Router | Reenvío por etiquetas; P es LSR y PE es LER |
| LDP / FEC / LSP | Label Distribution Protocol / Forwarding Equivalence Class / Label Switched Path | LDP anuncia etiquetas por destino (FEC). El camino resultante es unidireccional |
| Push / swap / pop | Operaciones MPLS | Añadir, sustituir o retirar una etiqueta |
| PHP / implicit-null | Penultimate Hop Popping / etiqueta reservada 3 | El último PE pide que el penúltimo salto retire la etiqueta de transporte |
| BoS / TTL / TC | Bottom of Stack / Time To Live / Traffic Class | Marca S de la última etiqueta, límite de saltos y clase de tráfico (antes EXP) |
| VPN / RPV / L3VPN | Virtual Private Network / Red Privada Virtual / Layer 3 VPN | Servicio que interconecta redes IP privadas. Separar rutas no es cifrar |
| VRF | Virtual Routing and Forwarding | Tabla de rutas propia por cliente dentro de un PE (tabla Linux 100 y 200) |
| AS / ASN | Autonomous System / Number | Dominio administrativo. El operador es 65000; cada sede tiene su AS privado |
| AS_PATH | Atributo BGP | Lista de AS que atravesó un anuncio. `ce1` ve `65000 65102` para la LAN de su centro de datos |
| BGP / iBGP / eBGP | Border Gateway Protocol / internal / external | iBGP entre PE (mismo AS). eBGP entre PE y CE (AS distintos) |
| MP-BGP / VPNv4 | Multiprotocol BGP / familia VPN de IPv4 | Transporta rutas de clientes con RD, RT y etiqueta (AFI 1, SAFI 128) |
| RD / RT | Route Distinguisher / Route Target | RD hace único un prefijo repetido en VPNv4. RT decide en qué VRF se importa |
| NLRI | Network Layer Reachability Information | Los destinos que anuncia un UPDATE de BGP |
| prefix-list | Lista de prefijos de FRR | Enumera prefijos exactos permitidos, como `10.10.10.0/24` |
| route-map | Política de rutas de FRR | Aplica una `prefix-list` a lo que entra o sale de un vecino BGP. Lo no permitido se descarta |
| RIB / FIB | Routing / Forwarding Information Base | Rutas aprendidas y rutas instaladas para reenviar |
| LIB / LFIB | Label Information Base / Label Forwarding Information Base | Etiquetas aprendidas y acciones instaladas para cada etiqueta entrante |
| rp_filter | Reverse Path Filter de Linux | Descarta paquetes cuyo origen no volvería por la misma interfaz. Se desactiva porque las VRF y los caminos asimétricos lo dispararían |
| sysctl | Parámetros del kernel | `ip_forward`, `rp_filter`, `mpls.platform_labels` y `mpls.conf.<iface>.input` |
| veth | Virtual Ethernet pair | Par de interfaces conectadas entre sí. Containerlab las usa como cables |
| netem | Network Emulator de Linux (`tc`) | Añade pérdida, retardo o jitter a una interfaz. Aquí simula el corte de un enlace |
| QoS / DSCP / EF | Quality of Service / Differentiated Services Code Point / Expedited Forwarding | Tratamiento diferenciado. No está implementado; es una ampliación del plan |
| GTSM / ttl-security | Generalized TTL Security Mechanism | Exige que ciertos paquetes de control lleguen con TTL máximo. Se desactiva en LDP por la sesión PE1–P2 |
| FRR / vtysh | FRRouting / su consola unificada | Suite de protocolos de los ocho routers |
| zebra / staticd / watchfrr | Procesos base de FRR | Zebra instala rutas en el kernel, staticd las estáticas, watchfrr vigila y reinicia los demás |
| Containerlab | Herramienta de laboratorios con contenedores | Crea nodos y cables a partir del YAML |
| TopoViewer / Edgeshark | Extensiones de Cursor | Dibujo de la topología y captura de interfaces de contenedores |
| systemd | Gestor de servicios de Linux | Ejecuta `vigilar-enlaces.sh` como servicio `mpls-empresa` |
| API / HTTP / JSON | Application Programming Interface / Hypertext Transfer Protocol / JavaScript Object Notation | La aplicación de pedidos responde en HTTP con cuerpos JSON |
| Idempotency-Key | Cabecera HTTP | Clave única por solicitud. Repetir la misma clave devuelve el mismo folio |
| SQLite | Base de datos en un archivo | Cada servidor guarda sus pedidos en `/tmp/pedidos.sqlite` |
| Prometheus / PromQL | Base de series temporales / su lenguaje de consulta | Guarda cada 15 s lo que publica el colector y responde a las consultas de Grafana |
| Grafana / dashboard | Visualizador / tablero | Muestra las tres páginas del laboratorio |
| Colector | `observabilidad/colector/colector.py` | Proceso de solo lectura que consulta FRR, el kernel y la API, y publica métricas |
| YAML / JSON | Formatos de texto | El YAML describe la topología; el JSON de anotaciones controla el dibujo en TopoViewer |
| VM | Virtual Machine | Ubuntu Server x86_64 en TrueNAS Scale: 4 vCPU, 7,7 GiB. Da el kernel a todos los contenedores |
| PCAP / PCAPNG / RX / TX | Packet Capture / receive / transmit | Archivo de captura y sentidos de tráfico desde el punto de vista de una interfaz |
| RFC / IETF | Request for Comments / Internet Engineering Task Force | Documentos de estándares y organización que los publica |

**RD, RT y etiqueta, tres decisiones distintas.** En BGP, el RD da a cada ruta un nombre único. Para decidir en qué VRF colocarla se consulta el RT. Cuando llega un paquete desde el núcleo, el PE usa la etiqueta VPN para saber en qué VRF buscar el destino. [Arquitectura VPN de capa 3](https://www.rfc-editor.org/rfc/rfc4364.html)

### Por qué estos equipos

| Decisión | Ventaja para este proyecto | Alternativa y cuándo tendría sentido |
| --- | --- | --- |
| Router Linux con FRR en P, PE y CE | Se inspeccionan protocolo, kernel y captura en la misma VM. Una imagen hace de P, PE o CE según los procesos activos | Un sistema de fabricante enseña su CLI; un router físico permite medir colas reales. No caben en esta VM |
| FRR con eBGP en los CE | El cliente anuncia y retira sus LAN; el operador filtra lo contratado | Rutas estáticas, como en MPLS-CORP, bastan para una sede con un solo acceso y pocos cambios |
| Dos PE | Hay un trayecto VPNv4 real entre bordes | Con un solo PE solo se estudiaría la segmentación local |
| Dos P y cinco enlaces | Swap antes de PHP, camino principal y dos respaldos con costos distintos | Un solo P no permite enseñar el swap ni un corte con alternativa |
| VRF en infraestructura compartida | Cada cliente tiene su vista y los P solo transportan | Cables dedicados por cliente, o IPsec si se necesita cifrado |
| Enlaces `/31` y loopbacks `/32` | Dos direcciones por cable y una identidad estable por router | Un `/30` gasta cuatro direcciones; una sesión BGP por IP de cable cae con ese cable |
| BFD solo en el camino principal | Detección rápida donde importa y comparación directa con los enlaces sin BFD | BFD en todos los enlaces acortaría también la detección de los respaldos |

## 7. Lectura de los archivos

Empieza por el YAML (equipos y cables), sigue con `daemons` (qué procesos de FRR arrancan), con `frr.conf` (qué hace cada router) y con los scripts (cómo se prepara cada nodo). Los archivos llevan comentarios en cada bloque principal: `#` en YAML, en `daemons` y en los scripts; `!` en `frr.conf`.

### 7.1 mpls-empresa.clab.yml

| Bloque | Qué representa |
| --- | --- |
| `name: mpls-empresa` | Nombre del laboratorio. Los contenedores se llaman `clab-mpls-empresa-<nodo>` y el estado del despliegue va a `clab-mpls-empresa/` |
| `mgmt` | Red Docker de gestión `mpls-empresa-mgmt`, `172.20.21.0/24`. Es `eth0` de cada nodo y no transporta tráfico de clientes |
| `topology.defaults` | Valores comunes a los doce nodos. `entrypoint: /bin/sh` y `cmd: /usr/local/bin/arranque.sh` hacen que `arranque.sh` sea el proceso principal. Se usa en lugar de `exec` porque Containerlab solo ejecuta `exec` al crear el contenedor, no al reiniciarlo |
| `nodes.pe1`, `nodes.pe2` | PE. Imagen FRR, icono `pe` en TopoViewer, montajes de `daemons`, `frr.conf`, `esperar-frr.sh` y `arranque.sh`, y `sysctls` de reenvío, `rp_filter=0` y `mpls.platform_labels` |
| `nodes.p`, `nodes.p2` | P1 y P2. Igual que los PE, con otro icono. Sin BGP (lo decide su `daemons`) |
| `nodes.ce1`, `ce2`, `ce-b1`, `ce-b2` | CE de A y de B. FRR sin MPLS: no llevan `mpls.platform_labels` |
| `nodes.pc-a`, `pc-b` | Cajas de sucursal. `python:3.12-alpine` con la aplicación montada en `/opt/pedidos` |
| `nodes.srv-a`, `srv-b` | Servidores. La variable `EMPRESA` (A o B) da su identidad a la API |
| `links` | Trece cables `endpoints: [nodo:iface, nodo:iface]`: cuatro de LAN, cuatro de acceso CE–PE y cinco de núcleo |

`binds` monta archivos del proyecto dentro del contenedor (`origen:destino`, `:ro` de solo lectura). `sysctls` fija parámetros del kernel en el espacio de red del nodo antes de arrancar. `labels.topoViewer-role` solo elige el icono del dibujo.

### 7.2 configs/*/daemons

Archivo de FRR que dice qué procesos arrancan. Es una plantilla estándar; solo cambian estas líneas:

| Nodos | `bgpd` | `ospfd` | `ldpd` | `bfdd` |
| --- | --- | --- | --- | --- |
| `pe1`, `pe2` | yes | yes | yes | yes |
| `p`, `p2` | no | yes | yes | yes |
| `ce1`, `ce2`, `ce-b1`, `ce-b2` | yes | no | no | no |

`zebra`, `staticd` y `watchfrr` arrancan siempre. `watchfrr_options="-T 120"` da 120 s a cada proceso para arrancar: con poca RAM, el arranque pasa de 20 s y el valor por defecto mataría el reinicio. `vtysh_enable=yes` carga `frr.conf` al arrancar.

### 7.3 configs/p/frr.conf y configs/p2/frr.conf (routers P)

| Bloque | Qué hace |
| --- | --- |
| `hostname` | Nombre del router en el prompt de `vtysh` |
| `interface lo` | Loopback `10.255.255.2/32` (P1) o `.4/32` (P2), en el área 0 con costo 1. Es el router-id y la dirección de transporte LDP |
| `interface ethX` | Dirección del `/31`, `ip ospf network point-to-point` (sin elección de DR), `ip ospf cost` (el mismo en los dos extremos) y `ip ospf area 0`. `ip ospf bfd` solo en los enlaces del camino principal |
| `router ospf` | Proceso OSPF con `ospf router-id` igual a la loopback |
| `mpls ldp` | `router-id`, `discovery transport-address` (la loopback), `ttl-security disable` y la lista de interfaces donde LDP envía Hello: solo las de núcleo |

P1 tiene BFD en `eth1` (hacia PE1) y `eth3` (hacia P2); `eth2` (respaldo hacia PE2, costo 90) no. P2 tiene BFD en `eth1` (hacia P1) y `eth2` (hacia PE2); `eth3` (atajo hacia PE1, costo 60) no.

### 7.4 configs/pe1/frr.conf y configs/pe2/frr.conf (routers PE)

Los dos archivos tienen la misma estructura; cambian direcciones, costos, vecinos, RD de B y los prefijos que cada lado acepta.

| Bloque | Qué hace |
| --- | --- |
| `interface lo` | Loopback `10.255.255.1/32` (PE1) o `.3/32` (PE2): router-id, transporte LDP y origen de la sesión BGP VPNv4 |
| `interface ethX` de núcleo | Igual que en los P. PE1: `eth2` (costo 10, BFD) y `eth3` (costo 60). PE2: `eth3` (costo 10, BFD) y `eth1` (costo 90) |
| Interfaces de acceso | No aparecen en `frr.conf`: `arranque.sh` las mete en su VRF y les pone la dirección. FRR las ve ya dentro de `CUST` o `CUST_B` |
| `router ospf` y `mpls ldp` | Igual que en los P, solo con interfaces de núcleo. OSPF y LDP no entran en las VRF |
| `ip prefix-list` | Lo contratado. `*-DESDE-CE`: lo que el PE acepta del CE. `*-HACIA-CE`: lo que el PE envía al CE. PE1 envía a `ce-b1` también el `/32`; PE2 lo acepta de `ce-b2` |
| `route-map CUST-IN/OUT`, `CUSTB-IN/OUT` | Aplican cada `prefix-list` a un vecino. Un `route-map` con un solo `permit` descarta todo lo demás |
| `router bgp 65000` | Instancia global. `no bgp default ipv4-unicast` evita activar familias sin pedirlo. Vecino iBGP: la loopback del otro PE con `update-source lo`. En `address-family ipv4 vpn`: `activate`, `next-hop-self` y `send-community extended` (los RT son comunidades extendidas) |
| `router bgp 65000 vrf CUST` | eBGP con el CE de A (`192.168.1.1` AS 65101 en PE1; `192.168.2.1` AS 65102 en PE2) y sus `route-map`. `rd vpn export 65000:1`, `rt vpn both 65000:100`, `label vpn export auto` (FRR elige la etiqueta VPN), `export vpn` e `import vpn` (copian rutas entre la VRF y VPNv4) |
| `router bgp 65000 vrf CUST_B` | Lo mismo para B: AS 65201 o 65202, RD `65000:201` en PE1 y `65000:202` en PE2, RT `65000:200` |

### 7.5 configs/ce*/frr.conf (routers CE)

| Bloque | Qué hace |
| --- | --- |
| `interface eth1` | Enlace con el PE (`192.168.x.1/31`) |
| `interface eth2` | Gateway de la LAN (`10.10.10.1/24` en sucursal, `10.20.20.1/24` en centro de datos) |
| `ip route` (solo `ce1` y `ce-b2`) | `ce1`: envía `10.202.20.10/32` a PE1 para que la prueba negativa de A llegue al operador. `ce-b2`: el `/32` vive en la loopback de `srv-b`, así que se envía a `10.20.20.10` |
| `ip prefix-list HACIA-PE` y `DESDE-PE` | Lo que el CE anuncia y lo que acepta. `ce-b1` acepta también el `/32`; `ce-b2` lo anuncia |
| `route-map HACIA-PE` y `DESDE-PE` | Aplican las listas al vecino PE en salida y entrada |
| `router bgp 651xx` o `652xx` | AS privado de la sede, `bgp router-id` igual al gateway, vecino PE en AS 65000 y `network` de la LAN (y del `/32` en `ce-b2`) |

### 7.6 Scripts

| Archivo | Qué hace |
| --- | --- |
| [`scripts/arranque.sh`](scripts/arranque.sh) | Proceso principal de cada nodo. `esperar_ifaces` espera los cables. `red` aplica por nodo `rp_filter`, `mpls.conf.<iface>.input`, VRF (`ip link add CUST type vrf table 100`), interfaces esclavas de su VRF, direcciones y rutas de las terminales. `configurar` llama a `red` y arranca FRR o la API. El bucle final repite `red` cada 2 s |
| [`scripts/esperar-frr.sh`](scripts/esperar-frr.sh) | Espera a que `vtysh` vea `ospfd` o `bgpd`. Si no, mata `watchfrr`, borra los PID y reinicia FRR |
| [`scripts/asegurar-frr.sh`](scripts/asegurar-frr.sh) | Desde la VM, recorre los ocho routers y reinicia FRR donde `vtysh` no conecte |
| [`scripts/vigilar-enlaces.sh`](scripts/vigilar-enlaces.sh) | Desde la VM, hace `containerlab deploy` al iniciar y tras cada arranque de un contenedor del laboratorio, con `flock` para no solaparse |
| [`scripts/mpls-empresa.service`](scripts/mpls-empresa.service) | Unidad systemd que mantiene `vigilar-enlaces.sh` corriendo (`Restart=always`) |
| [`scripts/ensayo-bfd.sh`](scripts/ensayo-bfd.sh) | Compara OSPF solo y OSPF+BFD con pérdida del 100 % en P1–P2 y mide ruta y HTTP en milisegundos |

### 7.7 Aplicación de pedidos

**[`apps/pedidos/server.py`](apps/pedidos/server.py).** Servidor HTTP de la biblioteca estándar de Python (`ThreadingHTTPServer`), sin dependencias externas.

- La identidad sale de `EMPRESA`. La base es `/tmp/pedidos.sqlite`, con una tabla `pedidos` donde `clave` y `folio` son únicos.
- `GET /salud` responde `{"empresa": ..., "estado": "ok"}`.
- `POST /pedidos` exige `Idempotency-Key` y un JSON con `articulo` y `cantidad`. Si la clave existe, devuelve `200` con el folio anterior. Si no, inserta y devuelve `201` con un folio `A-0001`, `B-0001`… Un candado evita que dos solicitudes simultáneas generen el mismo folio.
- `GET /pedidos/{folio}` devuelve el pedido o `404`.
- Cada solicitud se registra en `/tmp/pedidos.log` con `origen=<ip>`.

La base vive en `/tmp`: sobrevive al reinicio del contenedor pero no a un `destroy` o `--reconfigure`.

**[`apps/pedidos/cliente.py`](apps/pedidos/cliente.py).** Cliente de línea de comandos que abre el socket desde `ORIGEN` (por defecto `10.10.10.10`) para salir por la LAN y no por la gestión. Subcomandos: `salud`, `sonda` (igual que `salud`, pensado para cambiar `DESTINO`), `alta --clave --articulo --cantidad` y `consultar <folio>`. Imprime el código HTTP en la primera línea y el cuerpo en la segunda; si no hay conexión, imprime `sin respuesta: <motivo>`. Variables: `DESTINO`, `PUERTO` y `TIMEOUT` (4 s por defecto).

### 7.8 mpls-empresa.clab.yml.annotations.json

Guarda el dibujo de TopoViewer: posición de cada nodo, grupos y textos. Cambiarlo solo mueve iconos. Para cambiar un enlace o una dirección se editan el YAML, `configs/` o `arranque.sh`.

## 8. Observabilidad: cómo se construye cada cifra

```mermaid
flowchart LR
  FRR["vtysh JSON en los routers"] --> COL["colector.py<br/>cada 15 s"]
  K["contadores del kernel"] --> COL
  S["cliente.py salud<br/>dentro de pc-a y pc-b"] --> COL
  D["API de Docker y /proc<br/>cada 45 s"] --> COL
  COL -->|"/metrics :9105"| PR["Prometheus<br/>retención 6 h"]
  PR --> G["Grafana<br/>3 dashboards"]
```

| Pieza | Archivo | Papel |
| --- | --- | --- |
| Colector | [`observabilidad/colector/colector.py`](observabilidad/colector/colector.py) | Entra por el socket de Docker y ejecuta comandos de solo lectura: `show ... json` de FRR, `rx_bytes` y `tx_bytes` de PE1 y `cliente.py salud` en las PCs. Publica métricas `l3vpn_*` con el instante de cada muestra |
| Pruebas del colector | [`observabilidad/colector/pruebas.py`](observabilidad/colector/pruebas.py) | Pruebas unitarias de la clasificación (camino, BFD, sonda, inventario, etiquetas), sin tocar el laboratorio |
| Prometheus | [`observabilidad/prometheus/prometheus.yml`](observabilidad/prometheus/prometheus.yml) | Lee `/metrics` del colector y guarda 6 h o 256 MB |
| Generador | [`observabilidad/grafana/construir_dashboard.py`](observabilidad/grafana/construir_dashboard.py) | Escribe los tres JSON de dashboard. Grafana lee los JSON, no el script |
| Aprovisionamiento | [`observabilidad/grafana/provisioning/`](observabilidad/grafana/provisioning) | Datasource Prometheus y carpeta de dashboards, revisada cada 30 s |
| Compose | [`observabilidad/compose.yml`](observabilidad/compose.yml) | Levanta los tres servicios. Grafana solo escucha en `127.0.0.1:3000` |

**Conceptos que usa el tablero.**

- **Frescura.** Cada muestra lleva su instante. Si tiene más de 50 s (120 s en recursos), el panel dice «Sin datos». Así una telemetría caída no se confunde con una red caída.
- **Inventario.** El denominador de OSPF (10), LDP (10), VPNv4 (1), eBGP (4) y BFD (6) sale del diseño, no de lo que FRR muestre en ese momento. Un vecino que desaparece queda como «Vecino ausente» y cuenta en «A revisar»; el denominador no baja.
- **Observación y clave.** Cada fila del detalle es una observación (por ejemplo, el OSPF de P1 hacia P2 por `eth3`) con una etiqueta estable `clave`. Aunque cambie su estado nativo, sigue siendo la misma observación.
- **Tiempo en estado.** «En estado» es el reloj nativo de FRR (sobrevive a un reinicio del colector). «En este estado ≥» y «Observado desde» los lleva el colector y empiezan de cero si se reinicia.
- **Cuadrícula de 15 s.** Los resúmenes «en el intervalo» y el tiempo medio por sesión evalúan cada 15 s qué estado tenía cada observación. Una lectura vencida o un hueco cuenta como «Sin datos». En el detalle, la suma por observación se divide entre el número de observaciones, así que Operativo + A revisar + Sin datos suman la ventana elegida.

El detalle de cada fuente y de lo que FRR 8.4 no expone (no hay gNMI ni contador por etiqueta, y los RTT de BFD vienen a cero) está en [observabilidad/README.md](observabilidad/README.md).
