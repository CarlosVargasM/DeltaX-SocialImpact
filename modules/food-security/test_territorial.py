import json
import unittest
from pathlib import Path
from territorial import acceso, load_master, publicacion
ROOT = Path(__file__).resolve().parent

class TestTerritorial(unittest.TestCase):
    def test_umbral_y_presupuesto_igual_a_cesta(self):
        self.assertEqual(acceso([49]*9,50),{"hogares":None,"acceso_pct":None})
        self.assertEqual(acceso([49]*9+[50],50),{"hogares":10,"acceso_pct":10.0})
    def test_internal_small_cohort(self):
        self.assertEqual(acceso([49,50],50,public=False),{"hogares":2,"acceso_pct":50.0})
        self.assertEqual(acceso([],50,public=False),{"hogares":None,"acceso_pct":None})
        self.assertEqual(acceso([49,50],50),{"hogares":None,"acceso_pct":None})
    def test_costos_invalidos(self):
        for presupuestos,costo in (([10],0),([-1],50)):
            with self.subTest(costo=costo),self.assertRaises(ValueError):
                acceso(presupuestos,costo)
    def test_operational_registry(self):
        master=load_master()
        self.assertTrue(master)
        self.assertEqual(len(master),len({x["id"] for x in master}))
        self.assertTrue(all(x.get("entity_type")!="monitoring_site" for x in master))
        data=json.loads((ROOT/"site/data.json").read_text())
        self.assertEqual(publicacion(master,data),data)
        self.assertNotEqual(data["source"],"demo")
        self.assertNotIn("territories",json.loads((ROOT/"site/registry.json").read_text()))
    def test_reject_demo_and_unknown_id(self):
        master=[{"id":"SV-05"}]
        with self.assertRaises(ValueError):
            publicacion(master,{"source":"demo","rows":[]})
        with self.assertRaises(ValueError):
            publicacion(master,{"source":"test fixture","rows":[{"territory_id":"demo:territory-a","territory_version":1,"mes":"2026-01"}]})
    def test_preserve_observation_structure(self):
        master=[{"id":"SV-05"}]
        data={"source":"test fixture","rows":[{"territory_id":"SV-05","territory_version":1,"mes":"2026-01","acceso_pct":None}]}
        self.assertEqual(publicacion(master,data),data)
    def test_dynamic_version(self):
        master=[{"id":"PE-01","version":3}]
        data={"source":"test fixture","rows":[{"territory_id":"PE-01","territory_version":3,"mes":"2026-01"}]}
        self.assertEqual(publicacion(master,data),data)
        with self.assertRaises(ValueError):
            publicacion([],data)
        with self.assertRaises(ValueError):
            publicacion([{"id":"PE-01","version":4}],data)
