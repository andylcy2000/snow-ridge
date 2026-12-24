"""From 合歡山 down to 太魯閣: three maps that continue the one of 合歡山 (大禹嶺・關原, 碧綠・洛韶, 太魯閣峽谷).
Runs follow the central cross-island highway (台8線, beside its tunnels as the old road did), the trails and the beds of the rivers.
The 30 m elevation model blurs the gorge into a wide valley: `sculpt` moves its walls back to where they stand, on both sides of the mapped river."""
import json, math
import numpy as np
from scipy import ndimage as ndi
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
KEYS=("hehuan2","hehuan3","hehuan4")
A2,B2,C2="大禹嶺","關原・畢祿","塔次基里溪谷"
A3,B3,C3="碧綠・慈恩","新白楊・洛韶・西寶","慈恩溪・立霧溪谷"
A4,B4,C4="天祥・綠水・合流","太魯閣峽谷","太魯閣口・步道"
# name, level, surface, kind, via points (lat, lon), smoothing (m), zone, width.  kind: road (highway only), way (any trail), river (stream bed), fall (down the slope between two points)
R={"hehuan2":[
 ("台14甲 小風口至大禹嶺",1,"g","road",[(24.1625,121.2873),(24.1812,121.3095)],8,A2,13),
 ("北合歡山步道",3,"u","way",[(24.1817,121.2822),(24.1660,121.2872)],10,A2,18),
 ("北合歡東坡 往大禹嶺",4,"u","fall",[(24.1812,121.2845),(24.1822,121.3060)],0,A2,30),
 ("台8線 大禹嶺至關原",1,"g","road",[(24.1812,121.3095),(24.1884,121.3440)],8,A2,13),
 ("820 林道",1,"u","way",[(24.1825,121.3090),(24.2045,121.3405)],8,A2,12),
 ("屏風山新路",4,"u","way",[(24.1795,121.3250),(24.1702,121.3182)],9,A2,16),
 ("大禹嶺往碧綠溪源頭",4,"u","fall",[(24.1850,121.3130),(24.2030,121.3000)],0,A2,30),
 ("關原雲海坡",3,"u","fall",[(24.1845,121.3330),(24.1735,121.3400)],0,B2,34),
 ("黑岩山往關原",4,"u","way",[(24.1935,121.3655),(24.1845,121.3565)],10,B2,20),
 ("畢祿山南稜",4,"u","fall",[(24.2020,121.3440),(24.1890,121.3460)],0,B2,30),
 ("金馬路線",3,"u","way",[(24.1808,121.3725),(24.1772,121.3702)],8,B2,16),
 ("雪季高繞便道 大禹嶺至松泉崗",1,"g","contour",[(24.1812,121.3095),(24.1782,121.3665)],0,B2,13),
 ("台8線 松泉崗至關原",1,"g","road",[(24.1782,121.3665),(24.1884,121.3440)],8,B2,13),
 ("台8線 松泉崗至金馬隧道",1,"g","road",[(24.1782,121.3665),(24.1772,121.3895)],8,B2,13),
 ("塔次基里溪谷 關原至立霧溪",3,"u","river",[(24.1858,121.3520),(24.1722,121.3575)],14,C2,22),
 ("金馬隧道口往立霧溪",4,"u","fall",[(24.1775,121.3700),(24.1645,121.3790)],0,C2,28)],
"hehuan3":[
 ("台8線 金馬隧道至碧綠神木",1,"g","road",[(24.1772,121.3800),(24.1806,121.4030)],8,A3,13),
 ("台8線 碧綠神木至慈恩",1,"g","road",[(24.1806,121.4030),(24.1932,121.3842)],8,A3,13),
 ("台8線 慈恩至新白楊",1,"g","road",[(24.1932,121.3842),(24.1995,121.4280)],8,A3,13),
 ("羊頭山 往慈恩",4,"u","fall",[(24.2045,121.3800),(24.1943,121.3895)],0,A3,28),
 ("蕨山登山路線",4,"u","way",[(24.2005,121.4205),(24.1942,121.4085)],9,A3,16),
 ("碧綠神木往慈恩溪",4,"u","fall",[(24.1815,121.4020),(24.1868,121.4090)],0,A3,28),
 ("台8線 新白楊至洛韶",2,"g","road",[(24.1995,121.4280),(24.2030,121.4530)],8,B3,13),
 ("台8線 洛韶至西寶",1,"g","road",[(24.2030,121.4530),(24.2113,121.4838)],8,B3,13),
 ("台8線 西寶至天祥",2,"g","road",[(24.2113,121.4838),(24.1824,121.4955)],8,B3,13),
 ("新白楊往瓦黑爾溪",4,"u","fall",[(24.2065,121.4330),(24.2100,121.4470)],0,B3,28),
 ("豁然亭步道",4,"u","fall",[(24.1905,121.4850),(24.1835,121.4925)],0,B3,18),
 ("慈恩溪谷 慈恩至立霧溪",3,"u","river",[(24.1918,121.3870),(24.1712,121.4362)],14,C3,22),
 ("立霧溪谷 慈恩溪口至天祥",2,"u","river",[(24.1712,121.4362),(24.1808,121.4935)],14,C3,24),
 ("瓦黑爾溪谷 洛韶至天祥",2,"u","river",[(24.2040,121.4560),(24.1812,121.4860)],14,C3,22)],
"hehuan4":[
 ("台8線 天祥至慈母橋",1,"g","road",[(24.1824,121.4955),(24.1765,121.5215)],8,A4,13),
 ("立霧溪谷 天祥至慈母橋",1,"g","river",[(24.1812,121.4948),(24.1776,121.5185)],14,A4,24),
 ("綠水文山步道",4,"u","way",[(24.1990,121.4990),(24.1785,121.5025)],9,A4,16),
 ("綠水合流步道",2,"u","way",[(24.1808,121.5085),(24.1775,121.5150)],8,A4,12),
 ("研海林道 往合流",4,"u","way",[(24.1475,121.5145),(24.1645,121.5195)],9,A4,16),
 ("荖西溪谷 往慈母橋",3,"u","river",[(24.1850,121.5230),(24.1770,121.5180)],12,A4,18),
 ("台8線 慈母橋至九曲洞",1,"g","road",[(24.1765,121.5215),(24.1715,121.5410)],8,B4,13),
 ("台8線 九曲洞至燕子口",1,"g","road",[(24.1715,121.5410),(24.1732,121.5672)],8,B4,13),
 ("台8線 燕子口至長春祠",1,"g","road",[(24.1732,121.5672),(24.1605,121.6070)],8,B4,13),
 ("峽谷溪床 慈母橋至燕子口",2,"g","river",[(24.1776,121.5188),(24.1735,121.5668)],12,B4,24),
 ("峽谷溪床 燕子口至太魯閣口",1,"g","river",[(24.1735,121.5668),(24.1572,121.6215)],14,B4,26),
 ("錐麓古道 斷崖至燕子口",4,"u","way",[(24.1772,121.5400),(24.1737,121.5670)],8,B4,14),
 ("布洛灣台地坡",3,"u","fall",[(24.1690,121.5700),(24.1722,121.5760)],0,B4,28),
 ("台8線 長春祠至太魯閣牌樓",1,"g","road",[(24.1605,121.6070),(24.1556,121.6212)],8,C4,13),
 ("大禮步道 往太魯閣口",4,"u","way",[(24.1648,121.6285),(24.1572,121.6262)],8,C4,16),
 ("砂卡礑溪谷",1,"g","river",[(24.1830,121.6265),(24.1602,121.6092)],12,C4,18),
 ("得卡倫步道",4,"u","fall",[(24.1625,121.6265),(24.1590,121.6215)],0,C4,16)]}
