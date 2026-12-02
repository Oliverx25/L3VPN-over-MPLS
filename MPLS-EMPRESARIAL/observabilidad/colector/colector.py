#!/usr/bin/env python3
"""Colector de solo lectura para el tablero de la L3VPN empresarial.

Cada 15 s pregunta, sin cambiar configuración:

- ``/salud`` desde ``pc-a`` y desde ``pc-b``, por la red del cliente
- la ruta que PE1 tiene instalada hacia la loopback de PE2
- la sesión BFD de P1 hacia P2
- los contadores de bytes de los dos enlaces de PE1
- vecindades OSPF, sesiones LDP, la sesión VPNv4 y el eBGP de acceso

FRR 8.4_git no abre un puerto Prometheus. Lo que sí responde, y se usa
aquí, es el JSON de ``vtysh``. No se grafican los RTT de BFD: en esta
imagen vienen a cero. Tampoco hay contadores por etiqueta MPLS; el
tráfico sale de ``/sys/class/net``.
"""

from __future__ import annotations

import json
import os
import shlex
import socket
import sys
import threading
import time
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from concurrent.futures import ThreadPoolExecutor

SOCK = os.environ.get("DOCKER_SOCK", "/var/run/docker.sock")
PREFIJO = os.environ.get("PREFIJO_CONTENEDOR", "clab-mpls-empresa")
INTERVALO = 15
FRESCURA_FALLOS = 2
PUERTO = 9105
OBJETIVO = "10.255.255.3/32"

# Métrica OSPF que FRR instala en esta imagen, no la suma con el costo 1
# de la loopback. Principal: eth2 cost 10 + P1–P2 cost 10 + P2–PE2 cost 10.
# Respaldo: eth3 cost 60 + P2–PE2 cost 10. El respaldo lejano (eth2 + el
# enlace P1–PE2 de costo 90) sale por el mismo eth2 con métrica 100 y no
# debe etiquetarse como principal.
CAMINO_PRINCIPAL = ("10.0.12.1", "eth2", 30, "P1")
CAMINO_RESPALDO = ("10.0.14.1", "eth3", 70, "P2")
BFD_P1_P2 = ("10.0.24.1", "eth3")

NOMBRE_NODO = {"pe1": "PE1", "pe2": "PE2", "p": "P1", "p2": "P2"}
NOMBRE_ROUTER = {
    "10.255.255.1": "PE1",
    "10.255.255.2": "P1",
    "10.255.255.3": "PE2",
    "10.255.255.4": "P2",
}
EBGPS = (
    ("pe1", "CUST", "192.168.1.1", "CE1 · sucursal A", "CUST · empresa A"),
    ("pe1", "CUST_B", "192.168.11.1", "CE · sucursal B", "CUST_B · empresa B"),
    ("pe2", "CUST", "192.168.2.1", "CE2 · centro A", "CUST · empresa A"),
    ("pe2", "CUST_B", "192.168.12.1", "CE · centro B", "CUST_B · empresa B"),
)
ENLACES = (
    ("eth2", "PE1 → P1 (eth2 — eth1)", "PE1 eth2 — P1 eth1"),
    ("eth3", "PE1 → P2 (eth3 — eth3)", "PE1 eth3 — P2 eth3"),
)

SONDA = """
import importlib.util
import os
import time
os.environ["TIMEOUT"] = "2"
spec = importlib.util.spec_from_file_location("cliente", "/opt/pedidos/cliente.py")
cliente = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cliente)
inicio = time.perf_counter()
try:
    codigo = cliente.llamar("/salud")
except Exception as exc:
    print("sin respuesta: %s" % exc)
    codigo = 0
print("__ms__%d" % int(round((time.perf_counter() - inicio) * 1000)))
print("__codigo__%s" % codigo)
"""

CANDADO = threading.Lock()
TEXTO = {"cuerpo": ""}
LISTO = {"ok": False}


class ErrorDocker(RuntimeError):
    """El motor de Docker no pudo ejecutar el comando de solo lectura."""


class Recuerdo:
    """Conserva la última lectura buena y la olvida tras dos fallos."""

    def __init__(self) -> None:
        self.valor = None
        self.fallos = 0

    def actualizar(self, ok: bool, nuevo):
        if ok:
            self.fallos = 0
            self.valor = nuevo
            return nuevo
        self.fallos += 1
        if self.fallos >= FRESCURA_FALLOS:
            self.valor = None
        return self.valor


