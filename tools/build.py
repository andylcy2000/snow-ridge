"""Build web/data/<resort>/: height, surface masks, courses, lifts, buildings, peaks."""
import heapq, re
from geo import *
from courses import CAT
from courses2 import CAT2,SKIP,WIDTH
from courses3 import CAT3
import fuji, hehuan, taroko, yangming, world_runs, ruyi, venues, plain_names
WIDTH={**WIDTH,**hehuan.WIDTH,**yangming.WIDTH,**taroko.WIDTH}
CAT={**CAT,**CAT2,**CAT3}
from PIL import ImageDraw
CELL=5.0
SPEC={ # treeline fade (m), conifer share low/high elevation, elevation split, open-top density
 "niseko":dict(tl=(800,1080),con=(.45,.05,500),jp="ニセコユナイテッド",zh="二世谷 United",pref="北海道"),
 "happo":dict(tl=(1450,1850),con=(.5,.25,1000),jp="白馬八方尾根",zh="白馬八方尾根",pref="長野県"),
 "nozawa":dict(tl=(1700,1900),con=(.65,.12,900),jp="野沢温泉",zh="野澤溫泉",pref="長野県"),
 "zao":dict(tl=(1660,1760),con=(.4,.95,1250),jp="蔵王温泉",zh="藏王溫泉",pref="山形県"),
 "furano":dict(tl=(1150,1400),con=(.5,.55,700),jp="富良野",zh="富良野",pref="北海道"),
 "rusutsu":dict(tl=(1000,1250),con=(.4,.12,600),jp="ルスツリゾート",zh="留壽都",pref="北海道"),
 "appi":dict(tl=(1420,1600),con=(.35,.6,1050),jp="安比高原",zh="安比高原",pref="岩手県"),
 "naeba":dict(tl=(1850,2150),con=(.35,.5,1400),jp="苗場・かぐら",zh="苗場・神樂",pref="新潟県"),
 "shiga":dict(tl=(2320,2500),con=(.45,.92,1650),jp="志賀高原",zh="志賀高原",pref="長野県"),
 "myoko":dict(tl=(1850,2250),con=(.3,.45,1300),jp="妙高高原",zh="妙高赤倉",pref="新潟県"),
 "gala":dict(tl=(1700,1950),con=(.45,.15,650),jp="GALA湯沢・湯沢高原・石打丸山",zh="GALA湯澤・石打丸山",pref="新潟県"),
 "tsugaike":dict(tl=(1850,2250),con=(.45,.4,1250),jp="栂池高原・白馬乗鞍・コルチナ",zh="栂池高原・白馬乘鞍",pref="長野県"),
 "teine":dict(tl=(1000,1200),con=(.45,.25,650),jp="サッポロテイネ",zh="札幌手稻",pref="北海道"),
 "kiroro":dict(tl=(1020,1260),con=(.35,.2,750),jp="キロロ",zh="Kiroro",pref="北海道"),
 "tomamu":dict(tl=(1080,1330),con=(.5,.55,800),jp="星野リゾート トマム",zh="星野 Tomamu",pref="北海道"),
 "fuji":dict(tl=(2300,2560),con=(.35,.95,1650),jp="富士山",zh="富士山",pref="静岡県・山梨県"),
 "hehuan":dict(tl=(3480,3700),con=(.8,1.2,2500),jp="合歡山",zh="合歡山",pref="南投縣・花蓮縣"),
 **{k_:dict(tl=(3500,3750),con=(.02,.97,1750),jp="合歡山 "+z_,zh="合歡山 "+z_,pref="花蓮縣") for k_,z_ in(("hehuan2","大禹嶺・關原"),("hehuan3","碧綠・洛韶"),("hehuan4","太魯閣峽谷"))},
 "yangming":dict(tl=(2400,2700),con=(0,0,500),jp="陽明山",zh="陽明山",pref="台北市・新北市"),
 "zermatt":dict(tl=(2150,2380),con=(.85,.95,1900),jp="Zermatt",zh="策馬特",pref="瑞士 瓦萊州",tz=15),
 "chamonix":dict(tl=(1900,2150),con=(.75,.95,1300),jp="Chamonix-Mont-Blanc",zh="霞慕尼",pref="法國 上薩瓦省",tz=15),
 "jackson":dict(tl=(2950,3120),con=(.75,1.1,2100),jp="Jackson Hole",zh="傑克遜霍爾",pref="美國 懷俄明州",tz=-105),
 "palisades":dict(tl=(2560,2720),con=(1.1,1.1,2000),jp="Palisades Tahoe",zh="帕利塞茲太浩",pref="美國 加州",tz=-120),
 "verbier":dict(tl=(1980,2200),con=(.8,.95,1500),jp="Verbier",zh="韋爾比耶",pref="瑞士 瓦萊州",tz=15),
 "wengen":dict(tl=(1800,2020),con=(.8,.95,1300),jp="Wengen–Grindelwald",zh="溫根・格林德瓦",pref="瑞士 伯恩州",tz=15),
 "alpedhuez":dict(tl=(1750,1980),con=(.6,.9,1300),jp="Alpe d'Huez",zh="阿爾普迪埃",pref="法國 伊澤爾省",tz=15),
 "stanton":dict(tl=(1780,2000),con=(.85,.95,1500),jp="St. Anton am Arlberg",zh="聖安東",pref="奧地利 提洛邦",tz=15),
 "vail":dict(tl=(3420,3580),con=(.35,1.0,2850),jp="Vail",zh="韋爾",pref="美國 科羅拉多州",tz=-105),
 "snowmass":dict(tl=(3450,3620),con=(.3,1.0,2900),jp="Aspen Snowmass",zh="亞斯本雪堆山",pref="美國 科羅拉多州",tz=-105),
 "alta":dict(tl=(3100,3260),con=(.6,1.05,2600),jp="Alta–Snowbird",zh="阿爾塔・雪鳥",pref="美國 猶他州",tz=-105),
 "bigsky":dict(tl=(2780,2960),con=(.95,1.1,2300),jp="Big Sky",zh="大天空",pref="美國 蒙大拿州",tz=-105),
 "whistler":dict(tl=(1650,1880),con=(.95,1.1,1000),jp="Whistler Blackcomb",zh="惠斯勒黑梳山",pref="加拿大 英屬哥倫比亞省",tz=-120),
 "pyeongchang":dict(tl=(2000,2200),con=(.45,.4,1100),jp="平昌(龍平・Alpensia)",zh="平昌 龍平・阿爾卑西亞",pref="韓國 江原道",tz=135),
 "high1":dict(tl=(2000,2200),con=(.35,.35,1100),jp="High1(ハイワン)",zh="High1 渡假村",pref="韓國 江原道 旌善郡",tz=135),
 "muju":dict(tl=(2000,2200),con=(.35,.6,1300),jp="茂朱 徳裕山",zh="茂朱 德裕山",pref="韓國 全北特別自治道 茂朱郡",tz=135),
 "valle":dict(tl=(2300,2700),con=(.1,.1,2000),jp="Valle Nevado・La Parva・El Colorado",zh="內瓦多山谷・拉帕爾瓦",pref="智利 聖地牙哥首都大區",tz=-60),
 "catedral":dict(tl=(1560,1760),con=(.75,.03,1150),jp="Cerro Catedral(バリローチェ)",zh="卡特德拉爾山 巴里洛切",pref="阿根廷 內格羅河省",tz=-45),
 "avoriaz":dict(tl=(1780,2000),con=(.75,.95,1300),jp="Avoriaz–Champéry(Portes du Soleil)",zh="阿沃里亞・尚佩里",pref="法國・瑞士 太陽門",tz=15),
 "etna":dict(tl=(1950,2200),con=(.25,.75,1650),jp="Etna(エトナ火山)",zh="埃特納火山",pref="義大利 西西里島",tz=15),
 "gulmarg":dict(tl=(3250,3480),con=(.95,1.0,2700),jp="Gulmarg(グルマルグ)",zh="古爾馬爾格",pref="印度 喀什米爾",tz=82.5),
 "narvik":dict(tl=(360,520),con=(.12,.03,150),jp="Narvikfjellet(ナルビク)",zh="納爾維克",pref="挪威 諾爾蘭郡",tz=15),
 "treble":dict(tl=(950,1150),con=(.05,.03,700),jp="Treble Cone(トレブルコーン)",zh="三錐山 瓦納卡",pref="紐西蘭 奧塔哥",tz=180),
 "cortina":dict(tl=(1950,2180),con=(.95,1.0,1600),jp="Cortina d'Ampezzo",zh="柯蒂納丹佩佐",pref="義大利 威尼托",tz=15),
 "courchevel":dict(tl=(1950,2180),con=(.85,.95,1500),jp="Courchevel–Méribel",zh="庫雪維爾・美麗貝爾",pref="法國 薩瓦省",tz=15),
 "chongli":dict(tl=(2080,2260),con=(.22,.3,1800),jp="崇禮(北京 2022 張家口賽區)",zh="崇禮",pref="中國 河北張家口",tz=120),
 "jiangjun":dict(tl=(2300,2500),con=(.12,.5,1500),jp="将军山滑雪场",zh="將軍山",pref="新疆阿勒泰")}