WIDTH={(k,r[0]):r[7] for k in KEYS for r in R[k]}
MARK={}
# kind, lat, lon, heading of the front (deg from north, clockwise), size of the pad, extra words
POINT={"hehuan2":[("tg_monument",24.1812,121.3084,150,(9,9)),("tg_dayuling",24.1817,121.3076,150,(17,7)),("tg_gas",24.1877,121.3432,170,(19,14)),("tg_guanyun",24.1868,121.3405,180,(26,13)),("post",24.1817,121.2820,90,2,"北合歡山","3422")],
 "hehuan3":[("tg_shenmu",24.1807,121.4035,200,(13,13)),("tg_luoshao",24.2036,121.4527,170,(24,14)),("tg_school",24.2124,121.4872,200,(38,22)),("tg_pavilion",24.1938,121.3868,180,(8,8),"慈恩亭")],
 "hehuan4":[("tg_tianxiang",24.1826,121.4945,140,(32,14)),("tg_church",24.1847,121.4938,150,(10,17)),("tg_youth",24.1838,121.4932,150,(40,19)),("tg_xiangde",24.1798,121.4962,20,(33,18)),("tg_pagoda",24.1792,121.4970,20,(15,15)),
  ("tg_pavilion",24.1786,121.5196,200,(8,8),"慈母亭"),("tg_bulowan",24.1706,121.5729,20,(29,15)),("tg_changchun",24.1606,121.6028,170,(33,22)),("tg_visitor",24.1583,121.6222,200,(47,22))]}