MEMORIA = {
    "sonda-a": Recuerdo(),
    "sonda-b": Recuerdo(),
    "camino": Recuerdo(),
    "bfd": Recuerdo(),
    "contadores": Recuerdo(),
    "pe1": Recuerdo(),
    "pe2": Recuerdo(),
    "p": Recuerdo(),
    "p2": Recuerdo(),
}


def contenedor(nodo: str) -> str:
    return f"{PREFIJO}-{nodo}"


def _conectar() -> socket.socket:
    sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
    sock.settimeout(8)
    sock.connect(SOCK)
    return sock


def _desempaquetar(cabecera: str, resto: bytes) -> bytes:
    if "transfer-encoding: chunked" not in cabecera.lower():
        return resto
    salida = bytearray()
    indice = 0
    while indice < len(resto):
        fin = resto.find(b"\r\n", indice)
        if fin < 0:
            break
        tamano = int(resto[indice:fin].split(b";", 1)[0] or b"0", 16)
        if tamano == 0:
            break
        inicio = fin + 2
        salida += resto[inicio : inicio + tamano]
        indice = inicio + tamano + 2
    return bytes(salida)


def _peticion(metodo: str, ruta: str, cuerpo: dict | None) -> tuple[int, bytes]:
    datos = b"" if cuerpo is None else json.dumps(cuerpo).encode()
    mensaje = (
        f"{metodo} {ruta} HTTP/1.1\r\n"
        "Host: docker\r\n"
        "Content-Type: application/json\r\n"
        f"Content-Length: {len(datos)}\r\n"
        "Connection: close\r\n\r\n"
    ).encode() + datos
    sock = _conectar()
    try:
        sock.sendall(mensaje)
        crudo = bytearray()
        while True:
            trozo = sock.recv(65536)
            if not trozo:
                break
            crudo += trozo
    finally:
        sock.close()
    cabecera, _, resto = bytes(crudo).partition(b"\r\n\r\n")
    texto = cabecera.decode("latin1", "replace")
    estado = int(texto.split("\r\n", 1)[0].split()[1])
    return estado, _desempaquetar(texto, resto)


def _leer_tramas(sock: socket.socket, inicial: bytes) -> str:
    buf = bytearray(inicial)
    salida = bytearray()
    error = bytearray()

    def recibir() -> bool:
        try:
            trozo = sock.recv(65536)
        except socket.timeout:
            return False
        if not trozo:
            return False
        buf.extend(trozo)
        return True

    if not buf and not recibir():
        return ""
    en_tramas = len(buf) >= 8 and buf[0] in (0, 1, 2) and buf[1:4] == b"\x00\x00\x00"
    if not en_tramas:
        while recibir():
            pass
        return buf.decode("utf-8", "replace")
    while True:
        while len(buf) < 8:
            if not recibir():
                return salida.decode("utf-8", "replace")
        tamano = int.from_bytes(buf[4:8], "big")
        tipo = buf[0]
        del buf[:8]
        while len(buf) < tamano:
            if not recibir():
                return salida.decode("utf-8", "replace")
        payload = bytes(buf[:tamano])
        del buf[:tamano]
        if tipo == 2:
            error += payload
        else:
            salida += payload
    return salida.decode("utf-8", "replace")


def ejecutar(nodo: str, cmd: list[str], timeout: float = 8) -> str:
    """Ejecuta un comando en el contenedor y devuelve su salida estándar."""
    estado, cuerpo = _peticion(
        "POST",
        f"/containers/{contenedor(nodo)}/exec",
        {"AttachStdout": True, "AttachStderr": True, "Tty": False, "Cmd": cmd},
    )
    if estado >= 300:
        raise ErrorDocker(cuerpo[:240].decode("utf-8", "replace"))
    ident = json.loads(cuerpo)["Id"]
    sock = _conectar()
    sock.settimeout(timeout)
    datos = json.dumps({"Detach": False, "Tty": False}).encode()
    mensaje = (
        f"POST /exec/{ident}/start HTTP/1.1\r\n"
        "Host: docker\r\n"
        "Content-Type: application/json\r\n"
        f"Content-Length: {len(datos)}\r\n"
        "Connection: Upgrade\r\n"
        "Upgrade: tcp\r\n\r\n"
    ).encode() + datos
    try:
        sock.sendall(mensaje)
        crudo = bytearray()
        while b"\r\n\r\n" not in crudo:
            trozo = sock.recv(65536)
            if not trozo:
                break
            crudo += trozo
        cabecera, _, resto = bytes(crudo).partition(b"\r\n\r\n")
        texto = cabecera.decode("latin1", "replace")
        codigo = int(texto.split("\r\n", 1)[0].split()[1])
        if codigo >= 300:
            raise ErrorDocker(resto[:240].decode("utf-8", "replace"))
        return _leer_tramas(sock, resto)
    finally:
        sock.close()


