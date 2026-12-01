#!/usr/bin/env bash
# Si vtysh no conecta, vuelve a arrancar FRR en ese nodo.
set -u
nodos="pe1 pe2 p p2 ce1 ce2 ce-b1 ce-b2"
for nodo in $nodos; do
  nombre="clab-mpls-empresa-${nodo}"
  salida=$(sudo docker exec "$nombre" vtysh -c 'show daemons' 2>&1 || true)
  if printf '%s\n' "$salida" | grep -Eq 'ospfd|bgpd'; then
    echo "$nodo: FRR responde"
    continue
  fi
  echo "$nodo: vtysh no conecta, arrancando FRR"
  sudo docker exec "$nombre" sh -c 'for pid in $(ps w | awk "/watchfrr/ && \$1 != 1 { print \$1 }"); do kill "$pid" 2>/dev/null || true; done; sleep 1; rm -f /var/run/frr/*.pid; /usr/lib/frr/frrinit.sh start'
done
