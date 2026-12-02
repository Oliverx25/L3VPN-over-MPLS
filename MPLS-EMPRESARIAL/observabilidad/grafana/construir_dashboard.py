#!/usr/bin/env python3
"""Genera el JSON del tablero. Grafana lee el JSON, no este script."""

from __future__ import annotations

import json
from pathlib import Path

FRESCURA = 50
FRESCURA_RECURSOS = 120
DS = {"type": "prometheus", "uid": "prometheus"}
VERDE_A = "#1b8a5a"
NARANJA_B = "#c45c26"
OK = "#2e7d32"
FALLO = "#c62828"
AVISO = "#f9a825"
PRINCIPAL = "#005aff"
RESPALDO = "#6a1b9a"
NEUTRO = "#546e7a"

# Vistas que este laboratorio publica. Una adyacencia OSPF o LDP se cuenta
# en cada extremo, así que cinco enlaces del núcleo son diez vistas.
OSPF_VISTAS = 10
LDP_VISTAS = 10
VPN_SESIONES = 1
EBGP_SESIONES = 4

DESTINO = Path(__file__).resolve().parent / "dashboards" / "operacion-l3vpn.json"


def mapa(pares: list[tuple[int, str, str]]) -> list[dict]:
    opciones = {}
    for indice, (valor, texto, color) in enumerate(pares):
        opciones[str(valor)] = {"text": texto, "color": color, "index": indice}
    return [{"type": "value", "options": opciones}]


SERVICIO = mapa(
    [
        (1, "Disponible", OK),
        (0, "Sin respuesta", FALLO),
        (2, "Empresa incorrecta", AVISO),
    ]
)
CAMINO = mapa(
    [
        (1, "Principal", PRINCIPAL),
        (2, "Respaldo", RESPALDO),
        (3, "Otro camino", AVISO),
        (0, "Sin ruta", FALLO),
    ]
)
BFD = mapa([(1, "Establecido", OK), (0, "Caído", FALLO)])
ESTADO_TEXTO = [
    {
        "type": "regex",
        "options": {
            "pattern": "^(Full|OPERATIONAL|Established)$",
            "result": {"text": "$1", "color": OK, "index": 0},
        },
    },
    {
        "type": "regex",
        "options": {
            "pattern": ".+",
            "result": {"text": "$0", "color": FALLO, "index": 1},
        },
    },
]


def objetivo(ref: str, expr: str, leyenda: str, instantaneo: bool) -> dict:
    return {
        "refId": ref,
        "datasource": DS,
        "editorMode": "code",
        "expr": expr,
        "legendFormat": leyenda,
        "instant": instantaneo,
        "range": not instantaneo,
        "interval": "15s",
        "exemplar": False,
        "format": "time_series",
    }


def propiedad(ident: str, valor) -> dict:
    return {"id": ident, "value": valor}


def por_ref(ref: str, propiedades: list[dict]) -> dict:
    return {"matcher": {"id": "byFrameRefID", "options": ref}, "properties": propiedades}


def por_nombre(nombre: str, propiedades: list[dict]) -> dict:
    return {"matcher": {"id": "byName", "options": nombre}, "properties": propiedades}


def base(ident: int, tipo: str, titulo: str, x: int, y: int, w: int, h: int, descripcion: str) -> dict:
    return {
        "id": ident,
        "type": tipo,
        "title": titulo,
        "description": descripcion,
        "datasource": DS,
        "gridPos": {"h": h, "w": w, "x": x, "y": y},
        "transparent": False,
    }


def stat(ident, titulo, x, y, w, h, descripcion, objetivos, overrides, solo_valor=False) -> dict:
    panel = base(ident, "stat", titulo, x, y, w, h, descripcion)
    panel["targets"] = objetivos
    panel["options"] = {
        "reduceOptions": {"calcs": ["lastNotNull"], "fields": "", "values": False},
        "orientation": "horizontal",
        "textMode": "value" if solo_valor else "value_and_name",
        "colorMode": "background",
        "graphMode": "none",
        "justifyMode": "center",
        "wideLayout": True,
        "showPercentChange": False,
        "text": {"titleSize": 14, "valueSize": 28},
    }
    panel["fieldConfig"] = {
        "defaults": {
            "noValue": "Sin datos",
            "color": {"mode": "thresholds"},
            "thresholds": {"mode": "absolute", "steps": [{"color": NEUTRO, "value": None}]},
            "mappings": [],
        },
        "overrides": overrides,
    }
    return panel


def servicio(empresa: str) -> str:
    return (
        f'l3vpn_servicio_estado{{empresa="{empresa}"}}\n'
        f"and\n"
        f'((time() - l3vpn_servicio_muestra_timestamp_seconds{{empresa="{empresa}"}}) < {FRESCURA})'
    )


def latencia(empresa: str) -> str:
    return (
        f'(l3vpn_servicio_latencia_segundos{{empresa="{empresa}"}} * 1000)\n'
        f"and\n"
        f'((time() - l3vpn_servicio_muestra_timestamp_seconds{{empresa="{empresa}"}}) < {FRESCURA})'
    )


def edad(metrica: str) -> str:
    return f"((time() - {metrica}) < {FRESCURA})"


