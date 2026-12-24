"""ESA WorldCover 2021 (CC BY 4.0) land cover, windowed reads from the public AWS bucket. Saves class codes (10=tree 20=shrub 30=grass 40=crop 50=built 60=bare 80=water 90=wetland)."""
import sys, math, pathlib, concurrent.futures as cf
import numpy as np, rasterio
from rasterio.windows import from_bounds
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from resorts import RESORTS
OUT = pathlib.Path(__file__).parent.parent/"data/raw/cover"; OUT.mkdir(parents=True, exist_ok=True)
def tiles(b):
    for la in range(int(b[0]//3)*3, int(b[2]//3)*3+1, 3):
        for lo in range(int(b[1]//3)*3, int(b[3]//3)*3+1, 3): yield la, lo
def get(j):
    k,tag,b,n=j; f=OUT/f"{k}_{tag}.npz"
    if f.exists(): return k,tag,"cached"
    out=np.zeros((n,n),np.uint8)
    for la,lo in tiles(b):
        s,w,nn,e=max(b[0],la),max(b[1],lo),min(b[2],la+3),min(b[3],lo+3)
        if s>=nn or w>=e: continue
        c0,c1=round((w-b[1])/(b[3]-b[1])*n),round((e-b[1])/(b[3]-b[1])*n); r0,r1=round((b[2]-nn)/(b[2]-b[0])*n),round((b[2]-s)/(b[2]-b[0])*n)
        with rasterio.open(f"/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{'N' if la>=0 else 'S'}{abs(la):02d}{'E' if lo>=0 else 'W'}{abs(lo):03d}_Map.tif") as ds:
            out[r0:r1,c0:c1]=ds.read(1,window=from_bounds(w,s,e,nn,ds.transform),out_shape=(r1-r0,c1-c0))
    np.savez_compressed(f,c=out,b=np.array(b)); u,c=np.unique(out,return_counts=True); return k,tag,dict(zip(u.tolist(),(c*100//out.size).tolist()))
def box(b,km=None):
    if km is None: return b[0]-.005,b[1]-.006,b[2]+.005,b[3]+.006
    la,lo=(b[0]+b[2])/2,(b[1]+b[3])/2; m=km/111.2; q=m/math.cos(math.radians(la)); return la-m,lo-q,la+m,lo+q
with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"), cf.ThreadPoolExecutor(4) as ex:
    for r in ex.map(get,[(k,t,box(r["bbox"],km),n) for k,r in RESORTS.items() for t,km,n in (("core",None,1024),("mid",21.5,2800 if k=="yangming" else 1400))]): print(*r,flush=True)
