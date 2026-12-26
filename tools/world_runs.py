"""Runs of the resorts outside Japan, assembled from the named OpenStreetMap pistes: pieces of one run are chained downhill, zones come from the nearest listed centre."""
import re, math, unicodedata
import numpy as np
NEW=("verbier","wengen","alpedhuez","stanton","vail","snowmass","alta","bigsky","whistler","pyeongchang","cortina","courchevel","high1","muju","valle","catedral","avoriaz","etna","gulmarg","narvik","treble")
KR=("pyeongchang","high1","muju")
KEYS=("zermatt","chamonix","jackson","palisades","chongli")+NEW
AMER=("jackson","palisades","vail","snowmass","alta","bigsky","whistler")  # black runs there are left ungroomed unless tagged otherwise
LV={"novice":1,"easy":1,"intermediate":2,"advanced":3,"expert":4,"extreme":4,"freeride":4}
ZONES={ # name, lat, lon
 "zermatt":[("羅特峰・蘇內加 Rothorn–Sunnegga",46.0185,7.782),("戈爾內格拉特 Gornergrat",45.990,7.778),("羅特納斯・斯托克峰 Rote Nase–Stockhorn",45.990,7.805),("黑湖 Schwarzsee",45.991,7.712),("特羅肯納・小馬特洪峰 Trockener Steg",45.963,7.722),("切爾維尼亞側(義大利)Plateau Rosa",45.934,7.703)],
 "chamonix":[("布列旺 Brévent–Planpraz",45.938,6.848),("夏朗儂 Charlanon–Cornu",45.950,6.860),("弗萊熱 Flégère–Index",45.965,6.880),("大蒙特 Grands Montets",45.958,6.947),("谷底初學區",45.925,6.873),("冰河野雪 Vallée Blanche",45.927,6.935)],
 "jackson":[("朗德夫山 Rendezvous(空中纜車)",43.594,-110.869),("荷巴克 Hobacks",43.584,-110.858),("索布萊特・雷霆 Sublette–Thunder",43.592,-110.860),("加斯珀 Casper–Gondola",43.602,-110.850),("阿普雷沃 Apres Vous–Teton",43.608,-110.838),("山腳區 Village",43.592,-110.835)],
 "palisades":[("KT-22・Exhibition",39.1835,-120.243),("紅狗・雪王 Red Dog–Snow King",39.188,-120.229),("海德沃・西伯利亞 Headwall–Siberia",39.181,-120.268),("黃金海岸・移民峰 Gold Coast–Emigrant",39.191,-120.272),("雪莉湖・花崗岩 Shirley–Granite Chief",39.198,-120.277),("高營地 High Camp",39.196,-120.263),("山腳・銀礦谷 Village–Silverado",39.199,-120.240),("高山草原 Alpine Bowl–Summit",39.152,-120.246),("舍伍德・湖景 Sherwood–Lakeview",39.153,-120.228),("高山草原 山腳",39.164,-120.238)],
 "verbier":[("梅德蘭・呂內特 Médran–Ruinettes",46.092,7.247),("阿特拉 Attelas",46.095,7.270),("鹽湖谷 Lac des Vaux",46.104,7.272),("拉紹 La Chaux",46.083,7.279),("福爾山 Mont Fort",46.083,7.314),("托爾坦 Tortin–Gentianes",46.104,7.302),("薩沃萊爾 Savoleyres",46.116,7.222)],
 "wengen":[("曼利申 Männlichen",46.609,7.955),("小夏戴克 Kleine Scheidegg",46.585,7.965),("勞伯峰 Lauberhorn–Wixi",46.585,7.950),("艾格冰河 Eigergletscher",46.576,7.972),("溫根 Wengen",46.603,7.925),("格林德瓦 Grindelwald Grund",46.617,8.010),("米倫 Mürren–Winteregg",46.572,7.895)],
 "alpedhuez":[("于埃 Alpe d'Huez",45.096,6.070),("訊號峰 Signal",45.099,6.060),("白岩 Lièvre Blanc–Marmottes",45.106,6.098),("白峰 Pic Blanc",45.124,6.124),("埃爾皮 Herpie",45.111,6.124),("普特朗 Poutran",45.116,6.078),("沃雅尼・阿爾佩特 Vaujany–Alpette",45.136,6.090),("歐里斯 Auris",45.078,6.088),("奧茲 Oz-en-Oisans",45.127,6.060)],
 "stanton":[("加爾齊格 Galzig",47.130,10.228),("瓦盧加 Valluga–Schindler",47.150,10.212),("卡帕爾 Kapall–Gampen",47.146,10.262),("倫德爾 Rendl",47.114,10.280),("聖克里斯托夫 St. Christoph",47.129,10.212),("史圖本 Stuben–Albona",47.127,10.170),("楚爾斯 Zürs",47.165,10.165)],
 "vail":[("韋爾村 Vail Village",39.632,-106.372),("獅頭 Lionshead",39.630,-106.395),("中韋爾 Mid-Vail",39.618,-106.368),("金峰・北木 Golden Peak–Northwoods",39.622,-106.348),("後碗 Sun Down–Sun Up Bowl",39.602,-106.370),("中國碗 China–Siberia Bowl",39.600,-106.335),("藍天盆地 Blue Sky Basin",39.578,-106.340)],
 "snowmass":[("雪堆村 Snowmass Village",39.208,-106.950),("大伯恩 Big Burn",39.188,-106.968),("高阿爾卑斯 High Alpine",39.176,-106.955),("榆木營 Elk Camp",39.186,-106.925),("雙溪 Two Creeks",39.200,-106.925),("坎普尼 Campground–Sam's Knob",39.193,-106.978),("雪堆巔峰 The Cirque",39.165,-106.960)],
 "alta":[("阿爾塔 Collins–Wildcat",40.583,-111.640),("蘇格拉夫 Sugarloaf–Supreme",40.572,-111.622),("巴爾迪山 Mt. Baldy",40.569,-111.638),("雪鳥 Peruvian Gulch",40.572,-111.650),("加德谷 Gad Valley",40.568,-111.665),("礦盆地 Mineral Basin",40.558,-111.638),("布萊頓 Brighton",40.597,-111.592)],
 "bigsky":[("山村 Mountain Village",45.285,-111.402),("孤峰 Lone Peak",45.279,-111.449),("安德賽特 Andesite",45.276,-111.387),("孤月 Moonlight Basin",45.299,-111.432),("挑戰者 Challenger–Headwaters",45.291,-111.430),("南面 Dakota–Shedhorn",45.264,-111.430),("西班牙峰 Spanish Peaks",45.260,-111.400)],
 "whistler":[("惠斯勒山 中段 Whistler Mid",50.085,-122.958),("惠斯勒山 高山 Whistler Alpine",50.063,-122.960),("和諧・交響 Harmony–Symphony",50.060,-122.935),("溪畔 Creekside",50.085,-122.980),("惠斯勒村 Whistler Village",50.105,-122.955),("黑梳山 Blackcomb",50.100,-122.920),("黑梳山 冰河 Blackcomb Glacier",50.085,-122.885),("七重天 7th Heaven",50.082,-122.900)],
 "pyeongchang":[("龍平 藍區 Dragon Valley",37.641,128.682),("龍平 彩虹 Rainbow",37.617,128.671),("龍平 銀區 Silver",37.637,128.692),("龍平 紅區 Red",37.638,128.675),("阿爾卑西亞 Alpensia",37.655,128.675)],
 "high1":[("山頂 Mountain Top",37.1815,128.8225),("維多利亞 Victoria",37.186,128.831),("中段 Mountain Hub",37.194,128.824),("山谷 Valley",37.204,128.835)],
 "muju":[("雪川 Seolcheon",35.883,127.7455),("絲路 Silk Road",35.876,127.754),("雪川峰 Seolcheonbong",35.868,127.747),("晚仙 Manseon",35.887,127.737),("晚仙 高處 Manseon Upper",35.883,127.7315)],
 "valle":[("內瓦多山谷 Valle Nevado",-33.345,-70.251),("三尖峰 Tres Puntas",-33.322,-70.243),("拉帕爾瓦 La Parva",-33.332,-70.283),("拉帕爾瓦 高處 Piuquenes",-33.321,-70.265),("科羅拉多 El Colorado",-33.348,-70.277),("法雷洛內斯 Farellones",-33.354,-70.306)],
 "catedral":[("山腳 Villa Catedral",-41.166,-71.448),("禿鷹 Cóndor",-41.159,-71.462),("內瓦達角 Punta Nevada",-41.162,-71.479),("公主角 Punta Princesa",-41.170,-71.479),("南面 Sur 2000",-41.176,-71.468)],
 "avoriaz":[("瑞士牆 Chavanette",46.174,6.808),("阿沃里亞 Avoriaz",46.190,6.772),("林達雷 Lindarets",46.205,6.785),("阿拉爾・福爾內 Arare–Fornet",46.172,6.788),("萊克羅塞 Les Crosets",46.184,6.828),("普拉納肖 Planachaux",46.174,6.843),("尚普桑 Champoussin",46.207,6.855)],
 "etna":[("薩皮恩札 Rifugio Sapienza",37.707,14.998),("蒙塔尼奧拉 Montagnola",37.717,15.000),("火山口 Crateri Sommitali",37.747,14.998),("普羅文札納 Piano Provenzana",37.793,15.030),("北坡 Etna Nord",37.785,15.014)],
 "gulmarg":[("古爾馬爾格 Gulmarg",34.048,74.386),("孔多里 Kongdoori",34.031,74.363),("阿法瓦特峰 Apharwat",34.016,74.345),("瑪麗肩 Mary Shoulder",34.026,74.354)],
 "narvik":[("納爾維克 Narvikfjellet",68.430,17.461),("纜車山頂 Øvre Fjellheis",68.423,17.457),("林肯峰 Linken",68.4215,17.479),("安克內斯 Ankenes",68.404,17.385)],
 "treble":[("主盆地 Home Basin",-44.630,168.890),("馬鞍盆地 Saddle Basin",-44.635,168.879),("莫塔塔普溝槽 Motatapu Chutes",-44.641,168.879),("好萊塢碗 Hollywood Bowl",-44.641,168.872)],
 "cortina":[("托法納 Tofana",46.533,12.090),("波可爾 Pocol–Socrepes",46.525,12.110),("法洛里亞 Faloria",46.529,12.165),("克里斯塔洛 Cristallo–Mietres",46.555,12.170)],
 "courchevel":[("庫雪維爾 1850",45.408,6.630),("索利爾 Saulire–Verdons",45.392,6.610),("庫雪維爾 1650 Moriond",45.405,6.655),("勒普拉・拉塔尼亞 Le Praz–La Tania",45.425,6.610),("美麗貝爾 Méribel",45.395,6.575),("美麗貝爾・莫塔雷 Mottaret",45.375,6.585),("岩石山 Roc de Fer–Altiport",45.405,6.555)],
 "chongli":[("萬龍",40.955,115.395),("雲頂(賽事場地)",40.953,115.416),("太舞",40.884,115.440),("雪如意",40.909,115.464)]}