def secciones(texto: str) -> dict[str, str]:
    actual = None
    buf: list[str] = []
    salida: dict[str, str] = {}
    for linea in texto.splitlines():
        if linea.startswith("---") and linea.endswith("---") and len(linea) > 6:
            if actual is not None:
                salida[actual] = "\n".join(buf)
            actual = linea.strip("-")
            buf = []
        elif actual is not None:
            buf.append(linea)
    if actual is not None:
        salida[actual] = "\n".join(buf)
    return salida


def extraer_json(texto: str):
    inicio = next((i for i, ch in enumerate(texto) if ch in "{["), None)
    if inicio is None:
        raise ValueError(texto.strip()[:180] or "sin json")
    return json.JSONDecoder().raw_decode(texto[inicio:])[0]


def vtysh(marca: str, consulta: str) -> str:
    return f"echo '---{marca}---'\nvtysh -c {shlex.quote(consulta)}\n"


def guion_router(nodo: str) -> str:
    partes = [
        vtysh("OSPF", "show ip ospf neighbor json"),
        vtysh("LDP", "show mpls ldp neighbor json"),
    ]
    if nodo == "pe1":
        partes.insert(0, vtysh("RUTA", f"show ip route {OBJETIVO} json"))
        partes.append(vtysh("VPN", "show bgp ipv4 vpn summary json"))
    if nodo in ("pe1", "pe2"):
        partes.append(vtysh("CUST", "show bgp vrf CUST summary json"))
        partes.append(vtysh("CUSTB", "show bgp vrf CUST_B summary json"))
    if nodo == "p":
        partes.append(vtysh("BFD", "show bfd peers json"))
    return "".join(partes)


GUION_CONTADORES = """
echo '---ETH2RX---'
cat /sys/class/net/eth2/statistics/rx_bytes
echo '---ETH2TX---'
cat /sys/class/net/eth2/statistics/tx_bytes
echo '---ETH3RX---'
cat /sys/class/net/eth3/statistics/rx_bytes
echo '---ETH3TX---'
cat /sys/class/net/eth3/statistics/tx_bytes
"""


def interpretar_sonda(texto: str, empresa: str) -> dict:
    """Traduce la salida de cliente.py a un estado del tablero.

    1 disponible, 0 sin respuesta, 2 empresa incorrecta. La latencia solo
    existe cuando hubo una respuesta HTTP.
    """
    codigo_http = None
    cuerpo = None
    milis = None
    for linea in texto.splitlines():
        limpia = linea.strip()
        if limpia.startswith("__ms__"):
            milis = int(limpia[6:])
            continue
        if limpia.startswith("__codigo__"):
            continue
        if limpia.startswith("sin respuesta"):
            return {"estado": 0, "latencia": None}
        if codigo_http is None and limpia.isdigit():
            codigo_http = int(limpia)
            continue
        if cuerpo is None and limpia.startswith("{"):
            cuerpo = limpia
    if codigo_http != 200 or not cuerpo:
        return {"estado": 0, "latencia": None}
    try:
        doc = json.loads(cuerpo)
    except json.JSONDecodeError:
        return {"estado": 0, "latencia": None}
    latencia = None if milis is None else milis / 1000
    if doc.get("empresa") == empresa:
        return {"estado": 1, "latencia": latencia}
    if "empresa" in doc:
        return {"estado": 2, "latencia": latencia}
    return {"estado": 0, "latencia": None}