load=lambda raw,f:json.load(open(raw/f"taroko_{f}.json",encoding="utf8"))["elements"]
def net(raw,xy,kind):
    pos={}; adj={}; key=lambda p:(round(p["lat"],6),round(p["lon"],6)); seen=set()
    for f in("roads","trails"):
        for e in load(raw,f):
            t=e.get("tags",{}); hw=t.get("highway")
            if e["type"]!="way" or "geometry" not in e or e["id"] in seen: continue
            if kind=="river" and "waterway" not in t or kind!="river" and not hw or kind=="road" and hw!="primary": continue
            seen.add(e["id"]); q=xy(e); n=[key(p) for p in e["geometry"]]; tn="tunnel" in t
            for a,p in zip(n,q): pos[a]=p
            for i in range(len(n)-1): d=float(np.hypot(*(q[i+1]-q[i]))); adj.setdefault(n[i],[]).append((n[i+1],d,tn)); adj.setdefault(n[i+1],[]).append((n[i],d,tn))
    return pos,adj
def walk(pos,adj,a,b):
    import heapq; T={a:0}; pr={}; h=[(0,a)]
    while h:
        d,u=heapq.heappop(h)
        if u==b: break
        if d>T[u]: continue
        for w,l,t in adj[u]:
            if d+l<T.get(w,1e18): T[w]=d+l; pr[w]=(u,t); heapq.heappush(h,(d+l,w))
    if b not in pr and a!=b: return None
    s=[(b,False)]
    while s[-1][0]!=a: s.append(pr[s[-1][0]])
    s=s[::-1]; return np.array([pos[k] for k,_ in s]),np.array([t for _,t in s[:-1]],bool)
def costpath(hs,a,b,st,mar,fn,lim):
    x0,z0=max(-lim[0],min(a[0],b[0])-mar),max(-lim[1],min(a[1],b[1])-mar); x1,z1=min(lim[0],max(a[0],b[0])+mar),min(lim[1],max(a[1],b[1])+mar); n,m=int((x1-x0)/st)+1,int((z1-z0)/st)+1; X,Z=np.meshgrid(x0+np.arange(n)*st,z0+np.arange(m)*st); hh=hs(X.ravel(),Z.ravel()).reshape(m,n); I=np.arange(n*m).reshape(m,n); r=[];c=[];w=[]
    for i in range(-2,3):
        for j in range(-2,3):
            if math.gcd(abs(i),abs(j))!=1: continue
            s=(slice(max(0,-i),m-max(0,i)),slice(max(0,-j),n-max(0,j))); t=(slice(max(0,i),m+min(0,i) if i<0 else m),slice(max(0,j),n+min(0,j) if j<0 else n)); L=st*math.hypot(i,j); r.append(I[s].ravel()); c.append(I[t].ravel()); w.append(fn(hh[s],hh[t],X[t],Z[t],L).ravel())
    G=csr_matrix((np.concatenate(w),(np.concatenate(r),np.concatenate(c))),shape=(n*m,n*m)); ix=lambda p:int(round((p[1]-z0)/st))*n+int(round((p[0]-x0)/st)); s,t=ix(a),ix(b); d,p=dijkstra(G,indices=s,return_predecessors=True); o=[t]
    while o[-1]!=s: o.append(p[o[-1]])
    o=np.array(o[::-1]); g=np.stack([X.ravel()[o],Z.ravel()[o]],-1).astype(float); g[0],g[-1]=a,b; k=g.copy(); g[1:-1]=ndi.gaussian_filter1d(k,1.6,axis=0,mode="nearest")[1:-1]; return g
def resamp(g,st):
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))]; n=max(2,int(d[-1]/st)+1); s=np.linspace(0,d[-1],n); return np.stack([np.interp(s,d,g[:,0]),np.interp(s,d,g[:,1])],-1)
def beside(g,tn,hs,lim):
    """the way round the outside of the rock wherever the road goes through a tunnel, at the height of its two mouths"""
    out=[g[:1]]; i=0; n=len(tn)
    while i<n:
        if not tn[i]: out.append(g[i+1:i+2]); i+=1; continue
        j=i
        while j<n and (tn[j] or (j+1<n and tn[j:j+3].any() and np.hypot(*(g[j+1]-g[j]))<25)): j+=1
        a,b=g[i],g[j]; L=float(np.hypot(*np.diff(g[i:j+1],axis=0).T).sum())
        if L<35: out.append(g[i+1:j+1]); i=j; continue
        za,zb=hs(*a)[0],hs(*b)[0]; u=(b-a)/max(1e-6,((b-a)**2).sum())
        def fn(h0,h1,X,Z,L_): zt=za+(zb-za)*np.clip((X-a[0])*u[0]+(Z-a[1])*u[1],0,1); return L_*(1+(np.abs(h1-zt)/11)**1.6)
        q=costpath(hs,a,b,10,min(420,120+L*.5),fn,lim); print("  beside a tunnel of %.0f m: %.0f m"%(L,np.hypot(*np.diff(q,axis=0).T).sum())); out.append(q[1:]); i=j
    return np.vstack(out)
def snap(pos,p):
    K=list(pos); Q=np.array([pos[k] for k in K]); d=np.hypot(*(Q-p).T); i=int(np.argmin(d)); return K[i],float(d[i])
