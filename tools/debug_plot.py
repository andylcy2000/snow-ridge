import sys; sys.path.insert(0,sys.argv[2]); from geo import *; from PIL import ImageDraw,ImageFont
k=sys.argv[1]; out=sys.argv[3]; fr=Frame(k); el=ski(k)
crop=[float(v) for v in sys.argv[4].split(",")] if len(sys.argv)>4 else None
P=[e for e in el if e.get("tags",{}).get("piste:type") in("downhill","connection") and e["type"]=="way"]
L=[e for e in el if "aerialway" in e.get("tags",{}) and e["type"]=="way" and e["tags"]["aerialway"] not in("pylon","station","zip_line")]
allx=np.concatenate([fr.xz([p["lat"] for p in e["geometry"]],[p["lon"] for p in e["geometry"]])[0] for e in P+L]); allz=np.concatenate([fr.xz([p["lat"] for p in e["geometry"]],[p["lon"] for p in e["geometry"]])[1] for e in P+L])
x0,x1,z0,z1 = crop or (allx.min()-80,allx.max()+80,allz.min()-80,allz.max()+80)
s=1900/max(x1-x0,z1-z0); nx,nz=int((x1-x0)*s),int((z1-z0)*s); X,Z,la,lo=grid(fr,(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,nx,nz)
im=Image.fromarray(np.clip(sample("seamlessphoto","jpg",15,la,lo,dem=False)*1.0,0,255).astype(np.uint8)); d=ImageDraw.Draw(im); f=ImageFont.truetype("C:/Windows/Fonts/YuGothM.ttc",15)
col={"novice":(90,255,90),"easy":(90,255,90),"intermediate":(255,80,80),"advanced":(255,255,0),"expert":(255,0,255)}
def pts(e):
    x,z=fr.xz([p["lat"] for p in e["geometry"]],[p["lon"] for p in e["geometry"]]); return [((a-x0)*s,(b-z0)*s) for a,b in zip(x,z)]
def lab(p,t,c): d.text(p,t,font=f,fill=c,stroke_width=2,stroke_fill=(0,0,0))
for e in L:
    q=pts(e); d.line(q,fill=(80,200,255),width=2); lab(q[len(q)//2],(e["tags"].get("name") or "?")[:10],(120,220,255))
for i,e in enumerate(P):
    q=pts(e); d.line(q,fill=col.get(e["tags"].get("piste:difficulty"),(255,255,255)),width=3); n=e["tags"].get("piste:name") or e["tags"].get("name"); m=q[len(q)//2]; lab((m[0]+4,m[1]-8),f"{i}"+(":"+n.replace("コース","").replace("ゲレンデ","") if n else ""),(255,255,255) if n else (255,180,60))
im.save(out,quality=88); print(k,len(P),im.size)
