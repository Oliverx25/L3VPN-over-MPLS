# Resultados del laboratorio MPLS-EMPRESARIAL

Registro de la comprobación del 30 de noviembre de 2026, sobre el laboratorio ya desplegado (contenedores con unos 33 minutos de vida en el `inspect` de las 18:11). Los comandos se ejecutan desde `MPLS-EMPRESARIAL`. `vtysh` avisa que no encuentra `/etc/frr/vtysh.conf`; la sesión sigue siendo válida y ese aviso no se repite abajo.

## 1. Arranque

```bash
cd "/Users/oliverolvera/Documents/GitHub - Personal/L3VPN-over-MPLS/MPLS-EMPRESARIAL"
sudo containerlab deploy -t mpls-empresa.clab.yml
sudo containerlab inspect -t mpls-empresa.clab.yml
bash scripts/asegurar-frr.sh
```

Doce nodos en `running`. Los ocho routers usan `frrouting/frr:latest` y las cuatro terminales `python:3.12-alpine`.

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

`asegurar-frr.sh` respondió `FRR responde` en `pe1`, `pe2`, `p`, `p2`, `ce1`, `ce2`, `ce-b1` y `ce-b2`.

## 2. OSPF

```bash
sudo docker exec clab-mpls-empresa-p vtysh -c 'show daemons' -c 'show ip ospf neighbor'
sudo docker exec clab-mpls-empresa-p2 vtysh -c 'show ip ospf neighbor'
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route 10.255.255.3/32'
sudo docker exec clab-mpls-empresa-pe1 ping -c 4 -I 10.255.255.1 10.255.255.3
sudo docker exec clab-mpls-empresa-p vtysh -c 'show ip route 10.255.255.3/32'
```

P1 tiene `zebra ospfd ldpd watchfrr staticd bfdd`. Los tres vecinos de P1 y los tres de P2 están `Full`: `10.255.255.1`, `10.255.255.2`, `10.255.255.3` y `10.255.255.4` según el extremo.

PE1 instala `10.255.255.3/32` por OSPF, métrica 30, siguiente salto `10.0.12.1`, interfaz `eth2`, etiqueta 20. El ping devolvió 4 de 4 respuestas, TTL 62. En P1 la salida hacia PE2 es `10.0.24.1` por `eth3`, métrica 20.

## 3. LDP

```bash
sudo docker exec clab-mpls-empresa-p vtysh -c 'show mpls ldp neighbor'
sudo docker exec clab-mpls-empresa-p2 vtysh -c 'show mpls ldp neighbor'
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show mpls ldp neighbor'
sudo docker exec clab-mpls-empresa-pe1 ip route get 10.255.255.3 from 10.255.255.1
```

P1 y P2 tienen tres vecinos `OPERATIONAL`. PE1 tiene dos, `10.255.255.2` y `10.255.255.4`, con la loopback como transporte. El kernel de PE1 muestra `encap mpls 20 via 10.0.12.1 dev eth2`.

## 4. VRF y VPNv4

```bash
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route vrf CUST'
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route vrf CUST_B'
sudo docker exec clab-mpls-empresa-pe2 vtysh -c 'show ip route vrf CUST'
sudo docker exec clab-mpls-empresa-pe2 vtysh -c 'show ip route vrf CUST_B'
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show bgp ipv4 vpn summary'
sudo docker exec clab-mpls-empresa-p vtysh -c 'show ip route 10.10.10.0/24' -c 'show ip route 10.20.20.0/24'
```

| Tabla | Rutas BGP instaladas |
| --- | --- |
| PE1 `CUST` | `10.10.10.0/24` por `192.168.1.1`; `10.20.20.0/24` por `10.255.255.3`, etiqueta `20/80` |
| PE1 `CUST_B` | `10.10.10.0/24` por `192.168.11.1`; `10.20.20.0/24` y `10.202.20.10/32` por `10.255.255.3`, etiqueta `20/81` |
| PE2 `CUST` | `10.20.20.0/24` por `192.168.2.1`; `10.10.10.0/24` por `10.255.255.1` |
| PE2 `CUST_B` | `10.20.20.0/24` y `10.202.20.10/32` por `192.168.12.1`; `10.10.10.0/24` por `10.255.255.1` |

`10.202.20.10/32` no está en `CUST`. Los `/31` de acceso aparecen solo como conectados. La sesión VPNv4 con `10.255.255.3` tiene 3 prefijos recibidos y 2 enviados. P1 responde `Network not in table` para `10.10.10.0/24` y para `10.20.20.0/24`.

## 5. eBGP de acceso

```bash
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show bgp vrf CUST summary' -c 'show bgp vrf CUST_B summary'
sudo docker exec clab-mpls-empresa-pe2 vtysh -c 'show bgp vrf CUST summary' -c 'show bgp vrf CUST_B summary'
sudo docker exec clab-mpls-empresa-ce1 vtysh -c 'show bgp ipv4 unicast'
sudo docker exec clab-mpls-empresa-ce-b2 vtysh -c 'show bgp ipv4 unicast'
```

