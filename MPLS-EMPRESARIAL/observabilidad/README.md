# Observabilidad de la L3VPN empresarial

Grafana es el tablero de operación. TopoViewer sigue mostrando la topología y Wireshark las capturas. Este directorio se levanta y se apaga sin tocar los doce contenedores del laboratorio.

La referencia de presentación es [srl-telemetry-lab](https://github.com/srl-labs/srl-telemetry-lab): datasource y tablero aprovisionados, sin importarlos a mano. Ese laboratorio lee gNMI de SR Linux. FRR 8.4 no habla gNMI, así que aquí la fuente es Prometheus y un colector de solo lectura.

## Qué hay que recrear

| Pieza | Imagen | Dónde está |
| --- | --- | --- |
| Grafana 11.6.3 | `grafana/grafana:11.6.3` | `compose.yml` y `grafana/` |
| Prometheus 3.2.1 | `prom/prometheus:v3.2.1` | `prometheus/prometheus.yml` |
| Colector | `python:3.12-alpine`, la que ya usa el laboratorio | `colector/colector.py` |

Los digest de Grafana y Prometheus van fijados en `compose.yml`. No hay contraseñas en Git. Al primer arranque Grafana escribe una clave de administrador en `datos/grafana/clave-admin`, que está ignorada. El tablero se abre sin iniciar sesión.

Prometheus guarda como máximo 6 h o 256 MB. Los datos viven en `datos/`, fuera de Git.

## Arranque

Los comandos de uso están en la guía, sección Observabilidad. Desde este directorio:

```bash
docker compose -f observabilidad/compose.yml up -d
docker compose -f observabilidad/compose.yml stop colector
docker compose -f observabilidad/compose.yml start colector
docker compose -f observabilidad/compose.yml down
```

`down` borra los contenedores de observabilidad y conserva `datos/`. No para la L3VPN. Grafana escucha solo en `127.0.0.1:3000`.

`construir_dashboard.py` regenera tres JSON y Grafana no ejecuta ese script. `operacion-l3vpn.json` (UID `l3vpn-operacion`) es la página de inicio. `detalle-l3vpn.json` y `recursos-l3vpn.json` se aprovisionan en la misma carpeta. El aprovisionamiento no admite guardarlos desde el navegador.

El tema de la sesión anónima sale de `GF_USERS_DEFAULT_THEME=dark` en `compose.yml`. En esta instalación no hay una preferencia de organización ni de usuario en la base de Grafana, así que esa variable es la que gana. Hay que recrear el contenedor para que un cambio de la variable llegue a la página.

## De dónde sale cada cifra

El colector entra por el socket de Docker y ejecuta comandos de lectura. No cambia rutas, VRF ni la API.

| Panel | Origen en esta VM |
| --- | --- |
| Sucursal A y B | `cliente.py salud` dentro de `pc-a` o `pc-b`, origen `10.10.10.10`, destino `10.20.20.10`. Disponible solo con HTTP 200 y `empresa` A o B |
| Camino | `show ip route 10.255.255.3/32 json` en PE1 |
| BFD P1 — P2 | `show bfd peers json` en P1. La sesión es el par `10.0.24.1` de `eth3`. P1 también tiene BFD con PE1 (`10.0.12.0` en `eth1`); esa no es la fila |
| Tráfico | `rx_bytes` y `tx_bytes` del kernel en PE1 `eth2` y `eth3`. El gráfico separa RX y TX. En el mapa, RX+TX solo aparece en PE1—P1 y PE1—P2 |
| Mapa | Estado OSPF de los dos extremos de cada enlace del núcleo, más la ruta instalada en PE1 |
| Ruta de las VRF | `show ip route vrf CUST 10.20.20.0/24 json` y la misma consulta en `CUST_B`, en PE1. El salto y las etiquetas salen de ese JSON |
| Recursos | `/proc/stat` y `/proc/meminfo` del invitado, cada 45 s. CPU y RAM de cada contenedor por la API de Docker, en el mismo intervalo y fuera del ciclo de 15 s |
| OSPF | `show ip ospf neighbor json` |
| LDP | `show mpls ldp neighbor json` |
| VPNv4 | `show bgp ipv4 vpn summary json` en PE1, par `10.255.255.3` |
| eBGP | `show bgp vrf CUST summary json` y `show bgp vrf CUST_B summary json` |

El aviso `% Can't open configuration file /etc/frr/vtysh.conf` sale en esta imagen y no indica un fallo. El colector lo ignora y lee el JSON que viene después.

## Cómo se nombra el camino

La métrica es la que FRR instala, comprobada en esta VM. No se le suma el costo 1 de la loopback.

| Estado | Recorrido en la tarjeta | Métrica | Siguiente salto | Interfaz | Por qué |
| --- | --- | --- | --- | --- | --- |
| Principal | PE1 → P1 → P2 → PE2 | 30 | `10.0.12.1` | `eth2` | Costos 10+10+10: PE1–P1, P1–P2 y P2–PE2 |
| Respaldo | PE1 → P2 → PE2 | 70 | `10.0.14.1` | `eth3` | Costos 60+10: PE1–P2 y P2–PE2 |
| Otro camino | el salto real; si es métrica 100 por `eth2`, PE1 → P1 → PE2 | cualquier otra | la que instale FRR | la que instale FRR | La métrica 100 también sale por `eth2` (costos 10+90). La interfaz no identifica el camino |
| Sin ruta | sin prefijo | — | — | — | El JSON no trae `10.255.255.3/32`. En esta imagen es `{}` |
| Sin datos | — | — | — | — | El colector no entregó una muestra nueva en 50 s |

## Lo que FRR 8.4 no expone de forma fiable

- No hay puerto Prometheus ni gNMI. `ss` dentro de PE1 solo muestra BGP y los puertos de `vtysh`.
- Los RTT de `show bfd peers json` vienen a cero. El tablero usa el campo `status`, no el RTT.
- No hay un contador por etiqueta MPLS que valga la pena graficar. Las etiquetas cambian en cada sesión LDP. El tráfico es el contador de la interfaz.
- El JSON de BFD identifica al vecino por IP e interfaz, no por nombre. El nombre P1 — P2 sale de la configuración: `p eth3` `10.0.24.0` hacia `p2 eth1` `10.0.24.1`, ambos con `ip ospf bfd`.

## Estados del servicio

| Valor | Cuándo |
| --- | --- |
| Disponible | HTTP 200 y el JSON trae la empresa de esa PC |
| Sin respuesta | Tiempo agotado, HTTP distinto de 200, o JSON sin empresa |
| Empresa incorrecta | HTTP 200 y el JSON trae la otra empresa |
| Sin datos | No hubo muestra nueva en 50 s, o el colector está parado |

La latencia se mide dentro de la PC, alrededor de la llamada HTTP, no incluye el arranque de `docker exec`. Solo se publica si hubo respuesta.

## Qué entra en cada cuenta

El denominador es el inventario de `mpls-empresa.clab.yml` y de `configs/*/frr.conf`. Una consulta completa que ya no lista un vecino deja la fila en «Vecino ausente» y el denominador no baja. Si falla la consulta a ese router, o la muestra tiene más de 50 s, la fila dice «Sin datos». Ninguno de los dos casos puede pintarse como 100 % operativo.

| Protocolo | Filas | Desde dónde se lee |
| --- | --- | --- |
| OSPF | 10 | Los dos extremos. PE1 ve a P1 y P2, PE2 ve a P1 y P2, P1 ve a PE1, PE2 y P2, P2 ve a PE1, PE2 y P1. Las dos observaciones se conservan |
| LDP | 10 | Los dos extremos. Es la sesión entre router-id, no el cable. El cable está en la fila OSPF y en el mapa |
| MP-BGP VPNv4 | 1 | Solo PE1, hacia PE2. No se duplica en PE2 |
| eBGP | 4 | El PE, no el CE. CUST y CUST_B en PE1 y en PE2. Trae el AS remoto y los prefijos recibidos |
| BFD | 6 | Los dos extremos del camino principal: PE1—P1, P1—P2 y P2—PE2. Los enlaces de respaldo no tienen `ip ospf bfd` |

La cronología de BFD sigue siendo una sola serie: P1 mira a `10.0.24.1` por `eth3`. No se mezcla con las otras cinco.

## Cuánto tiempo lleva así

OSPF usa `upTimeInMsec` mientras la adyacencia está en Full. LDP usa `upTime` de la sesión. BGP usa `peerUptimeMsec` mientras está Established. BFD usa `uptime` en segundos mientras `status` es up. La ruta de la VRF usa el `uptime` de la entrada. Esos relojes los lleva FRR y sobreviven a un reinicio del colector.

«En este estado ≥» y «Observado desde» los lleva este proceso. Empiezan cuando ve el valor actual y vuelven a cero si el colector se reinicia. No se presentan como el tiempo real del protocolo.

En el intervalo elegido, cada punto de una cuadrícula común de 15 s suma 15 s al estado que tenía. Los resúmenes de Operación (sucursales, BFD P1–P2 y camino) aplican la misma frescura de 50 s que la cronología: si una lectura vence, el tiempo posterior cuenta como «Sin datos», igual que un hueco. La retención es de 6 h.

En el detalle, «Tiempo medio por sesión en el intervalo» es un promedio por observación, en tiempo de reloj. Las observaciones son las claves distintas de `l3vpn_sesion_estado{inventario="si"}` que pasan el filtro de protocolo, router y VRF durante el intervalo; un vecino que pasa de Full a caído y vuelve sigue siendo una sola. En cada punto de la cuadrícula, el valor 1 cuenta como operativo, 0 y 2 como «A revisar», y el valor 3, una lectura con más de 50 s o un hueco como «Sin datos». Cada duración es la suma de esos tiempos dividida entre las observaciones, así que las tres suman la ventana elegida con la precisión del muestreo. Con 31 observaciones sanas durante 15 min se lee Operativo 00:15:00, A revisar 00:00:00, Sin datos 00:00:00 y Observaciones 31. Si el filtro no encuentra ninguna observación en el intervalo, el panel dice «Sin datos».

## Mapa y recursos

El camino principal, costo 30, marca PE1—P1, P1—P2 y P2—PE2. El respaldo, costo 70, marca PE1—P2 y P2—PE2. El costo 100 por `eth2` marca PE1—P1 y P1—PE2. Un enlace de respaldo que sigue en Full queda «disponible» y «fuera del camino». «Caído» solo cuando un extremo OSPF no está en Full. «Sin datos» cuando falta la consulta.

La CPU de la VM sale de `/proc/stat`. 100 % significa los núcleos de la VM ocupados. La de un contenedor sale de la API de Docker y 100 % es un núcleo, como `docker stats`. La memoria está en MiB: la de la VM es MemTotal menos MemAvailable. Esta pasada es de 45 s y no bloquea las sondas. Una muestra de recursos con más de 120 s se ve como Sin datos. El filtro «Grupo» (router, aplicacion, monitoreo) solo afecta a las gráficas por contenedor; las tarjetas de la VM siempre muestran la máquina completa. No hay temperaturas.
