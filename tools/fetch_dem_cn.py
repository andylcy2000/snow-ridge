"""Copernicus GLO-30 elevation (ESA, free and open) for resorts outside Japan, windowed reads from the public AWS bucket -> data/raw/cop/<resort>_<core|mid|far>.npz"""
import sys, math, pathlib, concurrent.futures as cf
import numpy as np, rasterio
from rasterio.windows import from_bounds
from rasterio.enums import Resampling
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from resorts import RESORTS
OUT = pathlib.Path(__file__).parent.parent/"data/raw/cop"; OUT.mkdir(parents=True, exist_ok=True)
def one(j):
    la,lo,b,n,out=j; s,w,nn,e=max(b[0],la),max(b[1],lo),min(b[2],la+1),min(b[3],lo+1)
    if s>=nn or w>=e: return
    c0,c1=round((w-b[1])/(b[3]-b[1])*n),round((e-b[1])/(b[3]-b[1])*n); r0,r1=round((b[2]-nn)/(b[2]-b[0])*n),round((b[2]-s)/(b[2]-b[0])*n)
    if c1<=c0 or r1<=r0: return
    k=f"Copernicus_DSM_COG_10_{'N' if la>=0 else 'S'}{abs(la):02d}_00_{'E' if lo>=0 else 'W'}{abs(lo):03d}_00_DEM"
    try: ds=rasterio.open(f"/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/{k}/{k}.tif")
    except rasterio.errors.RasterioIOError as e:
        if "404" not in str(e) and "does not exist" not in str(e): raise
        print("no tile (sea)",k); out[r0:r1,c0:c1]=0; return
    with ds:
        out[r0:r1,c0:c1]=ds.read(1,window=from_bounds(w,s,e,nn,ds.transform),out_shape=(r1-r0,c1-c0),resampling=Resampling.bilinear)
if __name__=="__main__":
    key=sys.argv[1] if len(sys.argv)>1 else "jiangjun"; b=RESORTS[key]["bbox"]; la,lo=(b[0]+b[2])/2,(b[1]+b[3])/2
    def box(km): m=km/111.2; q=m/math.cos(math.radians(la)); return la-m,lo-q,la+m,lo+q
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"), cf.ThreadPoolExecutor(6) as ex:
        for tag,bb,n in (("core",(b[0]-.01,b[1]-.01,b[2]+.01,b[3]+.01),0),("mid",box(22.5),1600),("far",box(85),1200)):
            f=OUT/f"{key}_{tag}.npz"
            if f.exists(): print(tag,"cached"); continue
            n=n or round((bb[2]-bb[0])*3600); out=np.full((n,n),np.nan,np.float32)
            list(ex.map(one,[(a,o,bb,n,out) for a in range(math.floor(bb[0]),math.floor(bb[2])+1) for o in range(math.floor(bb[1]),math.floor(bb[3])+1)]))
            np.savez_compressed(f,h=out,b=np.array(bb)); print(tag,out.shape,float(np.nanmin(out)),float(np.nanmax(out)),"missing",int(np.isnan(out).sum()),flush=True)
