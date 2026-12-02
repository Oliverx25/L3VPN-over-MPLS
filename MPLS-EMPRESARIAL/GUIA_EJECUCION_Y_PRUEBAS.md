# L3VPN empresarial · Guía de ejecución, pruebas y resultados

Esta guía lleva el laboratorio desde el despliegue hasta la evidencia final. Cada caso de prueba tiene un objetivo, los pasos exactos, lo que debe responder la línea de comandos y lo que debe verse en Grafana. Al final está el registro de resultados de las corridas reales.

La prueba completa se considera superada cuando:

- Las dos aplicaciones responden con su propia identidad en la misma URL (`http://10.20.20.10:8080`).
- El prefijo exclusivo de B (`10.202.20.10/32`) no existe en la VRF de A.
- PE1 cambia de camino al cortar un enlace del camino principal y vuelve al restaurarlo, sin que ninguna empresa pierda su servicio de forma permanente.

**Dónde ejecutar los comandos.** La preparación de la VM (Docker, Containerlab, módulos MPLS del kernel) está en las secciones 1 y 2 de [la guía de MPLS-CORP](../MPLS-CORP/GUIA_EJECUCION_Y_PRUEBAS.md). A partir de aquí todo se ejecuta en Bash dentro de la VM Ubuntu, en `/home/oliverx25/L3VPN-over-MPLS/MPLS-EMPRESARIAL`. Si MPLS-CORP sigue desplegado, apágalo antes: `sudo containerlab destroy -t ../MPLS-CORP/mpls-corp.clab.yml --cleanup`.

**Contenido**

