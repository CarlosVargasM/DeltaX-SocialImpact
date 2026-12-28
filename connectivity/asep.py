"""ASEP public infrastructure point layers, without inferring tower or coverage counts."""
import json
from collections import Counter
from pathlib import Path
from shapely.geometry import Point
from shapely import distance, transform as project_geometry
from math import isfinite
from shapely.strtree import STRtree
from engine import digest, projector

LAYERS={
    "RBS.geojson":{"DISTRITO","BANDA","NOMBRE DEL SITIO","TEC","PROVINCIA"},
    "sitios.geojson":{"Operador","Sitio Transmisión","Poblado","Tipo","Altura (m)","Y","X"}
}

def read_layer(path, layer):
    doc=json.loads(Path(path).read_text())
    if doc.get("type")!="FeatureCollection":
        raise ValueError("Expected ASEP FeatureCollection")
    unique={}
    original=len(doc["features"])
    for f in doc["features"]:
        if f["geometry"]["type"]!="Point" or not LAYERS[layer]<=set(f["properties"]):
            raise ValueError("Unexpected ASEP layer schema")
        coords=f["geometry"]["coordinates"]
        x,y=float(coords[0]),float(coords[1])
        if not (-180<=x<=180 and -90<=y<=90):
            raise ValueError("Invalid point coordinate")
        key=json.dumps(f,sort_keys=True,ensure_ascii=False)
        unique[key]=(Point(x,y),f["properties"])
    if not unique:
        raise ValueError("No infrastructure points")
    return original,list(unique.values())

def summarize(records,layer):
    summary={"distinct_records":len(records),"distinct_coordinates":len({(p.x,p.y) for p,_ in records})}
    if layer=="RBS.geojson":
        summary["technology_records"]=dict(Counter(str(v["TEC"]) for _,v in records))
        summary["band_records"]=dict(Counter(str(v["BANDA"]) for _,v in records))
    else:
        summary["structure_type_records"]=dict(Counter(str(v["Tipo"]) for _,v in records))
        heights=[float(v["Altura (m)"]) for _,v in records if isinstance(v["Altura (m)"],(int,float)) and v["Altura (m)"]>0]
        summary["height_m"]={"count":len(heights),"min":min(heights,default=None),"max":max(heights,default=None)}
    return summary

def analyze(path,layer,masters):
    original,records=read_layer(path,layer)
    points=[p for p,v in records]
    tree=STRtree(points)
    territories={}
    for ident,g in masters.items():
        summary=summarize([records[int(j)] for j in tree.query(g,predicate="covers")],layer)
        project=projector(g)
        nearest=float(distance(project_geometry(g,project,interleaved=False),project_geometry(points,project,interleaved=False)).min())
        summary["nearest_source_location_m"]=round(nearest,1) if isfinite(nearest) else None
        summary["distance_method"]="approximate distance to reported point in supplied extract; not evidence of signal coverage"
        territories[ident]=summary
    return {"source":"ASEP","source_layer":layer,"sha256":digest(path),"original_records":original,
            "source_summary":summarize(records,layer),
            "territories":territories,
            "interpretation":"distinct point records and coordinate pairs, not physical tower or coverage counts; publication period not verified"}
