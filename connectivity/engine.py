"""Territory connectivity: no hardcoded AOIs or inferred network coverage."""
import argparse
import base64
import csv
import gzip
import hashlib
import json
import math
from collections import Counter, defaultdict
from pathlib import Path

from pyproj import CRS, Transformer
from shapely import from_wkt, transform as project_geometry, distance
from shapely.geometry import Point, shape
from shapely.ops import unary_union
from shapely.strtree import STRtree

COLUMNS = "radio mcc net area cell unit lon lat range samples changeable created updated averageSignal".split()

def digest(path):
    with open(path, "rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()

def geometry(value):
    g = shape(value)
    if g.geom_type not in ("Polygon", "MultiPolygon") or g.is_empty or not g.is_valid:
        raise ValueError("Expected valid Polygon/MultiPolygon in WGS84")
    x0, y0, x1, y1 = g.bounds
    if not (-180 <= x0 <= x1 <= 180 and -90 <= y0 <= y1 <= 90):
        raise ValueError("Coordinates outside WGS84")
    if x1 - x0 > 180:
        raise ValueError("Split antimeridian-crossing geometries before analysis")
    return g

def territory_scope(path,id_field):
    """Read existing GeoJSON or DeltaX-MRV compressed master without writing a copy."""
    doc=json.loads(Path(path).read_text())
    result={}
    countries={}
    def add(ident,g,country=None):
        ident=str(ident).strip()
        if not ident or ident in result:
            raise ValueError("Empty or duplicate territory ID")
        if g.is_empty or not g.is_valid:
            raise ValueError("Invalid territory union")
        result[ident]=g
        countries[ident]=str(country).upper() if country else None
    if doc.get("type")=="FeatureCollection":
        for f in doc["features"]:
            props=f["properties"]
            add(props[id_field],geometry(f["geometry"]),props.get("country") or props.get("country_iso"))
    elif isinstance(doc.get("cooperatives"),dict) and isinstance(doc.get("additional_sites"),dict):
        for ident,record in doc["cooperatives"].items():
            decoded=gzip.decompress(base64.b64decode(record["geometry_gzip"],validate=True))
            if hashlib.sha256(decoded).hexdigest()!=record["sha256"]:
                raise ValueError("MRV geometry hash mismatch: "+ident)
            features=json.loads(decoded)["features"]
            add(ident,unary_union([geometry(f["geometry"]) for f in features]),
                record.get("country") or ident.split("-")[0])
        for ident,record in doc["additional_sites"].items():
            add(ident,geometry(record["geometry"]),record.get("country"))
    else:
        raise ValueError("Expected authorized GeoJSON FeatureCollection or DeltaX-MRV geometry master")
    if not result:
        raise ValueError("Empty master")
    return result,countries

def territories(path,id_field):
    return territory_scope(path,id_field)[0]

def cells(paths):
    """Latest record per network/cell identity; preserve unit separately, not a tower ID."""
    latest = {}
    invalid = 0
    for path in paths:
        opener = gzip.open if str(path).endswith(".gz") else open
        with opener(path, "rt", encoding="utf-8-sig", newline="") as f:
            reader = csv.DictReader(f)
            if not set(COLUMNS) <= set(reader.fieldnames or []):
                raise ValueError("OpenCelliD schema mismatch")
            for r in reader:
                try:
                    lon, lat = float(r["lon"]), float(r["lat"])
                    if not (-180 <= lon <= 180 and -90 <= lat <= 90):
                        raise ValueError()
                    key = (r["radio"].upper(), int(r["mcc"]), int(r["net"]), int(r["area"]), int(r["cell"]))
                    updated, samples = int(r["updated"]), int(r["samples"])
                    if not key[0] or updated < 0 or samples < 0:
                        raise ValueError()
                    v = (updated, samples, lon, lat)
                    if key not in latest or v > latest[key]:
                        latest[key] = v
                except (ValueError, TypeError, KeyError):
                    invalid += 1
    return list(latest.items()), invalid

def projector(g):
    c = g.representative_point()
    local = CRS.from_proj4(f"+proj=aeqd +lat_0={c.y} +lon_0={c.x} +datum=WGS84 +units=m +no_defs")
    return Transformer.from_crs("EPSG:4326", local, always_xy=True).transform

def cell_metrics(g, entries, points, tree):
    if not entries:
        return {"status":"no_cell_observations","observed_cells":0,"nearest_estimated_cell_m":None,"networks":[], "radio_counts":{}}
    idx = [int(i) for i in tree.query(g, predicate="covers")]
    selected = [entries[i] for i in idx]
    # Nearest point in longitude/latitude is not necessarily nearest in meters:
    # project the complete supplied extract and compute metric distances.
    project = projector(g)
    gp = project_geometry(g, project, interleaved=False)
    nearest = float(distance(gp, project_geometry(points, project, interleaved=False)).min())
    return {"status":"observations_present" if selected else "no_cells_inside_master",
            "observed_cells":len(selected), "nearest_estimated_cell_m":round(nearest,1) if math.isfinite(nearest) else None,
            "distance_method":"approximate planar distance in local azimuthal equidistant projection; only supplied extract",
            "radio_counts":dict(Counter(k[0] for k,v in selected)),
            "networks":sorted({f"{k[1]}:{k[2]}" for k,v in selected}),
            "last_observed_unix":max((v[0] for k,v in selected),default=None),
            "measurement_samples":sum(v[1] for k,v in selected)}

def equal_area(g, features):
    c = g.representative_point()
    crs = CRS.from_proj4(f"+proj=laea +lat_0={c.y} +lon_0={c.x} +datum=WGS84 +units=m +no_defs")
    project = Transformer.from_crs("EPSG:4326", crs, always_xy=True).transform
    full = project_geometry(g,project,interleaved=False).area
    if not features:
        return None
    clipped = unary_union([g.intersection(x) for x in features])
    if clipped.is_empty:
        return 0.0
    return min(100.0,round(100 * project_geometry(clipped,project,interleaved=False).area / full,5))

def declared_coverage(path, masters):
    doc = json.loads(Path(path).read_text())
    groups = defaultdict(list)
    for f in doc["features"]:
        p = f["properties"]
        # Source / period / network / technology remain distinct.
        key = tuple(str(p[k]).strip() for k in ("source","period","operator","technology"))
        if not all(key):
            raise ValueError("Incomplete coverage provenance")
        groups[key].append(geometry(f["geometry"]))
    return {ident:[{"source":key[0],"period":key[1],"operator":key[2],"technology":key[3],
                    "area_intersection_pct":equal_area(g,polygons),
                    "interpretation":"intersection with supplied declared coverage polygons; complement not verified uncovered"}
                   for key,polygons in sorted(groups.items())]
            for ident,g in masters.items()}

def ookla_tile_column(names):
    """The files that Ookla publishes name the WKT polygon "tile"; earlier DeltaX extracts used "tiles"."""
    found = [n for n in ("tile","tiles") if n in names]
    if len(found) != 1:
        raise ValueError("Ookla schema: expected exactly one WKT column, tile or tiles; found "+repr(found))
    return found[0]

def performance(path, masters):
    import pyarrow.parquet as pq
    source_file = pq.ParquetFile(path)
    tile_column = ookla_tile_column(source_file.schema_arrow.names)
    columns = ["quadkey",tile_column,"avg_d_kbps","avg_u_kbps","avg_lat_ms","tests","devices"]
    stats = {ident:[] for ident in masters}
    seen = set()
    ids = list(masters)
    tree = STRtree(list(masters.values()))
    for batch in source_file.iter_batches(columns=columns):
        for row in batch.to_pylist():
            tile = from_wkt(row[tile_column])
            if tile.is_empty or not tile.is_valid:
                raise ValueError("Invalid tile")
            matches = tree.query(tile,predicate="intersects")
            if not len(matches):
                continue
            q = str(row["quadkey"])
            if q in seen:
                raise ValueError("Duplicate intersecting quadkey in same period")
            seen.add(q)
            if int(row["tests"]) <= 0:
                continue
            for n in matches:
                ident = ids[int(n)]
                if masters[ident].intersection(tile).area > 0:
                    stats[ident].append((tile,row))
    out = {}
    for ident, records in stats.items():
        summary = {"status":"observed_tiles" if records else "no_measurement_tiles",
                   "tiles":len(records),"tile_tests":sum(int(r["tests"]) for _,r in records),
                   "observed_tile_intersection_pct":equal_area(masters[ident],[t for t,r in records]),
                   "interpretation":"tile-wide measurements, not parcel measurements or coverage; devices may repeat across tiles"}
        for source, dest, divisor in (("avg_d_kbps","download_mbps",1000),("avg_u_kbps","upload_mbps",1000),("avg_lat_ms","latency_ms",1)):
            valid = [(float(r[source]),int(r["tests"])) for _,r in records if r[source] is not None and math.isfinite(float(r[source])) and float(r[source]) >= 0]
            summary[dest] = round(sum(x*n for x,n in valid)/sum(n for x,n in valid)/divisor,3) if valid else None
        out[ident] = summary
    return out


def osiptel_metrics(path, masters):
    """Official settlement declarations; base-station counts must never be summed as towers."""
    from acquire import csv_rows
    rows=csv_rows(path)
    header=next(rows)
    required={"PERIODO","EMPRESA_OPERADORA","UBIGEO_CCPP","LATITUD","LONGITUD","2G","3G","4G","5G"}
    if not required <= set(header):
        raise ValueError("Unrecognized OSIPTEL schema")
    ids=list(masters)
    tree=STRtree(list(masters.values()))
    groups={i:defaultdict(dict) for i in ids}
    invalid=0
    for row in rows:
        if len(row)!=len(header):
            invalid+=1
            continue
        r=dict(zip(header,row))
        try:
            x,y=float(r["LONGITUD"]),float(r["LATITUD"])
            if not (-180<=x<=180 and -90<=y<=90) or not r["UBIGEO_CCPP"] or not r["PERIODO"] or not r["EMPRESA_OPERADORA"]:
                raise ValueError()
            flags=tuple(int(r[t]) for t in ("2G","3G","4G","5G"))
            if any(v not in (0,1) for v in flags):
                raise ValueError()
        except (ValueError,TypeError):
            invalid+=1
            continue
        for idx in tree.query(Point(x,y),predicate="covered_by"):
            ident=ids[int(idx)]
            key=(r["UBIGEO_CCPP"],r["EMPRESA_OPERADORA"])
            group=groups[ident][r["PERIODO"]]
            if key in group and group[key]!=flags:
                raise ValueError("Conflicting operator/settlement declaration in one period")
            group[key]=flags
    results={}
    for ident, periods in groups.items():
        data=[]
        for period, records in sorted(periods.items()):
            summary={"period":period,"settlements_with_records":len({k[0] for k in records}),
                     "operators":sorted({k[1] for k in records}),
                     "operator_settlement_declarations":len(records),
                     "settlements_declared_with_technology":{
                         tech:len({k[0] for k,v in records.items() if v[index]})
                         for index,tech in enumerate(("2G","3G","4G","5G"))}}
            data.append(summary)
        results[ident]={"status":"declared_settlements" if data else "no_settlement_records_in_master",
                        "periods":data,"interpretation":"settlement centroids inside master; not polygon coverage or physical towers"}
    return results,invalid

def run(master, id_field, cell_files=(), coverage=None, ookla=None, ookla_period=None, research=False, osiptel=None, asep_rbs=None, asep_sites=None):
    masters,countries = territory_scope(master,id_field)
    if ookla and (not research or not ookla_period):
        raise ValueError("Ookla requires noncommercial research confirmation and declared period")
    entries, invalid = cells(cell_files) if cell_files else ([],0)
    points = [Point(v[2],v[3]) for _,v in entries]
    tree = STRtree(points)
    report = {"schema":"deltax.connectivity.v1","master_sha256":digest(master),"input_quality":{"invalid_cell_rows":invalid},
              "provenance":{"opencellid":[{"sha256":digest(p),"license":"CC BY-SA 4.0","source":"OpenCelliD"} for p in cell_files]},
              "territories":{i:{"opencellid":cell_metrics(g,entries,points,tree) if cell_files else {"status":"source_not_supplied"}}
                              for i,g in masters.items()}}
    if coverage:
        report["provenance"]["declared_coverage"]={"sha256":digest(coverage)}
        for i,v in declared_coverage(coverage,masters).items():
            report["territories"][i]["declared_coverage"]=v
    if osiptel:
        peru={i:g for i,g in masters.items() if countries[i] in (None,"PE","PER")}
        values,invalid_osiptel=osiptel_metrics(osiptel,peru)
        report["provenance"]["osiptel"]={"sha256":digest(osiptel),"source":"OSIPTEL","license":"ODC-By"}
        report["input_quality"]["invalid_osiptel_rows"]=invalid_osiptel
        for i,v in values.items():
            report["territories"][i]["osiptel"]=v
    from asep import analyze
    for name,path,layer in (("asep_rbs",asep_rbs,"RBS.geojson"),("asep_sites",asep_sites,"sitios.geojson")):
        if path:
            panama={i:g for i,g in masters.items() if countries[i] in (None,"PA","PAN")}
            result=analyze(path,layer,panama)
            report["provenance"][name]={k:v for k,v in result.items() if k!="territories"}
            for i,v in result["territories"].items():
                report["territories"][i][name]=v
    if ookla:
        report["provenance"]["ookla"]={"sha256":digest(ookla),"period":ookla_period,"license":"CC BY-NC-SA 4.0",
                                      "source":"Speedtest by Ookla Global Fixed and Mobile Network Performance Maps"}
        for i,v in performance(ookla,masters).items():
            report["territories"][i]["ookla"]=v
    return report

if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--master",required=True)
    p.add_argument("--id-field",required=True)
    p.add_argument("--cells",nargs="*",default=[])
    p.add_argument("--coverage")
    p.add_argument("--osiptel")
    p.add_argument("--asep-rbs")
    p.add_argument("--asep-sites")
    p.add_argument("--ookla")
    p.add_argument("--ookla-period")
    p.add_argument("--noncommercial-research",action="store_true")
    p.add_argument("--out",required=True)
    a=p.parse_args()
    result=run(a.master,a.id_field,a.cells,a.coverage,a.ookla,a.ookla_period,a.noncommercial_research,a.osiptel,a.asep_rbs,a.asep_sites)
    out=Path(a.out)
    if out.exists():
        raise FileExistsError("Choose new output path; original results preserved")
    out.write_text(json.dumps(result,indent=2,ensure_ascii=False,allow_nan=False)+"\n")
