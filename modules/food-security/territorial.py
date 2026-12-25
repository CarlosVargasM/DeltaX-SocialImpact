"""Validate observed food-security results against the canonical cooperative master."""
import json
from pathlib import Path
from urllib.request import urlopen
ROOT = Path(__file__).resolve().parent
MIN_HOGARES = 10

def acceso(presupuestos, costo_cesta, *, public=True):
    """Calculate internal access for any nonempty cohort; retain disclosure protection for public output."""
    if costo_cesta <= 0 or any(presupuesto < 0 for presupuesto in presupuestos):
        raise ValueError("La cesta debe costar más de cero y los presupuestos deben ser no negativos.")
    hogares = len(presupuestos)
    if hogares == 0 or (public and hogares < MIN_HOGARES):
        return {"hogares": None, "acceso_pct": None}
    cubren_cesta = sum(presupuesto >= costo_cesta for presupuesto in presupuestos)
    return {"hogares": hogares, "acceso_pct": 100 * cubren_cesta / hogares}

def load_master():
    config = json.loads((ROOT / "site/registry.json").read_text(encoding="utf-8"))
    with urlopen(config["master_url"], timeout=30) as response:
        rows = json.load(response)
    if not isinstance(rows, list):
        raise ValueError("Invalid cooperative master")
    valid = [r for r in rows if isinstance(r, dict) and isinstance(r.get("id"), str) and r["id"].strip()]
    from collections import Counter
    counts = Counter(r["id"] for r in valid)
    return [r for r in valid if counts[r["id"]] == 1 and r.get("entity_type") != "monitoring_site"]


def publicacion(master=None, payload=None):
    """Preserve observed results only; never generate example measurements."""
    if master is None:
        master = load_master()
    if payload is None:
        payload = json.loads((ROOT / "site/data.json").read_text(encoding="utf-8"))
    versions = {r["id"]: r.get("version", r.get("territory_version", 1)) for r in master if r.get("entity_type") != "monitoring_site"}
    rows = payload["rows"]
    source = payload.get("source")
    if not isinstance(rows, list) or source == "demo" or (rows and (not isinstance(source, str) or not source.strip())):
        raise ValueError("Invalid operational results")
    keys = set()
    for row in rows:
        key = (row["territory_id"], row["territory_version"], row["mes"])
        if key[0] not in versions or key[1] != versions[key[0]] or key in keys:
            raise ValueError("Invalid or repeated cooperative observation")
        keys.add(key)
    return payload

if __name__ == "__main__":
    master = load_master()
    data = publicacion(master)
    print(f"Cooperativas: {len(master)}; observaciones reales: {len(data['rows'])}")
