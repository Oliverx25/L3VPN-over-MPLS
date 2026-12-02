#!/usr/bin/env python3
"""Genera el JSON del tablero. Grafana lee el JSON, no este script."""

from __future__ import annotations

import json
from pathlib import Path

FRESCURA = 50
DS = {"type": "prometheus", "uid": "prometheus"}
VERDE_A = "#1b8a5a"
NARANJA_B = "#c45c26"
OK = "#2e7d32"
FALLO = "#c62828"
AVISO = "#f9a825"
PRINCIPAL = "#005aff"
RESPALDO = "#6a1b9a"
NEUTRO = "#546e7a"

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
    return stat(
        ident,
        titulo,
        x,
        2,
        7,
        6,
        (
            f"Sonda independiente desde {quien} hacia 10.20.20.10/salud, por la LAN de la sucursal. "
            f"Disponible solo con HTTP 200 y empresa {empresa}. Las dos empresas usan esa misma IP. "
            "La latencia solo aparece si hubo respuesta: un guion no es «Sin datos». "
            f"Muestra cada 15 s; a los {FRESCURA} s sin muestra nueva, el estado pasa a «Sin datos»."
        ),
        [
            objetivo("A", servicio(empresa), "Estado", True),
            objetivo("B", latencia(empresa), "Latencia", True),
            objetivo("C", edad(f'l3vpn_servicio_muestra_timestamp_seconds{{empresa="{empresa}"}}'), "Muestra", True),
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
            por_ref("C", [propiedad("unit", "s"), propiedad("decimals", 0)]),
        ],
    )


def serie(titulo, y, h, descripcion, objetivos, overrides, unidad, minimo=True) -> dict:
    panel = base(len(objetivos) + y + 20, "timeseries", titulo, 0, y, 24, h, descripcion)
    panel["id"] = {"Latencia de la sonda de salud": 7, "Tráfico del enlace principal y del atajo": 8}[titulo]
    panel["targets"] = objetivos
    panel["options"] = {
        "legend": {"displayMode": "list", "placement": "bottom", "showLegend": True, "calcs": []},
        "tooltip": {"mode": "multi", "sort": "none"},
        "timezone": ["browser"],
    }
    custom = {
        "drawStyle": "line",
        "lineInterpolation": "linear",
        "lineWidth": 2,
        "fillOpacity": 12,
        "gradientMode": "none",
        "spanNulls": False,
        "insertNulls": 20000,
        "showPoints": "auto",
        "pointSize": 5,
        "stacking": {"mode": "none", "group": "A"},
        "axisPlacement": "auto",
        "axisLabel": "",
        "axisColorMode": "text",
        "scaleDistribution": {"type": "linear"},
        "hideFrom": {"tooltip": False, "viz": False, "legend": False},
        "thresholdsStyle": {"mode": "off"},
    }
    defaults = {
        "noValue": "Sin datos",
        "unit": unidad,
        "color": {"mode": "palette-classic"},
        "custom": custom,
        "thresholds": {"mode": "absolute", "steps": [{"color": NEUTRO, "value": None}]},
    }
    if minimo:
        defaults["min"] = 0
    panel["fieldConfig"] = {"defaults": defaults, "overrides": overrides}
    return panel


def tabla(ident, titulo, x, expr, descripcion, renombres, orden) -> dict:
    panel = base(ident, "table", titulo, x, 27, 6, 8, descripcion)
    panel["targets"] = [
        {
            **objetivo("A", expr, "", True),
            "format": "table",
            "instant": True,
        }
    ]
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
        }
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


