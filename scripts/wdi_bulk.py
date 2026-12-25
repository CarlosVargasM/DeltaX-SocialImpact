import csv,io,json,zipfile,urllib.request,datetime,pathlib,hashlib
codes={'SLV','PER','DOM','PAN'}
metrics={'SN.ITK.MSFI.ZS','SN.ITK.SVFI.ZS','SN.ITK.DEFC.ZS'}
url='https://databank.worldbank.org/data/download/WDI_CSV.zip'
try:
 with urllib.request.urlopen(url,timeout=120) as r: raw=r.read()
except (OSError, TimeoutError) as e:
 print('Bulk archive unavailable; using official WDI API:',e,flush=True)
 url='https://api.worldbank.org/v2/country/'
 raw=None
now=datetime.datetime.now(datetime.timezone.utc)
values={m:{c:{} for c in codes} for m in metrics}
if raw is None:
 evidence=[]
 for m in sorted(metrics):
  for c in sorted(codes):
   endpoint=f'{url}{c}/indicator/{m}?format=json&source=2&date=1960:{now.year}&per_page=1000'
   with urllib.request.urlopen(endpoint,timeout=60) as r: payload=r.read()
   evidence.append(payload)
   meta,rows=json.loads(payload)
   if int(meta['pages'])>1:raise ValueError('Unexpected pagination')
   for row in rows or []:
    if row['value'] is not None:
     import math
     x=float(row['value'])
     if not math.isfinite(x):raise ValueError('Invalid WDI value')
     values[m][c][row['date']]=x
 raw=b'\n'.join(evidence)
else:
 with zipfile.ZipFile(io.BytesIO(raw)) as z:
  name=next(n for n in z.namelist() if n.rsplit('/',1)[-1]=='WDICSV.csv')
  with z.open(name) as f:
   for row in csv.DictReader(io.TextIOWrapper(f,encoding='utf-8-sig')):
    c,m=row['Country Code'],row['Indicator Code']
    if c not in codes or m not in metrics:continue
    for y in range(1960,now.year+1):
     v=row.get(str(y),'').strip()
     if v:
      import math
      x=float(v)
      if not math.isfinite(x):raise ValueError('Invalid WDI value')
      values[m][c][str(y)]=x
coverage={m:{c:len(v) for c,v in a.items()} for m,a in values.items()}
print(json.dumps(coverage),flush=True)
if not any(n>0 for a in coverage.values() for n in a.values()):raise RuntimeError('No WDI observations')
p=pathlib.Path('verification/wdi-snapshot.json');p.parent.mkdir(exist_ok=True)
p.write_text(json.dumps({'source':'World Bank WDI official API' if url.endswith('/country/') else 'World Bank WDI bulk CSV','url':url,'retrievedAt':now.isoformat(),'sha256':hashlib.sha256(raw).hexdigest(),'values':values,'coverage':coverage},ensure_ascii=False))