# slope profile (deg) forced on a run whose published gradient is finer than the 30 m DEM resolves: [(distance from top m, deg)], blend-back distance
SCULPT={("chongli","平行大回轉賽道"):([(0,11),(30,16),(90,19),(230,17),(330,14),(430,14.5),(563,12.5)],1e4,(34,95)),
 ("jiangjun","向光道"):([(0,6),(40,10),(62,37),(76,40.5),(122,40.5),(155,29),(230,20)],470,(34,150)),
 ("jiangjun","心流PARK"):([(0,12),(40,13),(60,12),(385,12),(400,9),(535,9),(552,15),(705,15),(722,9),(845,9),(865,15),(925,15),(941,14)],1e4,(34,100))}
def cop(key,part,la,lo,order=3):  # Copernicus GLO-30 (outside Japan)
    d=np.load(RAW/f"cop/{key}_{part}.npz"); b=d["b"]; a=d["h"].astype(np.float64); n,m=a.shape
    return ndi.map_coordinates(a,[(b[2]-la)/(b[2]-b[0])*n-.5,(lo-b[1])/(b[3]-b[1])*m-.5],order=order,mode="nearest").astype(np.float32)
def hires(key,la,lo):  # bare-ground lidar / photogrammetry; gaps (across the border) filled from Copernicus
    d=np.load(RAW/f"cop/{key}_hi.npz"); b=d["b"]; a=d["h"].astype(np.float32); n,m=a.shape; c=[(b[2]-la)/(b[2]-b[0])*n-.5,(lo-b[1])/(b[3]-b[1])*m-.5]; ok=np.isfinite(a)
    w=np.clip(ndi.distance_transform_edt(ok)/25,0,1).astype(np.float32) if not ok.all() else ok.astype(np.float32); v=ndi.map_coordinates(np.where(ok,a,0)*w,c,order=1,mode="nearest"); k=ndi.map_coordinates(w,c,order=1,mode="nearest"); f=cop(key,"core",la,lo); q=ndi.map_coordinates(ok.astype(np.float32),c,order=1,mode="nearest"); return np.where(q>.99,v+f*(1-k),f).astype(np.float32)
def twphoto(key,la,lo):  # brightness of the NLSC orthophoto: fir crowns are dark, bamboo grass is light
    f=next((RAW/"tw").glob(key+"_*.jpg")); _,z,a,b=f.stem.split("_"); L=ndi.gaussian_filter(np.asarray(Image.open(f)).astype(np.float32).mean(-1),1.2); u,v=tilexy(la,lo,int(z)); return ndi.map_coordinates(L,[v-int(b)*256-.5,u-int(a)*256-.5],order=1,mode="nearest")