def runs(key,raw,fr,xy,hs,lim):
    N={k:net(raw,xy,k) for k in("road","way","river")}; out=[]
    for name,lv,sf,kind,via,sm,zone,_ in R[key]:
        P=[np.array([float(v) for v in fr.xz(*p)]) for p in via]
        if kind=="contour":  # one even gradient around the head of the valley
            P=[N["road"][0][snap(N["road"][0],p)[0]] for p in P]; g=costpath(hs,P[0],P[1],15,1600,lambda h0,h1,X,Z,L:L*(1+45*np.maximum(0,(h1-h0)/L)+30*np.maximum(0,(h0-h1)/L-.06)),lim); off=[0,0]
        elif kind=="fall":
            y=[hs(*p)[0] for p in P]; g=costpath(hs,P[0],P[1],15,350,lambda h0,h1,X,Z,L:L*(1+9*np.maximum(0,.06-(h0-h1)/L)+3*np.maximum(0,(h0-h1)/L-1.0)),lim) if P[0][0]!=9 else 0; off=[0,0]
        else:
            pos,adj=N[kind]; q=[snap(pos,p) for p in P]; off=[round(d) for _,d in q]; r=walk(pos,adj,q[0][0],q[1][0])
            if r is None: print("!! no way",name,off); continue
            g,tn=r; 
            if kind=="road": g=beside(g,tn,hs,lim)
        g=resamp(g,4)
        if sm: a,b=g[0].copy(),g[-1].copy(); g=ndi.gaussian_filter1d(g,sm/4,axis=0,mode="nearest"); g[0],g[-1]=a,b
        ok=(np.abs(g[:,0])<lim[0])&(np.abs(g[:,1])<lim[1]); 
        if not ok.all(): lab,n=ndi.label(ok); k=1+int(np.argmax(ndi.sum(ok,lab,range(1,n+1)))); g=g[lab==k]; print("  cut at the edge",name)
        y=ndi.gaussian_filter1d(hs(g[:,0],g[:,1]),6); g,y=(g[::-1],y[::-1]) if y[0]<y[-1] and kind not in("road","river","contour") else (g,y)
        if kind not in("road","river"): i=int(np.argmax(y)); j=i+int(np.argmin(y[i:])); g=g[i:j+1]
        out.append((name,lv,sf,g,zone)); y=hs(g[:,0],g[:,1]); print("%-22s snap %s  %5.0f m  %4.0f > %4.0f"%(name,off,len(g)*4,y[0],y[-1]))
    return out
def iso(y):  # closest profile that never rises (pool adjacent violators)
    v=[];w=[]
    for a in y:
        v.append(float(a)); w.append(1)
        while len(v)>1 and v[-2]<v[-1]: b=(v[-2]*w[-2]+v[-1]*w[-1])/(w[-2]+w[-1]); w[-2]+=w[-1]; v[-2]=b; v.pop(); w.pop()
    return np.repeat(v,w)
# beds of the rivers inside each map: name of the run that follows it -> how strongly the walls are steepened, along its length
GORGE={"hehuan2":[("塔次基里溪谷 關原至立霧溪",lambda lo:.25+0*lo)],"hehuan3":[("慈恩溪谷 慈恩至立霧溪",lambda lo:.35+0*lo),("立霧溪谷 慈恩溪口至天祥",lambda lo:.55+0*lo),("瓦黑爾溪谷 洛韶至天祥",lambda lo:.40+0*lo)],
 "hehuan4":[("立霧溪谷 天祥至慈母橋",lambda lo:np.interp(lo,[121.495,121.505,121.519],[.45,.70,.95])),("峽谷溪床 慈母橋至燕子口",lambda lo:.95+0*lo),("峽谷溪床 燕子口至太魯閣口",lambda lo:np.interp(lo,[121.567,121.572,121.585,121.605,121.622],[.95,.80,.60,.45,.10])),("砂卡礑溪谷",lambda lo:.55+0*lo),("荖西溪谷 往慈母橋",lambda lo:.60+0*lo)]}
