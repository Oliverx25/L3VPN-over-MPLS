#!/usr/bin/env python3
"""Pruebas de la clasificación, sin tocar el laboratorio."""

from __future__ import annotations

import json
import unittest

from colector import clasificar_bfd, clasificar_ruta, extraer_json, interpretar_sonda, secciones


class Clasificacion(unittest.TestCase):
    def test_principal_respaldo_y_otro(self) -> None:
        def doc(ip: str, iface: str, metrica: int) -> dict:
            return {
                "10.255.255.3/32": [
                    {
                        "selected": True,
                        "metric": metrica,
                        "nexthops": [{"fib": True, "active": True, "ip": ip, "interfaceName": iface}],
                    }
                ]
            }

        principal = clasificar_ruta(doc("10.0.12.1", "eth2", 30))
        self.assertEqual(principal["clase"], 1)
        self.assertEqual(principal["extremo"], "P1")
        respaldo = clasificar_ruta(doc("10.0.14.1", "eth3", 70))
        self.assertEqual(respaldo["clase"], 2)
        self.assertEqual(respaldo["extremo"], "P2")
        # El respaldo lejano también sale por eth2. No es el camino principal.
        lejos = clasificar_ruta(doc("10.0.12.1", "eth2", 100))
        self.assertEqual(lejos["clase"], 3)
        self.assertEqual(clasificar_ruta({})["clase"], 0)
        self.assertEqual(clasificar_ruta({"10.255.255.3/32": []})["clase"], 0)

    def test_bfd_solo_la_sesion_p1_p2(self) -> None:
        doc = [
            {"peer": "10.0.12.0", "interface": "eth1", "status": "up"},
            {"peer": "10.0.24.1", "interface": "eth3", "status": "up"},
        ]
        self.assertEqual(clasificar_bfd(doc)["estado"], 1)
        doc[1]["status"] = "down"
        self.assertEqual(clasificar_bfd(doc)["estado"], 0)
        self.assertEqual(clasificar_bfd([doc[0]])["estado"], 0)

    def test_sonda(self) -> None:
        ok = "200\n{\"empresa\": \"A\", \"estado\": \"ok\"}\n__ms__12\n__codigo__200\n"
        self.assertEqual(interpretar_sonda(ok, "A"), {"estado": 1, "latencia": 0.012})
        self.assertEqual(interpretar_sonda(ok, "B")["estado"], 2)
        self.assertIsNotNone(interpretar_sonda(ok, "B")["latencia"])
        caída = "sin respuesta: timed out\n__ms__2000\n__codigo__0\n"
        self.assertEqual(interpretar_sonda(caída, "A"), {"estado": 0, "latencia": None})
        self.assertEqual(interpretar_sonda("500\n{}\n__ms__4\n", "A")["estado"], 0)
        rara = "200\n{\"estado\": \"ok\"}\n__ms__4\n"
        self.assertEqual(interpretar_sonda(rara, "A")["estado"], 0)

    def test_aviso_de_vtysh_no_rompe_el_json(self) -> None:
        texto = "\n".join(
            [
                "---RUTA---",
                "% Can't open configuration file /etc/frr/vtysh.conf.",
                json.dumps({"10.255.255.3/32": []}),
                "---OSPF---",
                json.dumps({"neighbors": {}}),
            ]
        )
        partes = secciones(texto)
        self.assertEqual(extraer_json(partes["RUTA"]), {"10.255.255.3/32": []})
        self.assertEqual(extraer_json(partes["OSPF"])["neighbors"], {})


if __name__ == "__main__":
    unittest.main()