| Sesión | AS | Prefijos recibidos | Prefijos enviados |
| --- | --- | --- | --- |
| PE1 `CUST` `192.168.1.1` | 65101 | 1 | 1 |
| PE1 `CUST_B` `192.168.11.1` | 65201 | 1 | 2 |
| PE2 `CUST` `192.168.2.1` | 65102 | 1 | 1 |
| PE2 `CUST_B` `192.168.12.1` | 65202 | 2 | 1 |

`ce1` anuncia `10.10.10.0/24` y aprende `10.20.20.0/24` con AS path `65000 65102`. `ce-b2` anuncia `10.20.20.0/24` y `10.202.20.10/32`, y aprende `10.10.10.0/24` con AS path `65000 65201`.

## 6. Aplicación

```bash
sudo docker exec clab-mpls-empresa-pc-a ip route get 10.20.20.10
sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py salud
sudo docker exec clab-mpls-empresa-pc-b python3 /opt/pedidos/cliente.py salud
sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py alta \
  --clave resultados-A-001 --articulo "cable de red" --cantidad 2
sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py alta \
  --clave resultados-A-001 --articulo "cable de red" --cantidad 2
sudo docker exec clab-mpls-empresa-pc-b python3 /opt/pedidos/cliente.py alta \
  --clave resultados-B-001 --articulo "cable de red" --cantidad 2
sudo docker exec clab-mpls-empresa-pc-b python3 /opt/pedidos/cliente.py consultar A-0001
```

`pc-a` llega a `10.20.20.10` por `10.10.10.1`.

| Llamada | Resultado |
| --- | --- |
| Salud de A | `200` y `"empresa": "A"` |
| Salud de B | `200` y `"empresa": "B"` |
| Primera alta de A | `201`, folio `A-0001`, solicitud `resultados-A-001` |
| Misma clave de A | `200` y el mismo folio `A-0001` |
| Alta de B | `201`, folio `B-0001`, solicitud `resultados-B-001` |
| B consulta `A-0001` | `404` y `"empresa": "B"` |

## 7. Prefijo exclusivo de B

```bash
sudo docker exec -e DESTINO=10.202.20.10 -e TIMEOUT=2 clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py sonda
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route vrf CUST 10.202.20.10/32'
sudo docker exec -e DESTINO=10.202.20.10 -e TIMEOUT=2 clab-mpls-empresa-pc-b python3 /opt/pedidos/cliente.py sonda
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route vrf CUST_B 10.202.20.10/32'
```

La sonda de A termina en `sin respuesta: timed out`. En `CUST` el prefijo no está en la tabla. La sonda de B responde `200` y `"empresa": "B"`. En `CUST_B` la ruta es BGP, siguiente salto recursivo `10.255.255.3`, etiqueta `20/81` por `10.0.12.1`.

## 8. Rechazo de 10.99.99.0/24

```bash
sudo docker exec clab-mpls-empresa-ce1 vtysh \
  -c 'configure terminal' \
  -c 'ip route 10.99.99.0/24 Null0' \
  -c 'ip prefix-list HACIA-PE seq 20 permit 10.99.99.0/24' \
  -c 'router bgp 65101' \
  -c 'address-family ipv4 unicast' \
  -c 'network 10.99.99.0/24' \
  -c 'end'
sudo docker exec clab-mpls-empresa-ce1 vtysh -c 'show bgp ipv4 unicast neighbors 192.168.1.0 advertised-routes'
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show bgp vrf CUST ipv4 unicast 10.99.99.0/24'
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
```

`ce1` anunció `10.10.10.0/24` y `10.99.99.0/24`. PE1 respondió `Network not in table` para `10.99.99.0/24` en `CUST`. Después de retirar la prueba, `HACIA-PE` vuelve a tener solo `seq 5 permit 10.10.10.0/24` y el anuncio queda en un prefijo.

## 9. BFD

```bash
sudo docker exec clab-mpls-empresa-p vtysh -c 'show bfd peers'
REPETICIONES=1 bash scripts/ensayo-bfd.sh
```

En P1 los pares `10.0.12.0` (`eth1`) y `10.0.24.1` (`eth3`) estaban `up`, con multiplicador 3 e intervalo de 300 ms. El ensayo usó una repetición. Containerlab imprimió `extractXStats(): unsupported kind: netem`; la pérdida sí se aplicó.

| Modo | Ruta en PE1 | `/salud` de `pc-a` y `pc-b` |
| --- | --- | --- |
| OSPF solo | 32563 ms | 32847 ms |
| OSPF+BFD | 1051 ms | 1269 ms |

Las cinco repeticiones del plan se lanzan sin la variable:

```bash
bash scripts/ensayo-bfd.sh
```

## 10. Cierre

```bash
sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route 10.255.255.3/32'
sudo docker exec clab-mpls-empresa-p tc qdisc show dev eth3
sudo docker exec clab-mpls-empresa-pc-a python3 /opt/pedidos/cliente.py salud
sudo docker exec clab-mpls-empresa-pc-b python3 /opt/pedidos/cliente.py salud
```

La ruta de PE1 volvió a métrica 30 por `10.0.12.1`, etiqueta 20. `eth3` de P1 quedó en `qdisc noqueue`, sin pérdida. Las dos consultas de salud respondieron `200` con su empresa.