SIDE=("砂卡礑溪谷","荖西溪谷 往慈母橋")  # streams that the highway passes over just before they reach the river
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x)-a)/(b-a),0,1))
class Gorge: pass
def sculpt(key,fr,h0,RUN,W,H,nx,nz,cell):
    """moves the walls of the valley in to the river and digs its bed; keeps what the roads need to know about the river"""
    X,Z=np.meshgrid(-W/2+np.arange(nx)*cell,-H/2+np.arange(nz)*cell); rng=np.random.default_rng(11); nn=lambda s:(lambda a:a/a.std())(ndi.gaussian_filter(rng.standard_normal((nz,nx)),s)); smp=lambda h,x,z:ndi.map_coordinates(h,[(z+H/2)/cell,(x+W/2)/cell],order=1,mode="nearest")
    lo5=ndi.minimum_filter(ndi.gaussian_filter(h0,1.2),footprint=np.hypot(*np.mgrid[-9:10,-9:10])<=9); P=[];Y=[];K=[];T=[];F=[]; L=[(resamp(next(r[3] for r in RUN if r[0]==n),5),kf) for n,kf in GORGE[key]]; ends=np.vstack([g for g,_ in L])
    for i,(g,kf) in enumerate(L):
        g=ndi.gaussian_filter1d(g,2,axis=0,mode="nearest"); oth=np.vstack([q for j,(q,_) in enumerate(L) if j!=i]) if len(L)>1 else None; y=smp(lo5,g[:,0],g[:,1]); y=np.minimum.accumulate(np.r_[np.full(8,y[:12].mean()),y[8:]]); y=np.minimum.accumulate(ndi.gaussian_filter1d(y,16,mode="nearest")); free=np.zeros(len(g),int)
        for e,ix in((-1,0),(1,len(g)-1)):  # an end that meets no other river and is not at the edge of the map fades out
            p=g[ix]
            if W/2-abs(p[0])>300 and H/2-abs(p[1])>300 and (oth is None or np.hypot(*(oth-p).T).min()>90): free[ix]=e
        k=kf(fr.ll(g[:,0],g[:,1])[1]); s=np.arange(len(g))*5.
        if free[0]: k=k*(.15+.85*sst(0,300,s))
        if free[-1]: k=k*(.15+.85*sst(0,300,s[-1]-s))
        t=np.gradient(ndi.gaussian_filter1d(g,3,axis=0),axis=0); t/=np.hypot(*t.T)[:,None]+1e-9; P.append(g);Y.append(y);K.append(k);T.append(t);F.append(free)
        if not free[-1] and oth is None or W/2-abs(g[-1][0])<=300:  # on to the edge of the map
            m=np.arange(1,70)[:,None]; P.append(g[-1]+t[-1]*m*5);Y.append(y[-1]-.05*m[:,0]);K.append(np.full(69,k[-1]));T.append(np.repeat(t[-1:],69,0));F.append(np.zeros(69,int))
    for i,(g,_) in enumerate(L):  # a stream reaches the river at the height of the river
        for j,(q,_) in enumerate(L):
            c=np.hypot(*(q-g[-1]).T)
            if i!=j and c.min()<90 and c.argmin()>5: a=next(n for n,p in enumerate(P) if len(p)==len(g) and np.hypot(*(p[-1]-g[-1]))<30); b=next(n for n,p in enumerate(P) if len(p)==len(q) and np.hypot(*(p[-1]-q[-1]))<30); Y[a]=np.minimum(Y[a],Y[b][c.argmin()]+.10*5*np.arange(len(g))[::-1]); break
    sid=np.concatenate([np.full(len(p),any(np.hypot(*(p[-1]-g[-1]))<30 for (g,_),(n,_) in zip(L,GORGE[key]) if n in SIDE)) for p in P]); P=np.vstack(P);Y=np.concatenate(Y);K=np.concatenate(K);T=np.vstack(T);F=np.concatenate(F); RR=300; tr=cKDTree(P); dd,ii=tr.query(np.stack([X.ravel(),Z.ravel()],-1),k=5,distance_upper_bound=RR); ok=np.isfinite(dd[:,0]); full=lambda v,b=0:(lambda a:(a.__setitem__(ok,v),a)[1])(np.full(nx*nz,b,np.float32)); q=np.where(np.isfinite(dd),1/(dd+3)**2,0)[ok]; j=np.minimum(ii[ok],len(P)-1); q/=q.sum(1,keepdims=True); d=dd[ok,0]; k=(K[j]*q).sum(1); zr=(Y[j]*q).sum(1); j0=j[:,0]; v=np.stack([X.ravel()[ok],Z.ravel()[ok]],-1)-P[j0]; sg=np.sign(T[j0,0]*v[:,1]-T[j0,1]*v[:,0]); u=v/(d[:,None]+1e-6)
    past=np.where(F[j0]!=0,(v*T[j0]).sum(1)*F[j0],-1.); fade=1-sst(0,70,past)
    # between two bends of the river the ground cannot move both ways at once
    co=np.hypot(ndi.gaussian_filter(full(u[:,0]*sg).reshape(nz,nx),5),ndi.gaussian_filter(full(u[:,1]*sg).reshape(nz,nx),5)).ravel()[ok]; co=sst(.45,.92,co/np.maximum(.2,ndi.gaussian_filter(full(1.).reshape(nz,nx),5).ravel()[ok]))
    n1,n2=nn(9).ravel()[ok],nn(4).ravel()[ok]; w0=np.clip(23+4.5*n1+2*n2,17,36); w1=w0+np.interp(k,[0,1],[70,22])+3*n2; R0=np.interp(k,[0,1],[70,110]); f=np.where(d<w0,0,np.where(d<w1,(d-w0)/(w1-w0)*R0,R0+(d-w1)/(RR-w1)*(RR-R0))); f=(f-d)*k*np.minimum(1,(RR-d)/40)*co; ux,uz=u[:,0]*f,u[:,1]*f; so=sst(w1-4,w1+22,d); c3=np.maximum(.05,ndi.gaussian_filter(full(1.).reshape(nz,nx),3).ravel()[ok]); ux,uz=[a*(1-so)+so*ndi.gaussian_filter(full(a).reshape(nz,nx),3).ravel()[ok]/c3 for a in(ux,uz)]; src=ndi.spline_filter(ndi.gaussian_filter(h0,.7).astype(np.float64),3); raw=h0.ravel()[ok]
    hn=ndi.map_coordinates(src,[(Z.ravel()[ok]+uz+H/2)/cell,(X.ravel()[ok]+ux+W/2)/cell],order=3,mode="nearest",prefilter=False); hn=np.where(d<w0+30,np.maximum(hn,zr+np.maximum(0,d-w0)*.45),hn); bed=zr+.35+.022*d+.25*n2*np.clip((d-12)/8,0,1); t=sst(w0-3,w0+4,d); hn=bed*(1-t)+np.maximum(hn,bed)*t; h=full(raw*(1-fade)+hn*fade); h[~ok]=h0.ravel()[~ok]; h=h.reshape(nz,nx); kk=full(k*fade).reshape(nz,nx); D=full(np.where(fade>.5,d,1e4),1e4).reshape(nz,nx)
    # pitches and ledges on whatever is steep
    gy,gx=np.gradient(ndi.gaussian_filter(h,1),cell); st=np.hypot(gx,gy); a=np.clip((st-.95)/.7,0,1)*np.clip(.3+kk,0,1)*np.clip((D-20)/14,0,1); stp=31.; y=(h+16*nn(26)+6*nn(12)+1.2*nn(3))/stp; e=y-np.floor(y); e2=sst(.22,.78,e); h=h+a*.62*(e2-e)*stp
    o=Gorge(); o.h=h.astype(np.float32); o.D=D; o.k=kk; o.P,o.Y,o.K,o.T=[a[~sid] for a in(P,Y,K,T)]; o.tree=cKDTree(o.P); o.side=(P[sid],Y[sid]); wr=full(np.where(fade>.5,w0,0)).reshape(nz,nx); s=full(sg).reshape(nz,nx); o.wet=np.clip((4.6-np.abs(D-(wr-5.5)))/3,0,1)*(s>0)*(D<60); o.bed=(D<wr+2); o.bw=np.where(D<900,1-sst(wr-3,wr+5,D),0); return o