TW=str.maketrans("龙飞银卧连缆车罗剪兰头挑战蓝迪风铃蔷伦绒绿锦带药玛莲凤仙葵浩滩场顶万云锚蒲旋词线岩东兆纷逐边兴红丰马闪电张综会国级坝术滑紫银彩雾术烟术灵树灯样长娇腾短雾祥兰华锐场际转艺里弯区酷炫单双极逸岭进归寿罂蓟翠门围乐贵锁链蘑动与约条达纳见观语业举办雪风园练习场综转换关关边线线连杨银头剪坡气轮杂技尔","龍飛銀臥連纜車羅剪蘭頭挑戰藍迪風鈴薔倫絨綠錦帶藥瑪蓮鳳仙葵浩灘場頂萬雲錨蒲旋詞線岩東兆紛逐邊興紅豐馬閃電張綜會國級壩術滑紫銀彩霧術煙術靈樹燈樣長嬌騰短霧祥蘭華銳場際轉藝裡彎區酷炫單雙極逸嶺進歸壽罌薊翠門圍樂貴鎖鏈蘑動與約條達納見觀語業舉辦雪風園練習場綜轉換關關邊線線連楊銀頭剪坡氣輪雜技爾")
TW.update({ord(a):b for a,b in dict(障="障",碍="礙",药="藥",萝="蘿",丁="丁",龙="龍",狼="狼",恐="恐").items()})
FIXED={"U型池":"U 型場地(賽場)","坡面障碍技巧":"坡面障礙技巧(賽場)","空中技巧":"空中技巧(賽場)","雪上技巧":"雪上技巧(賽場)","追逐道":"障礙追逐道(賽場)"}
# giant slalom line on the terrain between the mapped competition courses; FIS: start 2029 m, finish 1878 m, 583 m long, 28 gates
RACE={}
def clean(key,nm,rf):
    """Names of the newer resorts: drop mappers' remarks, show bare run numbers as numbers."""
    nm=re.sub(r"\s*\((?=[^)]*(?:sometimes|stillgelegt|only|rarely|closed|geschlossen|fermé|nur während))[^)]*\)\s*"," ",nm,flags=re.I).replace("Search Ski Areas, Lifts, and Runs ","").strip()
    nm=nm or rf.split(";")[0].strip()
    return f"{nm} 號雪道" if re.fullmatch(r"\d{1,3}[a-zA-Z]?",nm) else nm
