"""合歡山: the 1966 ski slope between the lift ruin and 松雪樓, plus runs along the real trails and 台14甲.
The historic lift (400 m, 38 single chairs, about 160 m of height) ran from beside 松雪樓 up to the ruin; its open slope is the first run."""
import json, heapq
import numpy as np
from scipy import ndimage as ndi
A,B,C,D="東峰滑雪場","合歡主峰","武嶺・台14甲","石門山・尖山"
# name, level, surface, via points through the trail / road network (m east, south of the map centre) or ("line",...), smoothing (m), zone, width
R=[("東峰滑雪場 主坡(1966)",3,"g",("line",(-22,655),(20,628),(75,578),(130,522),(180,478),(222,440),(240,418)),0,A,58),
 ("東峰山頂至松雪樓",4,"g",("line",(-284,914),(-235,868),(-180,808),(-125,752),(-75,706),(-22,662),(20,628),(75,578),(130,522),(180,478),(222,440),(240,418)),0,A,34),
 ("東峰東坡 往滑雪山莊",3,"u",("line",(-22,662),(40,712),(110,735),(190,712),(268,664),(330,606),(362,556)),0,A,30),
 ("東峰北坡步道",4,"u",[(-215,812),(59,244)],14,A,20),
 ("主峰車道",1,"g",[(-1258,222),(-1252,1146)],8,B,14),
 ("主峰往武嶺",3,"g",[(-1244,252),(-1209,510),(-906,707),(-812,760)],14,B,26),
 ("主峰東稜 往合歡谷",4,"u",[(-1188,98),(-265,65)],16,B,24),
 ("南峰往昆陽",3,"u",[(-1528,2192),(-1164,2426)],12,B,20),
 ("台14甲 武嶺至遊客中心",1,"g",[(-790,745),(20,215)],5,C,13),
 ("台14甲 武嶺至昆陽",1,"g",[(-840,752),(-1190,2380)],5,C,13),
 ("台14甲 克難關至小風口",2,"g",[(-118,-1050),(338,-1985)],5,C,13),
 ("石門山步道",1,"g",[(59,-935),(30,-219)],12,D,18),
 ("石門山往克難關",3,"u",[(59,-935),(-90,-1066)],10,D,24),
 ("合歡尖山南坡",3,"u",[(-36,-51),(56,161)],10,D,26)]
WIDTH={("hehuan",r[0]):r[6] for r in R}
def runs(raw,xy,R=R,files=("hehuan_trails.json","hehuan_ctx.json")):
    pos={}; adj={}; key=lambda p:(round(p["lat"],6),round(p["lon"],6))
    for f in files:
        for e in json.load(open(raw/f,encoding="utf8"))["elements"]:
            if e["type"]!="way" or "highway" not in e.get("tags",{}) or "geometry" not in e: continue
            q=xy(e); n=[key(p) for p in e["geometry"]]; k=1 if e["tags"]["highway"] in("primary","path","footway","track","service") else 1.5
            for a,p in zip(n,q): pos[a]=p
            for i in range(len(n)-1): d=float(np.hypot(*(q[i+1]-q[i])))*k; adj.setdefault(n[i],[]).append((n[i+1],d)); adj.setdefault(n[i+1],[]).append((n[i],d))
    K=list(pos); Q=np.array([pos[k] for k in K]); out=[]
    for name,lv,sf,via,sm,zone,_ in R:
        if via[0]=="line": g=np.array(via[1:],float); st=6
        else:
            v=[K[int(np.argmin(np.hypot(*(Q-p).T)))] for p in via]; path=[v[0]]
            for a,b in zip(v,v[1:]):
                T={a:0}; pr={}; h=[(0,a)]
                while h:
                    d,u=heapq.heappop(h)
                    if u==b: break
                    if d>T[u]: continue
                    for w,l in adj[u]:
                        if d+l<T.get(w,1e18): T[w]=d+l; pr[w]=u; heapq.heappush(h,(d+l,w))
                s=[b]
                while s[-1]!=a: s.append(pr[s[-1]])
                path+=s[::-1][1:]
            g=np.array([pos[k] for k in path])
        d=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))]; s=np.linspace(0,d[-1],max(8,int(d[-1]/4))); g=np.stack([np.interp(s,d,g[:,0]),np.interp(s,d,g[:,1])],-1)
        if sm: a,b=g[0].copy(),g[-1].copy(); g=ndi.gaussian_filter1d(g,sm/4,axis=0,mode="nearest"); g[0],g[-1]=a,b
        out.append((name,lv,sf,g,zone))
    return out
# buildings drawn by hand in the game (web/js/landmarks.js): OSM way -> kind
MARK={428124950:"ruin",237332552:"songxue",237332540:"visitor",237332535:"lodge"}
# point landmarks: kind, lat, lon, heading of the front (deg from north, clockwise), radius of the levelled pad
POINT=[("wuling",24.13706,121.27584,0,(19,11)),("forestpark",24.14193,121.28463,235,4),("npstone",24.12172,121.27278,300,3),("tower",24.14249,121.27137,0,4),
 ("post",24.14263,121.27122,60,2,"合歡山主峰","3417"),("post",24.13567,121.28111,40,2,"合歡山東峰","3421"),("post",24.15244,121.28459,180,2,"石門山","3237"),("post",24.14441,121.28360,150,2,"合歡尖山","3217")]
