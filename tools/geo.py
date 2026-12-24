"""Shared geo helpers: tile mosaics, local metric frame (x east, z south, metres)."""
import math, pathlib, sys, io, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from resorts import RESORTS
ROOT = pathlib.Path(__file__).parent.parent; RAW = ROOT/"data/raw"; T = RAW/"tiles"
class Frame:
    def __init__(s, key):
        b = RESORTS[key]["bbox"]; s.bbox=b; s.lat=(b[0]+b[2])/2; s.lon=(b[1]+b[3])/2; p=math.radians(s.lat)
        s.my = 111132.95-559.85*math.cos(2*p)+1.175*math.cos(4*p); s.mx = 111412.84*math.cos(p)-93.5*math.cos(3*p)
        s.W = (b[3]-b[1])*s.mx; s.H = (b[2]-b[0])*s.my
    def xz(s, lat, lon): return (np.asarray(lon)-s.lon)*s.mx, -(np.asarray(lat)-s.lat)*s.my
    def ll(s, x, z): return s.lat-np.asarray(z)/s.my, s.lon+np.asarray(x)/s.mx
def tilexy(lat, lon, z):
    n=2**z; la=np.radians(lat)
    return (lon+180)/360*n*256, (1-np.arcsinh(np.tan(la))/math.pi)/2*n*256
def dec(im):
    a=np.asarray(im.convert("RGB")).astype(np.int64); v=a[...,0]*65536+a[...,1]*256+a[...,2]
    h=np.where(v<2**23, v*.01, (v-2**24)*.01); return np.where(v==2**23, np.nan, h).astype(np.float32)
def mosaic(layer, ext, z, x0,x1,y0,y1, dem=True):
    out = np.full(((y1-y0+1)*256,(x1-x0+1)*256),np.nan,np.float32) if dem else np.zeros(((y1-y0+1)*256,(x1-x0+1)*256,3),np.uint8)
    for x in range(x0,x1+1):
        for y in range(y0,y1+1):
            f=T/layer/str(z)/f"{x}_{y}.{ext}"
            if f.exists() and f.stat().st_size:
                im=Image.open(f); d=dec(im) if dem else np.asarray(im.convert("RGB"))
                out[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=d
    return out
def sample(layer, ext, z, lat, lon, dem=True, order=1):
    px,py=tilexy(lat,lon,z); px=px-.5; py=py-.5
    x0,x1,y0,y1=int(px.min()//256),int((px.max()+1)//256),int(py.min()//256),int((py.max()+1)//256)
    m=mosaic(layer,ext,z,x0,x1,y0,y1,dem); c=[py-y0*256,px-x0*256]
    if dem:  # NaN-aware linear
        w=np.isfinite(m).astype(np.float32); v=ndi.map_coordinates(np.nan_to_num(m),c,order=1,mode="nearest"); k=ndi.map_coordinates(w,c,order=1,mode="nearest")
        return np.where(k>.99, v/np.maximum(k,1e-3), np.nan)
    return np.stack([ndi.map_coordinates(m[...,i].astype(np.float32),c,order=1,mode="nearest") for i in range(3)],-1)
def grid(fr, cx, cz, w, h, nx, nz):
    x=cx-w/2+np.arange(nx)*w/(nx-1); z=cz-h/2+np.arange(nz)*h/(nz-1); X,Z=np.meshgrid(x,z); return X,Z,*fr.ll(X,Z)
def core_dem(fr, W, H, nx, nz):
    X,Z,la,lo=grid(fr,0,0,W,H,nx,nz)
    base=sample("dem_png","png",14,la,lo); base=np.nan_to_num(base,nan=0)
    out=base.copy(); 
    for L in ("dem5b_png","dem5a_png"):
        h=sample(L,"png",15,la,lo); ok=np.isfinite(h); 
        if not ok.any(): continue
        w=np.clip(ndi.distance_transform_edt(ok)/12,0,1); out=out*(1-w)+np.where(ok,h,0)*w
    return out.astype(np.float32)
def shade(h, cell, az=315, alt=40):
    gy,gx=np.gradient(h,cell); a=math.radians(360-az+90); e=math.radians(alt); s=np.arctan(np.hypot(gx,gy)); asp=np.arctan2(gy,-gx)
    return np.clip(math.sin(e)*np.cos(s)+math.cos(e)*np.sin(s)*np.cos(a-asp),0,1)
def ski(key): return json.load(open(RAW/f"{key}_ski.json",encoding="utf8"))["elements"]