def tarjeta_empresa(ident, titulo, empresa, color, x) -> dict:
    quien = "pc-a" if empresa == "A" else "pc-b"
    vrf = "CUST" if empresa == "A" else "CUST_B"
    panel = stat(
        ident,
        titulo,
        x,
        0,
        7,
        4,
        (
            f"Sonda de {quien} hacia 10.20.20.10:8080/salud, origen 10.10.10.10, VRF {vrf}. "
            "A y B usan esa misma IP. Disponible exige HTTP 200 y la empresa de esta sonda. "
            "HTTP 200 de la otra empresa es «Empresa incorrecta», no «Disponible». "
            "«Sin respuesta» es una sonda que sí se ejecutó y no obtuvo esa respuesta. "
            "La latencia, en ms, solo existe si hubo respuesta: un guion no es 0 ms ni «Sin datos». "
            f"«Sin datos» es una muestra con más de {FRESCURA} s. "
            "«Al menos» es el tiempo que este colector lleva viendo el estado actual. "
            "Un reinicio del colector vuelve a empezar ese reloj; no es el tiempo real si el estado venía de antes."
        ),
        [
            objetivo("A", servicio(empresa), "Estado", True),
            objetivo("B", latencia(empresa), "Latencia", True),
            objetivo(
                "C",
                (
                    f'(time() - l3vpn_servicio_observado_desde_seconds{{empresa="{empresa}"}})\n'
                    f"and on(empresa)\n"
                    f'((time() - l3vpn_servicio_muestra_timestamp_seconds{{empresa="{empresa}"}}) < {FRESCURA})'
                ),
                "Al menos",
                True,
            ),
        ],
        [
            por_ref("A", [propiedad("mappings", SERVICIO), propiedad("decimals", 0)]),
            por_ref(
                "B",
                [
                    propiedad("unit", "ms"),
                    propiedad("decimals", 0),
                    propiedad("noValue", "—"),
                    propiedad("color", {"mode": "fixed", "fixedColor": color}),
                ],
            ),
            por_ref(
                "C",
                [
                    propiedad("unit", "dtdhms"),
                    propiedad("decimals", 0),
                    propiedad("noValue", "—"),
                    propiedad("color", {"mode": "fixed", "fixedColor": NEUTRO}),
                ],
            ),
        ],
    )
    panel["options"]["text"] = {"titleSize": 12, "valueSize": 18}
    return panel


def camino_activo() -> dict:
    estado = (
        "l3vpn_camino_estado\n"
        "and ignoring (siguiente_salto, interfaz, extremo)\n"
        f"((time() - l3vpn_camino_muestra_timestamp_seconds) < {FRESCURA})"
    )
    # Sumar 0 copia el salto y la interfaz a la métrica sin cambiar el costo.
    costo = (
        "(\n"
        "  l3vpn_camino_metrica\n"
        "  + on() group_left(siguiente_salto, interfaz)\n"
        "  (l3vpn_camino_estado * 0)\n"
        ")\n"
        "and ignoring (siguiente_salto, interfaz)\n"
        f"((time() - l3vpn_camino_muestra_timestamp_seconds) < {FRESCURA})"
    )
    panel = stat(
        4,
        "Camino de PE1 a PE2",
        14,
        0,
        10,
        4,
        (
            "Ruta OSPF instalada en PE1 hacia 10.255.255.3/32. "
            "Principal es PE1 → P1 → P2 → PE2, costo 30, salto 10.0.12.1, eth2. "
            "Respaldo es PE1 → P2 → PE2, costo 70, salto 10.0.14.1, eth3. "
            "Otro camino conserva el salto y la interfaz reales: el costo 100 también sale por eth2 "
            "y en ese caso el recorrido es PE1 → P1 → PE2. La interfaz sola no identifica el camino. "
            "Sin ruta no tiene costo. Sin datos es una muestra ausente, no una ruta retirada."
        ),
        [
            objetivo("A", estado, "{{extremo}} · {{siguiente_salto}} · {{interfaz}}", True),
            objetivo("B", costo, "Costo · {{siguiente_salto}} · {{interfaz}}", True),
            objetivo(
                "C",
                "(time() - l3vpn_camino_observado_desde_seconds)\n"
                "and\n"
                f"((time() - l3vpn_camino_muestra_timestamp_seconds) < {FRESCURA})",
                "Al menos",
                True,
            ),
        ],
        [
            por_ref("A", [propiedad("mappings", CAMINO), propiedad("decimals", 0)]),
            # Grafana 11 ancla un byRegexp que no empieza por «/», así que el
            # nombre visible se compara entero con byName.
            por_nombre("P1 · 10.0.12.1 · eth2", [propiedad("displayName", "PE1 → P1 → P2 → PE2")]),
            por_nombre("P2 · 10.0.14.1 · eth3", [propiedad("displayName", "PE1 → P2 → PE2")]),
            por_nombre("otro · 10.0.12.1 · eth2", [propiedad("displayName", "PE1 → P1 → PE2")]),
            por_nombre("ninguno · — · —", [propiedad("displayName", "sin prefijo")]),
            por_ref(
                "B",
                [
                    propiedad("decimals", 0),
                    propiedad("noValue", "—"),
                    propiedad("color", {"mode": "fixed", "fixedColor": NEUTRO}),
                ],
            ),
            por_ref(
                "C",
                [
                    propiedad("unit", "dtdhms"),
                    propiedad("decimals", 0),
                    propiedad("noValue", "—"),
                    propiedad("color", {"mode": "fixed", "fixedColor": NEUTRO}),
                ],
            ),
        ],
    )
    panel["options"]["text"] = {"titleSize": 12, "valueSize": 18}
    return panel


def marca_detalle() -> str:
    return f"(((time() - l3vpn_detalle_muestra_timestamp_seconds) < bool {FRESCURA}) == 1)"


def cuenta_valor(metrica: str, valor: int) -> str:
    """Cuenta filas del inventario. Si no hay muestra, la consulta queda vacía."""
    marca = marca_detalle()
    serie = f'{metrica}{{inventario="si"}}'
    return (
        f"(count(({serie} == {valor}) * on() group_left() {marca}) or (count({serie} * on() group_left() {marca}) * 0))\n"
        f"and count({serie} * on() group_left() {marca})"
    )


def cuenta_revisar(metrica: str) -> str:
    marca = marca_detalle()
    serie = f'{metrica}{{inventario="si"}}'
    partes = " + ".join(
        f"(count(({serie} == {valor}) * on() group_left() {marca}) or vector(0))" for valor in (0, 2, 3)
    )
    return f"({partes}) and count({serie} * on() group_left() {marca})"


def enlace_detalle(protocolo: str) -> str:
    return (
        f"/d/l3vpn-detalle?orgId=1&var-protocolo={protocolo}&var-router=$__all&var-vrf=$__all"
        "&${__url_time_range}"
    )