def roads(key,RUN,o,h0,W,H,nx,nz,cell):
    """a bench for the highway: beside the river, never in it, and over it on bridges. Changes o.h; returns the runs again and the bridges"""
    hsm=ndi.gaussian_filter(h0,1.5); smp=lambda h,x,z:ndi.map_coordinates(h,[(np.asarray(z)+H/2)/cell,(np.asarray(x)+W/2)/cell],order=1,mode="nearest"); decks=[]; out=[]; pts=[]; hts=[]; o.rd=[]; wayn=lambda n:n.startswith("台") or n.startswith("雪季")
    for r in RUN:
        if not wayn(r[0]): out.append(r); continue
        g=resamp(r[3],4); y=ndi.gaussian_filter1d(smp(hsm,g[:,0],g[:,1]),14,mode="nearest"); n=len(g)
        def riv(g): d,i=o.tree.query(g); v=g-o.P[i]; return d,i,np.sign(o.T[i][:,0]*v[:,1]-o.T[i][:,1]*v[:,0]),v
        d,i,sg,v=riv(g); need=30+13*np.clip(o.K[i],0,1); br=np.zeros(n,int); c=0; k=1
        # the maps of the road and of the river do not always agree: only a lasting change of side is a crossing
        wt=np.where(d<150,sg*np.minimum(d,40),0); lon=np.sign(ndi.uniform_filter1d(wt,151,mode="nearest")+1e-9); real=np.zeros(n,bool)
        for q in np.where(np.diff(lon)!=0)[0]:
            c_=np.where((np.diff(sg)!=0)&(np.minimum(d[1:],d[:-1])<30))[0]
            if len(c_) and np.abs(c_-q).min()<90: real[c_[np.argmin(np.abs(c_-q))]+1]=True
        side=lon.copy(); e=[0,*np.where(real)[0],n]
        for a,b in zip(e[:-1],e[1:]): side[a:b]=np.sign(wt[a:b].sum()+1e-9)
        real[1:]&=side[1:]!=side[:-1]
        while k<n:
            if real[k]:
                a=k-1; b=k
                while a>0 and (d[a]<need[a] or sg[a]!=side[a]) and k-a<34: a-=1
                while b<n-1 and (d[b]<need[b] or sg[b]!=side[b]) and b-k<34: b+=1
                if a>4 and b<n-5: c+=1; br[a:b+1]=c; k=b
            k+=1
        for _ in range(5):
            d,i,s_,v=riv(g); need=30+13*np.clip(o.K[i],0,1); far=need+6+190*np.clip((.8-o.K[i])/.5,0,1); m=(br==0)&(d<190)&((d<need)|(d>far)|(s_!=side)); tg=np.where((d<need)|(s_!=side),need,far); nv=np.stack([-o.T[i][:,1],o.T[i][:,0]],-1)*side[:,None]; g[m]=o.P[i[m]]+nv[m]*tg[m,None]; q=ndi.gaussian_filter1d(g,3,axis=0,mode="nearest"); q[0],q[-1]=g[0],g[-1]; g=q
        if len(o.side[0]):
            q,j_=cKDTree(o.side[0]).query(g)
            for lab in range(4):
                k=int(np.argmin(q))
                if q[k]>13 or k<14 or k>n-15: break
                a,b=k-10,k+11
                if not br[a-3:b+3].any(): c+=1; br[a:b]=c; y[a:b]=np.maximum(y[a:b],o.side[1][j_[k]]+12)
                q[max(0,k-40):k+40]=99
        d,i,_s,v=riv(g); kk=np.clip(o.K[i],0,1); y=np.where(d<260,np.clip(y,o.Y[i]+np.where(br>0,11,8),o.Y[i]+np.interp(kk,[.3,.4,.7,1],[400,44,34,27])+np.maximum(0,d-55)*1.1),y); s=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))]; y=ndi.gaussian_filter1d(iso(y),10,mode="nearest"); G_=.12*np.abs(s[:,None]-s[None]); y=((y[None]-G_).max(1)+(y[None]+G_).min(1))/2; y=ndi.gaussian_filter1d(y,5,mode="nearest"); D_=[]
        for c_ in range(1,c+1):
            w=np.where(br==c_)[0]; a,b=w[0],w[-1]; t=np.linspace(0,1,len(w)); g[w]=g[a]+(g[b]-g[a])*t[:,None]; y[w]=y[a]+(y[b]-y[a])*t; D_.append((a,b))
        if r[0].endswith("牌樓"): k=n-215; t=np.clip((np.arange(n)-k)/(n-40-k),0,1); y=np.minimum(y,y+(o.Y[i[-1]]+17-y)*t)  # down to the plain, where the gate stands
        s=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))]; gd=-np.diff(y)/np.maximum(1,np.diff(s)); print("%-20s %5.0f m  %4.0f > %4.0f  steepest %.0f%%  bridges %d  cut/fill %.0f/%.0f"%(r[0],s[-1],y[0],y[-1],gd.max()*100,len(D_),*(lambda e:np.percentile(np.abs(e),[50,95]))(smp(o.h,g[:,0],g[:,1])-y)))
        o.rd.append([r[0],g,y,br,i,D_]); out.append((r[0],r[1],r[2],g,r[4]))
    E=[(q,e) for q in range(len(o.rd)) for e in(0,-1)]; used=set()
    for a in E:  # roads that meet do so at one height
        if a in used: continue
        gr=[b for b in E if b not in used and np.hypot(*(o.rd[b[0]][1][b[1]]-o.rd[a[0]][1][a[1]]))<110]; used|=set(gr); m=np.mean([o.rd[q][2][e] for q,e in gr]); c=np.mean([o.rd[q][1][e] for q,e in gr],axis=0)
        for q,e in gr:
            g,y=o.rd[q][1:3]; s=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))]; s=s if e==0 else s[-1]-s; w=1-sst(0,min(900,s.max()*.5),s); w2=(1-sst(0,60,s))[:,None]; y+=(m-y[e])*w; g+=(c-g[e])*w2
    for name,g,y,br,i,D_ in o.rd:
        for a,b in D_: t=np.linspace(0,1,b-a+1); y[a:b+1]=y[a]+(y[b]-y[a])*t; decks.append([*g[a],y[a],*g[b],y[b],9.4]); print("   bridge",name,np.round(g[a]),round(float(np.hypot(*(g[b]-g[a]))),1),"m, over the bed",round(float((y[a:b+1]-o.Y[i[a:b+1]]).min()),1))
        ok=br==0; pts.append(g[ok]); hts.append(y[ok])
    o.pts,o.hts,o.dim=np.vstack(pts),np.concatenate(hts),(W,H,nx,nz,cell); o.h=bench(o,o.h); return out,decks
