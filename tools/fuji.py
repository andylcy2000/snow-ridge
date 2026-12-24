"""富士山: the climbing routes (OpenStreetMap hiking ways) turned into ski runs.
Each route is the shortest path through the trail network between via points, preferring ways that carry the route's own name.
In winter the switchbacks are buried, so the zigzags are averaged out: the run follows the corridor of the trail down the slope."""
import json, heapq, math
import numpy as np
from scipy import ndimage as ndi
# name, level, name patterns to prefer, via points top to bottom (m east / south of the map centre), smoothing length (m), zone
R=[("吉田ルート(上り)",3,("吉田ルート「上り」","須走ルート「上り」","河口湖ルート「上り」","須走ルート「登り」"),[(-1675,-87),(-1126,-475),(-749,-1380),(-389,-2137),(-897,-2808),(-1755,-3252)],45,"吉田口"),
 ("吉田ルート(下り)",3,("ルート「下り」","吉田ルート"),[(-1648,8),(-1125,-394),(-944,-543),(-349,-2066),(-897,-2808),(-1755,-3252)],110,"吉田口"),
 ("吉田口登山道 六合目~馬返し",2,("富士上吉田線",),[(-361,-2226),(-352,-2658),(-171,-2921),(194,-3613),(466,-4079),(659,-5261)],35,"吉田口"),
 ("吉田口全程 山頂~馬返し",4,("吉田ルート「上り」","須走ルート「上り」","河口湖ルート「上り」","須走ルート「登り」","富士上吉田線"),[(-1675,-87),(-1126,-475),(-749,-1380),(-389,-2137),(-352,-2658),(-171,-2921),(194,-3613),(466,-4079),(659,-5261)],45,"吉田口"),
 ("精進口登山道",2,("富士精進線",),[(-1807,-3322),(-4686,-5269)],35,"吉田口"),
 ("須走ルート(登り)",3,("須走ルート",),[(-1675,-87),(-1137,-445),(-824,-454),(1908,-421),(2451,-122)],45,"須走口"),
 ("須走ルート(下り・砂走り)",3,("ルート「下り」","ルート / 須走","須走ルート"),[(-1648,8),(-1125,-394),(-1045,-432),(-824,-454),(-261,-422),(-71,-201),(692,-317),(1838,-385),(2451,-122)],90,"須走口"),
 ("御殿場ルート(登り)",3,("御殿場ルート",),[(-1804,584),(-567,1211),(346,1559),(1281,2230),(3528,3119),(3922,3250)],70,"御殿場口"),
 ("御殿場ルート(下り・大砂走り)",3,("御殿場ルート",),[(-1804,584),(-567,1211),(-507,1225),(-174,1692),(3528,3119),(3922,3250)],70,"御殿場口"),
 ("プリンスルート(經寶永山)",3,("御殿場ルート",),[(-1804,584),(-567,1211),(-174,1692),(-100,2180),(-365,2436),(-761,2890),(-1199,2859),(-1312,3158)],60,"御殿場口"),
 ("富士宮ルート",4,("富士宮ルート",),[(-1845,602),(-1486,1490),(-1443,1853),(-1345,2254),(-1199,2859),(-1312,3158)],45,"富士宮口"),
 ("富士宮ルート接村山古道",4,("富士宮ルート","村山古道"),[(-1845,602),(-1486,1490),(-1443,1853),(-1345,2254),(-1258,2866),(-3073,8787)],45,"富士宮口"),
 ("村山古道",3,("村山古道",),[(-1258,2866),(-3073,8787)],35,"富士宮口")]
def runs(raw,xy,hx,hz):
    ways=[e for e in json.load(open(raw,encoding="utf8"))["elements"] if e["type"]=="way"]; key=lambda p:(round(p["lat"],6),round(p["lon"],6)); pos={}; adj={}
    for e in ways:
        q=xy(e); n=[key(p) for p in e["geometry"]]; nm=e["tags"].get("name","")
        for a,p in zip(n,q): pos[a]=p
        for i in range(len(n)-1): d=float(np.hypot(*(q[i+1]-q[i]))); adj.setdefault(n[i],[]).append((n[i+1],d,nm)); adj.setdefault(n[i+1],[]).append((n[i],d,nm))
    # trails that end on the same terrace a few metres apart (car parks) are joined, then only the connected network is kept
    ends=[k for k in adj if len(adj[k])==1]; E=np.array([pos[k] for k in ends]); A=np.array([pos[k] for k in adj]); AK=list(adj)
    for k,p in zip(ends,E):
        d=np.hypot(*(A-p).T)
        for j in np.nonzero((d>0)&(d<75))[0]: adj[k].append((AK[j],float(d[j])*2,"")); adj[AK[j]].append((k,float(d[j])*2,""))
    seen=set(); comp=[]
    for k in adj:
        if k in seen: continue
        c=[k]; seen.add(k)
        for u in c:
            for w,_,_ in adj[u]:
                if w not in seen: seen.add(w); c.append(w)
        if len(c)>len(comp): comp=c
    pos={k:pos[k] for k in comp}
    K=list(pos); Q=np.array([pos[k] for k in K]); out=[]
    for name,lv,pref,via,sm,zone in R:
        v=[K[int(np.argmin(np.hypot(*(Q-p).T)))] for p in via]; path=[v[0]]
        for a,b in zip(v,v[1:]):
            D={a:0}; pr={}; h=[(0,a)]
            while h:
                d,u=heapq.heappop(h)
                if u==b: break
                if d>D[u]: continue
                for w,l,nm in adj[u]:
                    c=d+l*(1 if any(p in nm for p in pref) else 4)
                    if c<D.get(w,1e18): D[w]=c; pr[w]=u; heapq.heappush(h,(c,w))
            s=[b]
            while s[-1]!=a: s.append(pr[s[-1]])
            path+=s[::-1][1:]
        g=np.array([pos[k] for k in path]); d=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))]; raw_len=d[-1]; st=6; s=np.arange(0,d[-1],st); g=np.stack([np.interp(s,d,g[:,0]),np.interp(s,d,g[:,1])],-1)
        # average along the trail, then re-space and repeat: hairpins shrink away, real bends stay
        for k in range(4):
            e0,e1=g[0].copy(),g[-1].copy(); f=ndi.gaussian_filter1d(g,sm/st,axis=0,mode="nearest"); m=len(g); w=np.clip(np.minimum(np.arange(m),np.arange(m)[::-1])*st/(2.2*sm),0,1)[:,None]; g=f*w+g*(1-w); g[0],g[-1]=e0,e1
            d=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))]; s=np.linspace(0,d[-1],max(8,int(d[-1]/st))); g=np.stack([np.interp(s,d,g[:,0]),np.interp(s,d,g[:,1])],-1)
        ok=(np.abs(g[:,0])<hx-70)&(np.abs(g[:,1])<hz-70); k=len(g) if ok.all() else int(np.argmin(ok)); out.append((name,lv,"u",g[:k],zone,raw_len))
    return out