def clasificar_ruta(doc) -> dict:
    """Clasifica la ruta instalada hacia la loopback de PE2.

    1 principal, 2 respaldo, 3 otro camino, 0 sin ruta.
    """
    entradas = doc.get(OBJETIVO) if isinstance(doc, dict) else None
    if isinstance(entradas, dict):
        entradas = [entradas]
    if not entradas:
        return {"clase": 0, "salto": "—", "interfaz": "—", "extremo": "ninguno", "metrica": None}
    elegida = next((item for item in entradas if item.get("selected")), entradas[0])
    saltos = elegida.get("nexthops") or []
    salto = next((item for item in saltos if item.get("fib") or item.get("active")), None)
    if salto is None and saltos:
        salto = saltos[0]
    if not salto:
        return {"clase": 0, "salto": "—", "interfaz": "—", "extremo": "ninguno", "metrica": None}
    ip = salto.get("ip") or "—"
    iface = salto.get("interfaceName") or salto.get("interface") or "—"
    try:
        metrica = int(elegida.get("metric"))
    except (TypeError, ValueError):
        metrica = None
    clase = 3
    extremo = "otro"
    if (ip, iface, metrica, "P1") == CAMINO_PRINCIPAL:
        clase, extremo = 1, "P1"
    elif (ip, iface, metrica, "P2") == CAMINO_RESPALDO:
        clase, extremo = 2, "P2"
    return {"clase": clase, "salto": ip, "interfaz": iface, "extremo": extremo, "metrica": metrica}


def clasificar_bfd(doc) -> dict:
    pares = doc if isinstance(doc, list) else []
    if isinstance(doc, dict):
        pares = doc.get("peers") or doc.get("bfdPeers") or []
    for par in pares:
        ip = par.get("peer") or ""
        iface = par.get("interface") or ""
        if (ip, iface) == BFD_P1_P2:
            estado = 1 if str(par.get("status", "")).lower() == "up" else 0
            return {"estado": estado}
    return {"estado": 0}


def nombre_router(identificador: str) -> str:
    return NOMBRE_ROUTER.get(identificador, identificador)


def texto_bgp(peer: dict) -> str:
    estado = str(peer.get("state", "") or "")
    if estado.isdigit():
        return "no establecida"
    return estado or "desconocido"


def pares_bgp(doc) -> dict:
    if not isinstance(doc, dict):
        return {}
    if isinstance(doc.get("peers"), dict):
        return doc["peers"]
    uni = doc.get("ipv4Unicast") or {}
    pares = uni.get("peers") if isinstance(uni, dict) else None
    return pares if isinstance(pares, dict) else {}


def vecinos_ospf(doc) -> list[dict]:
    vecinos = doc.get("neighbors") if isinstance(doc, dict) else None
    if not isinstance(vecinos, dict):
        return []
    filas = []
    for ident, sesiones in vecinos.items():
        for sesion in sesiones or []:
            iface = str(sesion.get("ifaceName") or "")
            interfaz = iface.split(":", 1)[0] or "—"
            convergido = sesion.get("converged") or ""
            estado = "Full" if convergido == "Full" or str(sesion.get("state", "")).startswith("Full") else (
                sesion.get("state") or "desconocido"
            )
            filas.append(
                {
                    "vecino": nombre_router(ident),
                    "interfaz": interfaz,
                    "estado": str(estado),
                }
            )
    return filas or [{"vecino": "ninguno", "interfaz": "—", "estado": "sin vecinos"}]


def sesiones_ldp(doc) -> list[dict]:
    vecinos = doc.get("neighbors") if isinstance(doc, dict) else None
    if isinstance(vecinos, dict):
        vecinos = list(vecinos.values())
    if not isinstance(vecinos, list):
        return [{"vecino": "ninguno", "estado": "sin sesiones"}]
    filas = []
    for sesion in vecinos:
        if not isinstance(sesion, dict):
            continue
        ident = str(sesion.get("neighborId") or sesion.get("neighbor") or "")
        filas.append({"vecino": nombre_router(ident), "estado": str(sesion.get("state") or "desconocido")})
    return filas or [{"vecino": "ninguno", "estado": "sin sesiones"}]


def leer_marcado(nodo: str, guion: str) -> dict[str, object]:
    texto = ejecutar(nodo, ["sh", "-c", guion])
    partes = secciones(texto)
    leido: dict[str, object] = {}
    for marca, contenido in partes.items():
        try:
            leido[marca] = extraer_json(contenido) if marca not in {
                "ETH2RX",
                "ETH2TX",
                "ETH3RX",
                "ETH3TX",
            } else int(contenido.strip())
        except (ValueError, json.JSONDecodeError):
            leido[marca] = None
    return leido


