"""陽明山: ski runs along the real hiking trails and mountain roads of Yangmingshan National Park (OSM geometry, elevations from the DEM)."""
A,B,C,D,E="七星山","大屯山・二子坪","面天山・向天山","擎天崗・冷水坑","車道"
# name, level, surface, via points through the trail / road network (m east, south of the map centre) or ("line",...), smoothing (m), zone, width
R=[("七星山主峰往小油坑",3,"g",[(1506,365),(910,-308)],10,A,16),
 ("七星山東峰往冷水坑",3,"g",[(1721,497),(2490,1000)],10,A,16),
 ("七星山苗圃線",3,"u",[(1506,365),(860,1740)],10,A,14),
 ("夢幻湖步道往冷水坑",1,"g",[(2215,690),(2502,900)],10,A,14),
 ("大屯主峰往鞍部",4,"u",[(-1640,-540),(-945,-1010)],10,B,14),
 ("大屯山車道",1,"g",[(-1590,-95),(-1330,-1320)],6,B,14),
 ("大屯連峰 主峰往南峰鞍部",4,"u",[(-1610,-85),(-1919,243)],10,B,14),
 ("大屯連峰 南峰往西峰鞍部",4,"u",[(-2098,460),(-2330,380)],8,B,14),
 ("大屯西峰往面天坪",4,"u",[(-2517,325),(-3050,360)],8,B,14),
 ("二子坪步道",1,"g",[(-1345,-1320),(-2430,-440)],8,B,14),
 ("面天山往面天坪",3,"u",[(-3380,-20),(-3040,250)],8,C,16),
 ("向天山往向天池",3,"u",[(-3610,123),(-3890,215)],8,C,18),
 ("面天坪往清天宮",3,"g",[(-3060,340),(-3800,1545)],10,C,14),
 ("向天池往興福寮",3,"u",[(-3960,120),(-4600,870)],10,C,14),
 ("向天池天元宮線",3,"u",[(-3960,-40),(-5050,-1030)],10,C,14),
 ("擎天崗草原大坡",2,"g",("line",(3640,1535),(3700,1440),(3760,1345),(3830,1262),(3890,1200)),0,D,46),
 ("擎天崗環狀步道",1,"g",[(3600,1420),(3980,870)],8,D,18),
 ("冷擎步道 擎天崗往冷水坑",1,"g",[(3455,830),(2620,870)],8,D,14),
 ("絹絲瀑布步道",2,"g",[(3500,800),(2375,2490)],10,D,14),
 ("魚路古道 城門往大油坑",3,"g",[(3985,850),(4720,-440)],10,D,14),
 ("竹篙山往竹篙嶺",3,"u",[(3468,1745),(3750,2790)],10,D,16),
 ("石梯嶺往擎天崗",2,"g",[(4940,1479),(4060,1080)],10,D,14),
 ("巴拉卡公路 鞍部往三芝",1,"g",[(-935,-1010),(-3100,-2700)],6,E,14),
 ("小油坑往竹子湖",2,"g",[(893,-400),(176,690)],6,E,14),
 ("陽金公路 小油坑橋往馬槽",1,"g",[(570,-233),(2571,-423)],6,E,14),
 ("陽金公路 竹子湖往前山公園",1,"g",[(176,690),(120,2120)],6,E,14),
 ("菁山路 冷水坑往菁山",1,"g",[(2530,900),(2320,2480)],6,E,14),
 ("小觀音山戰備道",1,"g",[(200,-1440),(-835,-985)],6,E,14),
 ("中正山親山步道",3,"g",[(-2255,1785),(-2300,2640)],10,E,14)]
WIDTH={("yangming",r[0]):r[6] for r in R}
ROADS=tuple(r[0] for r in R)
FILES=("yangming_trails.json","yangming_ctx.json")
MARK={428388975:"st_xyk",263304463:"st_qtg",263306102:"st_lsk",431538700:"st_ezp",220903969:"bunker",220903971:"bunker",512239989:"bunker",1009210792:"bunker",1026266658:"bunker",409238691:"bunker",524534330:"pavilion"}
SKIP=()
# kind, lat/lon given here as local metres (x east, z south), heading of the front (deg from north, clockwise), radius of the levelled pad (or w,d)
POINT=[("gate",3974,841,20,3),("shrine",3665,768,200,2.5),("reflector",-3407,-17,200,6),("reflector",-3387,-29,200,6),("vor",-1556,-118,270,13),("deck",-1587,-67,160,(16,10)),
 ("bridge",2739,838,154.7,3),("pavilion",-2392,-410,40,4),("pavilion",-1540,-1405,200,4),
 ("post",1511,360,200,2,"七星山主峰","1120"),("post",1721,497,150,2,"七星山東峰","1107"),("post",-1640,-528,200,2,"大屯山主峰","1092"),("post",-2098,460,200,2,"大屯山南峰","957"),("post",-2509,329,220,2,"大屯山西峰","982"),
 ("post",-3363,-32,180,2,"面天山","977"),("post",-3610,123,200,2,"向天山","949"),("post",3596,635,180,2,"擎天崗","770"),("post",3468,1740,180,2,"竹篙山","830")]

