import csv,io,json,zipfile,urllib.request,datetime,pathlib,hashlib
codes={'SLV','PER','DOM','PAN'}
metrics={'SN.ITK.MSFI.ZS','SN.ITK.SVFI.ZS','SN.ITK.DEFC.ZS'}
url='https://databank.worldbank.org/data/download/WDI_CSV.zip'
with urllib.request.urlopen(url,timeout=120) as r: raw=r.read()
now=datetime.datetime.now(datetime.timezone.utc)
values={m:{c:{} for c in codes} for m in metrics}
with zipfile.ZipFile(io.BytesIO(raw)) as z:
 name=next(n for n in z.namelist() if n.rsplit('/',1)[-1]=='WDICSV.csv')
 with z.open(name) as f:
  for row in csv.DictReader(io.TextIOWrapper(f,encoding='utf-8-sig')):
   c,m=row['Country Code'],row['Indicator Code']
   if c not in codes or m not in metrics:continue
   for y in range(2010,now.year+1):
    v=row.get(str(y),'').strip()
    if v:
     import math
     x=float(v)
     if not math.isfinite(x):raise ValueError('Invalid WDI value')
     values[m][c][str(y)]=x
coverage={m:{c:len(v) for c,v in a.items()} for m,a in values.items()}
print(json.dumps(coverage),flush=True)
if not all(n>0 for a in coverage.values() for n in a.values()):raise RuntimeError('Incomplete WDI coverage')
p=pathlib.Path('verification/wdi-snapshot.json');p.parent.mkdir(exist_ok=True)
p.write_text(json.dumps({'source':'World Bank WDI bulk CSV','url':url,'retrievedAt':now.isoformat(),'sha256':hashlib.sha256(raw).hexdigest(),'values':values,'coverage':coverage},ensure_ascii=False))
