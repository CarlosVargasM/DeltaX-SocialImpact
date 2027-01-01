"""Brechas 47 y 48: celdas móviles de OpenCelliD (CC BY-SA 4.0) cerca de cada territorio. Copia pública sin cuenta: huggingface.co/datasets/yuiseki/opencellid, exportación 2026-10-06.
Posición estimada por mediciones de usuarios; una celda no es una torre y su alcance no es cobertura. Uso: antenas.py <cell_towers.parquet> -> fuentes/antenas.json"""
import json,math,sys,pyarrow.parquet as pq,pyarrow.compute as pc
from collections import Counter
from pathlib import Path
R=Path(__file__).resolve().parents[1]; M={706:'SV',714:'PA',716:'PE',370:'DO'}
f=pq.ParquetFile(sys.argv[1]); n=f.schema_arrow.names.index('mcc'); G=[i for i in range(f.num_row_groups) if any(f.metadata.row_group(i).column(n).statistics.min<=m<=f.metadata.row_group(i).column(n).statistics.max for m in M)]
t=f.read_row_groups(G,columns=['radio','mcc','net','lon','lat','range','samples','updated']); t=t.filter(pc.is_in(t['mcc'],__import__('pyarrow').array(list(M),t['mcc'].type))); r=t.to_pylist(); D=json.loads((R/'fuentes/datos.json').read_text())
def km(a,b,c,d): p=math.radians; h=math.sin(p(c-a)/2)**2+math.cos(p(a))*math.cos(p(c))*math.sin(p(d-b)/2)**2; return 12742*math.asin(math.sqrt(h))
P={k:dict(Counter(q['radio'] for q in r if q['mcc']==m)) for m,k in M.items()}; T={}
for i,g in D['geometry'].items():
    a,b,c,d=g['bounds']; la,lo=(b+d)/2,(a+c)/2; m=706 if i[:2]=='SV' else 714; q=[(km(la,lo,z['lat'],z['lon']),z) for z in r if z['mcc']==m and abs(z['lat']-la)<.3 and abs(z['lon']-lo)<.3]; c5=[z for k,z in q if k<=5]; o={}
    for te in('GSM','UMTS','LTE','NR'):
        w=[k for k,z in q if z['radio']==te]; o[te]=[sum(z['radio']==te for z in c5),round(min(w),1) if w else None]
    T[i]={'c':[round(lo,4),round(la,4)],'n':len(c5),'redes':len({z['net'] for z in c5}),'t':o}
json.dump({'exportado':'2026-10-06','pais':P,'t':T},open(R/'fuentes/antenas.json','w'),separators=(',',':')); print(G,len(r),P); [print(i,v) for i,v in T.items()]
