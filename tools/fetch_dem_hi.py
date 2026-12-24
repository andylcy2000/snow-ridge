"""High-resolution bare-ground elevation for the Alpine and US resorts -> data/raw/cop/<resort>_hi.npz (lat/lon grid, about 4 m).
zermatt: swissALTI3D (swisstopo), Italian side filled with Copernicus; chamonix: RGE ALTI (IGN); jackson, palisades: 3DEP (USGS).
verbier, wengen: swissALTI3D; alpedhuez, courchevel: RGE ALTI; stanton: ALS-DTM 1 m (BEV, Austria); whistler: HRDEM mosaic (Natural Resources Canada); cortina, etna: TINITALY 1.1 (INGV); narvik: NHM DTM (Kartverket); treble: NZ DEM 1 m (LINZ); avoriaz: RGE ALTI west of the border, swissALTI3D east of it; vail, snowmass, alta, bigsky: 3DEP."""
import sys, json, math, pathlib, concurrent.futures as cf, urllib.request, time
import numpy as np, rasterio
from rasterio.io import MemoryFile
from rasterio.windows import from_bounds
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from resorts import RESORTS
OUT = pathlib.Path(__file__).parent.parent/"data/raw/cop"; OUT.mkdir(parents=True, exist_ok=True)
def get(u,n=4):
    for i in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"ski-terrain-prototype/0.1"}),timeout=60).read()
        except Exception as e: err=e; time.sleep(2*2**i)
    raise err
key=sys.argv[1]; b=RESORTS[key]["bbox"]; b=(b[0]-.004,b[1]-.005,b[2]+.004,b[3]+.005); f=OUT/f"{key}_hi.npz"
my=111200; mx=my*math.cos(math.radians((b[0]+b[2])/2)); nz=round((b[2]-b[0])*my/4); nx=round((b[3]-b[1])*mx/4); out=np.full((nz,nx),np.nan,np.float32)
if key in("chamonix","alpedhuez","courchevel","avoriaz"):
    T=8; job=[(i,j) for i in range(T) for j in range(T)]
    def one(q):
        i,j=q; r0,r1=i*nz//T,(i+1)*nz//T; c0,c1=j*nx//T,(j+1)*nx//T; bb=(b[2]-r1/nz*(b[2]-b[0]),b[1]+c0/nx*(b[3]-b[1]),b[2]-r0/nz*(b[2]-b[0]),b[1]+c1/nx*(b[3]-b[1]))
        d=get(f"https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES&STYLES=normal&CRS=EPSG:4326&BBOX={bb[0]},{bb[1]},{bb[2]},{bb[3]}&WIDTH={c1-c0}&HEIGHT={r1-r0}&FORMAT=image/x-bil;bits=32")
        a=np.frombuffer(d,"<f4").reshape(r1-r0,c1-c0).copy(); a[a<-50]=np.nan; out[r0:r1,c0:c1]=a
    with cf.ThreadPoolExecutor(6) as ex: list(ex.map(one,job))
if key in("chamonix","alpedhuez","courchevel"): pass
elif key in("zermatt","verbier","wengen","avoriaz"):
    fr_=out
    u=f"https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissalti3d/items?bbox={b[1]},{b[0]},{b[3]},{b[2]}&limit=100"; best={}
    while u:
        d=json.loads(get(u))
        for it in d["features"]:
            y,k=it["id"].split("_")[1:]; h=[a["href"] for n,a in it["assets"].items() if n.endswith(".tif") and "_2_2056" in n]
            if h and (k not in best or y>best[k][0]): best[k]=(y,h[0])
        u=next((l["href"] for l in d["links"] if l["rel"]=="next"),None)
    print("tiles",len(best),flush=True)
    def one(kv):
        k,(y,h)=kv
        with MemoryFile(get(h)) as m, m.open() as ds: a=ds.read(1).astype(np.float32); a[a<-50]=np.nan; return k,a
    E=[int(k.split("-")[0]) for k in best]; N=[int(k.split("-")[1]) for k in best]; e0,n1=min(E),max(N)+1; big=np.full(((n1-min(N))*500,(max(E)+1-e0)*500),np.nan,np.float32)
    with cf.ThreadPoolExecutor(8) as ex:
        for k,a in ex.map(one,best.items()): e,n=map(int,k.split("-")); r=(n1-n-1)*500; c=(e-e0)*500; big[r:r+500,c:c+500]=a
    from scipy import ndimage as ndi
    la=b[2]-(np.arange(nz)+.5)/nz*(b[2]-b[0]); lo=b[1]+(np.arange(nx)+.5)/nx*(b[3]-b[1]); LO,LA=np.meshgrid(lo,la); p=(LA*3600-169028.66)/1e4; l=(LO*3600-26782.5)/1e4  # swisstopo's approximate WGS84 -> LV95 formulas (about 1 m)
    x=2600072.37+211455.93*l-10938.51*l*p-.36*l*p*p-44.54*l**3; y=1200147.07+308807.95*p+3745.25*l*l+76.63*p*p-194.56*l*l*p+119.79*p**3
    s=2; r=(n1*1000-y)/s-.5; c=(x-e0*1000)/s-.5; w=np.isfinite(big); k=ndi.map_coordinates(w.astype(np.float32),[r,c],order=1,cval=0); v=ndi.map_coordinates(np.nan_to_num(big),[r,c],order=1,cval=0); out=np.where(k>.999,v/np.maximum(k,1e-3),fr_).astype(np.float32)