def plano(ident, titulo, x, metrica, esperado, protocolo, descripcion) -> dict:
    panel = stat(
        ident,
        titulo,
        x,
        4,
        6,
        3,
        descripcion,
        [
            objetivo("A", cuenta_valor(metrica, 1), f"de {esperado}", True),
            objetivo("B", cuenta_revisar(metrica), "a revisar", True),
        ],
        [
            por_ref(
                "B",
                [
                    propiedad(
                        "thresholds",
                        {
                            "mode": "absolute",
                            "steps": [
                                {"color": NEUTRO, "value": None},
                                {"color": FALLO, "value": 1},
                            ],
                        },
                    ),
                    propiedad("color", {"mode": "thresholds"}),
                ],
            )
        ],
    )
    panel["options"]["text"] = {"titleSize": 13, "valueSize": 22}
    panel["fieldConfig"]["defaults"]["decimals"] = 0
    panel["fieldConfig"]["defaults"]["thresholds"] = {
        "mode": "absolute",
        "steps": [
            {"color": NEUTRO, "value": None},
            {"color": FALLO, "value": 0},
            {"color": OK, "value": esperado},
        ],
    }
    panel["fieldConfig"]["defaults"]["links"] = [
        {"title": f"Detalle de {protocolo}", "url": enlace_detalle(protocolo), "targetBlank": False}
    ]
    return panel


def cronologia() -> dict:
    panel = base(
        6,
        "state-timeline",
        "Servicio, BFD y camino",
        0,
        7,
        24,
        8,
        (
            "Las cuatro filas comparten el eje. El texto y el color son los de las tarjetas: "
            "Disponible, Sin respuesta, Empresa incorrecta, Establecido, Caído, Principal, Respaldo, "
            "Otro camino y Sin ruta. Un cambio a Respaldo con las dos sondas en Disponible es un corte "
            "del enlace en el que el servicio siguió. Si una sonda falla en ese intervalo, su fila dice "
            "Sin respuesta. Un hueco es una muestra que no llegó; no se pinta como caída. La resolución es de 15 s."
        ),
    )
    panel["targets"] = [
        objetivo("A", servicio("A"), "Sucursal A", False),
        objetivo("B", servicio("B"), "Sucursal B", False),
        objetivo(
            "C",
            "max without (enlace, peer, interfaz) (l3vpn_bfd_estado)\n"
            "and\n"
            f"((time() - l3vpn_bfd_muestra_timestamp_seconds) < {FRESCURA})",
            "BFD P1 — P2",
            False,
        ),
        objetivo(
            "D",
            "max without (siguiente_salto, interfaz, extremo) (l3vpn_camino_estado)\n"
            "and\n"
            f"((time() - l3vpn_camino_muestra_timestamp_seconds) < {FRESCURA})",
            "Camino de PE1",
            False,
        ),
    ]
    panel["options"] = {
        "mergeValues": True,
        "showValue": "always",
        "alignValue": "left",
        "rowHeight": 0.85,
        "legend": {"displayMode": "list", "placement": "bottom", "showLegend": True},
        "tooltip": {"mode": "single", "sort": "none"},
    }
    panel["fieldConfig"] = {
        "defaults": {
            "noValue": "Sin datos",
            "decimals": 0,
            "color": {"mode": "palette-classic"},
            "thresholds": {"mode": "absolute", "steps": [{"color": NEUTRO, "value": None}]},
            "custom": {
                "fillOpacity": 80,
                "spanNulls": False,
                "insertNulls": 20000,
                "lineWidth": 0,
                "hideFrom": {"tooltip": False, "viz": False, "legend": False},
            },
        },
        "overrides": [
            por_ref("A", [propiedad("mappings", SERVICIO), propiedad("displayName", "Sucursal A")]),
            por_ref("B", [propiedad("mappings", SERVICIO), propiedad("displayName", "Sucursal B")]),
            por_ref("C", [propiedad("mappings", BFD), propiedad("displayName", "BFD P1 — P2")]),
            por_ref("D", [propiedad("mappings", CAMINO), propiedad("displayName", "Camino de PE1")]),
        ],
    }
    return panel


def serie(ident, titulo, y, h, descripcion, objetivos, overrides, unidad, decimales, insertar=20000) -> dict:
    panel = base(ident, "timeseries", titulo, 0, y, 24, h, descripcion)
    panel["targets"] = objetivos
    panel["options"] = {
        "legend": {"displayMode": "list", "placement": "bottom", "showLegend": True, "calcs": []},
        "tooltip": {"mode": "multi", "sort": "none"},
        "timezone": ["browser"],
    }
    panel["fieldConfig"] = {
        "defaults": {
            "noValue": "Sin datos",
            "unit": unidad,
            "min": 0,
            "color": {"mode": "palette-classic"},
            "custom": {
                "drawStyle": "line",
                "lineInterpolation": "linear",
                "lineWidth": 2,
                "fillOpacity": 15,
                "gradientMode": "none",
                "spanNulls": False,
                "insertNulls": insertar,
                "showPoints": "auto",
                "pointSize": 5,
                "stacking": {"mode": "none", "group": "A"},
                "axisPlacement": "auto",
                "axisLabel": "",
                "axisColorMode": "text",
                "scaleDistribution": {"type": "linear"},
                "hideFrom": {"tooltip": False, "viz": False, "legend": False},
                "thresholdsStyle": {"mode": "off"},
            },
            "thresholds": {"mode": "absolute", "steps": [{"color": NEUTRO, "value": None}]},
        },
        "overrides": overrides,
    }
    if decimales is not None:
        panel["fieldConfig"]["defaults"]["decimals"] = decimales
    return panel


def latencia_panel() -> dict:
    return serie(
        7,
        "Latencia HTTP",
        34,
        6,
        "Milisegundos de cada sonda, con la resolución de 15 s. "
        "Verde, sucursal A. Naranja, sucursal B. "
        "Un hueco es una sonda sin latencia: no se dibuja como 0 ms.",
        [
            objetivo("A", latencia("A"), "Sucursal A", False),
            objetivo("B", latencia("B"), "Sucursal B", False),
        ],
        [
            por_nombre("Sucursal A", [propiedad("color", {"mode": "fixed", "fixedColor": VERDE_A})]),
            por_nombre("Sucursal B", [propiedad("color", {"mode": "fixed", "fixedColor": NARANJA_B})]),
        ],
        "ms",
        0,
    )