def leer_sonda(nodo: str, empresa: str) -> dict:
    texto = ejecutar(nodo, ["python3", "-c", SONDA], timeout=8)
    resultado = interpretar_sonda(texto, empresa)
    resultado["cuando"] = time.time()
    return resultado


def leer_router(nodo: str) -> dict:
    leido = leer_marcado(nodo, guion_router(nodo))
    if not any(valor is not None for valor in leido.values()):
        raise ErrorDocker(f"{nodo} no entregó JSON")
    return leido


def leer_contadores() -> dict:
    texto = ejecutar("pe1", ["sh", "-c", GUION_CONTADORES])
    partes = secciones(texto)
    valores = {}
    for marca in ("ETH2RX", "ETH2TX", "ETH3RX", "ETH3TX"):
        valores[marca] = int(partes[marca].strip())
    valores["cuando"] = time.time()
    return valores


def _trabajo(clave: str, funcion):
    try:
        return clave, True, funcion()
    except (ErrorDocker, OSError, socket.timeout, KeyError, ValueError, json.JSONDecodeError) as exc:
        return clave, False, str(exc)


def recolectar() -> None:
    inicio = time.monotonic()
    trabajos = {
        "sonda-a": lambda: leer_sonda("pc-a", "A"),
        "sonda-b": lambda: leer_sonda("pc-b", "B"),
        "pe1": lambda: leer_router("pe1"),
        "pe2": lambda: leer_router("pe2"),
        "p": lambda: leer_router("p"),
        "p2": lambda: leer_router("p2"),
        "contadores": leer_contadores,
    }
    with ThreadPoolExecutor(max_workers=len(trabajos)) as pool:
        resultados = list(pool.map(lambda item: _trabajo(item[0], item[1]), trabajos.items()))
    for clave, ok, valor in resultados:
        if clave in ("pe1", "pe2", "p", "p2") and ok:
            MEMORIA[clave].actualizar(True, valor)
        elif clave in ("pe1", "pe2", "p", "p2"):
            MEMORIA[clave].actualizar(False, None)
            print(f"falla {clave}: {valor}", flush=True)
        elif ok:
            MEMORIA[clave].actualizar(True, valor)
        else:
            MEMORIA[clave].actualizar(False, None)
            print(f"falla {clave}: {valor}", flush=True)
    pe1 = MEMORIA["pe1"].valor
    if pe1 and isinstance(pe1.get("RUTA"), dict):
        camino = clasificar_ruta(pe1["RUTA"])
        camino["cuando"] = time.time()
        MEMORIA["camino"].actualizar(True, camino)
    else:
        MEMORIA["camino"].actualizar(False, None)
    p1 = MEMORIA["p"].valor
    if p1 and p1.get("BFD") is not None:
        bfd = clasificar_bfd(p1["BFD"])
        bfd["cuando"] = time.time()
        MEMORIA["bfd"].actualizar(True, bfd)
    else:
        MEMORIA["bfd"].actualizar(False, None)
    LISTO["ok"] = True
    cuerpo = renderizar()
    with CANDADO:
        TEXTO["cuerpo"] = cuerpo
    a = MEMORIA["sonda-a"].valor
    b = MEMORIA["sonda-b"].valor
    camino = MEMORIA["camino"].valor
    bfd = MEMORIA["bfd"].valor
    print(
        "muestra A={a} B={b} camino={c} bfd={d} en {t:.1f}s".format(
            a=None if not a else a["estado"],
            b=None if not b else b["estado"],
            c=None if not camino else camino["clase"],
            d=None if not bfd else bfd["estado"],
            t=time.monotonic() - inicio,
        ),
        flush=True,
    )


def escapar(valor: str) -> str:
    return valor.replace("\\", "\\\\").replace("\n", "\\n").replace('"', '\\"')


def numero(valor) -> str:
    if isinstance(valor, int):
        return str(valor)
    texto = f"{valor:.6f}".rstrip("0").rstrip(".")
    return texto or "0"


class Grupo:
    def __init__(self, nombre: str, tipo: str, ayuda: str) -> None:
        self.nombre = nombre
        self.tipo = tipo
        self.ayuda = ayuda
        self.muestras: list[tuple[dict, object]] = []

    def add(self, valor, **etiquetas: str) -> None:
        self.muestras.append((etiquetas, valor))

    def emitir(self) -> str:
        if not self.muestras:
            return ""
        lineas = [f"# HELP {self.nombre} {self.ayuda}", f"# TYPE {self.nombre} {self.tipo}"]
        for etiquetas, valor in self.muestras:
            if etiquetas:
                cuerpo = ",".join(f'{clave}="{escapar(texto)}"' for clave, texto in etiquetas.items())
                lineas.append(f"{self.nombre}{{{cuerpo}}} {numero(valor)}")
            else:
                lineas.append(f"{self.nombre} {numero(valor)}")
        return "\n".join(lineas) + "\n"


