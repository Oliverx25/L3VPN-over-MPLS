#!/bin/sh
# Corre dentro del contenedor, después de frrinit.sh start.
# Si vtysh no ve ospfd ni bgpd, mata el watchfrr atascado (el PID 1 es arranque.sh)
# y arranca FRR otra vez.
frr_responde() {
  vtysh -c 'show daemons' 2>&1 | grep -Eq 'ospfd|bgpd'
}

i=0
while [ "$i" -lt 20 ]; do
  if frr_responde; then
    exit 0
  fi
  i=$((i + 1))
  sleep 1
done

for pid in $(ps w | awk '/watchfrr/ && $1 != 1 { print $1 }'); do
  kill "$pid" 2>/dev/null || true
done
sleep 1
rm -f /var/run/frr/*.pid
/usr/lib/frr/frrinit.sh start
i=0
while [ "$i" -lt 20 ]; do
  if frr_responde; then
    exit 0
  fi
  i=$((i + 1))
  sleep 1
done
exit 1