def trafico_panel() -> dict:
    return serie(
        8,
        "Tráfico en PE1, RX y TX",
        40,
        6,
        "Media de un minuto, en bit/s, con muestras de 15 s. "
        "RX es lo que entra a PE1 por esa interfaz. TX es lo que sale. No están sumados. "
        "PE1→P1 es eth2–eth1. PE1→P2 es eth3–eth3. El otro extremo del enlace no se cuenta.",
        [
            objetivo(
                "A",
                "(\n"
                "  sum by (enlace, sentido) (rate(l3vpn_enlace_bytes_total[1m])) * 8\n"
                ")\n"
                "* on() group_left()\n"
                f"(((time() - l3vpn_collector_muestra_timestamp_seconds) < bool {FRESCURA}) == 1)",
                "{{enlace}} {{sentido}}",
                False,
            )
        ],
        [
            por_nombre(
                "PE1 → P1 (eth2 — eth1) rx",
                [propiedad("displayName", "PE1→P1 RX"), propiedad("color", {"mode": "fixed", "fixedColor": PRINCIPAL})],
            ),
            por_nombre(
                "PE1 → P1 (eth2 — eth1) tx",
                [propiedad("displayName", "PE1→P1 TX"), propiedad("color", {"mode": "fixed", "fixedColor": "#4fc3f7"})],
            ),
            por_nombre(
                "PE1 → P2 (eth3 — eth3) rx",
                [propiedad("displayName", "PE1→P2 RX"), propiedad("color", {"mode": "fixed", "fixedColor": RESPALDO})],
            ),
            por_nombre(
                "PE1 → P2 (eth3 — eth3) tx",
                [propiedad("displayName", "PE1→P2 TX"), propiedad("color", {"mode": "fixed", "fixedColor": "#ce93d8"})],
            ),
        ],
        "bps",
        None,
    )


def tabla(ident, titulo, x, expr, descripcion, renombres, orden) -> dict:
    panel = base(ident, "table", titulo, x, 31, 6, 8, descripcion)
    panel["targets"] = [{**objetivo("A", expr, "", True), "format": "table", "instant": True}]
    panel["options"] = {
        "showHeader": True,
        "sortBy": [{"displayName": orden[0], "desc": False}],
        "footer": {"show": False},
        "cellHeight": "sm",
    }
    panel["transformations"] = [
        {"id": "labelsToFields", "options": {"mode": "columns"}},
        {
            "id": "organize",
            "options": {
                "excludeByName": {
                    "Time": True,
                    "Value": True,
                    "__name__": True,
                    "job": True,
                    "instance": True,
                },
                "renameByName": renombres,
                "indexByName": {nombre: indice for indice, nombre in enumerate(orden)},
            },
        },
    ]
    panel["fieldConfig"] = {
        "defaults": {
            "noValue": "Sin datos",
            "custom": {"align": "auto", "filterable": False, "inspect": False},
        },
        "overrides": [
            por_nombre(
                "Estado",
                [
                    propiedad("mappings", ESTADO_TEXTO),
                    propiedad("custom.cellOptions", {"type": "color-text"}),
                    propiedad("color", {"mode": "thresholds"}),
                ],
            )
        ],
    }
    return panel


def detalle_expr(nombre: str) -> str:
    return (
        f"l3vpn_{nombre}\n"
        "* on() group_left()\n"
        f"(((time() - l3vpn_detalle_muestra_timestamp_seconds) < bool {FRESCURA}) == 1)"
    )


def envoltura(uid: str, titulo: str, descripcion: str, paneles: list, enlaces: list, variables: list | None = None, refresco: str = "15s") -> dict:
    return {
        "uid": uid,
        "title": titulo,
        "description": descripcion,
        "tags": ["l3vpn"],
        "timezone": "browser",
        "editable": False,
        "graphTooltip": 1,
        "liveNow": False,
        "refresh": refresco,
        "schemaVersion": 39,
        "version": 1,
        "fiscalYearStartMonth": 0,
        "time": {"from": "now-15m", "to": "now"},
        "timepicker": {"refresh_intervals": ["15s", "30s", "1m", "5m", "15m", "1h"], "hidden": False},
        "annotations": {
            "list": [
                {
                    "builtIn": 1,
                    "datasource": {"type": "grafana", "uid": "-- Grafana --"},
                    "enable": True,
                    "hide": True,
                    "iconColor": "rgba(0, 211, 255, 1)",
                    "name": "Annotations & Alerts",
                    "type": "dashboard",
                }
            ]
        },
        "templating": {"list": variables or []},
        "links": enlaces,
        "panels": paneles,
    }


def enlace_dashboard(titulo: str, url: str) -> dict:
    return {
        "title": titulo,
        "type": "link",
        "icon": "apps",
        "tooltip": titulo,
        "url": url,
        "targetBlank": False,
        "keepTime": True,
        "includeVars": False,
        "asDropdown": False,
    }


def segundos_de(selector: str) -> str:
    return f"(sum(count_over_time(({selector})[$__range:15s])) or vector(0)) * 15"


def hueco_de(selector: str, series: int) -> str:
    return (
        f"clamp_min(({series} * $__range_s / 15) - (sum(count_over_time(({selector})[$__range:15s])) or vector(0)), 0) * 15"
    )


def duracion(ident, titulo, x, w, descripcion, objetivos) -> dict:
    panel = stat(ident, titulo, x, 15, w, 5, descripcion, objetivos, [])
    panel["fieldConfig"]["defaults"]["unit"] = "dtdhms"
    panel["fieldConfig"]["defaults"]["decimals"] = 0
    panel["fieldConfig"]["defaults"]["noValue"] = "0"
    panel["options"]["text"] = {"titleSize": 12, "valueSize": 16}
    panel["options"]["colorMode"] = "none"
    return panel


