"""Taiwan orthophoto (內政部國土測繪中心 PHOTO2) of one resort at zoom 16 -> data/raw/tw/<key>.jpg; used only to tell fir stands from bamboo grass."""
import sys, math, io, pathlib, urllib.request, concurrent.futures as cf
from PIL import Image
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from resorts import RESORTS
OUT = pathlib.Path(__file__).parent.parent/"data/raw/tw"; OUT.mkdir(parents=True, exist_ok=True); Z=16
def tx(la,lo): n=2**Z*256; return (lo+180)/360*n,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
def get(j):
    for i in range(4):
        try: return j,urllib.request.urlopen(urllib.request.Request(f"https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{Z}/{j[1]}/{j[0]}",headers={"User-Agent":"ski-terrain-prototype/0.1"}),timeout=20).read()
        except Exception as e: err=e
    raise err
key=sys.argv[1]; s,w,n,e=RESORTS[key]["bbox"]; (x0,y0),(x1,y1)=tx(n,w),tx(s,e); a,b,c,d=int(x0//256),int(y0//256),int(x1//256),int(y1//256)
im=Image.new("RGB",((c-a+1)*256,(d-b+1)*256))
with cf.ThreadPoolExecutor(6) as ex:
    for j,q in ex.map(get,[(x,y) for x in range(a,c+1) for y in range(b,d+1)]): im.paste(Image.open(io.BytesIO(q)).convert("RGB"),((j[0]-a)*256,(j[1]-b)*256))
im.save(OUT/f"{key}_{Z}_{a}_{b}.jpg",quality=92); print(im.size)