def bench(o,h):
    W,H,nx,nz,cell=o.dim; X,Z=np.meshgrid(-W/2+np.arange(nx)*cell,-H/2+np.arange(nz)*cell); p,y=o.pts,o.hts; dd,ii=cKDTree(p).query(np.stack([X.ravel(),Z.ravel()],-1),k=6,distance_upper_bound=60); f=np.isfinite(dd[:,0]); q=np.where(np.isfinite(dd[f]),1/(dd[f]+1.5)**2,0); t=(y[np.minimum(ii[f],len(y)-1)]*q).sum(1)/q.sum(1); h=h.ravel().copy(); kg=np.clip(o.k.ravel()[f]*1.4,0,1); d=dd[f,0]; w=1-sst(8,28-11*kg,d); h[f]+=(t-h[f])*w
    # nothing stands between the road and the river
    dr=o.tree.query(p)[0][np.minimum(ii[f][:,0],len(p)-1)]; dc=o.D.ravel()[f]; u=sst(1,5,dr-dc)*(dr<120)*sst(.15,.35,o.k.ravel()[f]); h[f]=np.where(h[f]>t+.5,h[f]*(1-u)+(t+.5)*u,h[f]); o.road=np.full(nx*nz,99.,np.float32); o.road[f]=d; o.road=o.road.reshape(nz,nx); return h.reshape(nz,nx).astype(np.float32)