def tiempos() -> list:
    nota = (
        "Cada muestra de 15 s suma 15 s al estado que tenía. "
        "«Sin datos» son los huecos de 15 s en los que no llegó esa serie. "
        "Prometheus puede rellenar un hueco menor de 60 s con la muestra anterior; ese tramo no se ve como hueco. "
        "La retención es de 6 h: una ventana más larga se queda sin historia."
    )
    sonda = 'l3vpn_servicio_estado{{empresa="{empresa}"}}'
    return [
        duracion(
            20,
            "Sucursal A en el intervalo",
            0,
            6,
            nota,
            [
                objetivo("A", segundos_de(sonda.format(empresa="A") + " == 1"), "Disponible", True),
                objetivo("B", segundos_de(sonda.format(empresa="A") + " == 0"), "Sin respuesta", True),
                objetivo("C", segundos_de(sonda.format(empresa="A") + " == 2"), "Empresa incorrecta", True),
                objetivo("D", hueco_de(sonda.format(empresa="A"), 1), "Sin datos", True),
            ],
        ),
        duracion(
            21,
            "Sucursal B en el intervalo",
            6,
            6,
            nota,
            [
                objetivo("A", segundos_de(sonda.format(empresa="B") + " == 1"), "Disponible", True),
                objetivo("B", segundos_de(sonda.format(empresa="B") + " == 0"), "Sin respuesta", True),
                objetivo("C", segundos_de(sonda.format(empresa="B") + " == 2"), "Empresa incorrecta", True),
                objetivo("D", hueco_de(sonda.format(empresa="B"), 1), "Sin datos", True),
            ],
        ),
        duracion(
            22,
            "BFD P1–P2 en el intervalo",
            12,
            6,
            "Solo la sesión 10.0.24.1 de P, interfaz eth3. "
            "El tiempo en estado de cada vecino BFD está en el detalle, con el uptime nativo de FRR. " + nota,
            [
                objetivo("A", segundos_de("l3vpn_bfd_estado == 1"), "Establecido", True),
                objetivo("B", segundos_de("l3vpn_bfd_estado == 0"), "Caído", True),
                objetivo("C", hueco_de("l3vpn_bfd_estado", 1), "Sin datos", True),
            ],
        ),
        duracion(
            23,
            "Camino de PE1 en el intervalo",
            18,
            6,
            "Principal, respaldo, otro camino y sin ruta, más los huecos. " + nota,
            [
                objetivo("A", segundos_de("l3vpn_camino_estado == 1"), "Principal", True),
                objetivo("B", segundos_de("l3vpn_camino_estado == 2"), "Respaldo", True),
                objetivo("C", segundos_de("l3vpn_camino_estado == 3"), "Otro camino", True),
                objetivo("D", segundos_de("l3vpn_camino_estado == 0"), "Sin ruta", True),
                objetivo("E", hueco_de("l3vpn_camino_estado", 1), "Sin datos", True),
            ],
        ),
    ]


ESTADO_ENLACE = mapa(
    [
        (1, "disponible", OK),
        (0, "caído", FALLO),
        (3, "Sin datos", NEUTRO),
    ]
)
EN_CAMINO = mapa(
    [
        (1, "en el camino", PRINCIPAL),
        (0, "fuera del camino", NEUTRO),
    ]
)


def enlace_nucleo(ident, titulo, x, w, nombre, contador) -> dict:
    estado = (
        f'l3vpn_enlace_estado{{enlace="{nombre}"}}\n'
        "and ignoring (enlace, papel, trafico)\n"
        f"((time() - l3vpn_detalle_muestra_timestamp_seconds) < {FRESCURA})"
    )
    activo = (
        f'l3vpn_enlace_en_camino{{enlace="{nombre}"}}\n'
        "and ignoring (enlace)\n"
        f"((time() - l3vpn_camino_muestra_timestamp_seconds) < {FRESCURA})"
    )
    objetivos = [
        objetivo("A", estado, "Enlace", True),
        objetivo("B", activo, "Ruta de PE1", True),
    ]
    cambios = [
        por_ref("A", [propiedad("mappings", ESTADO_ENLACE), propiedad("decimals", 0)]),
        por_ref("B", [propiedad("mappings", EN_CAMINO), propiedad("decimals", 0)]),
    ]
    nota = (
        "«disponible» exige Full en los dos extremos OSPF. "
        "«en el camino» sale de la ruta instalada en PE1: principal usa PE1—P1, P1—P2 y P2—PE2; "
        "respaldo usa PE1—P2 y P2—PE2; el costo 100 por eth2 usa PE1—P1 y P1—PE2. "
        "Un enlace de respaldo disponible se queda en verde y «fuera del camino». Caído es rojo."
    )
    if contador:
        consulta = (
            f'(sum(rate(l3vpn_enlace_bytes_total{{enlace="{contador}"}}[1m])) * 8)\n'
            "* on() group_left()\n"
            f"(((time() - l3vpn_collector_muestra_timestamp_seconds) < bool {FRESCURA}) == 1)"
        )
        objetivos.append(objetivo("C", consulta, "RX+TX", True))
        cambios.append(
            por_ref("C", [propiedad("unit", "bps"), propiedad("decimals", 1), propiedad("noValue", "—")])
        )
        nota += " RX+TX suma las dos direcciones medidas solo en PE1."
    else:
        nota += " Este enlace no tiene contador de tráfico en el colector."
    panel = stat(ident, titulo, x, 20, w, 4, nota, objetivos, cambios)
    panel["options"]["text"] = {"titleSize": 12, "valueSize": 16}
    return panel


def mapa_nucleo() -> list:
    return [
        enlace_nucleo(30, "PE1 — P1", 0, 5, "PE1 — P1", "PE1 → P1 (eth2 — eth1)"),
        enlace_nucleo(31, "P1 — P2", 5, 5, "P1 — P2", None),
        enlace_nucleo(32, "P2 — PE2", 10, 5, "P2 — PE2", None),
        enlace_nucleo(33, "PE1 — P2", 15, 5, "PE1 — P2", "PE1 → P2 (eth3 — eth3)"),
        enlace_nucleo(34, "P1 — PE2", 20, 4, "P1 — PE2", None),
    ]