def _detalle_de(nodo: str, leido: dict | None, ospf: Grupo, ldp: Grupo, vpn: Grupo, ebgp: Grupo) -> None:
    if not leido:
        return
    router = NOMBRE_NODO[nodo]
    if isinstance(leido.get("OSPF"), dict):
        for fila in vecinos_ospf(leido["OSPF"]):
            ospf.add(
                1 if fila["estado"] == "Full" else 0,
                router=router,
                vecino=fila["vecino"],
                interfaz=fila["interfaz"],
                estado=fila["estado"],
            )
    if isinstance(leido.get("LDP"), dict):
        for fila in sesiones_ldp(leido["LDP"]):
            ldp.add(
                1 if fila["estado"] == "OPERATIONAL" else 0,
                router=router,
                vecino=fila["vecino"],
                estado=fila["estado"],
            )
    if nodo == "pe1" and isinstance(leido.get("VPN"), dict):
        pares = pares_bgp(leido["VPN"])
        peer = pares.get("10.255.255.3")
        estado = texto_bgp(peer) if isinstance(peer, dict) else "ausente"
        vpn.add(1 if estado == "Established" else 0, sesion="PE1 — PE2", estado=estado)
    marca = {"CUST": "CUST", "CUST_B": "CUSTB"}
    for origen, vrf, ip, vecino, vrf_texto in EBGPS:
        if origen != nodo or not isinstance(leido.get(marca[vrf]), dict):
            continue
        peer = pares_bgp(leido[marca[vrf]]).get(ip)
        estado = texto_bgp(peer) if isinstance(peer, dict) else "ausente"
        ebgp.add(1 if estado == "Established" else 0, pe=router, vecino=vecino, vrf=vrf_texto, estado=estado)


