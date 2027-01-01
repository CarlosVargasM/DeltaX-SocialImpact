import csv
import json
import tempfile
import unittest
from pathlib import Path

import pyarrow as pa
import pyarrow.parquet as pq

from engine import COLUMNS, run, territories

def square(x0,y0,x1,y1):
    return {"type":"Polygon","coordinates":[[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]]]}

def collection(features):
    return {"type":"FeatureCollection","features":features}

def feature(props,g):
    return {"type":"Feature","properties":props,"geometry":g}

class ConnectivityTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.p=Path(self.tmp.name)
        self.master=self.p/"master.geojson"
        self.master.write_text(json.dumps(collection([feature({"id":"synthetic-A"},square(0,0,1,1)),
                                                     feature({"id":"synthetic-B"},square(3,3,4,4))])))
    def tearDown(self):
        self.tmp.cleanup()
    def test_no_sources(self):
        r=run(self.master,"id")
        self.assertEqual(r["territories"]["synthetic-A"]["opencellid"]["status"],"source_not_supplied")
    def test_cell_dedup_and_missing(self):
        path=self.p/"cells.csv"
        with path.open("w",newline="") as f:
            w=csv.writer(f)
            w.writerow(COLUMNS)
            w.writerows([["LTE",706,1,1,1,2,.2,.2,100,1,1,1,2,0],
                         ["LTE",706,1,1,1,2,.3,.3,100,3,1,1,3,0],
                         ["LTE",706,1,1,2,2,.4,.4,100,2,1,1,3,0],
                         ["LTE",706,1,1,3,2,999,.4,100,2,1,1,3,0]])
        r=run(self.master,"id",[path])
        a=r["territories"]["synthetic-A"]["opencellid"]
        b=r["territories"]["synthetic-B"]["opencellid"]
        self.assertEqual(a["observed_cells"],2)
        self.assertEqual(a["measurement_samples"],5)
        self.assertEqual(a["nearest_estimated_cell_m"],0)
        self.assertEqual(b["observed_cells"],0)
        self.assertGreater(b["nearest_estimated_cell_m"],0)
        self.assertEqual(r["input_quality"]["invalid_cell_rows"],1)
    def test_coverage_union_does_not_double_count(self):
        f=self.p/"cov.geojson"
        p={"source":"test","period":"synthetic","operator":"X","technology":"4G"}
        f.write_text(json.dumps(collection([feature(p,square(0,0,.5,1)),feature(p,square(0,0,.5,1))])))
        r=run(self.master,"id",coverage=f)
        pct=r["territories"]["synthetic-A"]["declared_coverage"][0]["area_intersection_pct"]
        self.assertAlmostEqual(pct,50,places=1)
    def test_ookla_weighted_and_noncommercial_license(self):
        f=self.p/"test.parquet"
        pq.write_table(pa.table({"quadkey":["a","b"],"tiles":["POLYGON ((0 0, .5 0, .5 1, 0 1, 0 0))","POLYGON ((.5 0, 1 0, 1 1, .5 1, .5 0))"],
         "avg_d_kbps":[10000,20000],"avg_u_kbps":[1000,2000],"avg_lat_ms":[30,40],"tests":[1,3],"devices":[1,2]}),f)
        with self.assertRaises(ValueError): run(self.master,"id",ookla=f,ookla_period="2026-Q1")
        report=run(self.master,"id",ookla=f,ookla_period="2026-Q1",research=True)
        self.assertEqual(report["territories"]["synthetic-A"]["ookla"]["download_mbps"],17.5)
        self.assertIsNone(report["territories"]["synthetic-B"]["ookla"]["download_mbps"])
    def test_ookla_original_and_earlier_column_names(self):
        rows={"quadkey":["a","b"],"avg_d_kbps":[10000,20000],"avg_u_kbps":[1000,2000],"avg_lat_ms":[30,40],"tests":[1,3],"devices":[1,2]}
        wkt=["POLYGON ((0 0, .5 0, .5 1, 0 1, 0 0))","POLYGON ((.5 0, 1 0, 1 1, .5 1, .5 0))"]
        # Columns that the published files carry besides the ones this engine reads.
        extra={"tile_x":[.25,.75],"tile_y":[.5,.5],"avg_lat_down_ms":[None,90],"avg_lat_up_ms":[None,80]}
        out=[]
        for name,more in (("tile",extra),("tiles",{})):
            f=self.p/(name+".parquet")
            pq.write_table(pa.table({**rows,name:wkt,**more}),f)
            out.append(run(self.master,"id",ookla=f,ookla_period="2026-Q1",research=True)["territories"])
        self.assertEqual(out[0],out[1])
        self.assertEqual(out[0]["synthetic-A"]["ookla"]["download_mbps"],17.5)
    def test_ookla_rejects_missing_or_ambiguous_polygon(self):
        rows={"quadkey":["a"],"avg_d_kbps":[1],"avg_u_kbps":[1],"avg_lat_ms":[1],"tests":[1],"devices":[1]}
        for cols in ({},{"tile":["POINT (0 0)"],"tiles":["POINT (0 0)"]}):
            f=self.p/"bad.parquet"
            pq.write_table(pa.table({**rows,**cols}),f)
            with self.assertRaises(ValueError): run(self.master,"id",ookla=f,ookla_period="2026-Q1",research=True)
    def test_osiptel_declared_settlements(self):
        source=self.p/"os.csv"
        source.write_text("PERIODO,EMPRESA_OPERADORA,UBIGEO_CCPP,LATITUD,LONGITUD,2G,3G,4G,5G\n202303,A,001,0.5,0.5,0,1,1,0\n202303,B,001,0.5,0.5,0,1,1,0\n202303,B,002,0.4,0.4,0,1,0,0\n")
        report=run(self.master,"id",osiptel=source)
        a=report["territories"]["synthetic-A"]["osiptel"]["periods"][0]
        self.assertEqual(a["settlements_with_records"],2)
        self.assertEqual(a["settlements_declared_with_technology"]["4G"],1)
        self.assertEqual(report["territories"]["synthetic-B"]["osiptel"]["periods"],[])
    def test_asep_duplicate_records_and_coordinates(self):
        source=self.p/"rbs.geojson"
        props={"DISTRITO":"d","BANDA":"x","NOMBRE DEL SITIO":"s","TEC":"4G","PROVINCIA":"p"}
        point={"type":"Point","coordinates":[0.5,0.5]}
        source.write_text(json.dumps(collection([feature(props,point),feature(props,point),feature({**props,"TEC":"3G"},point)])))
        a=run(self.master,"id",asep_rbs=source)["territories"]["synthetic-A"]["asep_rbs"]
        self.assertEqual(a["distinct_records"],2)
        self.assertEqual(a["distinct_coordinates"],1)
    def test_mrv_master_adapter(self):
        import base64,gzip,hashlib
        source=collection([feature({},square(0,0,1,1)),feature({},square(0,0,.5,.5))])
        decoded=json.dumps(source).encode()
        mr={"cooperatives":{"SV-test":{"geometry_gzip":base64.b64encode(gzip.compress(decoded)).decode(),"sha256":hashlib.sha256(decoded).hexdigest()}},"additional_sites":{"PA-test":{"geometry":square(2,2,3,3),"country":"PA"}}}
        self.master.write_text(json.dumps(mr))
        entries=territories(self.master,"unused")
        self.assertEqual(len(entries),2)
        self.assertAlmostEqual(entries["SV-test"].area,1)
        mr["cooperatives"]["SV-test"]["sha256"]="invalid"
        self.master.write_text(json.dumps(mr))
        with self.assertRaises(ValueError): territories(self.master,"unused")
    def test_reject_duplicate_master_ids(self):
        self.master.write_text(json.dumps(collection([feature({"id":"x"},square(0,0,1,1)),feature({"id":"x"},square(1,1,2,2))])))
        with self.assertRaises(ValueError): territories(self.master,"id")

if __name__=="__main__":
    unittest.main()