def rutas_vrf() -> dict:
    consulta = (
        "l3vpn_vrf_ruta\n"
        "and ignoring (vrf, prefijo, siguiente_salto, interfaz, etiqueta_transporte, etiqueta_vpn, salto_bgp, estado)\n"
        f"((time() - l3vpn_detalle_muestra_timestamp_seconds) < {FRESCURA})"
    )
    panel = base(
        40,
        "table",
        "Ruta 10.20.20.0/24 en PE1",
        0,
        24,
        24,
        6,
        "Comparación de la misma red en CUST y CUST_B. "
        "El salto y las etiquetas salen del JSON de FRR en cada muestra. "
        "Si hay dos etiquetas, la primera es de transporte y la última de VPN. "
        "Un valor de un ensayo anterior no se reutiliza cuando FRR no lo trae.",
    )
    panel["targets"] = [{**objetivo("A", consulta, "", True), "format": "table", "instant": True}]
    panel["options"] = {
        "showHeader": True,
        "sortBy": [{"displayName": "VRF", "desc": False}],
        "footer": {"show": False},
        "cellHeight": "sm",
    }
    panel["transformations"] = [
        {"id": "labelsToFields", "options": {"mode": "columns"}},
        {
            "id": "organize",
            "options": {
                "excludeByName": {
                    "Time": True,
                    "Value": True,
                    "__name__": True,
                    "job": True,
                    "instance": True,
                    "prefijo": True,
                },
                "renameByName": {
                    "vrf": "VRF",
                    "siguiente_salto": "Siguiente salto",
                    "interfaz": "Interfaz",
                    "etiqueta_transporte": "Etiqueta de transporte",
                    "etiqueta_vpn": "Etiqueta VPN",
                    "salto_bgp": "Salto BGP",
                    "estado": "Estado",
                },
                "indexByName": {
                    "VRF": 0,
                    "Estado": 1,
                    "Siguiente salto": 2,
                    "Interfaz": 3,
                    "Etiqueta de transporte": 4,
                    "Etiqueta VPN": 5,
                    "Salto BGP": 6,
                },
            },
        },
    ]
    panel["fieldConfig"] = {
        "defaults": {"noValue": "Sin datos", "custom": {"align": "auto", "filterable": False, "inspect": False}},
        "overrides": [
            por_nombre(
                "Estado",
                [
                    propiedad(
                        "mappings",
                        [
                            {"type": "value", "options": {"instalada": {"text": "instalada", "color": OK}}},
                            {"type": "value", "options": {"ausente": {"text": "ausente", "color": FALLO}}},
                            {"type": "value", "options": {"sin datos": {"text": "Sin datos", "color": NEUTRO}}},
                        ],
                    ),
                    propiedad("custom.cellOptions", {"type": "color-text"}),
                    propiedad("color", {"mode": "thresholds"}),
                ],
            )
        ],
    }
    return panel


def tablero() -> dict:
    nota_ospf = (
        f"Operativas sobre {OSPF_VISTAS}. Cada adyacencia se cuenta una vez por extremo: "
        "PE1 ve a P1 y P2, PE2 ve a P1 y P2, P1 ve a PE1, PE2 y P2, P2 ve a PE1, PE2 y P1. "
        "«a revisar» suma las que no están en Full, las ausentes y las sin datos. "
        "Un vecino que deja de aparecer no reduce el denominador. Un clic abre el detalle de OSPF."
    )
    nota_ldp = (
        f"Operativas sobre {LDP_VISTAS}, una sesión LDP por extremo. "
        "No es el estado del cable: eso está en el mapa, con el OSPF de los dos extremos. "
        "Un clic abre el detalle de LDP."
    )
    nota_vpn = (
        "Operativa sobre 1. La sesión MP-BGP VPNv4 se lee solo en PE1, hacia PE2. "
        "No se duplica en PE2. Un clic abre esa fila."
    )
    nota_ebgp = (
        "Operativas sobre 4, leídas en el PE y no en el CE: "
        "sucursal y centro de A (CUST) y de B (CUST_B). Un clic abre el detalle de eBGP."
    )
    return envoltura(
        "l3vpn-operacion",
        "Operación de la L3VPN empresarial",
        (
            "Primera pantalla: servicio de las dos empresas, camino de PE1 a PE2 y cronología. "
            "Un clic en un protocolo abre el vecino, la interfaz y el estado nativo. "
            f"Muestreo del servicio cada 15 s. Una muestra con más de {FRESCURA} s deja de mostrarse. "
            "La topología completa sigue en TopoViewer y los paquetes en Wireshark."
        ),
        [
            tarjeta_empresa(2, "Sucursal A", "A", VERDE_A, 0),
            tarjeta_empresa(3, "Sucursal B", "B", NARANJA_B, 7),
            camino_activo(),
            plano(5, "OSPF", 0, "l3vpn_ospf_vecino", OSPF_VISTAS, "OSPF", nota_ospf),
            plano(14, "LDP", 6, "l3vpn_ldp_sesion", LDP_VISTAS, "LDP", nota_ldp),
            plano(15, "MP-BGP VPNv4", 12, "l3vpn_vpnv4_sesion", VPN_SESIONES, "VPNv4", nota_vpn),
            plano(16, "eBGP de acceso", 18, "l3vpn_ebgp_sesion", EBGP_SESIONES, "eBGP", nota_ebgp),
            cronologia(),
            *tiempos(),
            *mapa_nucleo(),
            rutas_vrf(),
            latencia_panel(),
            trafico_panel(),
        ],
        [
            enlace_dashboard("Detalle de protocolos", "/d/l3vpn-detalle?${__url_time_range}"),
            enlace_dashboard("Recursos de la VM", "/d/l3vpn-recursos"),
        ],
    )


def variable(nombre: str, etiqueta: str, consulta: str) -> dict:
    opciones = [{"selected": True, "text": "Todos", "value": "$__all"}]
    opciones.extend({"selected": False, "text": item, "value": item} for item in consulta.split(","))
    return {
        "name": nombre,
        "label": etiqueta,
        "type": "custom",
        "query": consulta,
        "options": opciones,
        "current": {"selected": True, "text": "Todos", "value": "$__all"},
        "includeAll": True,
        "allValue": ".*",
        "multi": False,
        "hide": 0,
        "skipUrlSync": False,
    }


def filtro_sesion(metrica: str) -> str:
    return (
        f'{metrica}{{protocolo=~"$protocolo",router=~"$router",vrf=~"$vrf"}}\n'
        "and ignoring (protocolo, router, vecino, interfaz, vrf, estado, as_remoto, atencion, inventario, clave)\n"
        f"((time() - l3vpn_detalle_muestra_timestamp_seconds) < {FRESCURA})"
    )


