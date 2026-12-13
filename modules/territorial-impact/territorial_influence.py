"""Integrate evidence-backed influence polygons, never infer a farm boundary.
Inputs are WGS84 GeoJSON geometries from existing DeltaX data services.
This module integrates spatial results; it does not simulate physical processes.
"""
from shapely.geometry import shape, mapping, MultiPolygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
from pyproj import Geod

COMPONENTS = ("air", "noise", "surface_water", "groundwater", "soil",
              "landscape", "biodiversity", "socioeconomic", "production",
              "climate", "carbon")
DIRECTIONS = ("incoming", "outgoing")
GEOD = Geod(ellps="WGS84")

def required(record, field):
    value = record.get(field)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"Missing {field}")
    return value.strip()

def polygon(value, allow_empty=True):
    if not isinstance(value, dict) or value.get("type") not in ("Polygon", "MultiPolygon"):
        raise ValueError("Expected WGS84 Polygon or MultiPolygon")
    g = shape(value)
    if g.is_empty:
        if not allow_empty:
            raise ValueError("Territory boundary is empty")
        return MultiPolygon([])
    if not g.is_valid or g.has_z:
        raise ValueError("Invalid or non-2D geometry")
    a, b, c, d = g.bounds
    if not (-180 <= a <= c <= 180 and -90 <= b <= d <= 90) or c-a >= 180:
        raise ValueError("Invalid coordinates or unsupported antimeridian crossing")
    return g

def hectares(g):
    if g.is_empty:
        return 0.0
    if g.geom_type == "Polygon":
        area, _ = GEOD.geometry_area_perimeter(orient(g, sign=1.0))
        return abs(area) / 10000
    if g.geom_type == "MultiPolygon":
        return sum(hectares(p) for p in g.geoms)
    raise ValueError("Area requires polygonal geometry")

def describe(g):
    return {"geometry": mapping(g), "area_ha": hectares(g)}

def integrate(record):
    """Compute independent AID/AII unions by direction and disclose missing layers.

    Each AII includes its AID. No fixed buffer, hectare cap or sample plot.
    Missing evidence is not zero. Explicit non-applicability needs a rationale.
    """
    identity = {k: required(record, k) for k in
                ("territory_id", "boundary_version", "country", "period", "boundary_source")}
    footprint = polygon(record.get("footprint"), allow_empty=False)
    seen = set()
    layers = []
    excluded = []
    for row in record.get("layers", []):
        component, direction = row.get("component"), row.get("direction")
        key = (component, direction)
        if component not in COMPONENTS or direction not in DIRECTIONS or key in seen:
            raise ValueError("Unknown or duplicate component/direction")
        seen.add(key)
        status = row.get("status")
        if status == "not_applicable":
            excluded.append({"component": component, "direction": direction,
                             "reason": required(row, "reason"),
                             "source": required(row, "source")})
            continue
        if status != "available":
            raise ValueError("Layer status must be available or not_applicable; omit unknown layers")
        evidence = {k: required(row, k) for k in
                    ("source", "source_date", "method", "aid_criterion", "aii_criterion", "confidence")}
        if evidence["confidence"] not in ("high", "medium", "low"):
            raise ValueError("Invalid confidence")
        aid, aii = polygon(row.get("aid")), polygon(row.get("aii"))
        if not aid.is_empty and not aii.covers(aid):
            raise ValueError("AII must cover AID")
        layers.append({"component": component, "direction": direction,
                       "evidence": evidence, "aid": aid, "aii": aii})
    summaries = {}
    for direction in DIRECTIONS:
        active = [x for x in layers if x["direction"] == direction]
        missing = [c for c in COMPONENTS if (c, direction) not in seen]
        summaries[direction] = {
            "status": ("partial" if missing else "complete") if active else "no_geometry",
            "missing_components": missing,
            "available_components": [x["component"] for x in active],
            "aid": describe(unary_union([x["aid"] for x in active])) if active else None,
            "aii": describe(unary_union([x["aii"] for x in active])) if active else None,
        }
    return {"schema_version": 1, **identity, "footprint": describe(footprint),
            "directions": summaries, "not_applicable": excluded,
            "components": [{**x, "aid": describe(x["aid"]), "aii": describe(x["aii"])}
                           for x in layers],
            "carbon_credit_eligibility": "not_assessed",
            "note": "Influence areas are not ownership, production area or eligible carbon area."}
