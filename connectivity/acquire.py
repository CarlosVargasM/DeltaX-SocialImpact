"""Acquire documented numerical sources without overwriting snapshots or exposing keys."""
import argparse
import csv
import gzip
import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

from engine import COLUMNS

CATALOG = json.loads(Path(__file__).with_name("sources.json").read_text())

def today():
    return datetime.now(timezone.utc).date().isoformat()

def get(url):
    try:
        return urlopen(Request(url, headers={"User-Agent":"DeltaX-Connectivity/1.0"}), timeout=90)
    except HTTPError as exc:
        raise RuntimeError(f"Source returned HTTP {exc.code}; no successful download") from None
    except (URLError, TimeoutError):
        raise RuntimeError("Source connection failed; no successful download") from None

def csv_rows(path, compressed=False):
    opener = gzip.open if compressed else open
    with opener(path,"rb") as f:
        sample=f.read(16384)
    try:
        text=sample.decode("utf-8-sig")
        encoding="utf-8-sig"
    except UnicodeDecodeError:
        text=sample.decode("cp1252")
        encoding="cp1252"
    if text.lstrip().startswith("<"):
        raise ValueError("Unexpected HTML response")
    dialect=csv.Sniffer().sniff(text,delimiters=",;\t")
    with opener(path,"rt",encoding=encoding,newline="") as f:
        reader=csv.reader(f,dialect)
        yield from reader

def valid_csv(path, compressed=False, required=None):
    rows=csv_rows(path,compressed)
    header=next(rows,[])
    if required and not set(required) <= set(header):
        raise ValueError("Unexpected cell export schema")
    if len(header)<2:
        raise ValueError("Expected CSV rather than page/error")
    if not next(rows,None):
        raise ValueError("CSV contains no data records")


def download(url, output, source, validate, period, force=False, suffix=None):
    output=Path(output)
    output.mkdir(parents=True,exist_ok=True)
    stem=f"{source}-{period}"
    reference=output / f"{stem}.json"
    if reference.exists() and not force:
        existing=json.loads(reference.read_text())
        snapshot=output / existing["filename"]
        if snapshot.is_file():
            with snapshot.open("rb") as f:
                if hashlib.file_digest(f,"sha256").hexdigest() == existing["sha256"]:
                    return {**existing,"status":"already_verified"}
    with NamedTemporaryFile(dir=output,prefix=".pending-",delete=False) as f:
        temporary=Path(f.name)
        try:
            h=hashlib.sha256()
            size=0
            with get(url) as response:
                while chunk:=response.read(1024*1024):
                    h.update(chunk)
                    size+=len(chunk)
                    f.write(chunk)
            f.flush()
            validate(temporary)
            sha=h.hexdigest()
            suffix=suffix or (".csv.gz" if source.startswith("opencellid") else ".csv")
            snapshot=output / f"{source}-{sha}{suffix}"
            if snapshot.exists():
                with snapshot.open("rb") as prev:
                    if hashlib.file_digest(prev,"sha256").hexdigest()!=sha:
                        raise RuntimeError("Existing snapshot checksum mismatch")
                status="duplicate_content"
            else:
                os.replace(temporary,snapshot)
                status="downloaded"
            receipt={"source":source,"period":period,"filename":snapshot.name,"sha256":sha,
                     "bytes":size,"retrieved_utc":datetime.now(timezone.utc).isoformat(),"status":status}
            # Retain prior metadata and publish current receipt atomically.
            history=output / f"{stem}-{sha}.json"
            if not history.exists():
                history.write_text(json.dumps(receipt,indent=2)+"\n")
            pointer=output / f".{stem}-{sha}.pending"
            pointer.write_text(json.dumps(receipt,indent=2)+"\n")
            os.replace(pointer,reference)
            return receipt
        finally:
            temporary.unlink(missing_ok=True)

def opencellid(mcc,output,force=False):
    key=os.environ.get("OPENCELLID_TOKEN")
    if not key:
        raise RuntimeError("OPENCELLID_TOKEN not available; no download attempted")
    url="https://opencellid.org/ocid/downloads?"+urlencode({"token":key,"type":"mcc","file":f"{mcc}.csv.gz"})
    return download(url,output,f"opencellid-{mcc}",lambda p:valid_csv(p,True,COLUMNS),today(),force)

def osiptel(output,force=False):
    resource=CATALOG["countries"]["PER"]["resource_id"]
    api="https://catalogo.datosabiertos.gob.pe/api/3/action/resource_show?"+urlencode({"id":resource})
    with get(api) as response:
        data=json.load(response)
    if not data.get("success"):
        raise RuntimeError("CKAN resource unavailable")
    r=data["result"]
    if str(r.get("format","")).lower()!="csv":
        raise ValueError("OSIPTEL resource format changed")
    url=r["url"]
    if urlsplit(url).scheme!="https":
        # CKAN returned an HTTP backend IP on 2026-12-27. Reuse the resource
        # path on the official HTTPS catalog, never pass an insecure URL.
        parts=urlsplit(url)
        if parts.scheme=="http" and parts.path.startswith("/dataset/") and f"/resource/{resource}/download/" in parts.path:
            url="https://catalogo.datosabiertos.gob.pe"+parts.path
        else:
            raise ValueError("Unexpected non-HTTPS official download")
    period=(r.get("last_modified") or r.get("metadata_modified") or today())[:10]
    if len(period)!=10 or not all(c.isdigit() or c=="-" for c in period):
        raise ValueError("Invalid revision date")
    return download(url,output,"osiptel",valid_csv,period,force)

def asep(output,force=False):
    from asep import LAYERS, read_layer
    root="https://terceroperador.asep.gob.pa/infraestructura-digital/"
    return [download(root+layer,output,"asep-"+layer.split(".")[0],
                     lambda path:read_layer(path,layer),today(),force,suffix=".geojson")
            for layer in LAYERS]

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("source",choices=["opencellid","osiptel","asep"])
    p.add_argument("--mcc",type=int,nargs="+")
    p.add_argument("--cache",required=True)
    p.add_argument("--refresh",action="store_true")
    a=p.parse_args()
    if a.source=="opencellid" and not a.mcc:
        p.error("--mcc is required; use territory country codes")
    if a.source=="osiptel":
        print(json.dumps(osiptel(a.cache,a.refresh),indent=2))
    elif a.source=="asep":
        print(json.dumps(asep(a.cache,a.refresh),indent=2))
    else:
        for mcc in a.mcc:
            print(json.dumps(opencellid(mcc,a.cache,a.refresh),indent=2))
