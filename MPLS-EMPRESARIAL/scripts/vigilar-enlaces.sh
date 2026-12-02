#!/bin/bash
# Corre en el host. Docker, al reiniciar un contenedor o la VM, no conserva
# los veth de datos. Este proceso vuelve a aplicar la topología; arranque.sh,
# que sigue esperando dentro del nodo, pone entonces VRF, IP, FRR y la API.
set -u

topo=/home/oliverx25/L3VPN-over-MPLS/MPLS-EMPRESARIAL/mpls-empresa.clab.yml
lock=/tmp/mpls-empresa-deploy.lock

desplegar() {
  flock 9 containerlab deploy -t "$topo"
}

# El descriptor 9 queda abierto en este proceso y lo heredan los subshells.
exec 9>"$lock"

desplegar || echo "vigilar-enlaces: el deploy inicial devolvio $?" >&2

docker events \
  --filter type=container \
  --filter event=start \
  --format '{{.Actor.Attributes.name}}' |
while read -r nombre; do
  case "$nombre" in
    clab-mpls-empresa-*)
      # Un arranque de la VM emite un evento por nodo. Se espera a que
      # el grupo se calme y se hace un solo deploy.
      sleep 2
      while read -r -t 1 _; do
        :
      done
      desplegar || echo "vigilar-enlaces: deploy tras ${nombre} devolvio $?" >&2
      ;;
  esac
done