def places(key,o,decks,fr,xy,raw):
    """landmarks that belong to the road or span the river: kind, x, z, front (x, z), width, depth, height or None"""
    out=[]; near=lambda la,lo:np.array([float(v) for v in fr.xz(la,lo)])
    for i,(x0,z0,y0,x1,z1,y1,w) in enumerate(decks):
        L=math.hypot(x1-x0,z1-z0); c=np.array([(x0+x1)/2,(z0+z1)/2]); red=key=="hehuan4" and np.hypot(*(c-near(24.1782,121.5185)))<220; out.append(dict(k="tg_cimu" if red else "deck",x=c[0],z=c[1],a=math.atan2(-(z1-z0),x1-x0),w=L,d=w,y=(y0+y1)/2,r=y1-y0))
    if key!="hehuan4": return out
    for e in load(raw,"trails"):
        n=e.get("tags",{}).get("name"); 
        if n in("布洛灣吊橋","普渡橋") and "highway" in e["tags"] and "geometry" in e:
            q=xy(e); a,b=q[0],q[-1]; c=(a+b)/2; hh=lambda p:float(ndi.map_coordinates(o.h,[[(p[1]+(o.h.shape[0]-1)*2.5)/5],[(p[0]+(o.h.shape[1]-1)*2.5)/5]],order=1)[0]); L=float(np.hypot(*(b-a))); L=min(196,max(150,L)) if n[0]=="布" else L; u=(b-a)/np.hypot(*(b-a)); out.append(dict(k="tg_moonbridge" if n[0]=="布" else "tg_footbridge",x=c[0],z=c[1],a=math.atan2(-u[1],u[0]),w=L,d=5.,y=max(hh(c-u*L/2),hh(c+u*L/2))+.6)); print("span",n,round(L),round(out[-1]["y"]),round(hh(c)))
    p=near(24.1618,121.6137); q=o.side[0]; k=int(np.argmin(np.hypot(*(q-p).T))); t=q[min(k+3,len(q)-1)]-q[k-3]; t/=np.hypot(*t); out.append(dict(k="tg_shakadang",x=q[k][0],z=q[k][1],a=math.atan2(-t[0],-t[1]),w=74.,d=7.,y=float(o.side[1][k])+15))
    # galleries cut into the cliff, open to the river, wherever the road runs straight below the high walls
    last=None
    for name,g,y,br,i,_ in o.rd:
        for k in range(20,len(g)-20,3):
            if br[k-12:k+13].any() or o.K[i[k]]<.75: continue
            t=g[k+3]-g[k-3]; t/=np.hypot(*t); 
            if np.abs((g[k-4:k+5]-g[k])@np.array([-t[1],t[0]])).max()>.5: continue
            if last is not None and np.hypot(*(g[k]-last))<420: continue
            v=o.P[i[k]]-g[k]; f=np.array([-t[1],t[0]]); f=f if f@v>0 else -f; last=g[k]; out.append(dict(k="tg_halftunnel",x=g[k][0],z=g[k][1],a=math.atan2(f[0],f[1]),w=26.,d=18.,y=float(y[k])))
    g=next(q for q in o.rd if q[0].endswith("太魯閣牌樓")); k=len(g[1])-9; t=g[1][k+3]-g[1][k-3]; out.append(dict(k="tg_gate",x=g[1][k][0],z=g[1][k][1],a=math.atan2(-t[0],-t[1]),w=24.,d=8.,y=float(g[2][k]))); print("on the road",[(q["k"],round(q["x"]),round(q["z"])) for q in out]); return out
