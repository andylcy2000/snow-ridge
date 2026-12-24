"""Download GSI (国土地理院) elevation + aerial photo tiles into data/raw/tiles."""
import sys, math, pathlib, urllib.request, urllib.error, concurrent.futures as cf
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from resorts import RESORTS
OUT = pathlib.Path(__file__).parent.parent/"data/raw/tiles"
def t(lat, lon, z):
    n = 2**z; return (lon+180)/360*n, (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
def rng(b, z):
    x0,y1 = t(b[0],b[1],z); x1,y0 = t(b[2],b[3],z)
    return [(z,x,y) for x in range(int(x0),int(x1)+1) for y in range(int(y0),int(y1)+1)]
def get(j):
    layer,ext,(z,x,y) = j; f = OUT/layer/str(z)/f"{x}_{y}.{ext}"
    if f.exists(): return "cached"
    f.parent.mkdir(parents=True, exist_ok=True)
    for i in range(3):
        try:
            d = urllib.request.urlopen(urllib.request.Request(f"https://cyberjapandata.gsi.go.jp/xyz/{layer}/{z}/{x}/{y}.{ext}", headers={"User-Agent":"ski-terrain-prototype/0.1"}), timeout=20).read()
            f.write_bytes(d); return "ok"
        except urllib.error.HTTPError as e:
            if e.code == 404: f.write_bytes(b""); return "none"
        except Exception: pass
    return "FAIL"
jobs = {}
ONLY = sys.argv[1:]
for k,r in RESORTS.items():
    if k=="jiangjun" or (ONLY and k not in ONLY): continue
    b = r["bbox"]; c = ((b[0]+b[2])/2,(b[1]+b[3])/2)
    pad = lambda km: (c[0]-km/111.2, c[1]-km/111.2/math.cos(math.radians(c[0])), c[0]+km/111.2, c[1]+km/111.2/math.cos(math.radians(c[0])))
    bb = (b[0]-.004,b[1]-.005,b[2]+.004,b[3]+.005)
    for q in rng(bb,15): jobs["dem5a_png","png",q]=jobs["dem5b_png","png",q]=jobs["seamlessphoto","jpg",q]=1
    for q in rng(bb,14): jobs["dem_png","png",q]=1
    for q in rng(pad(21),12): jobs["dem_png","png",q]=1
    for q in rng(pad(82),10): jobs["dem_png","png",q]=1
import collections
print(len(jobs),"tiles")
with cf.ThreadPoolExecutor(8) as ex: res = list(ex.map(get, jobs))
print(collections.Counter((j[0],j[2][0],r) for j,r in zip(jobs,res)))
