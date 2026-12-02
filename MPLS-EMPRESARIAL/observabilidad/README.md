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

El JSON de `grafana/dashboards/operacion-l3vpn.json` es el tablero. `construir_dashboard.py` lo regenera si cambia el diseño; Grafana no ejecuta ese script. El aprovisionamiento lo carga como página de inicio y no admite guardarlo desde el navegador.

## De dónde sale cada cifra

El colector entra por el socket de Docker y ejecuta comandos de lectura. No cambia rutas, VRF ni la API.

| Panel | Origen en esta VM |
| --- | --- |
| Sucursal A y B | `cliente.py salud` dentro de `pc-a` o `pc-b`, origen `10.10.10.10`, destino `10.20.20.10`. Disponible solo con HTTP 200 y `empresa` A o B |
| Camino | `show ip route 10.255.255.3/32 json` en PE1 |
| BFD P1 — P2 | `show bfd peers json` en P1. La sesión es el par `10.0.24.1` de `eth3`. P1 también tiene BFD con PE1 (`10.0.12.0` en `eth1`); esa no es la fila |
| Tráfico | `rx_bytes` y `tx_bytes` del kernel en PE1 `eth2` y `eth3` |
| OSPF | `show ip ospf neighbor json` |
| LDP | `show mpls ldp neighbor json` |
| VPNv4 | `show bgp ipv4 vpn summary json` en PE1, par `10.255.255.3` |
| eBGP | `show bgp vrf CUST summary json` y `show bgp vrf CUST_B summary json` |

El aviso `% Can't open configuration file /etc/frr/vtysh.conf` sale en esta imagen y no indica un fallo. El colector lo ignora y lee el JSON que viene después.

## Cómo se nombra el camino

La métrica es la que FRR instala, comprobada en esta VM. No se le suma el costo 1 de la loopback.

| Estado | Métrica | Siguiente salto | Interfaz | Por qué |
| --- | --- | --- | --- | --- |
| Principal | 30 | `10.0.12.1` | `eth2` | Costos 10+10+10: PE1–P1, P1–P2 y P2–PE2 |
| Respaldo | 70 | `10.0.14.1` | `eth3` | Costos 60+10: PE1–P2 y P2–PE2 |
| Otro camino | cualquier otra | la que instale FRR | la que instale FRR | Incluye la métrica 100, que también sale por `eth2` (costos 10+90, P1–PE2) |
| Sin ruta | — | — | — | El JSON no trae `10.255.255.3/32`. En esta imagen es `{}` |
| Sin datos | — | — | — | El colector no entregó una muestra nueva en 50 s |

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
