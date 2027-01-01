"""Velocidad de internet medida por usuarios cerca de cada territorio, trimestre a trimestre desde 2020. Speedtest by Ookla Global Fixed and Mobile Network Performance Maps, CC BY-NC-SA 4.0: uso no comercial, con atribución y misma licencia.
Cada cuadro mide unos 610 m. Se suman los cuadros cuyo centro está a 5 km o menos de una parcela, ponderados por número de pruebas. Un cuadro sin pruebas no aparece: no prueba falta de señal.
Uso: internet_ookla.py <caché> -> fuentes/internet_ookla.json"""
import json,math,sys,time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import numpy as np,fsspec,pyarrow as pa,pyarrow.compute as pc,pyarrow.parquet as pq
from scipy.spatial import cKDTree
R=Path(__file__).resolve().parents[1]; W=Path(sys.argv[1]); W.mkdir(exist_ok=True,parents=True); D=json.loads((R/'fuentes/datos.json').read_text())['geometry']
U='https://ookla-open-data.s3.us-west-2.amazonaws.com/parquet/performance/type={t}/year={y}/quarter={q}/{y}-{m:02d}-01_performance_{t}_tiles.parquet'
K=111.2; P={}
for i,g in D.items():
    a,b,c,d=g['bounds']; m=max(c-a,d-b)/25000; XY=[]
    for r in g['rings']:
        q=np.array(r[0],float); s=np.linspace(0,1,9)[:,None,None]; z=(q[None]*(1-s)+np.roll(q,-1,0)[None]*s).reshape(-1,2); XY.append(np.stack([(a+z[:,0]*m)*K*math.cos(math.radians((b+d)/2)),(d-z[:,1]*m)*K],1))
    P[i]=(cKDTree(np.concatenate(XY)),math.cos(math.radians((b+d)/2)),(a,b,c,d))
def qk(s):
    x=y=0
    for c in s: n=int(c); x=x*2+(n&1); y=y*2+(n>>1)
    return x,y
def lee(k):
    t,y,q=k; f=W/f'{t}-{y}-{q}.json'
    if f.exists(): return k,json.loads(f.read_text())
    for n in range(3):
        try:
            F=pq.ParquetFile(fsspec.open(U.format(t=t,y=y,q=q,m=3*q-2),block_size=2**22).open()); j=F.schema_arrow.names.index('quadkey'); T=[]
            for g in range(F.num_row_groups):
                s=F.metadata.row_group(g).column(j).statistics
                if s is not None and s.has_min_max and (s.max<'0322' or s.min>='0330'): continue
                b=F.read_row_group(g,columns=['quadkey','avg_d_kbps','avg_u_kbps','avg_lat_ms','tests','devices']); qs=b['quadkey']; T.append(b.filter(pc.and_(pc.greater_equal(qs,'0322'),pc.less(qs,'0330'))))
            b=pa.concat_tables(T).to_pydict(); break
        except FileNotFoundError: return k,None
        except Exception as e:
            if n==2: raise
            time.sleep(3*(n+1))
    N=2**16; xy=np.array([qk(s) for s in b['quadkey']]); lon=(xy[:,0]+.5)/N*360-180; lat=np.degrees(np.arctan(np.sinh(np.pi*(1-2*(xy[:,1]+.5)/N)))); V=np.array([b[c] for c in('avg_d_kbps','avg_u_kbps','avg_lat_ms','tests','devices')],float); o={}
    for i,(tr,cs,(x0,y0,x1,y1)) in P.items():
        s=np.flatnonzero((lon>x0-.08)&(lon<x1+.08)&(lat>y0-.08)&(lat<y1+.08)); o[i]=None
        if not len(s): continue
        d,_=tr.query(np.stack([lon[s]*K*cs,lat[s]*K],1)); s=s[d<=5]
        if len(s): w=V[3,s]; o[i]=[round(float((V[0,s]*w).sum()/w.sum()/1000),1),round(float((V[1,s]*w).sum()/w.sum()/1000),1),round(float((V[2,s]*w).sum()/w.sum())),int(w.sum()),len(s),round(float(d.min()),2)]
    f.write_text(json.dumps(o)); return k,o
J=[(t,y,q) for y in range(2026,2019,-1) for q in(4,3,2,1) for t in('mobile','fixed')]
with ThreadPoolExecutor(2) as e: Q={f'{t}-{y}-{q}':o for (t,y,q),o in e.map(lee,J) if o is not None}
S=sorted({k.split('-',1)[1] for k in Q}); o={'fuente':'Speedtest by Ookla Global Fixed and Mobile Network Performance Maps','licencia':'CC BY-NC-SA 4.0','trimestres':S,'campos':['bajada_mbps','subida_mbps','latencia_ms','pruebas','cuadros','cuadro_mas_cercano_km'],'t':{i:{t:[Q.get(f'{t}-{s}',{}).get(i) for s in S] for t in('mobile','fixed')} for i in P}}
(R/'fuentes/internet_ookla.json').write_text(json.dumps(o,separators=(',',':'))); print(len(S),S[0],S[-1],{i:[v[t][-1] for t in v] for i,v in o['t'].items()})