elif key in("stanton","whistler"):
    from rasterio.vrt import WarpedVRT
    from rasterio.transform import from_bounds as fb
    from rasterio.warp import transform_bounds
    def rd(u):
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",GDAL_HTTP_MULTIRANGE="YES"), rasterio.open("/vsicurl/"+u) as ds, WarpedVRT(ds,crs="EPSG:4326",transform=fb(b[1],b[0],b[3],b[2],nx,nz),width=nx,height=nz,resampling=rasterio.enums.Resampling.bilinear,nodata=-9999) as v: a=v.read(1).astype(np.float32); a[a<-50]=np.nan; return a
    if key=="stanton":
        q=transform_bounds("EPSG:4326","EPSG:3035",b[1],b[0],b[3],b[2]); L=sorted({(int(n//50000)*50000,int(e//50000)*50000) for n in(q[1],q[3]) for e in(q[0],q[2])}); L=[f"https://data.bev.gv.at/download/ALS/DTM/20240915/ALS_DTM_CRS3035RES50000mN{n}E{e}.tif" for n,e in L]
    else: L=["https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/2_4-mosaic-1m-dtm.tif"]
    for u in L: a=rd(u); k=np.isfinite(a)&~np.isfinite(out); out[k]=a[k]; print(u[-50:],"%.2f"%k.mean(),flush=True)
elif key in("cortina","etna"):
    d=get(f"http://tinitaly.pi.ingv.it/TINItaly_1_1/wcs?service=WCS&version=1.0.0&request=GetCoverage&coverage=TINItaly_1_1:tinitaly_dem&crs=EPSG:4326&bbox={b[1]},{b[0]},{b[3]},{b[2]}&width={nx}&height={nz}&format=GeoTIFF")
    with MemoryFile(d) as m, m.open() as ds: a=ds.read(1,window=from_bounds(b[1],b[0],b[3],b[2],ds.transform),out_shape=(nz,nx),resampling=rasterio.enums.Resampling.bilinear).astype(np.float32); a[a<-50]=np.nan; out[:]=a  # the server answers with a wider box than asked for: cut by its own georeference
elif key=="narvik":
    d=get(f"https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25833?service=WCS&version=1.0.0&request=GetCoverage&coverage=nhm_dtm_topo_25833&crs=EPSG:4326&bbox={b[1]},{b[0]},{b[3]},{b[2]}&width={nx}&height={nz}&format=GeoTIFF")
    with MemoryFile(d) as m, m.open() as ds: print(ds.shape,ds.bounds,ds.nodata); a=ds.read(1).astype(np.float32); a[(a<-50)|(a>2500)]=np.nan; out[:]=a
elif key=="treble":
    from rasterio.vrt import WarpedVRT
    from rasterio.transform import from_bounds as fb
    for c in("new-zealand/dem_1m/2193/","new-zealand-contour/dem_8m/2193/"):  # lidar first, the national 8 m grid where there is none
        c="https://nz-elevation.s3.ap-southeast-2.amazonaws.com/new-zealand/"+c
        L=[l["href"].split("/")[-1] for l in json.loads(get(c+"collection.json"))["links"] if l["rel"]=="item"]
        def box(n):
            try: q=json.loads(get(c+n)); return n,q["bbox"],next(a["href"] for a in q["assets"].values() if a["href"].endswith((".tif",".tiff"))).split("/")[-1]
            except Exception: return None
        with cf.ThreadPoolExecutor(12) as ex: T=[t for t in ex.map(box,L) if t and t[1][0]<b[3] and t[1][2]>b[1] and t[1][1]<b[2] and t[1][3]>b[0]]
        for n,_,h in T:
            with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"), rasterio.open("/vsicurl/"+c+h) as ds, WarpedVRT(ds,crs="EPSG:4326",transform=fb(b[1],b[0],b[3],b[2],nx,nz),width=nx,height=nz,resampling=rasterio.enums.Resampling.bilinear,nodata=-9999) as v: a=v.read(1).astype(np.float32); a[a<-50]=np.nan
            k=np.isfinite(a)&~np.isfinite(out); out[k]=a[k]; print(c[-22:],h,"%.2f"%k.mean(),flush=True)
        if np.isfinite(out).all(): break
else:
    from concurrent.futures import ThreadPoolExecutor
    for n0 in range(math.floor(b[0])+1,math.floor(b[2])+2):  # every 1 degree tile the box touches (Snowmass lies across 107 W)
        for w0 in range(math.floor(-b[3])+1,math.floor(-b[1])+2):
            u=f"/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n{n0:02d}w{w0:03d}/USGS_13_n{n0:02d}w{w0:03d}.tif"
            s_,w_,n_,e_=max(b[0],n0-1),max(b[1],-w0),min(b[2],n0),min(b[3],-w0+1); r0,r1=round((b[2]-n_)/(b[2]-b[0])*nz),round((b[2]-s_)/(b[2]-b[0])*nz); c0,c1=round((w_-b[1])/(b[3]-b[1])*nx),round((e_-b[1])/(b[3]-b[1])*nx)
            if r1<=r0 or c1<=c0: continue
            with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"), rasterio.open(u) as ds: out[r0:r1,c0:c1]=ds.read(1,window=from_bounds(w_,s_,e_,n_,ds.transform),out_shape=(r1-r0,c1-c0),resampling=rasterio.enums.Resampling.cubic)
    # 1 m lidar where the survey covers it (cloud-optimised files, so only an overview of the window is read)
    P="/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/"
    if key not in("palisades","jackson"):
        q=json.loads(get(f"https://tnmaccess.nationalmap.gov/api/v1/products?datasets=Digital%20Elevation%20Model%20(DEM)%201%20meter&bbox={b[1]},{b[0]},{b[3]},{b[2]}&prodFormats=GeoTIFF&max=60&outputFormat=JSON"))["items"]; q.sort(key=lambda i:i.get("publicationDate","")); it=["/vsicurl/"+i["downloadURL"] for i in q]; print("1 m tiles",len(it),flush=True)
    else: it=[P+f"CA_SierraNevada_B22/TIFF/USGS_1M_10_{t}_CA_SierraNevada_B22.tif" for t in("x73y433","x73y434","x73y435","x74y434","x74y435")] if key=="palisades" else [P+f"WY_North_Converse_2020_D20/TIFF/USGS_1M_12_{t}_WY_North_Converse_2020_D20.tif" for t in("x50y483","x51y482","x51y483")]+[P+f"WY_GrandTetonNP_D22/TIFF/USGS_1M_12_{t}_WY_GrandTetonNP_D22.tif" for t in("x50y483","x51y483")]
    from rasterio.vrt import WarpedVRT
    from rasterio.transform import from_bounds as fb
    def one(q):
        try:
            with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"), rasterio.open(q) as ds, WarpedVRT(ds,crs="EPSG:4326",transform=fb(b[1],b[0],b[3],b[2],nx,nz),width=nx,height=nz,resampling=rasterio.enums.Resampling.bilinear,nodata=-9999) as v: return v.read(1)
        except Exception as e: print("skip",q[-60:],str(e)[:90],flush=True)
    base=out.copy()
    with cf.ThreadPoolExecutor(6) as ex:
        for a in ex.map(one,it):
            if a is not None: ok=(a>0)&(abs(a-base)<60); out[ok]=a[ok]; print("lidar share %.2f"%ok.mean(),flush=True)
np.savez_compressed(f,h=out,b=np.array(b)); print(key,out.shape,float(np.nanmin(out)),float(np.nanmax(out)),"missing %.3f"%np.isnan(out).mean(),flush=True)