# steaming ground: x, z, radius of the bare area (m), strength of the plume
VENTS=[(948,-97,150,1.0),(985,-30,90,.7),(905,-150,70,.6),(1056,306,45,.25),(1080,176,45,.3),(1094,205,40,.2),(2400,-465,90,.5),(4231,161,170,.9),(4183,217,120,.6),(5010,-2025,80,.6),(5082,-2107,60,.4),(4986,-1993,50,.4),(436,961,30,.2),(687,1047,30,.2)]
# lakes drawn as real water: OSM id -> kind (0 clear mountain pond, 1 milky sulphur water) and name shown on the map
LAKES={220903963:(1,"牛奶湖"),230730606:(0,"夢幻湖"),132881337:(0,"向天池"),230730614:(0,"二子坪"),230730618:(0,""),230730615:(0,"大屯自然公園"),132882739:(0,"七星池"),235179599:(0,""),235179601:(0,""),516071408:(0,"冷水坑生態池"),457433100:(0,""),338995791:(0,""),338995817:(0,"")}
# taller landmarks labelled on the horizon: name, x, z, height
CITY=[("台北101",2625,15514,508),("台北南山廣場(微風南山)",2905,15463,272),("國泰置地廣場(微風信義)",2857,14790,212),("新光摩天大樓",-2337,14180,244),("觀音山",-11296,4226,616)]
def photo(raw,la,lo):  # NLSC orthophoto resampled to the terrain grid: brightness and red minus green
    import numpy as np; from scipy import ndimage as ndi; from PIL import Image; from geo import tilexy
    f=next((raw/"tw").glob("yangming_*.jpg")); _,z,a,b=f.stem.split("_"); im=np.asarray(Image.open(f)).astype(np.float32); u,v=tilexy(la,lo,int(z)); c=[v-int(b)*256-.5,u-int(a)*256-.5]
    r,g,q=[ndi.map_coordinates(ndi.gaussian_filter(im[...,i],2.2),c,order=1,mode="nearest") for i in range(3)]; return (r+g+q)/3,r-g
def city(raw,fr,out,cover,ground):
    """Taipei basin as boxes: every OSM building that carries a height or a number of floors, and small blocks where the satellite cover says built-up but no such building is mapped."""
    import json, re, numpy as np
    from PIL import Image, ImageDraw
    rows={}
    for f in sorted(raw.glob("yangming_tall*.json")):
        for e in json.load(open(f,encoding="utf8"))["elements"]:
            t=e.get("tags",{}); b=e.get("bounds")
            if not b or t.get("building") in("roof","no"): continue
            m=re.match(r"[\d.]+",t.get("height","")); l=re.match(r"\d+",t.get("building:levels","")); h=float(m[0]) if m else int(l[0])*3.2+1.5 if l else 0
            x,z=fr.xz((b["minlat"]+b["maxlat"])/2,(b["minlon"]+b["maxlon"])/2); w,d=(b["maxlon"]-b["minlon"])*fr.mx,(b["maxlat"]-b["minlat"])*fr.my
            if not 3<h<330 or min(w,d)<4 or max(w,d)>420: continue
            if any(abs(x-c[1])<75 and abs(z-c[2])<75 and h>100 for c in CITY) or abs(x)<fr.W/2 and abs(z)<fr.H/2: continue
            k=.9 if min(w,d)<40 else .8; rows[(e["type"],e["id"])]=(x,z,w*k,d*k,h)
    A=np.array(list(rows.values())); n0=len(A); half=21000; g=15; N=2*half//g; occ=Image.new("L",(N,N)); dr=ImageDraw.Draw(occ); P=lambda x,z:((x+half)/g,(z+half)/g)
    for x,z,w,d,_ in A: dr.rectangle((*P(x-w/2-6,z-d/2-6),*P(x+w/2+6,z+d/2+6)),fill=1)
    for e in json.load(open(raw/"yangming_cityroads.json",encoding="utf8"))["elements"]:
        if "geometry" in e: x,z=fr.xz([p["lat"] for p in e["geometry"]],[p["lon"] for p in e["geometry"]]); dr.line([P(float(a),float(b)) for a,b in zip(x,z)],fill=1,width=2)
    occ=np.asarray(occ)>0; rng=np.random.default_rng(5); ex=[]; st=3; loc=None
    from scipy import ndimage as ndi
    hm=Image.new("F",(N,N)); dh=ImageDraw.Draw(hm); ho=Image.new("F",(N,N)); do=ImageDraw.Draw(ho)
    for x,z,w,d,h in A: i=P(x,z); dh.rectangle((i[0]-2,i[1]-2,i[0]+2,i[1]+2),fill=float(min(h,60))); do.rectangle((i[0]-2,i[1]-2,i[0]+2,i[1]+2),fill=1.)
    mh=ndi.gaussian_filter(np.asarray(hm),14)/(ndi.gaussian_filter(np.asarray(ho),14)+.02)
    for i in range(0,N-1,st):
        for j in range(0,N-1,st):
            x,z=(j+1.5)*g-half,(i+1.5)*g-half
            if occ[i:i+3,j:j+3].mean()>.34 or (abs(x)<fr.W/2+60 and abs(z)<fr.H/2+60) or cover(x,z)<.55 or ground(x,z)>260: continue
            if rng.random()<.12: continue
            m=max(9,min(34,mh[i,j])); ex.append((x+rng.uniform(-6,6),z+rng.uniform(-6,6),rng.uniform(20,37),rng.uniform(20,37),m*rng.uniform(.55,1.25)))
    B=np.vstack([A,np.array(ex)]); y=np.array([ground(x,z) for x,z in B[:,:2]]); o=np.stack([B[:,0],B[:,1],B[:,2]*10,B[:,3]*10,B[:,4]*10,y*10],-1).round().astype("<i2"); o.tofile(out); print("city boxes: mapped",n0,"filled in",len(ex),"tallest",A[:,4].max())
    return len(o)