def tablero_detalle() -> dict:
    tabla_panel = base(
        2,
        "table",
        "Vecinos y sesiones",
        0,
        4,
        24,
        14,
        "Una fila por observación. OSPF, LDP y BFD se listan desde los dos extremos. "
        "VPNv4 solo desde PE1. eBGP desde el PE, con el AS remoto y los prefijos recibidos. "
        "«Vecino ausente» es una consulta completa que ya no lista ese vecino. "
        "«Sin datos» es una consulta fallida o una muestra vencida. "
        "«En estado» es el temporizador nativo de FRR. «Observado desde» es el reloj de este proceso "
        "y vuelve a empezar si el colector se reinicia.",
    )
    tabla_panel["targets"] = [
        {**objetivo("A", filtro_sesion("l3vpn_sesion_estado"), "", True), "format": "table", "instant": True},
        {
            **objetivo(
                "B",
                'l3vpn_sesion_segundos{protocolo=~"$protocolo",router=~"$router",vrf=~"$vrf"}\n'
                "and ignoring (protocolo, router, vrf, clave)\n"
                f"((time() - l3vpn_detalle_muestra_timestamp_seconds) < {FRESCURA})",
                "",
                True,
            ),
            "format": "table",
            "instant": True,
        },
        {
            **objetivo(
                "C",
                '(l3vpn_sesion_observado_desde_seconds{protocolo=~"$protocolo",router=~"$router",vrf=~"$vrf"} * 1000)\n'
                "and ignoring (protocolo, router, vrf, clave)\n"
                f"((time() - l3vpn_detalle_muestra_timestamp_seconds) < {FRESCURA})",
                "",
                True,
            ),
            "format": "table",
            "instant": True,
        },
        {
            **objetivo(
                "D",
                'l3vpn_sesion_prefijos{protocolo=~"$protocolo",router=~"$router",vrf=~"$vrf"}\n'
                "and ignoring (protocolo, router, vrf, clave)\n"
                f"((time() - l3vpn_detalle_muestra_timestamp_seconds) < {FRESCURA})",
                "",
                True,
            ),
            "format": "table",
            "instant": True,
        },
    ]
    tabla_panel["options"] = {
        "showHeader": True,
        "sortBy": [{"displayName": "Atención", "desc": True}],
        "footer": {"show": False, "reducer": ["count"], "countRows": True},
        "cellHeight": "sm",
    }
    tabla_panel["transformations"] = [
        {"id": "labelsToFields", "options": {"mode": "columns"}},
        {"id": "joinByField", "options": {"byField": "clave", "mode": "outer"}},
        {
            "id": "organize",
            "options": {
                "excludeByName": {
                    "Time": True,
                    "Time 1": True,
                    "Time 2": True,
                    "Time 3": True,
                    "__name__": True,
                    "job": True,
                    "instance": True,
                    "clave": True,
                    "inventario": True,
                    "protocolo 2": True,
                    "protocolo 3": True,
                    "router 2": True,
                    "router 3": True,
                    "vrf 2": True,
                    "vrf 3": True,
                    "Value": True,
                    "Value #A": True,
                },
                "renameByName": {
                    "protocolo": "Protocolo",
                    "protocolo 1": "Protocolo",
                    "router": "Router",
                    "router 1": "Router",
                    "vecino": "Vecino",
                    "interfaz": "Interfaz o VRF",
                    "vrf": "VRF",
                    "vrf 1": "VRF",
                    "estado": "Estado nativo",
                    "as_remoto": "AS remoto",
                    "atencion": "Atención",
                    "Value #B": "En estado",
                    "Value #C": "Observado desde",
                    "Value #D": "Prefijos",
                    "Value 1": "En estado",
                    "Value 2": "Observado desde",
                    "Value 3": "Prefijos",
                },
                "indexByName": {
                    "Atención": 0,
                    "Protocolo": 1,
                    "Router": 2,
                    "Vecino": 3,
                    "Interfaz o VRF": 4,
                    "VRF": 5,
                    "Estado nativo": 6,
                    "En estado": 7,
                    "Observado desde": 8,
                    "AS remoto": 9,
                    "Prefijos": 10,
                },
            },
        },
        {
            "id": "filterFieldsByName",
            "options": {
                "include": {
                    "names": [
                        "Atención",
                        "Protocolo",
                        "Router",
                        "Vecino",
                        "Interfaz o VRF",
                        "VRF",
                        "Estado nativo",
                        "En estado",
                        "Observado desde",
                        "AS remoto",
                        "Prefijos",
                    ]
                }
            },
        },
    ]
    tabla_panel["fieldConfig"] = {
        "defaults": {"noValue": "—", "custom": {"align": "auto", "filterable": True, "inspect": False}},
        "overrides": [
            por_nombre(
                "Estado nativo",
                [
                    propiedad(
                        "mappings",
                        [
                            {"type": "value", "options": {"ausente": {"text": "Vecino ausente", "color": FALLO}}},
                            {"type": "value", "options": {"sin datos": {"text": "Sin datos", "color": NEUTRO}}},
                            {"type": "value", "options": {"Full": {"text": "Full", "color": OK}}},
                            {"type": "value", "options": {"OPERATIONAL": {"text": "OPERATIONAL", "color": OK}}},
                            {"type": "value", "options": {"Established": {"text": "Established", "color": OK}}},
                            {"type": "value", "options": {"up": {"text": "up", "color": OK}}},
                        ],
                    ),
                    propiedad("custom.cellOptions", {"type": "color-text"}),
                ],
            ),
            por_nombre(
                "Atención",
                [
                    propiedad(
                        "mappings",
                        [
                            {"type": "value", "options": {"si": {"text": "revisar", "color": FALLO}}},
                            {"type": "value", "options": {"no": {"text": "en orden", "color": OK}}},
                        ],
                    ),
                    propiedad("custom.cellOptions", {"type": "color-text"}),
                ],
            ),
            por_nombre("En estado", [propiedad("unit", "s"), propiedad("decimals", 0)]),
            por_nombre("Observado desde", [propiedad("unit", "dateTimeFromNow")]),
            por_nombre("Prefijos", [propiedad("decimals", 0)]),
        ],
    }
    cobertura = duracion(
        3,
        "Tiempo del filtro en el intervalo",
        0,
        24,
        "Suma el tiempo de las filas, no es el reloj de pared. "
        "Diez filas durante quince minutos son dos horas y media. "
        "Operativo es el valor 1. A revisar suma el valor 0 y el vecino ausente. "
        "Sin datos son los huecos de 15 s de esas filas. "
        "La cobertura es (operativo + a revisar) dividido por filas que aparecieron en el intervalo, por la duración del intervalo.",
        [
            objetivo(
                "A",
                segundos_de('l3vpn_sesion_estado{protocolo=~"$protocolo",router=~"$router",vrf=~"$vrf",inventario="si"} == 1'),
                "Operativo",
                True,
            ),
            objetivo(
                "B",
                "("
                + segundos_de(
                    'l3vpn_sesion_estado{protocolo=~"$protocolo",router=~"$router",vrf=~"$vrf",inventario="si"} == 0'
                )
                + ") + ("
                + segundos_de(
                    'l3vpn_sesion_estado{protocolo=~"$protocolo",router=~"$router",vrf=~"$vrf",inventario="si"} == 2'
                )
                + ")",
                "A revisar",
                True,
            ),
            objetivo(
                "C",
                "clamp_min("
                "(count(count_over_time((l3vpn_sesion_estado{protocolo=~\"$protocolo\",router=~\"$router\",vrf=~\"$vrf\",inventario=\"si\"})[$__range:15s])) * $__range_s / 15)"
                " - (sum(count_over_time((l3vpn_sesion_estado{protocolo=~\"$protocolo\",router=~\"$router\",vrf=~\"$vrf\",inventario=\"si\"})[$__range:15s])) or vector(0))"
                ", 0) * 15",
                "Sin datos",
                True,
            ),
        ],
    )
    cobertura["gridPos"] = {"h": 4, "w": 24, "x": 0, "y": 0}
    return envoltura(
        "l3vpn-detalle",
        "Detalle de protocolos",
        "Filtro por protocolo, router y VRF. Las anomalías quedan arriba. "
        "OSPF y LDP se cuentan por extremo. BFD lista los vecinos configurados, también por extremo. "
        "La sesión LDP no es el estado físico del enlace.",
        [cobertura, tabla_panel],
        [enlace_dashboard("Volver a Operación", "/d/l3vpn-operacion?${__url_time_range}")],
        [
            variable("protocolo", "Protocolo", "OSPF,LDP,VPNv4,eBGP,BFD"),
            variable("router", "Router", "PE1,PE2,P1,P2"),
            variable("vrf", "VRF", "núcleo,vpn,CUST · empresa A,CUST_B · empresa B"),
        ],
    )