def renderizar() -> str:
    ahora = time.time()
    grupos = [
        Grupo("l3vpn_collector_up", "gauge", "1 mientras este proceso responde al scrape."),
        Grupo("l3vpn_intervalo_segundos", "gauge", "Segundos entre pasadas del colector."),
        Grupo(
            "l3vpn_collector_muestra_timestamp_seconds",
            "gauge",
            "Instante Unix de la última pasada que terminó.",
        ),
        Grupo(
            "l3vpn_servicio_estado",
            "gauge",
            "1 disponible, 0 sin respuesta, 2 empresa incorrecta. Ausente: sin datos.",
        ),
        Grupo("l3vpn_servicio_latencia_segundos", "gauge", "Latencia HTTP de /salud cuando hubo respuesta."),
        Grupo("l3vpn_servicio_muestra_timestamp_seconds", "gauge", "Instante Unix de la sonda de esa empresa."),
        Grupo(
            "l3vpn_camino_estado",
            "gauge",
            "1 principal, 2 respaldo, 3 otro camino, 0 sin ruta. Ausente: sin datos.",
        ),
        Grupo("l3vpn_camino_metrica", "gauge", "Métrica OSPF instalada en PE1 hacia PE2."),
        Grupo("l3vpn_camino_muestra_timestamp_seconds", "gauge", "Instante Unix de la lectura de ruta en PE1."),
        Grupo("l3vpn_bfd_estado", "gauge", "1 si el BFD P1–P2 está up, 0 si está caído o ausente."),
        Grupo("l3vpn_bfd_muestra_timestamp_seconds", "gauge", "Instante Unix de la lectura BFD en P1."),
        Grupo("l3vpn_enlace_bytes_total", "counter", "Contador del kernel en el extremo PE1 del enlace."),
        Grupo("l3vpn_ospf_vecino", "gauge", "1 si la vecindad OSPF está en Full."),
        Grupo("l3vpn_ldp_sesion", "gauge", "1 si la sesión LDP está OPERATIONAL."),
        Grupo("l3vpn_vpnv4_sesion", "gauge", "1 si la sesión VPNv4 entre PE está Established."),
        Grupo("l3vpn_ebgp_sesion", "gauge", "1 si la sesión eBGP de acceso está Established."),
        Grupo("l3vpn_detalle_muestra_timestamp_seconds", "gauge", "Instante Unix de la lectura de vecindades."),
    ]
    por_nombre = {grupo.nombre: grupo for grupo in grupos}
    por_nombre["l3vpn_collector_up"].add(1)
    if not LISTO["ok"]:
        return "".join(grupo.emitir() for grupo in grupos)
    por_nombre["l3vpn_intervalo_segundos"].add(INTERVALO)
    por_nombre["l3vpn_collector_muestra_timestamp_seconds"].add(int(ahora))
    for empresa, clave in (("A", "sonda-a"), ("B", "sonda-b")):
        sonda = MEMORIA[clave].valor
        if not sonda:
            continue
        por_nombre["l3vpn_servicio_estado"].add(sonda["estado"], empresa=empresa)
        por_nombre["l3vpn_servicio_muestra_timestamp_seconds"].add(int(sonda["cuando"]), empresa=empresa)
        if sonda["latencia"] is not None:
            por_nombre["l3vpn_servicio_latencia_segundos"].add(sonda["latencia"], empresa=empresa)
    camino = MEMORIA["camino"].valor
    if camino:
        por_nombre["l3vpn_camino_estado"].add(
            camino["clase"],
            siguiente_salto=camino["salto"],
            interfaz=camino["interfaz"],
            extremo=camino["extremo"],
        )
        if camino["metrica"] is not None:
            por_nombre["l3vpn_camino_metrica"].add(camino["metrica"])
        por_nombre["l3vpn_camino_muestra_timestamp_seconds"].add(int(camino["cuando"]))
    bfd = MEMORIA["bfd"].valor
    if bfd:
        por_nombre["l3vpn_bfd_estado"].add(bfd["estado"], enlace="P1 — P2", peer="10.0.24.1", interfaz="eth3")
        por_nombre["l3vpn_bfd_muestra_timestamp_seconds"].add(int(bfd["cuando"]))
    contadores = MEMORIA["contadores"].valor
    if contadores:
        for iface, enlace, extremos in ENLACES:
            marca = "ETH2" if iface == "eth2" else "ETH3"
            por_nombre["l3vpn_enlace_bytes_total"].add(contadores[f"{marca}RX"], enlace=enlace, extremos=extremos, sentido="rx")
            por_nombre["l3vpn_enlace_bytes_total"].add(contadores[f"{marca}TX"], enlace=enlace, extremos=extremos, sentido="tx")
    hay_detalle = False
    for nodo in ("pe1", "pe2", "p", "p2"):
        leido = MEMORIA[nodo].valor
        if leido:
            hay_detalle = True
        _detalle_de(
            nodo,
            leido,
            por_nombre["l3vpn_ospf_vecino"],
            por_nombre["l3vpn_ldp_sesion"],
            por_nombre["l3vpn_vpnv4_sesion"],
            por_nombre["l3vpn_ebgp_sesion"],
        )
    if hay_detalle:
        por_nombre["l3vpn_detalle_muestra_timestamp_seconds"].add(int(ahora))
    return "".join(grupo.emitir() for grupo in grupos)


class Manejador(BaseHTTPRequestHandler):
    def do_GET(self) -> None:  # noqa: N802
        if self.path.split("?", 1)[0] != "/metrics":
            self.send_error(404)
            return
        with CANDADO:
            cuerpo = TEXTO["cuerpo"].encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; version=0.0.4; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def log_message(self, formato: str, *args) -> None:
        return


def servir() -> None:
    TEXTO["cuerpo"] = (
        "# HELP l3vpn_collector_up 1 mientras este proceso responde al scrape.\n"
        "# TYPE l3vpn_collector_up gauge\n"
        "l3vpn_collector_up 1\n"
    )
    hilo = threading.Thread(target=_bucle, name="recoleccion", daemon=True)
    hilo.start()
    ThreadingHTTPServer(("0.0.0.0", PUERTO), Manejador).serve_forever()


def _bucle() -> None:
    while True:
        started = time.monotonic()
        try:
            recolectar()
        except Exception:
            traceback.print_exc()
        time.sleep(max(0, INTERVALO - (time.monotonic() - started)))


def main() -> None:
    if "--una-vez" in sys.argv:
        recolectar()
        sys.stdout.write(TEXTO["cuerpo"])
        return
    servir()


if __name__ == "__main__":
    main()