ZAO_PEAKS=[("熊野岳",38.1437,140.4400,1841),("地蔵岳",38.1530,140.4370,1736),("三宝荒神山",38.1590,140.4290,1703),("刈田岳",38.1270,140.4480,1758),("瀧山",38.1905,140.3985,1362),("月山",38.5490,140.0270,1984),("大朝日岳",38.2606,139.9225,1871),("以東岳",38.3385,139.8480,1772),("飯豊山",37.8548,139.7073,2105),("屏風岳",38.0957,140.4756,1825),("雁戸山",38.2030,140.4770,1484),("西吾妻山",37.7380,140.1400,2035),("船形山",38.4553,140.6200,1500),("不忘山",38.0640,140.4790,1705)]
def pngs(p,arrs): Image.fromarray(np.stack([np.clip(np.round(a),0,255).astype(np.uint8) for a in arrs],-1)).save(p,optimize=False,compress_level=7)
def png16(p,h,lo,sc): v=np.clip(np.round((h-lo)/sc),0,65535).astype(np.uint16); pngs(p,[v>>8,v&255,v*0])
def smoothstep(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def build(key):
    fr=Frame(key); sp=SPEC[key]; nx,nz=int(fr.W/CELL)+1,int(fr.H/CELL)+1; W,H=(nx-1)*CELL,(nz-1)*CELL; out=ROOT/"web/data"/key; out.mkdir(parents=True,exist_ok=True)
    INT=key in world_runs.KEYS; HI=INT and key not in("chongli","pyeongchang","high1","muju","valle","catedral","gulmarg"); MS=.11 if key=="valle" else .08 if INT else .06; TK=key in taroko.KEYS; CN=INT or TK or key in("jiangjun","hehuan","yangming"); TW=TK or key in("hehuan","yangming"); YM=key=="yangming"; TM=yangming if YM else taroko if TK else hehuan; land=[]; skip=SKIP.get(key,set()); h0=core_dem(fr,W,H,nx,nz) if not CN else hires(key,*grid(fr,0,0,W,H,nx,nz)[2:]) if HI else cop(key,"core",*grid(fr,0,0,W,H,nx,nz)[2:])
    px=lambda x,z:((np.asarray(x)+W/2)/CELL,(np.asarray(z)+H/2)/CELL)
    def hs(h,x,z): c=px(x,z); return ndi.map_coordinates(h,[np.atleast_1d(c[1]),np.atleast_1d(c[0])],order=1,mode="nearest")
    el=ski(key); xy=lambda e:np.stack(fr.xz([p["lat"] for p in e["geometry"]],[p["lon"] for p in e["geometry"]]),-1)
    P=[e for e in el if e.get("tags",{}).get("piste:type") in("downhill","connection") and e["type"]=="way"]
    G=[xy(e) for e in P]
    def cut(i,a,b):
        g=resamp(G[i],10); ia=np.argmin(((g-a)**2).sum(1)); ib=np.argmin(((g-b)**2).sum(1)); return g[ia:ib+1] if ia<ib else g[ib:ia+1][::-1]
    def resamp(g,st):
        d=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))]; n=max(2,int(d[-1]/st)+1); s=np.linspace(0,d[-1],n); return np.stack([np.interp(s,d,g[:,0]),np.interp(s,d,g[:,1])],-1)
    def route(a,b,mode):  # least-cost path on a 10 m grid
        st=10; x0,z0=min(a[0],b[0])-250,min(a[1],b[1])-250; n,m=int((abs(a[0]-b[0])+500)/st),int((abs(a[1]-b[1])+500)/st)
        X,Z=np.meshgrid(x0+np.arange(n)*st,z0+np.arange(m)*st); hh=hs(ndi.gaussian_filter(h0,1.5),X.ravel(),Z.ravel()).reshape(m,n)
        s=(int((a[1]-z0)/st),int((a[0]-x0)/st)); t=(int((b[1]-z0)/st),int((b[0]-x0)/st)); D={s:0}; prev={}; q=[(0,s)]
        nb=[(i,j) for i in range(-2,3) for j in range(-2,3) if math.gcd(abs(i),abs(j))==1]
        while q:
            d,u=heapq.heappop(q)
            if u==t: break
            if d>D[u]: continue
            for i,j in nb:
                v=(u[0]+i,u[1]+j)
                if not(0<=v[0]<m and 0<=v[1]<n): continue
                L=st*math.hypot(i,j); g=(hh[u]-hh[v])/L
                c=d+L*(1+(60*max(0,-g+.01)+abs(g-.09)*14 if mode=="flat" else 10*max(0,.05-g)))
                if c<D.get(v,1e18): D[v]=c; prev[v]=u; heapq.heappush(q,(c,v))
        o=[t]
        while o[-1]!=s: o.append(prev[o[-1]])
        g=np.array([(x0+j*st,z0+i*st) for i,j in o[::-1]],float); g[1:-1]=ndi.gaussian_filter1d(g,2,axis=0,mode="nearest")[1:-1]; return g
    if TK:  # the valley down to 太魯閣: runs first, then the gorge and the bench of the highway are cut
        hsm=ndi.gaussian_filter(h0,1.5); RUN=taroko.runs(key,RAW,fr,xy,lambda x,z:hs(hsm,x,z),(W/2-240,H/2-240)); GO=taroko.sculpt(key,fr,h0,RUN,W,H,nx,nz,CELL); RUN,DECK=taroko.roads(key,RUN,GO,h0,W,H,nx,nz,CELL); land+=taroko.places(key,GO,DECK,fr,xy,RAW); h0=GO.h
    hsm=ndi.gaussian_filter(h0,1.5); courses=[]; used=set()
    if key=="fuji":  # end each run at its low point: some trails climb again to the car park
        CAT[key]=[]
        for n_,l_,s_,g,z_,_ in fuji.runs(RAW/"fuji_ski.json",xy,W/2,H/2):
            y=hs(hsm,g[:,0],g[:,1]); k=int(np.argmin(y)); CAT[key].append((n_,l_,s_,[("line",*(g[:k+1] if y[-1]-y[k]>6 else g).tolist())],None,None,z_))
    def yruns():  # start at the top of the way, stop at its low point
        for n_,l_,s_,g,z_ in hehuan.runs(RAW,xy,yangming.R,yangming.FILES):
            y=hs(hsm,g[:,0],g[:,1]); g,y=(g[::-1],y[::-1]) if y[0]<y[-1] else (g,y); i=int(np.argmax(y)); j=i+int(np.argmin(y[i:])); g=g[i:j+1]; yield n_,l_,s_,(g[np.hypot(*(g-np.array([3469,1744])).T)>14] if n_.startswith("竹篙山") else g),z_  # clear of the pillbox on the top
    if TW: CAT[key]=[(n_,l_,s_,[("line",*g.tolist())],None,None,z_) for n_,l_,s_,g,z_ in (RUN if TK else hehuan.runs(RAW,xy) if not YM else yruns())]
    if INT:
        world_runs.FR=fr; CAT[key]=[(n_,l_,s_,g_,a_,b_,world_runs.zone(key,fr,m_)) for n_,l_,s_,g_,a_,b_,m_ in world_runs.build(key,el,xy,W,H,hs,hsm)]
        if key=="chongli": q_=np.arange(0,564,12.)[:,None]; CAT[key].insert(0,("平行大回轉賽道",3,"g",[("line",*(np.array([-1590.,-3536.])+q_*np.array([.6691,-.7431])).tolist())],583,None,"雲頂(賽事場地)")); h0=ruyi.sculpt(h0,W,H,nx,nz,CELL)
        if key in venues.KEYS:  # the same competition venues on the ground of this resort
            av=Image.new("L",(nx,nz)); da=ImageDraw.Draw(av); pv=Image.new("L",(nx,nz)); dv=ImageDraw.Draw(pv); P_=lambda g:[(float(a),float(b)) for a,b in zip(*px(g[:,0],g[:,1]))]
            for e in el:
                if e["type"]=="way" and e.get("tags",{}).get("aerialway") in("gondola","cable_car","chair_lift","mixed_lift","drag_lift","t-bar","platter"): da.line(P_(xy(e)),fill=1,width=6)
            for g in G: dv.line(P_(g),fill=1,width=8)
            for e in json.load(open(RAW/f"{key}_ctx.json",encoding="utf8"))["elements"]:
                t=e.get("tags",{})
                if e["type"]=="way" and "geometry" in e and len(e["geometry"])>1:
                    if "building" in t: da.polygon(P_(xy(e)),fill=1,outline=1)
                    elif "highway" in t: da.line(P_(xy(e)),fill=1,width=2)
                    elif t.get("natural")=="water": da.polygon(P_(xy(e)),fill=1)
            VN=venues.find(hsm,W,H,CELL,fr,key,np.asarray(av),np.asarray(pv),ruyi); HL=ruyi.place(VN["jump"]["o"],VN["jump"]["u"],VN["jump"]["floor"]); print("venues",{k:(round(v["work"],1),round(v["bad"],2)) for k,v in VN.items()}); h0=ruyi.sculpt(h0,W,H,nx,nz,CELL,HL); CAT[key][:0]=venues.runs(VN,"國際賽場")
    GSN=None
    if key in venues.KEYS:  # giant slalom: the run of the real races, or the medium-steep groomed run closest to a race hill
        c_=[]
        for r_ in CAT[key]:
            if r_[6]=="國際賽場" or r_[2]!="g" or r_[1]<2: continue
            g_=np.vstack([np.array(w_[1:]) for w_ in r_[3]]); L_=np.hypot(*np.diff(g_,axis=0).T).sum(); y_=hs(hsm,g_[:,0],g_[:,1]); a_=math.degrees(math.atan2(y_[0]-y_[-1],L_)); k_=next((i for i,n_ in enumerate(venues.GS[key]) if r_[0].startswith(n_)),9)
            if L_>650: c_.append((k_*3+abs(a_-15)+max(0,L_-1900)/200+(0 if y_[0]>y_[-1] else 5),r_[0],round(L_),round(a_,1)))
        c_.sort(); GSN=c_[0][1] if c_ else None; print("GS",c_[:4])
    for name,lv,sf,ways,ol,om,zone in CAT[key]:
        segs=[]
        for w in ways:
            if isinstance(w,tuple) and w[0]=="auto": segs.append(route(*w[1:]))
            elif isinstance(w,tuple) and w[0]=="line": segs.append(np.array(w[1:],float))
            elif isinstance(w,tuple): segs.append(cut(*w)); used.add(w[0])
            else: segs.append(G[w]); used.add(w)
        r=segs[0]
        if hs(hsm,*r[0])[0]<hs(hsm,*r[-1])[0]: r=r[::-1]
        for s in segs[1:]:  # orient/trim so that the next segment continues from the current end
            s=resamp(s,10); e=r[-1]; k=np.argmin(((s-e)**2).sum(1)); A,B=s[k:],s[:k+1][::-1]
            tail=max((A,B),key=lambda q:(hs(hsm,*q[0])[0]-hs(hsm,*q[-1])[0])+.02*len(q)) if len(A)>1 and len(B)>1 else (A if len(A)>1 else B); r=np.vstack([r,tail])
        if (key,name)==("rusutsu","タイガーコース"): r=resamp(r,4)[10:-11]  # the mapped line starts in the unloading area and ends in the loading area of the pair lift beside it
        r=resamp(r,12); r[1:-1]=ndi.gaussian_filter1d(r,1.2,axis=0,mode="nearest")[1:-1]
        hh=hs(hsm,r[:,0],r[:,1]); L=np.hypot(np.hypot(*np.diff(r,axis=0).T),np.diff(hh)).sum(); a3=np.degrees(np.arctan((hh[:-4]-hh[4:])/48)) if len(hh)>5 else np.array([0])
        courses.append(dict(**({"park":True} if name=="心流PARK" else {"race":"pgs"} if name=="平行大回轉賽道" else {"race":"gs"} if (key,name)==("chongli","8D 太浩岩壁") or (key in venues.KEYS and name==GSN) else {}),name=name,level=lv,surf=sf,zone=zone,len=round(float(L)),top=round(float(hh[0])),bot=round(float(hh[-1])),max=round(float(a3.max())),avg=round(float(np.degrees(np.arctan2(hh[0]-hh[-1],L))),1),olen=ol,omax=om,pts=[[round(float(a),1),round(float(b),1)] for a,b in r]))
    # --- masks
    lvw={"novice":38,"easy":32,"intermediate":38,"advanced":36,"expert":32,None:28}
    c=np.load(RAW/f"cover/{key}_core.npz"); X,Z,la,lo=grid(fr,0,0,W,H,nx,nz); b=c["b"]; cn=c["c"].shape[0]
    ci=[(b[2]-la)/(b[2]-b[0])*cn-.5,(lo-b[1])/(b[3]-b[1])*cn-.5]; cov=c["c"]
    layer=lambda m:ndi.map_coordinates(m.astype(np.float32),ci,order=1,mode="nearest")
    tree=layer(cov==10)+.35*layer(cov==20); water=layer(cov==80); built=layer(cov==50)
    if YM:  # the 10 m satellite classes call the silvergrass slopes forest: tell them apart on the orthophoto
        lum,rg=yangming.photo(RAW,la,lo); grass=ndi.gaussian_filter(smoothstep(-.05,.05,rg/(lum+8))*smoothstep(42,62,lum),1)*(1-np.clip(built,0,1)); tree=np.maximum(tree,.8*(1-built))*(1-.93*grass); water=water*0
        XX,ZZ=np.meshgrid(-W/2+np.arange(nx)*CELL,-H/2+np.arange(nz)*CELL); nn_=ndi.gaussian_filter(np.random.default_rng(4).standard_normal((nz,nx)),3); nn_/=nn_.std(); bare=np.zeros((nz,nx),np.float32)
        for x_,z_,r_,_ in yangming.VENTS: q_=np.hypot(XX-x_,ZZ-z_); bare=np.maximum(bare,np.clip(1.25-q_/r_+.22*nn_,0,1)*(1-smoothstep(r_*.9,r_*1.3,q_))*(.55+.45*smoothstep(60,115,lum)))
        nn0=ndi.gaussian_filter(np.random.default_rng(6).standard_normal((nz,nx)),6); nn0/=nn0.std(); kq=1-smoothstep(55,95,np.hypot(XX-2640,ZZ-796)); tree=tree*(1-.95*kq); grass=np.maximum(grass,.8*kq)  # silvergrass around the milk lake
        for pq in yangming.POINT:  # wind-swept summits: silvergrass with a few low trees, open views
            if pq[0]=="post": rq=95 if pq[5][:3] in("七星山","大屯山","面天山") else 45; kq=1-smoothstep(rq*.7,rq*1.3,np.hypot(XX-pq[1],ZZ-pq[2])+14*nn0); tree=tree*(1-.93*kq); grass=np.maximum(grass,.75*kq)
        for c_ in courses:
            if c_["name"] in("擎天崗環狀步道","擎天崗草原大坡"): mq=np.ones((nz,nx),bool); iq=px(*np.asarray(c_["pts"])[:,:2].T); mq[np.clip(np.round(iq[1]).astype(int),0,nz-1),np.clip(np.round(iq[0]).astype(int),0,nx-1)]=0; kq=1-smoothstep(70,130,ndi.distance_transform_edt(mq)*CELL+18*nn0); tree=tree*(1-.93*kq); grass=np.maximum(grass,.55*kq)  # the open pasture of 擎天崗
        tree*=1-smoothstep(.15,.5,bare); grass*=1-smoothstep(.3,.7,bare); print("canopy %.2f silvergrass %.2f bare %.4f"%(tree.mean(),grass.mean(),bare.mean()))
    S=2; im=Image.new("L",(nx*S,nz*S)); d=ImageDraw.Draw(im); cen=Image.new("L",(nx,nz)); dc=ImageDraw.Draw(cen)
    pp=lambda g:[(float(a)*S,float(q)*S) for a,q in zip(*px(g[:,0],g[:,1]))]
    def line(dr,g,wm,s,v=255):
        q=[(float(a)*s,float(b)*s) for a,b in zip(*px(g[:,0],g[:,1]))]; w=max(1,round(wm/CELL*s)); dr.line(q,fill=v,width=w,joint="curve"); 
        for a,b in (q[0],q[-1]): dr.ellipse((a-w/2,b-w/2,a+w/2,b+w/2),fill=v)
    lines=[(np.array(cc["pts"]),{1:34,2:38,3:34,4:30}[cc["level"]] if (key,cc["name"]) not in WIDTH and "林道" not in cc["name"] and "迂回" not in cc["name"] and "連絡" not in cc["name"] and "連接" not in cc["name"] else WIDTH.get((key,cc["name"]),16),cc["surf"]) for cc in courses]
    if key in venues.KEYS: SC={(key,"平行大回轉賽道"):(venues.PGS,1e4,(34,95))}
    else: SC={}
    if INT:
        def wd(c):
            n=c["name"]
            if c.get("race")=="pgs": return 66
            if re.search("Chute|Couloir|Gully|Chimney|Slot|Fingers|Keyhole",n): return 15
            if re.search("Traverse|Road|Cutoff|Skiweg|Liaison|Retour|Riedweg|Moosstrasse|Bielti|連接|Catwalk|Way$|Trail",n): return 15
            return {1:32,2:36,3:32,4:24}[c["level"]]
        lines=[(l_[0],wd(c_),l_[2]) for l_,c_ in zip(lines,courses)]
    if key=="jiangjun": q_=np.array(next(c["pts"] for c in courses if c["name"]=="向光道")); lines.append((q_[:42],60,"g"))  # published: 60 m wide at the top, 40 m below
    for i,(e,g) in enumerate(zip(P,G)):
        if i in skip: continue
        if len(g)>3 and np.allclose(g[0],g[-1]) and e["tags"].get("area")!="no" and i not in used: d.polygon(pp(g),fill=255)
        elif i not in used: lines.append((g,24 if e["tags"].get("piste:difficulty") not in("easy","novice") else 20,"g") if not INT else (g,13 if e["tags"].get("piste:difficulty") in("expert","extreme","freeride") else 18,"g" if e["tags"].get("piste:difficulty") in("novice","easy","intermediate") else "u"))
    for e in el:
        if e["type"]=="relation" and e.get("tags",{}).get("piste:type")=="downhill":
            for m in e.get("members",[]):
                if key=="shiga" and m.get("geometry") and (lambda q:q[1].mean()<-5700 and q[0].mean()<0)(xy(m).T): continue
                if m.get("role")=="outer" and m.get("geometry") and len(m["geometry"])>3: d.polygon(pp(xy(m)),fill=255)
    for g,w,s in lines: line(d,g,w,S); line(dc,g,5,1)
    base=np.asarray(im.resize((nx,nz),Image.BOX))>127
    dist=ndi.distance_transform_edt(np.asarray(cen)==0)*CELL
    pm=base|((dist<(0 if TK else 20 if CN else 48))&(ndi.gaussian_filter(tree,1)<.35)&(built<.3))
    pm=ndi.binary_opening(pm,iterations=1)|base
    sd=np.where(pm,ndi.distance_transform_edt(pm),-ndi.distance_transform_edt(~pm))*CELL; sd=ndi.gaussian_filter(sd,.8)
    def surf(kind):
        a=Image.new("L",(nx,nz)); da=ImageDraw.Draw(a); g0=Image.new("L",(nx,nz)); dg=ImageDraw.Draw(g0)
        for g,w,s in lines:
            if s in kind: line(da,g,w+26,1)
            elif s=="g": line(dg,g,w*.55,1)
        v=np.asarray(a,np.float32); v[np.asarray(g0)>0]=0; return ndi.gaussian_filter(v,1.6)*smoothstep(-6,10,sd)
    mog,ung=surf("m"),surf("u")
    # --- height: snowpack smoothing, groomers smoothed more
    p=smoothstep(-8,12,sd); h=ndi.gaussian_filter(h0,.55 if HI else .9)*(1-p)+ndi.gaussian_filter(h0,2.1)*p
    if HI: k_=np.clip(ung/255 if ung.max()>2 else ung,0,1); h=h*(1-k_*p)+ndi.gaussian_filter(h0,.9)*k_*p  # steep natural runs keep their rolls and ledges
    for (k_,n_),(prof,back,lat) in {**SCULPT,**SC}.items():
        if k_!=key: continue
        r=resamp(np.array(next(c["pts"] for c in courses if c["name"]==n_)),4); s=np.r_[0,np.cumsum(np.hypot(*np.diff(r,axis=0).T))]; hh=hs(h,r[:,0],r[:,1])
        sl=np.tan(np.radians(np.interp(s,*zip(*prof)))); t=hh[0]+(2.5 if n_=="向光道" else 0)-np.r_[0,np.cumsum((sl[1:]+sl[:-1])/2*np.diff(s))]; e_=prof[-1][0]; k=min(np.searchsorted(s,e_),len(s)-1); dl=np.where(s<=e_,t-hh,(t-hh)[k]*(1-smoothstep(e_,back,s))); print("sculpt",n_,"delta",dl.min().round(1),dl.max().round(1))
        x_=-W/2+np.arange(nx)*CELL; z_=-H/2+np.arange(nz)*CELL; X_,Z_=np.meshgrid(x_,z_); from scipy.spatial import cKDTree; dd,ii=cKDTree(r).query(np.stack([X_.ravel(),Z_.ravel()],-1),distance_upper_bound=150); ok=np.isfinite(dd); u=np.zeros(nx*nz); u[ok]=dl[ii[ok]]*(1-smoothstep(*lat,dd[ok]))
        if n_=="心流PARK": f_=h.ravel()[ok]; u[ok]=(t[ii[ok]]+.12*(f_-hh[ii[ok]])-f_)*(1-smoothstep(33,105,dd[ok]))  # a park is pushed flat across as well
        h=h+ndi.gaussian_filter(u.reshape(nz,nx),1.2)
        a3=hs(h,r[:,0],r[:,1]); c=next(c for c in courses if c["name"]==n_); c["max"]=round(float(np.degrees(np.arctan((a3[:-6]-a3[6:])/24)).max())); c["top"]=round(float(a3[0])); c["bot"]=round(float(a3[-1]))
    if TK:
        h=h*(1-GO.bw)+ndi.gaussian_filter(GO.h,.6)*GO.bw; h=taroko.bench(GO,h)-GO.wet*.9; YR={q[0]:q for q in GO.rd}
        for c in courses:
            r=resamp(np.array(c["pts"]),4); a3=ndi.gaussian_filter1d(hs(h,r[:,0],r[:,1]),1.5)
            if c["name"] in YR: q=YR[c["name"]]; a3=np.interp(np.linspace(0,1,len(r)),np.linspace(0,1,len(q[2])),q[2]); a3=a3 if a3[0]>a3[-1] else a3[::-1]
            c["max"]=round(float(np.degrees(np.arctan((a3[:-6]-a3[6:])/24)).max())); c["top"]=round(float(a3[0])); c["bot"]=round(float(a3[-1])); c["avg"]=round(float(np.degrees(np.arctan2(a3[0]-a3[-1],c["len"]))),1)
    elif TW:  # mountain roads are cut into the hillside: level across, smooth along
        from scipy.spatial import cKDTree
        rd=[c for c in courses if (c["name"]!="擎天崗草原大坡" if YM else c["name"].startswith("台14甲") or c["name"]=="主峰車道")]; X_,Z_=np.meshgrid(-W/2+np.arange(nx)*CELL,-H/2+np.arange(nz)*CELL)
        rs=[resamp(np.array(c["pts"]),4) for c in rd]; hh=np.concatenate([ndi.gaussian_filter1d(hs(h,r[:,0],r[:,1]),9,mode="nearest") for r in rs]); r=np.concatenate(rs)
        dd,ii=cKDTree(r).query(np.stack([X_.ravel(),Z_.ravel()],-1),k=6); q_=1/(dd+2)**2; t=(hh[ii]*q_).sum(1)/q_.sum(1); k_=1-smoothstep(*((8,24) if YM else (9,30)),dd[:,0]); f_=h.ravel(); h=(f_+(t-f_)*k_).reshape(nz,nx)
        for c,r in zip(rd,rs): a3=hs(h,r[:,0],r[:,1]); d_=np.gradient(r,axis=0); d_/=np.hypot(*d_.T)[:,None]; m_=np.degrees(np.arctan(np.abs(hs(h,r[:,0]-d_[:,1]*5,r[:,1]+d_[:,0]*5)-hs(h,r[:,0]+d_[:,1]*5,r[:,1]-d_[:,0]*5))/10)); c["max"]=round(float(np.degrees(np.arctan((a3[:-6]-a3[6:])/24)).max())); print("road",c["name"],"max along",c["max"],"across median/95%",np.percentile(m_,[50,95]).round(1))
    # --- lifts, roads, buildings
    lifts=[]; clear=Image.new("L",(nx,nz)); dl=ImageDraw.Draw(clear); seen=set()
    for e in el:
        t=e.get("tags",{}); k=t.get("aerialway")
        if TK or e["type"]!="way" or k in(None,"rope_tow","pylon","station","zip_line","goods","yes","construction","funicular","proposed","disused"): continue
        g=xy(e)
        if np.hypot(*(g[0]-g[-1]))<60 and k!="magic_carpet": continue
        if (np.abs(g[:,0])>W/2-25).any() or (np.abs(g[:,1])>H/2-25).any() or (key=="shiga" and g[0][1]<-5700 and g[0][0]<0): print("lift dropped",t.get("name")); continue
        ky=tuple(np.round(g[0]/12).astype(int))+tuple(np.round(g[-1]/12).astype(int))
        if ky in seen: continue
        seen.add(ky)
        if hs(h,*g[0])[0]>hs(h,*g[-1])[0]: g=g[::-1]
        occ=t.get("aerialway:occupancy"); occ=int(occ) if (occ or "").isdigit() else {"gondola":8,"cable_car":60,"mixed_lift":8}.get(k,4 if re.search("クワ|フォー|高速|[Qq]uad",t.get("name","")) else 3 if "トリプル" in t.get("name","") else 2)
        lifts.append(dict(name=t.get("name","リフト"),type=k,occ=occ,bubble="フード" in t.get("name","") or t.get("aerialway:bubble")=="yes",pts=[[round(float(a),1),round(float(b),1)] for a,b in g])); line(dl,g,14 if k!="magic_carpet" else 6,1)
    ctx=json.load(open(RAW/f"{key}_ctx.json",encoding="utf8"))["elements"]; road=Image.new("L",(nx,nz)); dr=ImageDraw.Draw(road); wat=Image.new("L",(nx,nz)); dw=ImageDraw.Draw(wat); blds=[]; roads=[]
    for e in ctx:
        t=e.get("tags",{}); 
        if e["type"]!="way" or "geometry" not in e: continue
        g=xy(e)
        if "highway" in t: line(dr,g,{"primary":9,"secondary":9,"tertiary":8}.get(t["highway"],6),1)
        elif t.get("natural")=="water": dw.polygon([(float(a),float(q)) for a,q in zip(*px(g[:,0],g[:,1]))],fill=255)
        elif "waterway" in t:
            if not YM: line(dw,g,8,1)
        elif "building" in t and len(g)>3:
            q=g[:-1]; ed=np.diff(g,axis=0); k=np.argmax(np.hypot(*ed.T)); a=math.atan2(ed[k][1],ed[k][0]); R=np.array([[math.cos(a),math.sin(a)],[-math.sin(a),math.cos(a)]]); u=(R@q.T).T; mn,mx=u.min(0),u.max(0); w,dd=mx-mn
            if TW and e["id"] in TM.MARK: cx,cz=R.T@((mn+mx)/2); land.append(dict(k=TM.MARK[e["id"]],x=float(cx),z=float(cz),w=float(w),d=float(dd),a=-a)); line(dl,np.array([[cx,cz],[cx+.1,cz]]),max(w,dd)+10,1); continue
            if TW and e["id"]==413338220: continue  # rear wing, drawn with the visitor centre
            if w*dd<25: continue
            cx,cz=R.T@((mn+mx)/2)
            if abs(cx)>W/2-10 or abs(cz)>H/2-10: continue
            lvl=t.get("building:levels",""); hb=float(lvl)*3.1 if re.fullmatch(r"\d+",lvl) else (min(24,6+w*dd/110) if w*dd>500 else 5.5+2*((e["id"]%7)/7))
            blds.append([round(float(v),1) for v in(cx,cz,w,dd)]+[round(-a,3),round(hb,1)]); n=t.get("name"); 
            if n: blds[-1].append(n)
            line(dl,np.array([[cx,cz],[cx+.1,cz]]),max(w,dd)+8,1)
    if TW:
        for k_,la_,lo_,hd,rad,*tx in (TM.POINT[key] if TK else TM.POINT):
            x_,z_=map(float,fr.xz(la_,lo_) if not YM else (la_,lo_)); land.append(dict(k=k_,x=x_,z=z_,w=float(rad[0] if type(rad) is tuple else rad*2),d=float(rad[1] if type(rad) is tuple else rad*2),a=math.radians(180-hd),**(dict(t=tx) if tx else {}))); line(dl,np.array([[x_,z_],[x_+.1,z_]]),(max(rad) if type(rad) is tuple else rad*2)+8,1)
        if TK:  # the footprints are often those of a whole compound: keep the houses of the valley low, and none on a landmark
            for b in blds: b[5]=b[5] if "晶英" in str(b[6:]) else min(b[5],10.5); b[2],b[3]=(min(b[2],46.),min(b[3],20.)) if b[2]>=b[3] else (min(b[2],20.),min(b[3],46.))
            blds[:]=[b for b in blds if all(math.hypot(b[0]-m_["x"],b[1]-m_["z"])>max(b[2],b[3])*.5+min(30.,max(m_["w"],m_["d"])*.5)+3 for m_ in land if m_["k"] not in("tg_halftunnel","deck"))]
        XX,ZZ=np.meshgrid(-W/2+np.arange(nx)*CELL,-H/2+np.arange(nz)*CELL)
        for m_ in land:  # level a pad under each landmark, blended into the slope around it
            if m_["k"]=="tg_gate": q_=np.hypot(XX-m_["x"],ZZ-m_["z"]); k_=1-smoothstep(24,62,q_); h=h*(1-k_)+m_["y"]*k_  # a wide place in front of the gate
            if "y" in m_: line(dl,np.array([[m_["x"],m_["z"]],[m_["x"]+.1,m_["z"]]]),30,1); continue  # stands on a height of its own
            if m_["k"] in("post","tower","reflector","bridge"): m_["y"]=None; continue
            c_,s_=math.cos(m_["a"]),math.sin(m_["a"]); dx,dz=XX-m_["x"],ZZ-m_["z"]; u_=np.abs(dx*c_-dz*s_)-m_["w"]/2; v_=np.abs(dx*s_+dz*c_)-m_["d"]/2; q_=np.hypot(np.maximum(u_,0),np.maximum(v_,0))
            g0=float(np.median(h[q_<=3])); k_=1-smoothstep(4,17,q_); h=h*(1-k_)+g0*k_; built=np.maximum(built,1-smoothstep(5,11,q_)); print("pad",m_["k"],round(m_["w"],1),round(m_["d"],1),round(math.degrees(m_["a"])),round(g0,1))
    lakes=[]
    if YM:
        for e in {e["id"]:e for f_ in("ctx","lakes") for e in json.load(open(RAW/f"yangming_{f_}.json",encoding="utf8"))["elements"] if e["id"] in yangming.LAKES and e["type"]=="way"}.values():
            g=xy(e); g=g[:-1] if np.allclose(g[0],g[-1]) else g; k_,n_=yangming.LAKES[e["id"]]
            if abs(g[:,0]).max()>W/2-30 or abs(g[:,1]).max()>H/2-30: continue
            pl=Image.new("L",(nx,nz)); ImageDraw.Draw(pl).polygon([(float(a),float(q)) for a,q in zip(*px(g[:,0],g[:,1]))],fill=1,outline=1); q_=ndi.distance_transform_edt(np.asarray(pl)==0)*CELL; lv_=float(np.percentile(h[q_<=6],15)); k0=1-smoothstep(5,26,q_); h=h*(1-k0)+np.where(q_<6,lv_-.10,np.maximum(h,lv_+.35))*k0
            dw.polygon([(float(a),float(q)) for a,q in zip(*px(g[:,0],g[:,1]))],fill=255); line(dl,np.vstack([g,g[:1]]),30,1); ImageDraw.Draw(clear).polygon([(float(a),float(q)) for a,q in zip(*px(g[:,0],g[:,1]))],fill=1); lakes.append(dict(k=k_,n=n_,y=round(lv_,2),pts=[[round(float(a),1),round(float(q),1)] for a,q in g])); print("lake",n_ or e["id"],round(lv_,1),len(g))
    road=ndi.gaussian_filter(np.asarray(road,np.float32),.6)*(1-smoothstep(-4,4,sd)); wm=np.maximum(np.asarray(wat,np.float32),0)
    if TK: wm=GO.wet*255; water=water*0; road=road*0; gy_,gx_=np.gradient(ndi.gaussian_filter(h,.8),CELL); tree=tree*(1-.80*smoothstep(1.15,1.9,np.hypot(gx_,gy_)))*(1-GO.bed*(GO.k>.2))*smoothstep(7,13,GO.road)
    clr=1-ndi.gaussian_filter(np.asarray(clear,np.float32)/255,.6)
    # --- trees: satellite canopy x photo texture, thinned toward the treeline
    ph=sample("seamlessphoto","jpg",15,la,lo,dem=False).mean(-1) if not CN else lum*1.6 if YM else twphoto(key,la,lo) if TW and not TK else ndi.gaussian_filter(np.random.default_rng(3).standard_normal(h.shape),2.2)*150; loc=ndi.gaussian_filter(ph,25); drk=np.clip(.5+(loc-ph)/40,0,1); drk=ndi.gaussian_filter(drk,1)
    fade=1-smoothstep(*sp["tl"],h); td=ndi.gaussian_filter(tree,.7)*(.45+.55*drk)*(.06+.94*fade)*(1-smoothstep(-7,-1,sd))*np.clip(clr*1.6-.6,0,1)*(1-road/255)*(1-wm/255)*(1-np.clip(built,0,1)*.8)
    a,bv,sp0=sp["con"]; t=smoothstep(sp0-150,sp0+150,h); rng=np.random.default_rng(7); ns=ndi.gaussian_filter(rng.standard_normal(h.shape),14); ns/=ns.std()
    con=np.clip((a*(1-t)+bv*t)+.28*ns*(1 if key!="zao" else .5)+.25*(drk-.5),0,1)
    if YM: con=grass*(1-smoothstep(-6,-.5,sd))*np.clip(clr*1.6-.6,0,1)*(1-road/255)*(1-wm/255)*(1-np.clip(built,0,1)*.8)
    lo_=float(np.floor(h.min()-2)); png16(out/"height.png",h,lo_,.05); pngs(out/"mask1.png",[128+np.clip(sd*2,-127,127),td*255,con*255]); pngs(out/"mask2.png",[mog,ung,road]); 
    r2=lambda m:np.asarray(Image.fromarray(np.clip(m,0,255).astype(np.uint8)).resize((nx//2,nz//2),Image.BOX)); pngs(out/"mask3.png",[r2(np.maximum(wm,water*255)),r2(built*255),r2((bare if YM else tree)*255)])
    # --- surrounding terrain
    mk=43000; mn=1400; Xm,Zm,lam,lom=grid(fr,0,0,mk,mk,mn,mn); hm=np.nan_to_num(sample("dem_png","png",12,lam,lom),nan=0) if not CN else cop(key,"mid",lam,lom,1); png16(out/"mid.png",ndi.gaussian_filter(hm,.6),-10,MS)
    cm=np.load(RAW/f"cover/{key}_mid.npz"); mc=cm["c"]; bb=cm["b"]; mi=[(bb[2]-lam)/(bb[2]-bb[0])*mc.shape[0]-.5,(lom-bb[1])/(bb[3]-bb[1])*mc.shape[1]-.5]; ml=lambda m:ndi.map_coordinates(m.astype(np.float32),mi,order=1,mode="nearest")*255
    if YM:
        c5=ml(mc==50)/255; low=ndi.gaussian_filter(ndi.percentile_filter(hm,12,17),2); k_=ndi.gaussian_filter((ndi.uniform_filter(c5,9)>.22).astype(np.float32),2)*(1-smoothstep(45,110,low))*smoothstep(60,900,np.hypot(np.maximum(abs(Xm)-W/2,0),np.maximum(abs(Zm)-H/2,0))); hm=hm*(1-k_)+np.minimum(hm,low)*k_; hm=np.where(ml(mc==80)>128,np.minimum(hm,low),hm); png16(out/"mid.png",ndi.gaussian_filter(hm,.6),-10,.06)  # the elevation model includes the roofs of the city: back to street level
        wx=Image.new("L",(2800,2800)); dx_=ImageDraw.Draw(wx); q2=lambda g:[(float(a+mk/2)/mk*2799,float(b+mk/2)/mk*2799) for a,b in g]
        for fl in(255,0):
            for e in json.load(open(RAW/"yangming_citywater.json",encoding="utf8"))["elements"]:
                for r_,ge in([("outer",e["geometry"])] if "geometry" in e else [(m["role"],m["geometry"]) for m in e.get("members",[]) if m.get("geometry")]):
                    if (r_!="inner")==(fl==255) and len(ge)>3 and np.hypot(ge[0]["lat"]-ge[-1]["lat"],ge[0]["lon"]-ge[-1]["lon"])<1e-7: dx_.polygon(q2(xy(dict(geometry=ge))),fill=fl)
        _,_,l2,o2=grid(fr,0,0,mk,mk,2800,2800); m2=[(bb[2]-l2)/(bb[2]-bb[0])*mc.shape[0]-.5,(o2-bb[1])/(bb[3]-bb[1])*mc.shape[1]-.5]; mz=lambda m:ndi.map_coordinates(m.astype(np.float32),m2,order=1,mode="nearest")*255
        br=Image.new("L",(2800,2800)); db=ImageDraw.Draw(br)
        for e in json.load(open(RAW/"yangming_cityroads.json",encoding="utf8"))["elements"]:
            if "geometry" in e: db.line(q2(xy(e)),fill=255,width=1)
        w2=np.maximum(mz((mc==80)|(mc==0)),np.asarray(wx,np.float32)); r2_=np.asarray(br,np.float32); pngs(out/"midcover.png",[mz(mc==10)*(1-r2_/255*.7),w2*(1-r2_/255),np.maximum(mz(mc==50),r2_)])
        gl=lambda x,z:float(hm[int(np.clip((z/mk+.5)*(mn-1)+.5,0,mn-1)),int(np.clip((x/mk+.5)*(mn-1)+.5,0,mn-1))]); bl=mz(mc==50)/255; cl=lambda x,z:float(bl[int(np.clip((z/mk+.5)*2799,0,2799)),int(np.clip((x/mk+.5)*2799,0,2799))]); yangming.city(RAW,fr,out/"city.bin",cl,gl)
    else: pngs(out/"midcover.png",[ml(mc==10),ml((mc==80)|(mc==0)),ml(mc==50)])
    fk=164000; fn=1024; Xf,Zf,laf,lof=grid(fr,0,0,fk,fk,fn,fn); hf=np.nan_to_num(sample("dem_png","png",10,laf,lof),nan=0) if not CN else cop(key,"far",laf,lof,1); png16(out/"far.png",hf,-10,MS)
    # --- peaks: keep locally dominant ones, snapped to the DEM
    pk=[]; f=RAW/f"{key}_peaks.json"
    src=[(e["tags"]["name"],e["lat"],e["lon"],e["tags"]["ele"]) for e in json.load(open(f,encoding="utf8"))["elements"]] if f.exists() else ZAO_PEAKS if key=="zao" else []
    if key=="nozawa": src+=[("毛無山",36.8995,138.4860,1650)]
    for n,a,o,e in src:
        if re.fullmatch(r"\d+",n): n="無名峰"
        try: e=float(str(e).replace("m","").replace(",",""))
        except ValueError: continue
        if e>(7000 if key=="valle" else 4900 if INT else 4000 if TW else 3800): continue
        if INT: n=world_runs.PEAK.get(n,n.translate(world_runs.TW) if key=="chongli" else n)
        if key in world_runs.KR: n=world_runs.peak_kr(n)
        if n is None: continue
        x,z=map(float,fr.xz(a,o))
        if not f.exists():  # hand-listed peaks: snap to the DEM summit that matches the published height
            g,sz,nn=(hm,mk,mn) if math.hypot(x,z)<19000 else (hf,fk,fn); cs=sz/(nn-1); r=int(2600/cs); i,j=int((z+sz/2)/cs),int((x+sz/2)/cs); w=g[i-r:i+r+1,j-r:j+r+1]
            pkm=(w==ndi.maximum_filter(w,5)); q=np.where(pkm,np.abs(w-e)+.012*np.hypot(*np.mgrid[-r:r+1,-r:r+1])*cs,1e9); a_,b_=np.unravel_index(np.argmin(q),q.shape); x,z=(j-r+b_)*cs-sz/2,(i-r+a_)*cs-sz/2
        pk.append((e,n,x,z))
    pk.sort(reverse=True); keep=[]
    for e,n,x,z in pk:
        D=math.hypot(x,z)
        if D>80000 or any(math.hypot(x-k[1],z-k[2])<max(900,D*.045) for k in keep): continue
        hd=float(ndi.map_coordinates(hf,[[(z/fk+.5)*(fn-1)],[(x/fk+.5)*(fn-1)]],order=1)[0]); keep.append([n,round(x),round(z),round(e),round(e-hd)])
    keep=sorted(keep,key=lambda k:-(k[3]-300)/math.hypot(math.hypot(k[1],k[2]),4000))[:36]
    if YM: keep=[[n_,x_,z_,e_,0] for n_,x_,z_,e_ in yangming.CITY]+keep
    seen=set()  # the game tells runs apart by name: a second run of the same name gets its area behind it
    for c in courses:
        if c["name"] in seen: c["name"]=f'{c["name"]}({c["zone"]})'
        seen.add(c["name"])
    meta=dict(key=key,jp=sp["jp"],zh=sp["zh"],pref=sp["pref"],lat=fr.lat,lon=fr.lon,nx=nx,nz=nz,cell=CELL,h0=lo_,hs=.05,treeline=sp["tl"],mid=dict(size=mk,n=mn,h0=-10,hs=MS),far=dict(size=fk,n=fn,h0=-10,hs=MS),courses=courses,lifts=lifts,buildings=blds,peaks=keep,**(dict(landmarks=[{("y0" if k=="y" else k):(round(float(v),3) if isinstance(v,(float,np.floating)) else v) for k,v in m_.items() if v is not None} for m_ in land],snowline=230 if YM else -150 if TK else 2650) if TW else {}),**(dict(decks=[[round(float(v),2) for v in q] for q in DECK],marble=[round(float(fr.xz(24.17,o_)[0])) for o_ in(121.44,121.515)],part=True) if TK else {}),**(dict(snowcore=230,lakes=lakes,vents=yangming.VENTS,city="city.bin") if YM else {}))
    if INT: meta.update(world_runs.META[key],tz=sp["tz"],intl=True); meta["lifts"]=[dict(l_,name=(l_["name"].translate(world_runs.TW) if key=="chongli" else l_["name"]).replace("リフト","纜車")) for l_ in lifts]
    if key in world_runs.KR: meta["lifts"]=[dict(l_,name=world_runs.korean(l_["name"],True)) for l_ in meta["lifts"]]
    if key=="chongli": meta["hills"]=ruyi.HILLS
    if key in venues.KEYS: meta["hills"]=HL
    if key=="jiangjun":  # labels in Traditional Chinese, like the rest of the game
        tw=lambda t:re.sub(r"^(\d+) ?号",r"\1號",t).translate(str.maketrans("将军号缆车级园牵乌顶","將軍號纜車級園牽烏頂"))
        meta["jp"]=tw(meta["jp"]).replace("场","場")
        for l_ in lifts: l_["name"]="纜車" if l_["name"]=="リフト" else re.sub(r"^(\d)索$",r"\1號索道",tw(l_["name"]))
        for p_ in keep: p_[0]=re.sub(r" \d+$","",tw(p_[0]))
    plain_names.plain(meta); (out/"meta.json").write_text(json.dumps(meta,ensure_ascii=False,separators=(",",":")),encoding="utf8")
    # debug sheet
    sh=shade(h,CELL)*200+30; rgb=np.stack([sh]*3,-1); rgb[...,1]=rgb[...,1]*(1-td*.2); rgb[...,0]*=1-td*.6; rgb[...,2]*=1-td*.6; rgb[sd>0]=rgb[sd>0]*.4+np.array([140,170,255])*.6; rgb[mog>90]=[255,120,60]; rgb[ung>90]=[190,90,255]; rgb[road>90]=[90,90,90]; rgb[wm>90]=[40,60,160]
    dbg=Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)); dbg.thumbnail((1500,1500)); return key,meta,dbg
if __name__=="__main__":
    sys.stdout.reconfigure(encoding="utf8"); key,m,dbg=build(sys.argv[1])
    if len(sys.argv)>2: dbg.save(sys.argv[2]+f"/b_{key}.jpg",quality=88)
    print(f"== {key} {m['nx']}x{m['nz']} courses {len(m['courses'])} lifts {len(m['lifts'])} bld {len(m['buildings'])}")
    print("PEAKS"," ".join(f"{p[0]}{p[3]}({p[4]:+})" for p in m["peaks"]))
    for c in m["courses"]:
        fl=" <<LEN" if c["olen"] and not .6<c["len"]/c["olen"]<1.6 else ""; print(f"{c['name']} L{c['len']}/{c['olen']} max{c['max']}/{c['omax']} {c['top']}>{c['bot']}{fl}",end="; ")
    print()