def fold(nm): return re.sub(r"\s*([-–/])\s*",r"\1",unicodedata.normalize("NFKD",nm).encode("ascii","ignore").decode() or nm).casefold() if nm.isascii() or any("À"<=c<="ÿ" for c in nm) else nm
def build(key,el,xy,W,H,hs,hsm):
    P=[e for e in el if e["type"]=="way" and e.get("tags",{}).get("piste:type") in("downhill","connection")]; hx,hz=W/2-45,H/2-45; grp={}; un=[]
    spell={}; y=lambda q:float(hs(hsm,*q)[0])
    for e in P:
        g=xy(e); t=e["tags"]; ok=(np.abs(g[:,0])<hx)&(np.abs(g[:,1])<hz)
        if not ok.any(): continue
        # longest stretch inside the playable area
        best=(0,0); i=0
        while i<len(ok):
            if ok[i]:
                j=i
                while j+1<len(ok) and ok[j+1]: j+=1
                best=max(best,(j-i,i)); i=j
            i+=1
        g=g[best[1]:best[1]+best[0]+1]
        if len(g)<2: continue
        cl=len(g)>3 and np.allclose(g[0],g[-1])
        if y(g[0])<y(g[-1]): g=g[::-1]
        nm=(((t.get("name") if t.get("name") in KRH else t.get("name:en")) if key in KR else None) or t.get("name") or t.get("piste:name") or "").strip(); rf=(t.get("piste:ref") or t.get("ref") or "").strip(); lv=LV.get(t.get("piste:difficulty"),2); gr=t.get("piste:grooming","")
        sf="m" if "mogul" in gr else "u" if ("backcountry" in gr or gr=="no" or t.get("piste:difficulty") in(("freeride","extreme") if key in("high1","muju") else ("freeride","extreme","expert")) or (lv==3 and key in AMER and "classic" not in gr)) else "g"
        L=float(np.hypot(*np.diff(g,axis=0).T).sum())
        if key in NEW: nm=clean(key,nm,rf); nm=spell.setdefault(fold(nm),nm) if nm else nm  # one run written two ways is one run
        (grp.setdefault((nm,rf if key=="zermatt" else ""),[]) if nm else un).append(dict(g=g,lv=lv,sf=sf,L=L,cl=cl,ref=rf,top=y(g[0]),bot=y(g[-1]),t=t))
    out=[]; names={}
    def add(nm,ws):
        ln=[w for w in ws if not w["cl"]]
        for w in ws:
            if w["cl"] and not ln:  # mapped only as an area: highest to lowest corner
                h=[y(q) for q in w["g"]]; a,b=w["g"][int(np.argmax(h))],w["g"][int(np.argmin(h))]; ln=[dict(w,g=np.array([a,b]),L=float(np.hypot(*(a-b))),top=max(h),bot=min(h))]
        ln.sort(key=lambda w:-w["top"]); used=[False]*len(ln); k=0
        for i,w in enumerate(ln):
            if used[i]: continue
            used[i]=True; ch=[w]; e=w["g"][-1]
            while True:
                c=[(np.hypot(*(ln[j]["g"][0]-e))-.02*ln[j]["L"],j) for j in range(len(ln)) if not used[j] and np.hypot(*(ln[j]["g"][0]-e))<45 and ln[j]["bot"]<y(e)-1]
                if not c: break
                j=min(c)[1]; used[j]=True; ch.append(ln[j]); e=ln[j]["g"][-1]
            g=np.vstack([c["g"] for c in ch]); L=sum(c["L"] for c in ch); drop=ch[0]["top"]-ch[-1]["bot"]
            if L<110 or drop<8: continue
            if k and L<260: continue  # short parallel branches stay in the snow surface but not in the list
            k+=1; big=max(ch,key=lambda c:c["L"]); n2=nm+(f" {k}" if k>1 else ""); names[n2]=names.get(n2,0)+1
            if names[n2]>1: n2+=f" ({names[n2]})"
            m=g[len(g)//2]; out.append((n2,max(c["lv"] for c in ch) if key!="zermatt" else big["lv"],big["sf"],[("line",*g.tolist())],None,None,m))
    for (nm,rf),ws in grp.items():
        if nm in SKIPN: continue
        if key=="gulmarg" and all(w["cl"] for w in ws):  # the bowls are mapped as areas: the natural way from the top corner to the bottom one
            w=max(ws,key=lambda w:w["L"]); h=[y(q) for q in w["g"]]; a,b=w["g"][int(np.argmax(h))],w["g"][int(np.argmin(h))]
            if max(h)-min(h)>60: out.append((nm,max(3,w["lv"]) if w["sf"]=="u" else w["lv"],w["sf"],[("auto",tuple(a),tuple(b),"steep")],None,None,(a+b)/2))
            continue
        nm=FIXED.get(nm,nm)
        if key=="chongli": nm=re.sub(r"^(\d+[A-Z]?)(?: - )?\s*",r"\1 ",nm.translate(TW)).replace("  "," ").replace("ferry","")
        if key in KR: nm=korean(nm)
        add((rf+" " if rf and key=="zermatt" else "")+nm,ws)
    n=0
    for w in sorted(un,key=lambda w:-w["top"]):
        if w["cl"] or w["L"]<450 or w["top"]-w["bot"]<25: continue
        n+=1; add((w["ref"]+" " if w["ref"] else "")+f"未命名雪道 {n}",[w])
    if key in NEW and len(out)>300:  # hundreds of mapped ways (惠斯勒): leave short stubs, access paths and third branches in the snow but not in the list
        L_=lambda o:float(np.hypot(*np.diff(np.array(o[3][0][1:]),axis=0).T).sum())
        out=[o for o in out if L_(o)>=300 and not re.search(r"Access|Exit|Connect[oe]r|Chairlift|Gondola|Upper Line|Glades? Area|Ski [Ii]n|Ski Out|Entrance|Entry| [3-9]$",o[0])]
    out=[(*RENAME[key,o[0]],*o[3:]) if (key,o[0]) in RENAME else o for o in out]
    for nm,lv,sf,q in EXTRA.get(key,[]):
        g=[xy(dict(geometry=[dict(lat=a,lon=b)]))[0] for a,b in q]; out.append((nm,lv,sf,[("auto",tuple(a),tuple(b),"steep") for a,b in zip(g,g[1:])],None,None,g[0]))
    if key in OWN:  # pistes without a name
        n={}; new=[]
        for o in out:
            if "未命名雪道" in o[0]: z=zone(key,FR,o[6]); n[z]=n.get(z,0)+1; zh,en=z.split(" ",1); o=(f"({zh} {en} {n[z]})",*o[1:])
            new.append(o)
        out=new
    return out
FR=None  # the frame of the map being built, set by build.py
# 平昌: run and lift names in Chinese and English (the map has Hangul and name:en)
KRN={"Rainbow":"彩虹","Rainbow I":"彩虹 1","Rainbow II":"彩虹 2","Rainbow III":"彩虹 3","Rainbow IV":"彩虹 4","Rainbow Paradise":"彩虹樂園","Rainbow Gondola":"彩虹纜車","Gold":"黃金","Gold Fantastic":"黃金幻想","Gold Valley":"黃金谷","Gold Paradise":"黃金樂園","New Gold":"新黃金","Red":"紅色","New Red":"新紅色","Red Paradise":"紅色樂園","Red Paradise-Gold":"紅色樂園・黃金","Blue":"藍色","Pink":"粉紅","Silver":"銀色","Silver Paradise":"銀色樂園","Green":"綠色","Mega Green":"超級綠","Yellow":"黃色","New Yellow":"新黃色","Bridge":"橋"}
KRH={"레드 파라다이스":"Red Paradise","레드 파라다이스-골드":"Red Paradise-Gold","레인보우":"Rainbow","레드":"Red","뉴골드":"New Gold","실버":"Silver","그린":"Green","블루":"Blue","브릿지":"Bridge","뉴레드":"New Red","골드":"Gold","메가그린":"Mega Green","레인보우 곤돌라":"Rainbow Gondola"}
KRH.update({"R. 가드너":"R. Gardner","프리웨이": "Freeway", "실크로드 상단": "Silk Road Upper", "실크로드 하단": "Silk Road Lower", "웨스턴": "Western", "레이더스 상단": "Raiders Upper", "레이더스 하단": "Raiders Lower", "이스턴 상단": "Eastern Upper", "이스턴 하단": "Eastern Lower", "커넥션": "Connection", "야마가": "Yamaga", "루키힐": "Rookie Hill", "터보": "Turbo", "파노라마": "Panorama", "자키": "Jockey", "썬다운": "Sundown", "서역기행 상단": "Seoyeok Upper", "서역기행 하단": "Seoyeok Lower", "모차르트": "Mozart", "알레그로": "Allegro", "카텐챠": "Cadenza", "미뉴에트": "Minuet", "폴카": "Polka", "스피츠 상단": "Spitz Upper", "스피츠 하단": "Spitz Lower", "플라밍고": "Flamingo", "모데라토": "Moderato", "안단테": "Andante", "왈츠": "Waltz", "필그림": "Pilgrim", "쇼트컷": "Shortcut", "챌린지": "Challenge", "곤돌라": "Gondola", "무주 익스프레스": "Muju Express", "크루저": "Cruiser", "멜로디": "Melody", "코러스": "Chorus", "스쿨버스": "School Bus", "보트": "Boat", "쌍쌍": "Ssangssang", "카누": "Canoe", "요트": "Yacht", "에코": "Echo", "라이너": "Liner", "하모니": "Harmony", "빅토리아": "Victoria", "아폴로": "Apollo", "아테나": "Athena", "헤라": "Hera", "제우스": "Zeus", "주피터": "Jupiter", "마운틴 곤돌라": "Mountain Gondola", "하이원 곤돌라": "High1 Gondola", "밸리 곤돌라": "Valley Gondola"})
KRN.update({"R. Gardner":"R. 加德納","Freeway": "自由大道", "Silk Road Upper": "絲路 上段", "Silk Road Lower": "絲路 下段", "Western": "西部", "Raiders Upper": "突擊者 上段", "Raiders Lower": "突擊者 下段", "Eastern Upper": "東部 上段", "Eastern Lower": "東部 下段", "Connection": "連絡道", "Yamaga": "山家", "Rookie Hill": "新手丘", "Turbo": "渦輪", "Panorama": "全景", "Jockey": "騎師", "Sundown": "日落", "Seoyeok Upper": "西域紀行 上段", "Seoyeok Lower": "西域紀行 下段", "Mozart": "莫札特", "Allegro": "快板", "Cadenza": "華彩", "Minuet": "小步舞曲", "Polka": "波卡", "Spitz Upper": "尖峰 上段", "Spitz Lower": "尖峰 下段", "Flamingo": "紅鶴", "Moderato": "中板", "Andante": "行板", "Waltz": "華爾滋", "Pilgrim": "朝聖者", "Shortcut": "捷徑", "Challenge": "挑戰", "Gondola": "德裕山纜車", "Muju Express": "茂朱快線", "Cruiser": "巡航", "Melody": "旋律", "Chorus": "合唱", "School Bus": "校車", "Boat": "小船", "Ssangssang": "雙雙", "Canoe": "獨木舟", "Yacht": "帆船", "Echo": "回音", "Liner": "班船", "Harmony": "和聲", "Victoria": "維多利亞", "Apollo": "阿波羅", "Athena": "雅典娜", "Hera": "赫拉", "Zeus": "宙斯", "Jupiter": "朱比特", "Mountain Gondola": "高山纜車", "High1 Gondola": "High1 纜車", "Valley Gondola": "山谷纜車"})
def korean(nm,lift=False):
    """'레인보우1' or 'Rainbow I' -> '彩虹 1 Rainbow 1'"""
    en=re.sub(r"(?<=[a-z])(?=\d)"," ",KRH.get(nm,nm)); m=re.fullmatch(r"(.*?)( \d+| \(\d+\))*",en); base,tail=(m[1],en[len(m[1]):]) if m else (en,"")
    base={"blue":"Blue"}.get(base,base); zh=KRN.get(base); base=re.sub(r" (I|II|III|IV)$",lambda r:" "+str(["I","II","III","IV"].index(r[1])+1),base)
    if not zh: return nm
    if lift and not zh.endswith("纜車"): zh,base=zh+"纜車",base+" Lift"
    return f"{zh}{tail} {base}{tail}"
KRP={"發旺山":"發旺山 Balwangsan","黃柄山":"黃柄山 Hwangbyeongsan","五台山":"五台山 Odaesan","두타산":"頭陀山 Dutasan","노인봉":"老人峰 Noinbong","동대산":"東臺山 Dongdaesan","소황병산":"小黃柄山 Sohwangbyeongsan","백두대간선자령비석":"仙子嶺 Seonjaryeong"}
KRP.update({"덕유산 향적봉": "德裕山 香積峰 Hyangjeokbong", "설천봉": "雪川峰 Seolcheonbong", "남덕유산": "南德裕山 Namdeogyusan", "민주지산": "岷周之山 Minjujisan", "무룡산": "舞龍山 Muryongsan", "적상산": "赤裳山 Jeoksangsan", "장안산": "長安山 Jangansan", "지리산": "智異山 Jirisan", "천왕봉": "天王峰 Cheonwangbong", "지리산 천왕봉": "智異山 天王峰 Cheonwangbong", "가야산": "伽倻山 Gayasan", "계룡산": "雞龍山 Gyeryongsan", "마이산": "馬耳山 Maisan", "운장산": "雲長山 Unjangsan", "함백산": "咸白山 Hambaeksan", "태백산 장군봉": "太白山 將軍峰 Janggunbong", "태백산": "太白山 Taebaeksan", "백운산": "白雲山 Baegunsan", "두위봉": "斗圍峰 Duwibong", "가리왕산": "加里旺山 Gariwangsan", "청옥산": "青玉山 Cheongoksan", "두타산": "頭陀山 Dutasan", "소백산": "小白山 Sobaeksan", "국망봉": "國望峰 Gungmangbong", "치악산": "雉岳山 Chiaksan"})
_I=["g","kk","n","d","tt","r","m","b","pp","s","ss","","j","jj","ch","k","t","p","h"]; _V=["a","ae","ya","yae","eo","e","yeo","ye","o","wa","wae","oe","yo","u","wo","we","wi","yu","eu","ui","i"]; _T=["","k","k","k","n","n","n","t","l","k","m","l","l","l","p","l","m","p","p","t","t","ng","t","t","k","t","p","t"]
def peak_kr(n):
    """Korean summit names: Chinese characters where well known, else romanised. None for a bare survey point."""
    if n=="삼각점": return None
    if n in KRP: return KRP[n]
    o="".join(_I[(ord(c)-0xAC00)//588]+_V[(ord(c)-0xAC00)%588//28]+_T[(ord(c)-0xAC00)%28] if "가"<=c<="힣" else c for c in n)
    return o[:1].upper()+o[1:]
def zone(key,fr,m):
    c=[(math.hypot(*(np.array(list(map(float,fr.xz(a,o))))-m)),z) for z,a,o in ZONES[key]]; return min(c)[1]

PEAK={"La Voragine":"埃特納火山 Etna","Etna":"埃特納火山 Etna","Montagnola":"蒙塔尼奧拉 Montagnola","Apharwat":"阿法瓦特峰 Apharwat","Shark's Fin":"鯊魚鰭 Shark's Fin","Tatakuti peak":"塔塔庫提峰 Tatakuti","PATHRI PEAK (POONCH)":"帕特里峰 Pathri","Khare ka neza (poonch)":"卡雷卡內扎峰 Khare ka Neza","KHAN PEAK":"汗峰 Khan Peak","5724":None,"Rombakstøtta":"倫巴克峰 Rombakstøtta","Beisfjordtøtta":"拜斯峽灣峰 Beisfjordtøtta","Tredjetoppen":"第三峰 Tredjetoppen","Linken":"林肯峰 Linken","Mount Aspiring / Tititea":"阿斯派靈山 Mount Aspiring / Tititea","Rob Roy Peak":"羅布羅伊峰 Rob Roy Peak","Treble Cone":"三錐山 Treble Cone","Les Hauts Forts":"奧弗堡 Les Hauts Forts","Haute Cime":"南針峰 Haute Cime (Dents du Midi)","Cerro Aconcagua":"阿空加瓜山 Aconcagua","Aconcagua":"阿空加瓜山 Aconcagua","Cerro El Plomo":"普洛莫峰 Cerro El Plomo","El Plomo":"普洛莫峰 Cerro El Plomo","Cerro Plomo":"普洛莫峰 Cerro El Plomo","Volcán Tupungato":"圖蓬加托火山 Tupungato","Tupungato":"圖蓬加托火山 Tupungato","Cerro Tupungato":"圖蓬加托火山 Tupungato","Volcán Tupungatito":"小圖蓬加托火山 Tupungatito","Cerro Tronador":"特羅納多山 Tronador","Monte Tronador":"特羅納多山 Tronador","Volcán Osorno":"奧索爾諾火山 Osorno","Cerro Catedral Sur":"卡特德拉爾山 南峰 Catedral Sur","Cerro Catedral Norte":"卡特德拉爾山 北峰 Catedral Norte","Cerro López":"洛佩斯山 Cerro López","Cerro Otto":"奧托山 Cerro Otto","Cerro La Parva":"拉帕爾瓦峰 La Parva","Cerro Colorado":"科羅拉多山 Cerro Colorado","Eiger":"艾格峰 Eiger","Mönch":"僧侶峰 Mönch","Jungfrau":"少女峰 Jungfrau","Wetterhorn":"韋特峰 Wetterhorn","Schilthorn":"雪朗峰 Schilthorn","Grand Combin":"大孔班 Grand Combin","Grand Combin de Grafeneire":"大孔班 Grand Combin","Mont Fort":"福爾山 Mont Fort","La Meije":"梅日峰 La Meije","Barre des Écrins":"埃克蘭峰 Barre des Écrins","Pic Blanc":"白峰 Pic Blanc","Valluga":"瓦盧加峰 Valluga","Lone Mountain":"孤峰 Lone Mountain","Lone Peak":"孤峰 Lone Peak","Black Tusk":"黑牙峰 Black Tusk","The Black Tusk":"黑牙峰 Black Tusk","Tofana di Mezzo":"中托法納峰 Tofana di Mezzo","Cristallo":"克里斯塔洛峰 Cristallo","Monte Cristallo":"克里斯塔洛峰 Monte Cristallo","발왕산":"發旺山","황병산":"黃柄山","오대산":"五台山","Matterhorn":"馬特洪峰 Matterhorn","Matterhorn/Cervino":"馬特洪峰 Matterhorn","Matterhorn - Cervino":"馬特洪峰 Matterhorn","Dent Blanche":"白牙峰 Dent Blanche","Weisshorn":"魏斯峰 Weisshorn","Dufourspitze":"杜富爾峰 Dufourspitze","Mont Blanc":"白朗峰 Mont Blanc","Mont Blanc / Monte Bianco":"白朗峰 Mont Blanc","Monte Bianco / Mont Blanc":"白朗峰 Mont Blanc","Aiguille du Midi":"南針峰 Aiguille du Midi","Aiguille Verte":"綠針峰 Aiguille Verte","Grandes Jorasses":"大喬拉斯峰 Grandes Jorasses","Grand Teton":"大提頓峰 Grand Teton","Rendezvous Peak":"朗德夫峰 Rendezvous Peak"}
META={"zermatt":dict(farforest=2150),"chamonix":dict(farforest=1950),"jackson":dict(farforest=2950),"palisades":dict(farforest=2600),"chongli":dict(farforest=2100,snowline=1330),
 "verbier":dict(farforest=2050),"wengen":dict(farforest=1900),"alpedhuez":dict(farforest=1850),"stanton":dict(farforest=1850),"vail":dict(farforest=3450),"snowmass":dict(farforest=3450),"alta":dict(farforest=3150),"bigsky":dict(farforest=2750),"whistler":dict(farforest=1750),"pyeongchang":dict(farforest=1600,snowline=650),"high1":dict(farforest=1600,snowline=700),"muju":dict(farforest=1650,snowline=650),"valle":dict(farforest=1500,snowline=1700),"catedral":dict(farforest=1650,snowline=820,lake=768),"cortina":dict(farforest=2050),"courchevel":dict(farforest=2050),
 "avoriaz":dict(farforest=1850),"etna":dict(farforest=1950,snowline=1300,coreline=1330,wonder="etna"),"gulmarg":dict(farforest=3300,snowline=1750),"narvik":dict(farforest=420,dec=4,wonder="narvik"),"treble":dict(farforest=1000,snowline=950,coreline=950,lake=277.5)}
# Names of our own where the map has none: the area and a number, in brackets like every other descriptive name of the game
OWN={"etna","gulmarg","narvik"}
RENAME={("avoriaz","Chavanette (Le Mur Suisse)"):("瑞士牆 Chavanette (Le Mur Suisse)",4,"m"),("etna","Pista Sci Montagnola - Piccolo Rifugio"):("蒙塔尼奧拉滑雪道 Montagnola–Piccolo Rifugio",2,"g")}
SKIPN={"Gulmarg Ski Resort area Phase 2","Sentiero a piste sci"}
# Descents that people ski there but nobody has mapped as a piste: the way between these places (lat, lon) is worked out from the slope
EXTRA={"etna":[("(火山口南坡滑降 Crater Descent South)",3,"u",[(37.7462,14.9925),(37.7330,14.9975),(37.7200,14.9985),(37.7025,14.9985)]),("(火山口北坡滑降 Crater Descent North)",3,"u",[(37.7580,14.9975),(37.7700,15.0065),(37.7835,15.0140),(37.7975,15.0350)])],
 "narvik":[("(從山頂滑到峽灣 Summit to Fjord)",3,"u",[(68.4212,17.4812),(68.4262,17.4672),(68.4333,17.4590),(68.4368,17.4490)])]}