1. [Qué despliega el proyecto](#1-qué-despliega-el-proyecto)
2. [Scripts del laboratorio y cómo ejecutarlos](#2-scripts-del-laboratorio-y-cómo-ejecutarlos)
3. [Desplegar el laboratorio y el tablero](#3-desplegar-el-laboratorio-y-el-tablero)
4. [Cómo leer Grafana durante las pruebas](#4-cómo-leer-grafana-durante-las-pruebas)
5. [Casos de prueba paso a paso](#5-casos-de-prueba-paso-a-paso)
6. [Guion de demostración](#6-guion-de-demostración)
7. [Diagnóstico y arranque limpio](#7-diagnóstico-y-arranque-limpio)
8. [Resultados](#8-resultados)

## 1. Qué despliega el proyecto

```bash
cd /home/oliverx25/L3VPN-over-MPLS/MPLS-EMPRESARIAL
ls mpls-empresa.clab.yml configs/*/{daemons,frr.conf} apps/pedidos/{server.py,cliente.py} scripts/
```

Doce contenedores: ocho routers FRR (cuatro de núcleo y cuatro CE) y cuatro terminales Python. La red de gestión es `172.20.21.0/24` y cada contenedor se llama `clab-mpls-empresa-<nodo>`. Los CE solo arrancan `bgpd` (más `zebra` y `staticd`, que FRR arranca siempre).

| Enlace | Direcciones | Función |
| --- | --- | --- |
| `pc-a eth1` — `ce1 eth2` | `10.10.10.10/24` — `10.10.10.1/24` | LAN de la sucursal A |
| `ce1 eth1` — `pe1 eth1` | `192.168.1.1/31` — `192.168.1.0/31` | Acceso A en `CUST` |
| `pe1 eth2` — `p eth1` | `10.0.12.0/31` — `10.0.12.1/31` | Núcleo, costo 10, con BFD |
| `p eth3` — `p2 eth1` | `10.0.24.0/31` — `10.0.24.1/31` | Núcleo, costo 10, con BFD |
| `p2 eth2` — `pe2 eth3` | `10.0.43.0/31` — `10.0.43.1/31` | Núcleo, costo 10, con BFD |
| `pe1 eth3` — `p2 eth3` | `10.0.14.0/31` — `10.0.14.1/31` | Atajo de respaldo, costo 60 |
| `p eth2` — `pe2 eth1` | `10.0.23.0/31` — `10.0.23.1/31` | Respaldo lejano, costo 90 |
| `pe2 eth2` — `ce2 eth1` | `192.168.2.0/31` — `192.168.2.1/31` | Acceso A en `CUST` |
| `ce2 eth2` — `srv-a eth1` | `10.20.20.1/24` — `10.20.20.10/24` | LAN del centro de datos A |
| `pc-b eth1` — `ce-b1 eth2` | `10.10.10.10/24` — `10.10.10.1/24` | LAN de la sucursal B |
| `ce-b1 eth1` — `pe1 eth4` | `192.168.11.1/31` — `192.168.11.0/31` | Acceso B en `CUST_B` |
| `pe2 eth4` — `ce-b2 eth1` | `192.168.12.0/31` — `192.168.12.1/31` | Acceso B en `CUST_B` |
| `ce-b2 eth2` — `srv-b eth1` | `10.20.20.1/24` — `10.20.20.10/24` | LAN del centro de datos B |

`srv-b` tiene además `10.202.20.10/32` en `lo`. Ese prefijo solo se anuncia dentro de `CUST_B`.

- **OSPF y LDP.** Los cuatro routers del operador publican su loopback en el área 0. El costo de cada enlace está configurado en los dos extremos. LDP usa la loopback como dirección de transporte y solo habla por interfaces de núcleo.
- **VRF y eBGP.** PE1 y PE2 crean `CUST` (tabla 100) y `CUST_B` (tabla 200). Cada CE anuncia por eBGP solo el prefijo contratado y el PE lo filtra con un `route-map`. RT `65000:100` para A y `65000:200` para B. El RD de A es `65000:1` en los dos PE. El de B es `65000:201` en PE1 y `65000:202` en PE2.
- **BFD.** Los tres enlaces del camino principal llevan `ip ospf bfd` (intervalo 300 ms, multiplicador 3). Los dos enlaces de respaldo no.
- **Aplicación.** `srv-a` y `srv-b` ejecutan [server.py](apps/pedidos/server.py) en el puerto 8080. La variable `EMPRESA` vale `A` o `B` y cada uno tiene su SQLite en `/tmp`. [cliente.py](apps/pedidos/cliente.py) abre el socket desde `10.10.10.10` para que el tráfico salga por la LAN y no por la gestión.

Las imágenes son `frrouting/frr:latest` (FRR 8.4_git en esta VM) y `python:3.12-alpine`. Anota la versión efectiva con `sudo docker exec clab-mpls-empresa-p vtysh -c 'show version'`.

## 2. Scripts del laboratorio y cómo ejecutarlos

| Script | Dónde corre | Cuándo se usa | Cómo se ejecuta |
| --- | --- | --- | --- |
| [`scripts/arranque.sh`](scripts/arranque.sh) | Dentro de cada nodo, como proceso principal | Siempre, de forma automática | Lo lanza el YAML (`cmd: /usr/local/bin/arranque.sh`). No se ejecuta a mano |
| [`scripts/esperar-frr.sh`](scripts/esperar-frr.sh) | Dentro de cada router | Lo llama `arranque.sh` después de `frrinit.sh start` | Automático. Para probarlo: `sudo docker exec clab-mpls-empresa-pe1 sh /usr/local/bin/esperar-frr.sh; echo $?` |
| [`scripts/asegurar-frr.sh`](scripts/asegurar-frr.sh) | En la VM | Después del despliegue, o si `vtysh` no conecta | `bash scripts/asegurar-frr.sh` |
| [`scripts/vigilar-enlaces.sh`](scripts/vigilar-enlaces.sh) | En la VM, como servicio systemd | Siempre, para reponer los cables si Docker reinicia un nodo o la VM | Instalado con [`mpls-empresa.service`](scripts/mpls-empresa.service) |
| [`scripts/ensayo-bfd.sh`](scripts/ensayo-bfd.sh) | En la VM | Caso de prueba CP-14 | `REPETICIONES=1 bash scripts/ensayo-bfd.sh` o `bash scripts/ensayo-bfd.sh` |
| [`observabilidad/grafana/construir_dashboard.py`](observabilidad/grafana/construir_dashboard.py) | En la VM | Después de cambiar el tablero | `cd observabilidad && python3 -B grafana/construir_dashboard.py` |
| [`observabilidad/colector/pruebas.py`](observabilidad/colector/pruebas.py) | En la VM | Pruebas unitarias del colector, sin tocar el laboratorio | `cd observabilidad && python3 -B colector/pruebas.py` |

### arranque.sh

Es el proceso principal (PID 1) de los doce contenedores. Containerlab conecta `eth1` en adelante después de arrancar el contenedor, así que el script:

1. Espera a que existan las interfaces de datos del nodo.
2. Aplica `rp_filter=0`, MPLS de entrada (`net.mpls.conf.<iface>.input=1`), crea las VRF y pone las direcciones.
3. Arranca FRR en los routers, o la API en los servidores.
4. Se queda en un bucle que cada 2 s vuelve a aplicar la red, por si un cable se recrea.

Ese último bucle tiene una consecuencia para las pruebas: **un `ip link set ethX down` se deshace en menos de 2 s** porque el bucle vuelve a ejecutar `ip link set ethX up`. Por eso los cortes de esta guía usan `netem` con pérdida del 100 %, que deja la interfaz arriba y el bucle no la toca.

Para ver su registro:

```bash
sudo docker logs clab-mpls-empresa-pe1 2>&1 | grep arranque
```

**Resultado esperado.** `arranque: pe1 inicia`, quizá algún `esperando eth1`, y `arranque: pe1 listo`.

### esperar-frr.sh

Espera hasta 20 s a que `vtysh -c 'show daemons'` liste `ospfd` o `bgpd`. Si no responde, mata el `watchfrr` atascado, borra los PID y vuelve a arrancar FRR. Devuelve 0 si FRR responde y 1 si no.

### asegurar-frr.sh

Recorre los ocho routers. Si `vtysh` conecta, imprime `<nodo>: FRR responde`. Si no, imprime `<nodo>: vtysh no conecta, arrancando FRR` y reinicia FRR en ese nodo.

```bash
bash scripts/asegurar-frr.sh
```

**Resultado esperado.** Ocho líneas `FRR responde`: `pe1`, `pe2`, `p`, `p2`, `ce1`, `ce2`, `ce-b1` y `ce-b2`.

### vigilar-enlaces.sh y mpls-empresa.service

Docker no conserva los veth de datos cuando reinicia un contenedor o la VM. Este script, que corre en el host, hace un `containerlab deploy` al iniciar y otro cada vez que arranca un contenedor `clab-mpls-empresa-*`, agrupando los eventos de un mismo arranque. Un `flock` evita dos despliegues a la vez. `arranque.sh`, que seguía esperando dentro del nodo, completa entonces VRF, IP, FRR o la API.

Instalación, una sola vez:

```bash
sudo cp scripts/mpls-empresa.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now mpls-empresa
```

Comprobación:

```bash
systemctl is-active mpls-empresa
systemctl is-enabled mpls-empresa
journalctl -u mpls-empresa -n 20 --no-pager
```

**Resultado esperado.** `active` y `enabled`. Con el servicio activo, el primer despliegue al encender la VM lo hace el servicio.

### ensayo-bfd.sh

Compara la detección de un corte con OSPF solo y con OSPF+BFD. Para cada modo:

1. Activa o quita `ip ospf bfd` en las seis interfaces del camino principal.
2. Espera a que PE1 esté en el camino principal (métrica 30 por `10.0.12.1`) y a que BFD P1–P2 esté en el estado esperado.
3. Aplica pérdida del 100 % con `netem` en `p eth3` y `p2 eth1` (enlace P1–P2), sin apagar la interfaz.
4. Mide en milisegundos cuánto tarda PE1 en dejar de usar `10.0.12.1` (`ruta_ms`) y cuánto tardan `/salud` de `pc-a` y `pc-b` en responder `200` a la vez (`http_ms`).
5. Retira la pérdida, espera el camino principal y repite.

Al salir, por fin normal o por Ctrl+C, retira `netem` y deja BFD activo. Usa `sudo` internamente.

```bash
# Una pasada por modo, para comprobar el método (unos 3 minutos)
REPETICIONES=1 bash scripts/ensayo-bfd.sh

# Las cinco repeticiones del plan (unos 10–12 minutos)
bash scripts/ensayo-bfd.sh
```

**Salida esperada.** Una línea por repetición, por ejemplo `ospf+bfd rep=1 ruta_ms=1051 http_ms=1269`, y al final una tabla con mediana y peor caso por modo. Los datos crudos quedan en `/tmp/ensayo-bfd-XXXXXX/`. Containerlab imprime `extractXStats(): unsupported kind: netem`; la pérdida se aplica igual.

## 3. Desplegar el laboratorio y el tablero

### 3.1 La L3VPN

La primera vez, Docker descarga `python:3.12-alpine` además de las imágenes que ya usa MPLS-CORP.

```bash
cd /home/oliverx25/L3VPN-over-MPLS/MPLS-EMPRESARIAL
sudo containerlab deploy -t mpls-empresa.clab.yml
sudo containerlab inspect -t mpls-empresa.clab.yml
bash scripts/asegurar-frr.sh
```

Si el servicio `mpls-empresa` está activo, el `deploy` puede estar ya hecho. Repetirlo no daña nada: el `flock` evita que dos despliegues coincidan.

Para ver la topología: abre `mpls-empresa.clab.yml` con la extensión Containerlab de Cursor (TopoViewer usa los iconos de [mpls-empresa.clab.yml.annotations.json](mpls-empresa.clab.yml.annotations.json)). Como alternativa, `sudo containerlab graph -t mpls-empresa.clab.yml` sirve un visor HTML en `http://10.10.20.115:50080`; Ctrl+C lo cierra.

### 3.2 Grafana, Prometheus y el colector

El usuario del laboratorio está en el grupo `docker`, así que estos comandos no necesitan `sudo`. No reinician los doce nodos.

```bash
docker compose -f observabilidad/compose.yml up -d
docker compose -f observabilidad/compose.yml ps
curl -fsS http://127.0.0.1:3000/api/health
```

**Abrirlo desde Cursor.** Grafana escucha solo en `127.0.0.1:3000` de la VM. En la ventana remota de Cursor, abre el panel Puertos y reenvía el 3000; el navegador local queda en `http://localhost:3000`. Si el puerto no aparece, desde la máquina donde corre Cursor:

```bash
ssh -L 3000:127.0.0.1:3000 oliverx25@10.10.20.115
```

No pide contraseña. La página de inicio es «Operación de la L3VPN empresarial», con los últimos 15 minutos y refresco cada 15 s.

**Aplicar un cambio del tablero.** Grafana revisa la carpeta de dashboards cada 30 s; no hace falta reiniciarlo.

```bash
cd observabilidad
python3 -B grafana/construir_dashboard.py
python3 -B colector/pruebas.py
cd ..
docker restart mpls-observabilidad-colector-1   # solo si cambió colector.py
docker compose -f observabilidad/compose.yml up -d   # solo si cambió compose.yml
```

**Parar la observabilidad sin tocar la L3VPN.** `down` conserva las muestras en `observabilidad/datos/`.

```bash
docker compose -f observabilidad/compose.yml down
```

## 4. Cómo leer Grafana durante las pruebas

Hay tres dashboards, enlazados entre sí con botones en la parte superior. El colector muestrea cada 15 s; una muestra con más de 50 s se muestra como «Sin datos». El detalle de las fuentes está en [observabilidad/README.md](observabilidad/README.md).

### Operación de la L3VPN empresarial (`/d/l3vpn-operacion`)

| Panel | Qué dice en estado normal | Qué lo cambia |
| --- | --- | --- |
| Sucursal A y Sucursal B | Estado «Disponible», latencia en ms (gris neutro) y «En este estado ≥» | «Sin respuesta» si la sonda no obtiene HTTP 200; «Empresa incorrecta» si responde la otra empresa |
| Camino de PE1 a PE2 | «Principal», PE1 → P1 → P2 → PE2, costo 30, `10.0.12.1 · eth2` | «Respaldo» (costo 70), «Otro camino» (costo 100) o «Sin ruta» |
| OSPF, LDP, MP-BGP VPNv4, eBGP de acceso | «Operativas 10 / 10», «10 / 10», «1 / 1», «4 / 4» y «A revisar 0» | El numerador baja y «A revisar» sube (en rojo). El denominador no cambia. Un clic abre el detalle filtrado |
| Servicio, BFD y camino | Cuatro filas: Disponible, Disponible, Establecido, Principal | Muestra en el tiempo cada cambio. La fila BFD es la sesión de P1 hacia P2 (`10.0.24.1` por `eth3`) |
| Sucursal A/B, BFD P1–P2 y Camino de PE1 «en el intervalo» | Todo el intervalo en Disponible, Establecido y Principal | Suma el tiempo pasado en cada estado. Una lectura vencida o un hueco cuenta como «Sin datos» |
| Mapa del núcleo (cinco tarjetas de enlace) | PE1—P1, P1—P2 y P2—PE2 «disponible» y «en el camino»; PE1—P2 y P1—PE2 «disponible» y «fuera del camino» | «caído» cuando un extremo OSPF no está en Full. RX+TX solo en PE1—P1 y PE1—P2 |
| Ruta 10.20.20.0/24 en PE1 | CUST y CUST_B «instalada», con etiqueta de transporte, etiqueta VPN, salto BGP `10.255.255.3`, siguiente salto `10.0.12.1` y `eth2` | El siguiente salto y la etiqueta de transporte cambian con el camino |
| Latencia HTTP y Tráfico en PE1 | Una línea por sucursal; RX y TX por enlace de PE1 | El tráfico se mueve de PE1→P1 a PE1→P2 en un corte |

### Detalle de protocolos (`/d/l3vpn-detalle`)

- **Filtros** Protocolo, Router y VRF.
- **Tiempo medio por sesión en el intervalo.** Promedio por observación, en tiempo de reloj: Operativo + A revisar + Sin datos suman la ventana. Con todo sano y 15 minutos se lee «Operativo 00:15:00», «A revisar 00:00:00», «Sin datos 00:00:00» y «Observaciones 31».
- **Vecinos y sesiones.** Una fila por observación (31 en total: 10 OSPF, 10 LDP, 6 BFD, 1 VPNv4 y 4 eBGP). Columnas: Protocolo, Router, Vecino, Estado nativo, En estado, Atención, VRF, Interfaz o VRF, Observado desde, AS remoto y Prefijos. Las filas con «revisar» quedan arriba.

### Recursos de la VM (`/d/l3vpn-recursos`)

CPU y memoria de toda la VM (no cambian con el filtro) y, debajo, CPU y memoria por contenedor filtradas por «Grupo» (router, aplicacion, monitoreo). 100 % de CPU en un contenedor equivale a un núcleo; en la tarjeta de la VM, 100 % es el total de vCPU. Muestreo cada 45 s.

## 5. Casos de prueba paso a paso

Ejecuta los casos en orden. Un pedido fallido con la VRF todavía vacía no dice nada de la aplicación. Antes de cada corte, la ruta de PE1 tiene que estar en métrica 30; después de restaurar, espera a que vuelva antes del siguiente. **Un solo corte a la vez.**

Deja Grafana abierto en Operación, con los últimos 15 minutos, mientras ejecutas los casos.

| Caso | Qué demuestra | Modifica el laboratorio |
| --- | --- | --- |
| [CP-01](#cp-01-despliegue-y-arranque) | Doce nodos arriba y FRR respondiendo | No |
| [CP-02](#cp-02-ospf-elige-el-camino-de-costo-30) | OSPF elige el camino de costo 30 | No |
| [CP-03](#cp-03-ldp-y-la-tabla-de-etiquetas) | LDP en los cinco enlaces, swap y PHP | No |
| [CP-04](#cp-04-cada-vrf-solo-ve-a-su-empresa) | Separación de rutas por VRF y VPNv4 | No |
| [CP-05](#cp-05-ebgp-de-acceso) | Cuatro sesiones eBGP con prefijos filtrados | No |
| [CP-06](#cp-06-la-pc-de-a-llega-a-su-servidor) | La PC de A llega a su servidor | No |
| [CP-07](#cp-07-dos-empresas-la-misma-url) | Dos empresas, la misma URL, idempotencia | Crea pedidos en SQLite |
| [CP-08](#cp-08-el-prefijo-exclusivo-de-b-no-entra-en-a) | El `/32` de B no entra en A | No |
| [CP-09](#cp-09-el-pe-rechaza-un-prefijo-no-contratado) | El PE rechaza un prefijo no contratado | Temporal en `ce1` |
| [CP-10](#cp-10-la-pila-de-etiquetas-en-wireshark) | Push, swap y PHP en la captura | No |
| [CP-11](#cp-11-corte-del-enlace-p1p2) | Corte P1–P2 y camino de respaldo | Temporal, `netem` |
| [CP-12](#cp-12-los-otros-cuatro-cortes) | Los otros cuatro cortes del núcleo | Temporal, `netem` |
| [CP-13](#cp-13-pérdida-de-telemetría) | Grafana distingue «Sin datos» de una caída | Para el colector |
| [CP-14](#cp-14-ensayo-de-bfd-con-ensayo-bfdsh) | OSPF solo frente a OSPF+BFD | Temporal, script |
| [CP-15](#cp-15-recursos-de-la-vm) | Consumo de la VM y de cada contenedor | No |
| [CP-16](#cp-16-recuperación-tras-reiniciar-un-nodo-opcional) | Recuperación tras reiniciar un nodo | Reinicia un contenedor |

### CP-01. Despliegue y arranque

**Objetivo.** Confirmar que los doce nodos están arriba, que `arranque.sh` terminó y que FRR responde en los ocho routers.

**Pasos.**

1. Despliega e inspecciona:

   ```bash
   sudo containerlab deploy -t mpls-empresa.clab.yml
   sudo containerlab inspect -t mpls-empresa.clab.yml
   ```

2. Revisa el arranque de un router y de un servidor:

   ```bash
   sudo docker logs clab-mpls-empresa-pe1 2>&1 | grep arranque
   sudo docker logs clab-mpls-empresa-srv-a 2>&1 | grep arranque
   ```

3. Comprueba FRR:

   ```bash
   bash scripts/asegurar-frr.sh
   ```

**Resultado esperado.** Doce nodos en `running`, con IP de gestión en `172.20.21.0/24`. Los registros terminan en `arranque: <nodo> listo`. `asegurar-frr.sh` imprime ocho veces `FRR responde`.

**En Grafana.** Unos 30–60 s después del despliegue (OSPF, LDP y BGP necesitan converger), Operación muestra las dos sucursales en «Disponible», el camino «Principal» y las cuatro tarjetas de protocolos completas («Operativas 10 / 10», «10 / 10», «1 / 1», «4 / 4»). Si el despliegue es reciente, la cronología tendrá a la izquierda un tramo de «Sin datos» o «Sin respuesta»: es el arranque.

### CP-02. OSPF elige el camino de costo 30

**Objetivo.** Verificar las seis adyacencias OSPF y que PE1 llega a PE2 por P1 y P2.

**Pasos.**

```bash
sudo docker exec clab-mpls-empresa-p vtysh -c 'show daemons' -c 'show ip ospf neighbor'
sudo docker exec clab-mpls-empresa-p2 vtysh -c 'show ip ospf neighbor'
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route 10.255.255.3/32'
sudo docker exec clab-mpls-empresa-pe1 ping -c 4 -I 10.255.255.1 10.255.255.3
sudo docker exec clab-mpls-empresa-p vtysh -c 'show ip route 10.255.255.3/32'
```

**Resultado esperado.**

- P1 tiene `zebra ospfd ldpd watchfrr staticd bfdd` y tres vecinos `Full/-`: `10.255.255.1`, `10.255.255.3` y `10.255.255.4`. P2 ve a `.1`, `.2` y `.3`.
- PE1 instala `10.255.255.3/32` por OSPF, `metric 30`, siguiente salto `10.0.12.1`, `eth2`, con una etiqueta LDP.
- El ping devuelve 4 de 4.
- En P1, la salida hacia PE2 es `10.0.24.1` por `eth3` (métrica 20), no el enlace directo de costo 90.

El aviso `% Can't open configuration file /etc/frr/vtysh.conf` es normal en esta imagen.

**En Grafana.** Tarjeta OSPF «Operativas 10 / 10» y «A revisar 0». Camino «Principal», costo 30, `10.0.12.1 · eth2`. En el mapa, PE1—P1, P1—P2 y P2—PE2 dicen «en el camino». Un clic en OSPF abre el detalle con las diez filas en `Full`.

### CP-03. LDP y la tabla de etiquetas

**Objetivo.** Ver las diez vistas LDP y comprobar en las tablas MPLS el swap de P1 y el PHP de P2.

**Pasos.**

```bash
sudo docker exec clab-mpls-empresa-p vtysh -c 'show mpls ldp neighbor'
sudo docker exec clab-mpls-empresa-p2 vtysh -c 'show mpls ldp neighbor'
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show mpls ldp neighbor'
sudo docker exec clab-mpls-empresa-pe1 ip route get 10.255.255.3 from 10.255.255.1
for n in pe1 p p2 pe2; do sudo docker exec clab-mpls-empresa-$n vtysh -c 'show mpls table'; done
```

**Resultado esperado.**

- P1 y P2 tienen tres vecinos `OPERATIONAL`; PE1 tiene dos (`10.255.255.2` y `10.255.255.4`). La dirección remota es la loopback, no la del `/31`.
- El kernel de PE1 muestra `encap mpls <etiqueta> via 10.0.12.1 dev eth2`.
- En `show mpls table`, toma la etiqueta que PE1 impone hacia PE2 (la del paso anterior). En P1 esa etiqueta de entrada tiene como siguiente salto `10.0.24.1` y otra etiqueta de salida (swap; puede coincidir numéricamente). En P2 la etiqueta de entrada hacia PE2 sale como `implicit-null` (PHP). En PE1 y PE2 aparecen además las etiquetas VPN de tipo `BGP` hacia `CUST` y `CUST_B`.

Los valores numéricos cambian entre despliegues. `ttl-security disable` está en los cuatro `frr.conf`: la sesión LDP entre PE1 y P2 va por P1 y no es de un solo salto.

**En Grafana.** Tarjeta LDP «Operativas 10 / 10». En Detalle, con Protocolo = LDP, diez filas `OPERATIONAL` y su tiempo nativo en «En estado».

### CP-04. Cada VRF solo ve a su empresa

**Objetivo.** Comprobar que `CUST` y `CUST_B` tienen las mismas LAN con distinta procedencia y que P1 no conoce las LAN de los clientes.

**Pasos.**

```bash
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route vrf CUST'
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route vrf CUST_B'
sudo docker exec clab-mpls-empresa-pe2 vtysh -c 'show ip route vrf CUST'
sudo docker exec clab-mpls-empresa-pe2 vtysh -c 'show ip route vrf CUST_B'
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show bgp ipv4 vpn summary'
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show bgp ipv4 vpn'
sudo docker exec clab-mpls-empresa-p vtysh -c 'show ip route 10.10.10.0/24' -c 'show ip route 10.20.20.0/24'
```

**Resultado esperado.**

| Router y VRF | Tiene que aparecer | No tiene que aparecer |
| --- | --- | --- |
| PE1 `CUST` | `10.10.10.0/24` eBGP por `192.168.1.1`; `10.20.20.0/24` BGP por `10.255.255.3` con etiquetas transporte/VPN | `10.202.20.10/32` y `192.168.11.0/31` |
| PE1 `CUST_B` | `10.10.10.0/24` eBGP por `192.168.11.1`; `10.20.20.0/24` y `10.202.20.10/32` BGP por `10.255.255.3` | `192.168.1.0/31` |
| PE2 `CUST` | `10.20.20.0/24` eBGP por `192.168.2.1`; `10.10.10.0/24` BGP por `10.255.255.1` | `10.202.20.10/32` |
| PE2 `CUST_B` | `10.20.20.0/24` y `10.202.20.10/32` eBGP por `192.168.12.1`; `10.10.10.0/24` BGP | `192.168.2.0/31` |

La sesión VPNv4 con `10.255.255.3` está establecida, con 3 prefijos recibidos y 2 enviados. En el detalle VPNv4, `10.20.20.0/24` aparece dos veces: con RD `65000:1` y RT `65000:100` (A) y con RD `65000:202` y RT `65000:200` (B), cada uno con su etiqueta VPN. `10.202.20.10/32` solo aparece con el RD de B. P1 responde `% Network not in table` a las dos consultas.

**En Grafana.** Tarjeta «MP-BGP VPNv4 Operativas 1 / 1». La tabla «Ruta 10.20.20.0/24 en PE1» muestra dos filas, CUST y CUST_B, ambas «instalada», con el mismo salto BGP `10.255.255.3` y la misma etiqueta de transporte, pero distinta etiqueta VPN: esa es la diferencia que separa a las dos empresas en el núcleo.

### CP-05. eBGP de acceso

**Objetivo.** Confirmar las cuatro sesiones PE–CE y que cada CE solo anuncia y aprende lo contratado.

**Pasos.**

```bash
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show bgp vrf CUST summary' -c 'show bgp vrf CUST_B summary'
sudo docker exec clab-mpls-empresa-pe2 vtysh -c 'show bgp vrf CUST summary' -c 'show bgp vrf CUST_B summary'
sudo docker exec clab-mpls-empresa-ce1 vtysh -c 'show bgp ipv4 unicast'
sudo docker exec clab-mpls-empresa-ce-b2 vtysh -c 'show bgp ipv4 unicast'
```

**Resultado esperado.**

| Sesión | AS remoto | Prefijos recibidos | Prefijos enviados |
| --- | --- | --- | --- |
| PE1 `CUST` `192.168.1.1` | 65101 | 1 | 1 |
| PE1 `CUST_B` `192.168.11.1` | 65201 | 1 | 2 |
| PE2 `CUST` `192.168.2.1` | 65102 | 1 | 1 |
| PE2 `CUST_B` `192.168.12.1` | 65202 | 2 | 1 |

`ce1` anuncia `10.10.10.0/24` y aprende solo `10.20.20.0/24` con AS path `65000 65102`. `ce-b2` anuncia `10.20.20.0/24` y `10.202.20.10/32`, y aprende `10.10.10.0/24` con AS path `65000 65201`. Los `/31` de acceso no aparecen en BGP.

**En Grafana.** Tarjeta «eBGP de acceso Operativas 4 / 4». En Detalle con Protocolo = eBGP, cuatro filas `Established`, con AS remoto (65101, 65201, 65102, 65202) y Prefijos (1, 1, 1, 2).

### CP-06. La PC de A llega a su servidor

**Objetivo.** Probar el camino de datos completo con la aplicación.

**Pasos.**

```bash
sudo docker exec clab-mpls-empresa-pc-a ip route get 10.20.20.10
sudo docker exec clab-mpls-empresa-srv-a head -n 1 /tmp/pedidos.log
sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py salud
sudo docker exec clab-mpls-empresa-pc-b python3 /opt/pedidos/cliente.py salud
```

**Resultado esperado.** `10.20.20.10 via 10.10.10.1 dev eth1 src 10.10.10.10`. El log del servidor empieza con `escuchando 0.0.0.0:8080 empresa=A`. El cliente de A imprime `200` y `{"empresa": "A", "estado": "ok"}`; el de B, `200` y `"empresa": "B"`.

**En Grafana.** Sucursal A y Sucursal B en «Disponible», con latencias de unas decenas de ms. La gráfica «Latencia HTTP» muestra una línea verde (A) y una naranja (B). Si el cliente falla justo después del despliegue, la tarjeta puede mostrar «Sin respuesta» unos segundos.

### CP-07. Dos empresas, la misma URL

**Objetivo.** Registrar pedidos desde las dos sucursales en la misma URL y comprobar identidad, aislamiento e idempotencia.

**Pasos.** Usa una clave distinta en cada ensayo (por ejemplo, cambia `001` por la fecha) y repite la de A para comprobar la idempotencia.

```bash
sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py alta \
  --clave demo-A-001 --articulo "cable de red" --cantidad 2
sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py alta \
  --clave demo-A-001 --articulo "cable de red" --cantidad 2
sudo docker exec clab-mpls-empresa-pc-b python3 /opt/pedidos/cliente.py alta \
  --clave demo-B-001 --articulo "cable de red" --cantidad 2
sudo docker exec clab-mpls-empresa-pc-b python3 /opt/pedidos/cliente.py consultar A-0001
sudo docker exec clab-mpls-empresa-srv-a tail -n 5 /tmp/pedidos.log
sudo docker exec clab-mpls-empresa-srv-b tail -n 5 /tmp/pedidos.log
```

**Resultado esperado.**

| Llamada | Resultado esperado |
| --- | --- |
| Primera alta de A | HTTP `201`, `"empresa": "A"`, `"folio": "A-0001"`, `"solicitud": "demo-A-001"` |
| Repetición con la misma clave | HTTP `200` y el mismo folio `A-0001` |
| Alta de B a la misma URL | HTTP `201`, `"empresa": "B"`, `"folio": "B-0001"` |
| B consulta el folio de A | HTTP `404`, `"empresa": "B"`, `"error": "folio desconocido"` |

Los folios dependen de cuántos pedidos haya ya en cada base: si no es el primero, el número será mayor. Los dos logs muestran `origen=10.10.10.10`; el de A no contiene el POST de B.

**En Grafana.** No hay un panel de pedidos: el tablero mide servicio y red. Las sucursales siguen en «Disponible» y, en «Tráfico en PE1, RX y TX», aparece un pequeño aumento en PE1→P1 durante las altas.

### CP-08. El prefijo exclusivo de B no entra en A

**Objetivo.** Prueba negativa de aislamiento: A intenta llegar a `10.202.20.10` y el PE no tiene ruta en `CUST`.

**Pasos.**

```bash
sudo docker exec clab-mpls-empresa-pc-a ip route get 10.202.20.10
sudo docker exec -e DESTINO=10.202.20.10 -e TIMEOUT=2 clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py sonda
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route vrf CUST 10.202.20.10/32'
sudo docker exec -e DESTINO=10.202.20.10 -e TIMEOUT=2 clab-mpls-empresa-pc-b python3 /opt/pedidos/cliente.py sonda
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route vrf CUST_B 10.202.20.10/32'
```

**Resultado esperado.** En `pc-a` la ruta local existe por `10.10.10.1`, y `ce1` tiene una estática hacia PE1: la sonda de A sí llega al operador. Termina en `sin respuesta: timed out`. PE1 responde `% Network not in table` en `CUST`. La sonda de B imprime `200` y `"empresa": "B"`. En `CUST_B` de PE1 el prefijo es BGP, con siguiente salto recursivo `10.255.255.3`.

**En Grafana.** No cambia nada: la sonda del colector va a `10.20.20.10`, no al `/32`. Las dos sucursales siguen en «Disponible». Esa es la evidencia de que el fallo de A es una política de rutas y no una caída.

### CP-09. El PE rechaza un prefijo no contratado

**Objetivo.** Mostrar que el operador controla qué prefijos acepta: `ce1` ofrece `10.99.99.0/24` y PE1 lo descarta.

**Pasos.**

1. Abre un hueco temporal en el CE. El filtro de entrada del PE no cambia:

   ```bash
   sudo docker exec clab-mpls-empresa-ce1 vtysh \
     -c 'configure terminal' \
     -c 'ip route 10.99.99.0/24 Null0' \
     -c 'ip prefix-list HACIA-PE seq 20 permit 10.99.99.0/24' \
     -c 'router bgp 65101' \
     -c 'address-family ipv4 unicast' \
     -c 'network 10.99.99.0/24' \
     -c 'end'
   ```

2. Comprueba qué se anuncia y qué se instala:

   ```bash
   sudo docker exec clab-mpls-empresa-ce1 vtysh -c 'show bgp ipv4 unicast neighbors 192.168.1.0 advertised-routes'
   sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show bgp vrf CUST ipv4 unicast 10.99.99.0/24'
   sudo docker exec clab-mpls-empresa-pe2 vtysh -c 'show ip route vrf CUST 10.99.99.0/24'
   ```

3. Retira la prueba. Si la línea 20 se queda, el CE seguiría ofreciendo una red que no existe:

   ```bash
   sudo docker exec clab-mpls-empresa-ce1 vtysh \
     -c 'configure terminal' \
     -c 'router bgp 65101' \
     -c 'address-family ipv4 unicast' \
     -c 'no network 10.99.99.0/24' \
     -c 'exit-address-family' \
     -c 'exit' \
     -c 'no ip prefix-list HACIA-PE seq 20 permit 10.99.99.0/24' \
     -c 'no ip route 10.99.99.0/24 Null0' \
     -c 'end'
   sudo docker exec clab-mpls-empresa-ce1 vtysh -c 'show ip prefix-list HACIA-PE'
   ```

**Resultado esperado.** `advertised-routes` de `ce1` lista `10.10.10.0/24` y `10.99.99.0/24`. PE1 responde `Network not in table` en `CUST`: el `route-map CUST-IN` solo acepta `10.10.10.0/24` con máscara exacta. PE2 tampoco lo instala. Tras retirar la prueba, `HACIA-PE` vuelve a tener solo `seq 5 permit 10.10.10.0/24`.

**En Grafana.** eBGP sigue en «Operativas 4 / 4». En Detalle (Protocolo = eBGP), la fila de PE1 hacia `192.168.1.1` sigue con Prefijos = 1: el prefijo rechazado no cuenta como aceptado.

### CP-10. La pila de etiquetas en Wireshark

**Objetivo.** Ver en la captura el push de PE1, el swap de P1 y el PHP de P2 sobre el mismo segmento TCP.

**Pasos.** El procedimiento de Wireshark (Edgeshark o VNC) es el de la sección 6 de la [guía de MPLS-CORP](../MPLS-CORP/GUIA_EJECUCION_Y_PRUEBAS.md).

1. Con todos los enlaces sanos, captura a la vez `pe1 eth2`, `p eth3` y `p2 eth2` (y, si quieres, `pe1 eth1` y `pe2 eth2`).
2. Desde `pc-a`, consulta un folio que ya exista:

   ```bash
   sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py consultar A-0001
   ```

3. Aplica el filtro de visualización:

   ```text
   ip.src == 10.10.10.10 && ip.dst == 10.20.20.10 && tcp.port == 8080
   ```

**Resultado esperado.**

| Punto, de la sucursal hacia el servidor | Cabeceras que se esperan |
| --- | --- |
| `pe1 eth1`, enlace con CE1 | Ethernet → IPv4 → TCP. Sin MPLS |
| `pe1 eth2`, salida hacia P1 | Transporte con S=0 y VPN con S=1, delante del mismo TCP |
| `p eth3`, salida hacia P2 | Dos etiquetas. La externa es la que P1 puso al hacer swap (puede coincidir numéricamente). La interna se conserva |
| `p2 eth2`, salida hacia PE2 | Una etiqueta, la VPN, con S=1. P2 retiró la de transporte (PHP) |
| `pe2 eth2`, enlace con CE2 | IPv4 → TCP, sin MPLS |

Para argumentar el swap, compara la etiqueta externa de `pe1 eth2` con la de `p eth3` en el mismo segmento (mismos puertos y número de secuencia) y contrasta con `show mpls table` de CP-03.

**En Grafana.** La tabla «Ruta 10.20.20.0/24 en PE1» muestra la misma etiqueta de transporte y la misma etiqueta VPN que ves en `pe1 eth2`. «Tráfico en PE1» muestra la consulta en PE1→P1.

### CP-11. Corte del enlace P1–P2

**Objetivo.** Cortar el enlace central del camino principal, predecir el respaldo (PE1 → P2 → PE2, costo 70) y comprobar que el servicio sigue.

Se usa pérdida del 100 % con `netem` en los dos extremos. La interfaz sigue `UP`, como en una avería real del medio, y `arranque.sh` no la restaura. BFD declara la sesión caída tras tres intervalos de 300 ms y PE1 cambia de camino en cerca de un segundo.

**Pasos.**

1. Confirma el punto de partida: métrica 30 por `10.0.12.1`.

   ```bash
   sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route 10.255.255.3/32'
   ```

2. Corta:

   ```bash
   sudo containerlab tools netem set -t mpls-empresa.clab.yml -n p -i eth3 --loss 100
   sudo containerlab tools netem set -t mpls-empresa.clab.yml -n p2 -i eth1 --loss 100
   ```

3. Verifica a los pocos segundos:

   ```bash
   sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route 10.255.255.3/32'
   sudo docker exec clab-mpls-empresa-p vtysh -c 'show bfd peers brief'
   sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py salud
   sudo docker exec clab-mpls-empresa-pc-b python3 /opt/pedidos/cliente.py salud
   sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show bgp ipv4 vpn summary'
   ```

4. Restaura y espera la convergencia:

   ```bash
   sudo containerlab tools netem reset -t mpls-empresa.clab.yml -n p -i eth3
   sudo containerlab tools netem reset -t mpls-empresa.clab.yml -n p2 -i eth1
   sleep 15
   sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route 10.255.255.3/32'
   sudo docker exec clab-mpls-empresa-p vtysh -c 'show ip ospf neighbor'
   ```

**Resultado esperado.** Con la pérdida, PE1 usa `10.0.14.1` por `eth3`, métrica 70. En P1 el par BFD `10.0.24.1` deja de estar `up`. Las dos consultas de salud responden `200` con su propia empresa. La sesión VPNv4 sigue establecida, porque las loopbacks siguen alcanzables por otro camino. Tras el `reset`, los vecinos vuelven a `Full` y la métrica regresa a 30 por `10.0.12.1`. Containerlab imprime `extractXStats(): unsupported kind: netem`; la pérdida se aplica igual (`sudo docker exec clab-mpls-empresa-p tc qdisc show dev eth3` muestra `loss 100%`).

**En Grafana, durante el corte.**

- Camino de PE1 a PE2: «Respaldo», PE1 → P2 → PE2, costo 70, `10.0.14.1 · eth3`.
- Sucursal A y B: siguen en «Disponible» si el servicio no se perdió. Una sonda puede marcar «Sin respuesta» una vez si coincidió con el instante del cambio.
- Cronología: las sondas siguen en Disponible, BFD P1 — P2 pasa a «Caído» y el camino a «Respaldo».
- OSPF baja a «Operativas 8 / 10» con «A revisar 2» (P1 hacia P2 y P2 hacia P1). Pasados unos 15 s (tiempo de espera de los Hello LDP), LDP también puede bajar a 8 / 10. El denominador no cambia.
- Detalle: las filas OSPF de P1 por `eth3` y de P2 por `eth1` pasan a «Vecino ausente», y las dos filas BFD de P1–P2 a `down` o «Vecino ausente». Todas con «revisar», arriba de la tabla.
- Mapa: P1—P2 «caído»; PE1—P2 «disponible» y «en el camino»; PE1—P1 «disponible» y «fuera del camino».
- Ruta 10.20.20.0/24 en PE1: el siguiente salto cambia a `10.0.14.1` y `eth3`, con la etiqueta de transporte que FRR asigne por ese camino.
- Tráfico en PE1: las líneas de PE1→P1 bajan y las de PE1→P2 suben.

**Después de restaurar.** Vuelve «Principal», costo 30, BFD «Establecido», las filas regresan a `Full` y `up`, y las tarjetas a 10 / 10. Con el intervalo de 15 minutos, «BFD P1–P2 en el intervalo» y «Camino de PE1 en el intervalo» muestran cuántos segundos pasaron en «Caído» y en «Respaldo».

### CP-12. Los otros cuatro cortes

**Objetivo.** Repetir el método de CP-11 en cada enlace del núcleo y comprobar que el camino coincide con la suma de costos.

**Pasos.** Para cada fila: aplica `netem set ... --loss 100` en las dos interfaces, verifica la ruta de PE1 y la salud, aplica `netem reset` en las dos y espera la métrica 30 antes del siguiente corte.

```bash
# Plantilla: sustituye NODO_A IF_A NODO_B IF_B con los valores de la tabla
sudo containerlab tools netem set -t mpls-empresa.clab.yml -n NODO_A -i IF_A --loss 100
sudo containerlab tools netem set -t mpls-empresa.clab.yml -n NODO_B -i IF_B --loss 100
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route 10.255.255.3/32'
sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py salud
sudo containerlab tools netem reset -t mpls-empresa.clab.yml -n NODO_A -i IF_A
sudo containerlab tools netem reset -t mpls-empresa.clab.yml -n NODO_B -i IF_B
```

| Evento | Interfaces | Detección | Siguiente salto en PE1 | Métrica | Tarjeta de camino en Grafana |
| --- | --- | --- | --- | --- | --- |
| Cae PE1–P1 | `pe1 eth2` y `p eth1` | BFD, cerca de 1 s | `10.0.14.1` por `eth3` | 70 | «Respaldo», PE1 → P2 → PE2 |
| Cae P2–PE2 | `p2 eth2` y `pe2 eth3` | BFD, cerca de 1 s | `10.0.12.1` por `eth2` | 100 | «Otro camino», PE1 → P1 → PE2 |
| Cae el respaldo P1–PE2 | `p eth2` y `pe2 eth1` | OSPF, unos 40 s | `10.0.12.1` por `eth2` | 30 | Sigue «Principal» |
| Cae el atajo PE1–P2 | `pe1 eth3` y `p2 eth3` | OSPF, unos 40 s | `10.0.12.1` por `eth2` | 30 | Sigue «Principal» |

**Resultado esperado.** La métrica y el salto de la tabla. `show bgp ipv4 vpn summary` sigue establecido en todos los casos. La salud de las dos empresas responde `200`.

**En Grafana.**

- **PE1–P1.** Camino «Respaldo». Mapa: PE1—P1 «caído», PE1—P2 «en el camino». OSPF 8 / 10. Las filas BFD de PE1 hacia P1 y de P1 hacia PE1 pasan a revisar. La fila BFD de la cronología (P1 hacia P2) sigue «Establecido», porque ese enlace no se cortó.
- **P2–PE2.** Camino «Otro camino», costo 100, `10.0.12.1 · eth2`: la interfaz es la misma que la del principal, por eso la tarjeta se basa en la métrica. Mapa: P2—PE2 «caído», P1—PE2 «en el camino». Las filas BFD de P2–PE2 pasan a revisar. «Tráfico en PE1» no cambia de enlace, porque PE1 sigue saliendo por `eth2`.
- **P1–PE2 y PE1–P2.** El camino sigue «Principal» y las sondas no se enteran. Tras unos 40 s (dead interval de OSPF, sin BFD en estos enlaces), OSPF baja a 8 / 10 y el mapa marca el enlace «caído» y «fuera del camino».

### CP-13. Pérdida de telemetría

**Objetivo.** Comprobar que el tablero distingue una muestra que no llegó de una caída real.

**Pasos.**

```bash
docker compose -f observabilidad/compose.yml stop colector
sleep 60
sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py salud
docker compose -f observabilidad/compose.yml start colector
```

**Resultado esperado.** La salud sigue respondiendo `200`: la L3VPN no depende del colector.

**En Grafana.** Durante los primeros 50 s se sigue viendo la última muestra. Pasado ese plazo, las tarjetas, el mapa, la tabla de ruta y el detalle pasan a «Sin datos» (no «Sin respuesta» ni «Vecino ausente»). La cronología deja un hueco. Al arrancar el colector, todo vuelve en unos 15–30 s, y «En este estado ≥» empieza de cero porque ese reloj lo lleva el colector. En el detalle, con 15 minutos, «Tiempo medio por sesión» muestra el hueco como «Sin datos» y las tres duraciones siguen sumando 00:15:00.

### CP-14. Ensayo de BFD con ensayo-bfd.sh

**Objetivo.** Medir cuánto tarda PE1 en abandonar el camino roto y cuánto tarda el servicio en responder, con OSPF solo y con OSPF+BFD.

**Pasos.**

1. Comprueba que BFD está arriba:

   ```bash
   sudo docker exec clab-mpls-empresa-p vtysh -c 'show bfd peers'
   ```

2. Lanza el ensayo (una repetición para validar, cinco para el informe):

   ```bash
   REPETICIONES=1 bash scripts/ensayo-bfd.sh
   bash scripts/ensayo-bfd.sh
   ```

3. Al terminar, confirma que no quedó pérdida aplicada y que BFD sigue activo:

   ```bash
   sudo docker exec clab-mpls-empresa-p tc qdisc show dev eth3
   sudo docker exec clab-mpls-empresa-p vtysh -c 'show bfd peers brief'
   sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route 10.255.255.3/32'
   ```

**Resultado esperado.** En P1, los pares `10.0.12.0` (`eth1`) y `10.0.24.1` (`eth3`) están `up`, con multiplicador 3 e intervalos de 300 ms. Sin BFD, la ruta cambia tras el dead interval de OSPF (unos 30–40 s). Con BFD, en cerca de 1 s. Al final, `eth3` de P1 queda en `qdisc noqueue`, los dos pares BFD en `up` y la ruta en métrica 30.

**En Grafana.**

- **Fase «ospf».** El script quita `ip ospf bfd`, así que FRR elimina las sesiones BFD aunque no haya corte: la fila BFD de la cronología pasa a «Caído» y las seis filas BFD del detalle a revisar. Es esperado. En cada repetición, la tarjeta de camino tarda unos 30–40 s en pasar a «Respaldo» y la cronología lo refleja con un tramo largo.
- **Fase «ospf+bfd».** BFD vuelve a «Establecido». En cada repetición el camino pasa a «Respaldo» en uno o dos muestreos y vuelve a «Principal» tras el `reset`.
- El tablero muestrea cada 15 s, así que no sirve para medir milisegundos. La medida fina es la salida del script. Grafana sirve para enseñar la secuencia y los totales «en el intervalo».

### CP-15. Recursos de la VM

**Objetivo.** Comprobar que el laboratorio cabe en la VM y ver qué contenedores consumen más.

**Pasos.**

1. En Grafana, botón «Recursos de la VM».
2. Cambia el filtro «Grupo» a `router`, después a `aplicacion` y a `monitoreo`.
3. Compara con la VM:

   ```bash
   free -m
   docker stats --no-stream
   ```

**Resultado esperado.** `free -m` y la tarjeta «Memoria de la VM» coinciden en MiB. La CPU por contenedor coincide con `docker stats` (100 % es un núcleo).

**En Grafana.** Las tarjetas de CPU y memoria de la VM no cambian con el filtro. Con `router` aparecen ocho series; con `aplicacion`, cuatro (PC-A, PC-B, SRV-A, SRV-B); con `monitoreo`, tres (Grafana, Prometheus, Colector). La leyenda en tabla ordena por último valor y muestra el máximo. Durante CP-14 la CPU de los routers sube un poco por las consultas del script.

### CP-16. Recuperación tras reiniciar un nodo (opcional)

**Objetivo.** Comprobar que `vigilar-enlaces.sh` y `arranque.sh` reponen un nodo reiniciado sin intervención.

**Requisito.** El servicio `mpls-empresa` debe estar `active` (sección 2).

**Pasos.**

```bash
sudo docker restart clab-mpls-empresa-ce1
sleep 60
journalctl -u mpls-empresa -n 10 --no-pager
sudo docker logs clab-mpls-empresa-ce1 2>&1 | grep arranque | tail -3
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show bgp vrf CUST summary'
sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py salud
```

**Resultado esperado.** El registro del servicio muestra el nuevo `deploy` con la tabla de nodos. `ce1` termina en `arranque: ce1 listo`; si sigue en `esperando eth1`, el `deploy` no repuso el cable y hay que revisar el error en `journalctl`. La sesión eBGP con `192.168.1.1` vuelve a establecerse y la salud de A responde `200`. La sucursal B no se ve afectada.

**En Grafana.** Sucursal A pasa a «Sin respuesta» mientras el CE no tiene cables y vuelve a «Disponible». eBGP baja a 3 / 4 y regresa a 4 / 4. La Sucursal B sigue en «Disponible» todo el tiempo.

## 6. Guion de demostración

### Exposición de tres minutos con Grafana

Menú lateral cerrado, últimos 15 minutos. En 1366×768 las dos sondas, el camino y la cronología caben en la primera pantalla.

1. **Normal, unos 40 s.** Sucursal A y B en «Disponible». Camino «Principal», costo 30. OSPF y LDP «Operativas 10 / 10», VPNv4 «1 / 1», eBGP «4 / 4», todos con «A revisar 0». En el mapa, PE1—P1, P1—P2 y P2—PE2 «en el camino».
2. **Un clic en OSPF.** El detalle abre filtrado, con las diez filas, el tiempo nativo y «Operativo 00:15:00». «Volver a Operación» regresa con el mismo intervalo.
3. **Corte P1–P2** (CP-11, paso 2). En unos segundos el camino pasa a «Respaldo», costo 70, BFD a «Caído» y las sondas siguen en «Disponible». OSPF 8 / 10 con «A revisar 2».
4. **Recuperación** (CP-11, paso 4). Vuelve «Principal» y 10 / 10.
5. **Si sobra tiempo,** pérdida de telemetría (CP-13): pasados 50 s todo dice «Sin datos», que no es lo mismo que una caída.

### Comandos de demostración en terminal

Con el laboratorio convergido. Captura `pe1 eth2` y `p eth3` antes del pedido si vas a mostrar el swap.

```bash
# 1. Doce nodos y la gestión 172.20.21.0/24.
sudo containerlab inspect -t mpls-empresa.clab.yml

# 2. PE1 usa el camino barato hacia el centro de datos.
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route 10.255.255.3/32'

# 3. La misma URL, dos empresas.
sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py alta \
  --clave demo-A-010 --articulo "pedido en vivo" --cantidad 1
sudo docker exec clab-mpls-empresa-pc-b python3 /opt/pedidos/cliente.py alta \
  --clave demo-B-010 --articulo "pedido en vivo" --cantidad 1

# 4. A no tiene ruta de VPN hacia el prefijo que solo contrató B.
sudo docker exec -e DESTINO=10.202.20.10 -e TIMEOUT=2 clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py sonda
sudo docker exec -e DESTINO=10.202.20.10 -e TIMEOUT=2 clab-mpls-empresa-pc-b python3 /opt/pedidos/cliente.py sonda

# 5. Cortar P1–P2, predecir métrica 70 y volver a consultar la salud.
sudo containerlab tools netem set -t mpls-empresa.clab.yml -n p -i eth3 --loss 100
sudo containerlab tools netem set -t mpls-empresa.clab.yml -n p2 -i eth1 --loss 100
sleep 3
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route 10.255.255.3/32'
sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py salud

# 6. Restaurar.
sudo containerlab tools netem reset -t mpls-empresa.clab.yml -n p -i eth3
sudo containerlab tools netem reset -t mpls-empresa.clab.yml -n p2 -i eth1
```

**Cierre.** Muestra el `201` de cada empresa, el `sin respuesta` de A contra `10.202.20.10` junto al `200` de B, y la ruta de métrica 70. Comprueba que la métrica vuelve a 30 antes de terminar.

## 7. Diagnóstico y arranque limpio

| Síntoma | Primera comprobación |
| --- | --- |
| Falta un vecino OSPF | `show ip ospf neighbor` en los dos extremos e `ip addr show` de la interfaz. Revisa que no haya quedado un `netem` aplicado: `tc qdisc show dev <iface>` dentro del nodo |
| Un `ip link set ... down` no corta el enlace | Es esperado: `arranque.sh` vuelve a subir la interfaz en menos de 2 s. Usa `netem` (CP-11) |
| `vtysh` no conecta o `show daemons` no lista `ospfd` ni `bgpd` | `docker logs clab-mpls-empresa-<nodo>` tiene que terminar en `arranque: <nodo> listo`. Si sigue esperando `eth1`, los cables no volvieron: `systemctl status mpls-empresa` o `sudo containerlab deploy -t mpls-empresa.clab.yml`. Después, `bash scripts/asegurar-frr.sh` |
| LDP no está `OPERATIONAL` o usa la IP del `/31` | `show mpls ldp neighbor` y `show running-config`. La dirección de transporte tiene que ser `10.255.255.x` |
| La salud de A falla y la de B responde | Revisa `show ip route vrf CUST` y `show ip route vrf CUST_B` por separado. Una ruta en la VRF equivocada mezcla empresas |
| El alta de B devuelve `"empresa": "A"` | El paquete llegó al servidor de A. Revisa el RT y que `pc-b` sale por `ce-b1` |
| `10.202.20.10` responde desde `pc-a` | PE1 tiene el prefijo en `CUST`, o `pc-a` no usa la VPN. `ip route get` y la VRF tienen que contar la misma historia |
| El cliente imprime `sin respuesta` justo después del deploy | `tail /tmp/pedidos.log` en el servidor. Tiene que decir `escuchando` y la empresa correcta |
| Grafana dice «Sin datos» en todo | `docker compose -f observabilidad/compose.yml ps`. El colector tiene que estar `Up` |
| Grafana no refleja un cambio del tablero | Espera 30 s (intervalo del proveedor) y recarga. Comprueba que regeneraste los JSON con `construir_dashboard.py` |
| Aviso de `/etc/frr/vtysh.conf` | Aparece con el laboratorio sano. Contrasta con la salida del comando, no con el aviso |

Configuración que FRR está usando, frente a la del archivo montado:

```bash
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show running-config'
sudo docker logs clab-mpls-empresa-pe1 2>&1 | tail -n 80
```

Para **recrear** después de editar el YAML o `configs/` (la base SQLite vive en `/tmp` y se pierde):

```bash
sudo containerlab deploy -t mpls-empresa.clab.yml --reconfigure
```

Para **retirar** el laboratorio. Si el servicio `mpls-empresa` está activo, detenlo antes para que no vuelva a desplegar:

```bash
sudo systemctl stop mpls-empresa
sudo containerlab destroy -t mpls-empresa.clab.yml --cleanup
```

## 8. Resultados

Esta sección reúne las corridas registradas. Los valores de etiqueta, folio y uptime cambian entre despliegues; lo que tiene que repetirse es el patrón (estados, métricas, saltos y códigos HTTP). El aviso de `vtysh.conf` aparece en todas las consultas y no se repite abajo.

### 8.1 Corrida completa del 30 de noviembre de 2026

Laboratorio con unos 33 minutos de vida en el `inspect` de las 18:11. Incluye las pruebas que modifican el laboratorio (CP-09 y CP-14).

**Arranque (CP-01).** Doce nodos en `running`. Los ocho routers con `frrouting/frr:latest` y las cuatro terminales con `python:3.12-alpine`. `asegurar-frr.sh` respondió `FRR responde` en los ocho routers.

| Nodo | Gestión |
| --- | --- |
| ce-b1 | 172.20.21.2 |
| ce-b2 | 172.20.21.3 |
| ce1 | 172.20.21.4 |
| p2 | 172.20.21.5 |
| pc-a | 172.20.21.6 |
| pc-b | 172.20.21.7 |
| pe1 | 172.20.21.8 |
| pe2 | 172.20.21.9 |
| ce2 | 172.20.21.10 |
| p | 172.20.21.11 |
| srv-a | 172.20.21.12 |
| srv-b | 172.20.21.13 |

Las direcciones de gestión las asigna Containerlab en cada despliegue y pueden cambiar.

**OSPF (CP-02).** P1 tenía `zebra ospfd ldpd watchfrr staticd bfdd`. Los tres vecinos de P1 y los tres de P2 en `Full`. PE1 instaló `10.255.255.3/32` por OSPF, métrica 30, siguiente salto `10.0.12.1`, `eth2`, etiqueta 20. El ping devolvió 4 de 4, TTL 62. En P1 la salida hacia PE2 era `10.0.24.1` por `eth3`, métrica 20.

**LDP (CP-03).** P1 y P2 con tres vecinos `OPERATIONAL`; PE1 con dos, `10.255.255.2` y `10.255.255.4`, con la loopback como transporte. El kernel de PE1 mostró `encap mpls 20 via 10.0.12.1 dev eth2`.

**VRF y VPNv4 (CP-04).**

| Tabla | Rutas BGP instaladas |
| --- | --- |
| PE1 `CUST` | `10.10.10.0/24` por `192.168.1.1`; `10.20.20.0/24` por `10.255.255.3`, etiqueta `20/80` |
| PE1 `CUST_B` | `10.10.10.0/24` por `192.168.11.1`; `10.20.20.0/24` y `10.202.20.10/32` por `10.255.255.3`, etiqueta `20/81` |
| PE2 `CUST` | `10.20.20.0/24` por `192.168.2.1`; `10.10.10.0/24` por `10.255.255.1` |
| PE2 `CUST_B` | `10.20.20.0/24` y `10.202.20.10/32` por `192.168.12.1`; `10.10.10.0/24` por `10.255.255.1` |

`10.202.20.10/32` no estaba en `CUST`. Los `/31` de acceso solo como conectados. La sesión VPNv4 con `10.255.255.3` tenía 3 prefijos recibidos y 2 enviados. P1 respondió `Network not in table` para `10.10.10.0/24` y `10.20.20.0/24`.

**eBGP de acceso (CP-05).**

| Sesión | AS | Prefijos recibidos | Prefijos enviados |
| --- | --- | --- | --- |
| PE1 `CUST` `192.168.1.1` | 65101 | 1 | 1 |
| PE1 `CUST_B` `192.168.11.1` | 65201 | 1 | 2 |
| PE2 `CUST` `192.168.2.1` | 65102 | 1 | 1 |
| PE2 `CUST_B` `192.168.12.1` | 65202 | 2 | 1 |

`ce1` anunció `10.10.10.0/24` y aprendió `10.20.20.0/24` con AS path `65000 65102`. `ce-b2` anunció `10.20.20.0/24` y `10.202.20.10/32`, y aprendió `10.10.10.0/24` con AS path `65000 65201`.

**Aplicación (CP-06 y CP-07).** `pc-a` llegó a `10.20.20.10` por `10.10.10.1`.

| Llamada | Resultado |
| --- | --- |
| Salud de A | `200` y `"empresa": "A"` |
| Salud de B | `200` y `"empresa": "B"` |
| Primera alta de A | `201`, folio `A-0001`, solicitud `resultados-A-001` |
| Misma clave de A | `200` y el mismo folio `A-0001` |
| Alta de B | `201`, folio `B-0001`, solicitud `resultados-B-001` |
| B consulta `A-0001` | `404` y `"empresa": "B"` |

**Prefijo exclusivo de B (CP-08).** La sonda de A terminó en `sin respuesta: timed out` y `CUST` no tenía el prefijo. La sonda de B respondió `200` y `"empresa": "B"`. En `CUST_B` la ruta era BGP, siguiente salto recursivo `10.255.255.3`, etiqueta `20/81` por `10.0.12.1`.

**Rechazo de 10.99.99.0/24 (CP-09).** `ce1` anunció `10.10.10.0/24` y `10.99.99.0/24`. PE1 respondió `Network not in table` para `10.99.99.0/24` en `CUST`. Después de retirar la prueba, `HACIA-PE` volvió a tener solo `seq 5 permit 10.10.10.0/24`.

**BFD (CP-14).** En P1 los pares `10.0.12.0` (`eth1`) y `10.0.24.1` (`eth3`) estaban `up`, multiplicador 3 e intervalo de 300 ms. Ensayo con una repetición (`REPETICIONES=1`). Containerlab imprimió `extractXStats(): unsupported kind: netem`; la pérdida sí se aplicó.

| Modo | Ruta en PE1 deja `10.0.12.1` | `/salud` de `pc-a` y `pc-b` responde |
| --- | --- | --- |
| OSPF solo | 32 563 ms | 32 847 ms |
| OSPF+BFD | 1 051 ms | 1 269 ms |

BFD redujo la detección de unos 32,5 s a cerca de 1 s. La recuperación HTTP sigue a la ruta con unos 200–300 ms de diferencia.

**Cierre.** La ruta de PE1 volvió a métrica 30 por `10.0.12.1`. `eth3` de P1 quedó en `qdisc noqueue`, sin pérdida. Las dos consultas de salud respondieron `200` con su empresa.

### 8.2 Verificación del 2 de diciembre de 2026

Comprobación de solo lectura sobre el laboratorio en marcha (unas 14 h de vida, con el stack de observabilidad arriba), sin cortes ni pedidos nuevos. Plataforma: Containerlab 0.83.0, FRR 8.4_git, VM de 4 vCPU y 7,7 GiB.

| Caso | Resultado observado |
| --- | --- |
| CP-01 | Doce nodos `Up`. `arranque: pe1 listo`. Servicio `mpls-empresa` `active` y `enabled` |
| CP-02 | P1 y P2 con tres vecinos `Full/-` cada uno. PE1: `metric 30`, `10.0.12.1`, `eth2`, etiqueta 19. Ping 4/4. P1 hacia PE2 por `10.0.24.1`, `eth3`, métrica 20 |
| CP-03 | Diez sesiones `OPERATIONAL`. Kernel de PE1: `encap mpls 19 via 10.0.12.1 dev eth2`. P1: entrada 19 → salida 19 por `10.0.24.1` (swap con el mismo valor numérico). P2: entrada 19 → `implicit-null` por `10.0.43.1` (PHP). Etiquetas VPN 80 (`CUST`) y 81 (`CUST_B`) en PE1 y PE2 |
| CP-04 | PE1 `CUST`: `10.20.20.0/24` con `label 19/80`. PE1 `CUST_B`: `10.20.20.0/24` y `10.202.20.10/32` con `label 19/81`. PE2 `CUST`: `10.10.10.0/24` con `label 17/80`. VPNv4: RD `65000:1` con RT `65000:100` y RD `65000:202` con RT `65000:200`; 3 prefijos recibidos y 2 enviados. P1: `Network not in table` |
| CP-05 | Las cuatro sesiones establecidas con los prefijos de la tabla de CP-05. `ce1` aprende `10.20.20.0/24` con AS path `65000 65102`; `ce-b2` aprende `10.10.10.0/24` con `65000 65201` |
| CP-06 | `via 10.10.10.1 dev eth1 src 10.10.10.10`. Salud A `200` `"empresa": "A"`; salud B `200` `"empresa": "B"` |
| CP-07 (consulta) | `pc-a` consulta `A-0001`: `200`, solicitud `demo-A-001`. `pc-b` consulta `A-0001`: `404`, `"empresa": "B"`, `folio desconocido` |
| CP-08 | Sonda de A: `sin respuesta: timed out`; `CUST` sin el `/32`. Sonda de B: `200` `"empresa": "B"` |
| CP-14 (estado) | P1 con los pares `10.0.24.1` y `10.0.12.0` en `up`, 300 ms y multiplicador 3. `tc qdisc` de `p eth3`: `noqueue` |

**Grafana, mismo día** (intervalo de 15 minutos, todo sano):

- Operación: «Operativas 10 / 10» en OSPF y LDP, «1 / 1» en MP-BGP VPNv4, «4 / 4» en eBGP, y «A revisar 0» en las cuatro. Sucursal A y B «Disponible» con 25–34 ms. Camino «Principal», costo 30.
- Resúmenes del intervalo: Sucursal A, Sucursal B, BFD P1–P2 y Camino de PE1 con 900 s en el estado sano y 0 s en el resto.
- Detalle, «Tiempo medio por sesión en el intervalo»: Operativo 00:15:00, A revisar 00:00:00, Sin datos 00:00:00, Observaciones 31. Filtrado: OSPF 10, BFD 6, VPNv4 1, router PE1 8 observaciones, todas con 900 s operativos. Un filtro sin observaciones (VPNv4 en P1) muestra «Sin datos».
- En una ventana de 15 minutos que incluía un reinicio del colector, el detalle dio 836 s operativos, 4 s a revisar y 60 s sin datos (suma 900 s), con 31 observaciones a partir de 35 series distintas.
- Ruta 10.20.20.0/24 en PE1: CUST `instalada`, 19 / 80, `10.255.255.3`, `10.0.12.1`, `eth2`; CUST_B `instalada`, 19 / 81, mismos saltos.
- Recursos: «Grupo» `router` 8 series, `aplicacion` 4, `monitoreo` 3. VM con unos 10–12 % de CPU y unos 3,9 GiB de 7,7 GiB en uso con los doce nodos y la observabilidad.

**Comportamiento comprobado al revisar los scripts.** Un `ip link set eth2 down` en P1 volvió a `UP` en menos de 4 s por el bucle de `arranque.sh`; la adyacencia OSPF P1–PE2 se reinició sola y la ruta principal no cambió. Por eso los cortes de esta guía usan `netem`.

### 8.3 Plantilla para registrar una corrida nueva

Copia esta tabla al final de la sección con la fecha de la corrida.

| Caso | Fecha y hora | Resultado CLI | Lo que mostró Grafana | ¿Cumple? |
| --- | --- | --- | --- | --- |
| CP-01 | | | | |
| CP-02 | | | | |
| CP-03 | | | | |
| CP-04 | | | | |
| CP-05 | | | | |
| CP-06 | | | | |
| CP-07 | | | | |
| CP-08 | | | | |
| CP-09 | | | | |
| CP-10 | | | | |
| CP-11 | | | | |
| CP-12 | | | | |
| CP-13 | | | | |
| CP-14 | | ruta_ms / http_ms por modo | | |
| CP-15 | | | | |
| CP-16 | | | | |