def serie_recurso(ident, titulo, y, consulta, unidad, nota) -> dict:
    panel = serie(
        ident,
        titulo,
        y,
        8,
        nota,
        [objetivo("A", consulta, "{{grupo}} · {{papel}}", False)],
        [],
        unidad,
        1,
        120000,
    )
    panel["gridPos"]["w"] = 24
    return panel


def tablero_recursos() -> dict:
    fresco = f"((time() - l3vpn_recursos_muestra_timestamp_seconds) < {FRESCURA_RECURSOS})"
    cpu = stat(
        1,
        "CPU de la VM",
        0,
        0,
        8,
        4,
        "Porcentaje de todos los núcleos de la máquina virtual. "
        "100 % significa que los cuatro núcleos están ocupados, no un solo núcleo. "
        "Sale de /proc/stat del invitado. El tiempo de espera de disco cuenta como ocupado. "
        f"La pasada es de 45 s y una muestra con más de {FRESCURA_RECURSOS} s se muestra como Sin datos.",
        [objetivo("A", f"l3vpn_vm_cpu_porcentaje and {fresco}", "todos los núcleos", True)],
        [],
    )
    cpu["fieldConfig"]["defaults"]["unit"] = "percent"
    cpu["fieldConfig"]["defaults"]["decimals"] = 1
    cpu["fieldConfig"]["defaults"]["max"] = 100
    memoria = stat(
        2,
        "Memoria de la VM",
        8,
        0,
        8,
        4,
        "MemTotal menos MemAvailable, en MiB. El segundo valor es el total de la VM. "
        "No se reescala a GiB.",
        [
            objetivo("A", f"l3vpn_vm_memoria_mib and {fresco}", "MiB en uso", True),
            objetivo("B", f"l3vpn_vm_memoria_total_mib and {fresco}", "MiB total", True),
        ],
        [],
    )
    memoria["fieldConfig"]["defaults"]["unit"] = "none"
    memoria["fieldConfig"]["defaults"]["decimals"] = 0
    nota = base(
        3,
        "text",
        "Cómo se lee",
        16,
        0,
        8,
        4,
        "",
    )
    nota["options"] = {
        "mode": "markdown",
        "content": (
            "La CPU de un contenedor usa la misma cuenta que `docker stats`: **100 % es un núcleo**. "
            "Por eso un router puede pasar de 100 % sin que la VM esté al límite.\n\n"
            "La memoria del contenedor está en MiB y resta la caché inactiva cuando Docker la informa. "
            "Routers, aplicaciones y monitoreo van en el nombre de la serie. "
            "Esta pasada es de 45 s y no espera a las sondas de 15 s."
        ),
    }
    return envoltura(
        "l3vpn-recursos",
        "Recursos de la VM",
        "CPU y memoria del invitado y de los contenedores del laboratorio. No incluye temperaturas.",
        [
            cpu,
            memoria,
            nota,
            serie_recurso(
                4,
                "CPU por contenedor",
                4,
                f"l3vpn_contenedor_cpu_porcentaje and ignoring (contenedor, grupo, papel) {fresco}",
                "percent",
                "100 % es un núcleo, como docker stats. routers, aplicacion y monitoreo identifican el papel.",
            ),
            serie_recurso(
                5,
                "Memoria por contenedor, MiB",
                12,
                f"l3vpn_contenedor_memoria_mib and ignoring (contenedor, grupo, papel) {fresco}",
                "none",
                "MiB por contenedor, sin reescalar. No es la memoria de la VM.",
            ),
        ],
        [
            enlace_dashboard("Volver a Operación", "/d/l3vpn-operacion?${__url_time_range}"),
            enlace_dashboard("Detalle de protocolos", "/d/l3vpn-detalle?${__url_time_range}"),
        ],
        refresco="30s",
    )


def main() -> None:
    DESTINO.parent.mkdir(parents=True, exist_ok=True)
    salidas = {
        DESTINO: tablero(),
        DESTINO.with_name("detalle-l3vpn.json"): tablero_detalle(),
        DESTINO.with_name("recursos-l3vpn.json"): tablero_recursos(),
    }
    for ruta, documento in salidas.items():
        if documento["uid"] not in {"l3vpn-operacion", "l3vpn-detalle", "l3vpn-recursos"}:
            raise SystemExit(ruta.name)
        texto = json.dumps(documento, ensure_ascii=False, indent=2) + "\n"
        ruta.write_text(texto, encoding="utf-8")
        if json.loads(texto) != documento:
            raise SystemExit(ruta.name)
        print(ruta)


if __name__ == "__main__":
    main()
