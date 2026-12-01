#!/usr/bin/env bash
# Compara OSPF solo frente a OSPF+BFD con pérdida del 100 % en P1–P2.
# La interfaz sigue UP. El apagado administrativo no es esta prueba.
set -u
cd "$(dirname "$0")/.."
TOPO="mpls-empresa.clab.yml"
REPETICIONES="${REPETICIONES:-5}"
directorio=$(mktemp -d /tmp/ensayo-bfd-XXXXXX)

restaurar_red() {
  sudo containerlab tools netem reset -t "$TOPO" -n p -i eth3 >/dev/null 2>&1 || true
  sudo containerlab tools netem reset -t "$TOPO" -n p2 -i eth1 >/dev/null 2>&1 || true
}

bfd_interfaz() {
  sudo docker exec "clab-mpls-empresa-$1" vtysh \
    -c 'configure terminal' \
    -c "interface $2" \
    -c "$3" \
    -c 'end' >/dev/null 2>&1
}

modo_bfd() {
  local orden="ip ospf bfd"
  if [ "$1" -eq 0 ]; then
    orden="no ip ospf bfd"
  fi
  bfd_interfaz pe1 eth2 "$orden"
  bfd_interfaz p eth1 "$orden"
  bfd_interfaz p eth3 "$orden"
  bfd_interfaz p2 eth1 "$orden"
  bfd_interfaz p2 eth2 "$orden"
  bfd_interfaz pe2 eth3 "$orden"
}

ruta_pe1() {
  sudo docker exec clab-mpls-empresa-pe1 vtysh -c 'show ip route 10.255.255.3/32' 2>/dev/null || true
}

esperar_principal() {
  local limite=$1
  local inicio
  inicio=$(date +%s)
  while true; do
    local ruta
    ruta=$(ruta_pe1)
    if printf '%s\n' "$ruta" | grep -q '10.0.12.1' && printf '%s\n' "$ruta" | grep -q 'metric 30'; then
      return 0
    fi
    if [ $(($(date +%s) - inicio)) -ge "$limite" ]; then
      echo "el camino principal no volvió a métrica 30" >&2
      return 1
    fi
    sleep 1
  done
}

bfd_p1_p2_up() {
  sudo docker exec clab-mpls-empresa-p vtysh -c 'show bfd peers' 2>/dev/null \
    | awk '/10\.0\.24\.1/{mostrar=1} mostrar && /Status:/{print; exit}' \
    | grep -q 'up'
}

esperar_bfd() {
  local querer=$1
  local inicio
  inicio=$(date +%s)
  while true; do
    if [ "$querer" -eq 1 ] && bfd_p1_p2_up; then
      return 0
    fi
    if [ "$querer" -eq 0 ] && ! bfd_p1_p2_up; then
      return 0
    fi
    if [ $(($(date +%s) - inicio)) -ge 30 ]; then
      echo "BFD entre P1 y P2 no llegó al estado esperado" >&2
      return 1
    fi
    sleep 1
  done
}

salud_ok() {
  local salida
  salida=$(sudo docker exec -e TIMEOUT=1 "clab-mpls-empresa-$1" python3 /opt/pedidos/cliente.py salud 2>/dev/null || true)
  printf '%s\n' "$salida" | head -n 1 | grep -qx '200'
}

trap 'restaurar_red; modo_bfd 1' EXIT

bash "$(dirname "$0")/asegurar-frr.sh"
modo_bfd 1
esperar_principal 60 || exit 1

for modo in 0 1; do
  if [ "$modo" -eq 1 ]; then
    nombre="ospf+bfd"
    modo_bfd 1
  else
    nombre="ospf"
    modo_bfd 0
  fi
  esperar_principal 60 || exit 1
  esperar_bfd "$modo" || exit 1
  echo "modo $nombre"
  rep=1
  while [ "$rep" -le "$REPETICIONES" ]; do
    esperar_principal 90 || exit 1
    inicio=$(date +%s%3N)
    sudo containerlab tools netem set -t "$TOPO" -n p -i eth3 --loss 100
    sudo containerlab tools netem set -t "$TOPO" -n p2 -i eth1 --loss 100
    ruta_ms=""
    while true; do
      ruta=$(ruta_pe1)
      if ! printf '%s\n' "$ruta" | grep -q '10.0.12.1'; then
        ruta_ms=$(($(date +%s%3N) - inicio))
        break
      fi
      if [ $(( ($(date +%s%3N) - inicio) / 1000 )) -ge 90 ]; then
        ruta_ms="fallo"
        break
      fi
      sleep 0.3
    done
    http_ms=""
    while true; do
      if salud_ok pc-a && salud_ok pc-b; then
        http_ms=$(($(date +%s%3N) - inicio))
        break
      fi
      if [ $(( ($(date +%s%3N) - inicio) / 1000 )) -ge 90 ]; then
        http_ms="fallo"
        break
      fi
    done
    restaurar_red
    echo "$nombre rep=$rep ruta_ms=$ruta_ms http_ms=$http_ms"
    printf '%s %s\n' "$ruta_ms" "$http_ms" >> "$directorio/$nombre.txt"
    esperar_principal 90
    rep=$((rep + 1))
  done
done

python3 - "$directorio" << 'PY'
import pathlib, statistics, sys
base = pathlib.Path(sys.argv[1])
print("modo        metrica            mediana_ms  peor_ms")
for nombre in ("ospf", "ospf+bfd"):
    filas = (base / f"{nombre}.txt").read_text().splitlines()
    for columna, titulo in ((0, "ruta"), (1, "http")):
        valores = []
        for fila in filas:
            pieza = fila.split()[columna]
            if pieza != "fallo":
                valores.append(int(pieza))
        if not valores:
            print(f"{nombre:10} {titulo:16} sin muestras")
            continue
        print(f"{nombre:10} {titulo:16} {int(statistics.median(valores)):10} {max(valores):8}")
PY
