#!/bin/sh
# Arranque de cada nodo. Es el proceso principal del contenedor, así que
# vuelve a correr cuando Docker reinicia la VM.
#
# Containerlab enchufa eth1+ después de que este proceso ya está vivo, y un
# docker restart las desconecta hasta el siguiente deploy. Se espera a las
# interfaces y se aplica lo que antes hacía exec. Después el mismo proceso
# repite sysctl, VRF y direcciones: un veth recreado nace sin MPLS y sin
# pertenecer a la VRF, y FRR no vuelve a poner eso.
set -u

hay() {
  ip link show dev "$1" >/dev/null 2>&1
}

esperar_ifaces() {
  for iface in "$@"; do
    n=0
    while ! hay "$iface"; do
      n=$((n + 1))
      if [ $((n % 15)) -eq 1 ]; then
        echo "arranque: $(hostname) esperando ${iface}" >&2
      fi
      sleep 1
    done
    ip link set dev "$iface" up
  done
}

rp_filter() {
  for iface in "$@"; do
    actual=$(sysctl -n "net.ipv4.conf.${iface}.rp_filter" 2>/dev/null || echo 1)
    if [ "$actual" != 0 ]; then
      sysctl -w "net.ipv4.conf.${iface}.rp_filter=0" >/dev/null
    fi
  done
}

mpls_input() {
  for iface in "$@"; do
    actual=$(sysctl -n "net.mpls.conf.${iface}.input" 2>/dev/null || echo 0)
    if [ "$actual" != 1 ]; then
      sysctl -w "net.mpls.conf.${iface}.input=1" >/dev/null
    fi
  done
}

vrf() {
  nombre=$1
  tabla=$2
  ip link show dev "$nombre" >/dev/null 2>&1 || ip link add "$nombre" type vrf table "$tabla"
  ip link set dev "$nombre" up
}

en_vrf() {
  iface=$1
  nombre=$2
  if ! ip link show dev "$iface" | grep -q "master ${nombre}"; then
    ip link set dev "$iface" master "$nombre"
  fi
}

arrancar_frr() {
  /usr/lib/frr/frrinit.sh start
  sh /usr/local/bin/esperar-frr.sh
}

arrancar_api() {
  if pidof python3 >/dev/null 2>&1; then
    return 0
  fi
  nohup python3 /opt/pedidos/server.py >/tmp/pedidos.log 2>&1 &
}

# Idempotente. No arranca FRR: el bucle posterior la vuelve a llamar
# cuando Containerlab recrea un extremo del cable.
red() {
  case "$(hostname)" in
    pe1)
      rp_filter all lo
      mpls_input lo
      vrf CUST 100
      vrf CUST_B 200
      if hay eth1; then
        ip link set dev eth1 up
        rp_filter eth1
        en_vrf eth1 CUST
        ip address replace 192.168.1.0/31 dev eth1
      fi
      if hay eth2; then
        ip link set dev eth2 up
        rp_filter eth2
        mpls_input eth2
      fi
      if hay eth3; then
        ip link set dev eth3 up
        rp_filter eth3
        mpls_input eth3
      fi
      if hay eth4; then
        ip link set dev eth4 up
        rp_filter eth4
        en_vrf eth4 CUST_B
        ip address replace 192.168.11.0/31 dev eth4
      fi
      ;;
    pe2)
      rp_filter all lo
      mpls_input lo
      vrf CUST 100
      vrf CUST_B 200
      if hay eth1; then
        ip link set dev eth1 up
        rp_filter eth1
        mpls_input eth1
      fi
      if hay eth2; then
        ip link set dev eth2 up
        rp_filter eth2
        en_vrf eth2 CUST
        ip address replace 192.168.2.0/31 dev eth2
      fi
      if hay eth3; then
        ip link set dev eth3 up
        rp_filter eth3
        mpls_input eth3
      fi
      if hay eth4; then
        ip link set dev eth4 up
        rp_filter eth4
        en_vrf eth4 CUST_B
        ip address replace 192.168.12.0/31 dev eth4
      fi
      ;;
    p|p2)
      rp_filter all lo
      mpls_input lo
      for iface in eth1 eth2 eth3; do
        if hay "$iface"; then
          ip link set dev "$iface" up
          rp_filter "$iface"
          mpls_input "$iface"
        fi
      done
      ;;
    ce1|ce2|ce-b1|ce-b2)
      for iface in eth1 eth2; do
        if hay "$iface"; then
          ip link set dev "$iface" up
          rp_filter "$iface"
        fi
      done
      ;;
    pc-a|pc-b)
      if hay eth1; then
        ip link set dev eth1 up
        ip address replace 10.10.10.10/24 dev eth1
        ip route replace 10.20.20.0/24 via 10.10.10.1 dev eth1
        ip route replace 10.202.20.10/32 via 10.10.10.1 dev eth1
      fi
      ;;
    srv-a)
      if hay eth1; then
        ip link set dev eth1 up
        ip address replace 10.20.20.10/24 dev eth1
        ip route replace 10.10.10.0/24 via 10.20.20.1 dev eth1
      fi
      ;;
    srv-b)
      ip address replace 10.202.20.10/32 dev lo
      if hay eth1; then
        ip link set dev eth1 up
        ip address replace 10.20.20.10/24 dev eth1
        ip route replace 10.10.10.0/24 via 10.20.20.1 dev eth1
      fi
      ;;
    *)
      echo "arranque: hostname no reconocido: $(hostname)" >&2
      return 1
      ;;
  esac
}

configurar() {
  # set -e solo vive en este subshell. Si se llamara la funcion desde
  # if/while, dash ignoraria los fallos y el nodo quedaria a medias.
  set -e
  case "$(hostname)" in
    pe1|pe2)
      esperar_ifaces eth1 eth2 eth3 eth4
      ;;
    p|p2)
      esperar_ifaces eth1 eth2 eth3
      ;;
    ce1|ce2|ce-b1|ce-b2|pc-a|pc-b|srv-a|srv-b)
      esperar_ifaces eth1
      case "$(hostname)" in
        ce1|ce2|ce-b1|ce-b2) esperar_ifaces eth2 ;;
      esac
      ;;
    *)
      echo "arranque: hostname no reconocido: $(hostname)" >&2
      return 1
      ;;
  esac
  red
  case "$(hostname)" in
    pe1|pe2|p|p2|ce1|ce2|ce-b1|ce-b2)
      arrancar_frr
      ;;
    srv-a|srv-b)
      arrancar_api
      ;;
  esac
}

echo "arranque: $(hostname) inicia" >&2
while true; do
  # El subshell no puede ir en el test de un if: dash apagaria set -e
  # y un sysctl fallido seguiria de largo.
  (configurar)
  if [ "$?" -eq 0 ]; then
    break
  fi
  echo "arranque: $(hostname) reintenta en 5 s" >&2
  sleep 5
done
echo "arranque: $(hostname) listo" >&2

# Sigue en primer plano para reponer MPLS y VRF si el cable se recrea.
while true; do
  red || echo "arranque: $(hostname) no pudo reaplicar la red" >&2
  sleep 2
done