def tablero() -> dict:
    nota = base(
        1,
        "text",
        "",
        0,
        0,
        24,
        2,
        "",
    )
    nota["transparent"] = True
    nota["options"] = {
        "mode": "markdown",
        "content": (
            "Muestreo cada **15 s**. «Disponible» exige HTTP 200 y la empresa correcta. "
            "«Sin datos» significa que no llegó una muestra nueva: no es una caída del servicio. "
            f"Ese cambio aparece a los {FRESCURA} s, para no confundir un sondeo lento con el colector detenido. "
            "Un cambio no se puede fechar con más precisión que el intervalo."
        ),
    }
    camino = stat(
        4,
        "Camino de PE1 hacia PE2",
        14,
        2,
        6,
        6,
        (
            "Ruta OSPF instalada en PE1 hacia 10.255.255.3/32, la loopback de PE2. "
            "Principal: métrica 30, salto 10.0.12.1, eth2 (PE1 hacia P1). "
            "Respaldo: métrica 70, salto 10.0.14.1, eth3 (PE1 hacia P2). "
            "Cualquier otra ruta instalada es «Otro camino», incluido el respaldo lejano de métrica 100 que también sale por eth2."
        ),
        [
            objetivo(
                "A",
                "l3vpn_camino_estado\n"
                "and ignoring (siguiente_salto, interfaz, extremo)\n"
                f"((time() - l3vpn_camino_muestra_timestamp_seconds) < {FRESCURA})",
                "{{siguiente_salto}} · {{interfaz}}",
                True,
            ),
            objetivo(
                "B",
                "l3vpn_camino_metrica\n"
                "and\n"
                f"((time() - l3vpn_camino_muestra_timestamp_seconds) < {FRESCURA})",
                "Métrica",
                True,
            ),
            objetivo("C", edad("l3vpn_camino_muestra_timestamp_seconds"), "Muestra", True),
        ],
        [
            por_ref("A", [propiedad("mappings", CAMINO), propiedad("decimals", 0)]),
            por_ref(
                "B",
                [
                    propiedad("decimals", 0),
                    propiedad("noValue", "—"),
                    propiedad("color", {"mode": "fixed", "fixedColor": NEUTRO}),
                ],
            ),
            por_ref("C", [propiedad("unit", "s"), propiedad("decimals", 0)]),
        ],
    )
    vista = stat(
        5,
        "Desde la muestra",
        20,
        2,
        4,
        6,
        (
            "Segundos desde la última pasada del colector. Por debajo de 30 s la vista está al día. "
            "Si se pone ámbar, la muestra va atrasada. «Sin datos» quiere decir que Prometheus ya no "
            "tiene una muestra reciente: la recolección está parada o no alcanza a Prometheus."
        ),
        [objetivo("A", "time() - l3vpn_collector_muestra_timestamp_seconds", "Antigüedad", True)],
        [],
        solo_valor=True,
    )
    vista["fieldConfig"]["defaults"].update(
        {
            "unit": "s",
            "decimals": 0,
            "thresholds": {
                "mode": "absolute",
                "steps": [
                    {"color": OK, "value": None},
                    {"color": AVISO, "value": 30},
                    {"color": FALLO, "value": 50},
                ],
            },
        }
    )
    cronologia = base(
        6,
        "state-timeline",
        "Cuándo cambió el servicio, el BFD y el camino",
        0,
        8,
        24,
        6,
        (
            "Las cuatro filas comparten este eje. El texto de la franja es el estado y el color es el mismo "
            "que en las tarjetas. Un hueco es una muestra que no llegó; una caída dice «Sin respuesta», "
            "«Caído» o «Sin ruta». La resolución es de 15 s."
        ),
    )
    cronologia["targets"] = [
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
    cronologia["options"] = {
        "mergeValues": True,
        "showValue": "always",
        "alignValue": "left",
        "rowHeight": 0.85,
        "legend": {"displayMode": "list", "placement": "bottom", "showLegend": True},
        "tooltip": {"mode": "single", "sort": "none"},
    }
    cronologia["fieldConfig"] = {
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
    lat = serie(
        "Latencia de la sonda de salud",
        14,
        6,
        "Milisegundos de la sonda HTTP. El verde es la sucursal A y el naranja la sucursal B. "
        "Si falta el punto, esa sonda no obtuvo respuesta en ese intervalo de 15 s.",
        [
            objetivo("A", latencia("A"), "Sucursal A", False),
            objetivo("B", latencia("B"), "Sucursal B", False),
        ],
        [
            por_nombre("Sucursal A", [propiedad("color", {"mode": "fixed", "fixedColor": VERDE_A})]),
            por_nombre("Sucursal B", [propiedad("color", {"mode": "fixed", "fixedColor": NARANJA_B})]),
        ],
        "ms",
    )
    trafico = serie(
        "Tráfico del enlace principal y del atajo",
        20,
        6,
        "PE1 → P1 (eth2 — eth1) es el enlace del camino principal. "
        "PE1 → P2 (eth3 — eth3) es el atajo hacia P2. "
        "Cada línea suma la entrada y la salida medidas en PE1 y las pasa a bit/s. "
        "Es una media de 1 minuto calculada con muestras de 15 s, no un valor instantáneo. "
        "El azul y el morado son los mismos del camino principal y del respaldo.",
        [
            objetivo(
                "A",
                "(\n"
                "  sum by (enlace) (rate(l3vpn_enlace_bytes_total[1m])) * 8\n"
                ")\n"
                "* on() group_left()\n"
                f"(((time() - l3vpn_collector_muestra_timestamp_seconds) < bool {FRESCURA}) == 1)",
                "{{enlace}}",
                False,
            )
        ],
        [
            por_nombre(
                "PE1 → P1 (eth2 — eth1)",
                [propiedad("color", {"mode": "fixed", "fixedColor": PRINCIPAL})],
            ),
            por_nombre(
                "PE1 → P2 (eth3 — eth3)",
                [propiedad("color", {"mode": "fixed", "fixedColor": RESPALDO})],
            ),
        ],
        "bps",
    )
    detalle = (
        "l3vpn_{nombre}\n"
        "* on() group_left()\n"
        f"(((time() - l3vpn_detalle_muestra_timestamp_seconds) < bool {FRESCURA}) == 1)"
    )
    tablas = [
        tabla(
            10,
            "Vecinos OSPF",
            0,
            detalle.format(nombre="ospf_vecino"),
            "Vecindad OSPF leída con show ip ospf neighbor json. Full es la adyacencia operativa.",
            {"router": "Router", "vecino": "Vecino", "interfaz": "Interfaz", "estado": "Estado"},
            ["Router", "Vecino", "Interfaz", "Estado"],
        ),
        tabla(
            11,
            "Sesiones LDP",
            6,
            detalle.format(nombre="ldp_sesion"),
            "Sesión LDP leída con show mpls ldp neighbor json. OPERATIONAL es la sesión establecida.",
            {"router": "Router", "vecino": "Vecino", "estado": "Estado"},
            ["Router", "Vecino", "Estado"],
        ),
        tabla(
            12,
            "Sesión VPNv4 entre PE",
            12,
            detalle.format(nombre="vpnv4_sesion"),
            "Sesión VPNv4 vista desde PE1 con show bgp ipv4 vpn summary json. El vecino es PE2.",
            {"sesion": "Sesión", "estado": "Estado"},
            ["Sesión", "Estado"],
        ),
        tabla(
            13,
            "Sesiones eBGP de acceso",
            18,
            detalle.format(nombre="ebgp_sesion"),
            "eBGP de cada VRF, leído con show bgp vrf summary json. Established es la sesión de acceso.",
            {"pe": "PE", "vecino": "Vecino", "vrf": "VRF", "estado": "Estado"},
            ["PE", "Vecino", "VRF", "Estado"],
        ),
    ]
    fila = {
        "id": 9,
        "type": "row",
        "title": "Detalle de vecindades y sesiones",
        "collapsed": True,
        "gridPos": {"h": 1, "w": 24, "x": 0, "y": 26},
        "panels": tablas,
    }
    return {
        "uid": "l3vpn-operacion",
        "title": "Operación de la L3VPN empresarial",
        "description": (
            "Tablero de operación del laboratorio. La topología sigue en TopoViewer y las capturas en Wireshark. "
            f"Muestreo cada 15 s. Una muestra con más de {FRESCURA} s deja de mostrarse."
        ),
        "tags": ["l3vpn"],
        "timezone": "browser",
        "editable": False,
        "graphTooltip": 1,
        "liveNow": False,
        "refresh": "15s",
        "schemaVersion": 39,
        "version": 1,
        "fiscalYearStartMonth": 0,
        "time": {"from": "now-15m", "to": "now"},
        "timepicker": {"refresh_intervals": ["15s", "30s", "1m", "5m"], "hidden": False},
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
        "templating": {"list": []},
        "links": [],
        "panels": [
            nota,
            tarjeta_empresa(2, "Sucursal A", "A", VERDE_A, 0),
            tarjeta_empresa(3, "Sucursal B", "B", NARANJA_B, 7),
            camino,
            vista,
            cronologia,
            lat,
            trafico,
            fila,
        ],
    }


def main() -> None:
    DESTINO.parent.mkdir(parents=True, exist_ok=True)
    DESTINO.write_text(json.dumps(tablero(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(DESTINO)


if __name__ == "__main__":
    main()
