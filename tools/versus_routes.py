"""Finds the start and finish pairs for the two-player races:  python tools/versus_routes.py [resort ...]
A is the top of a run, B the foot of one, at most 2.5 km apart as the crow flies. A pair counts when the quickest way over the real
terrain goes down nearly all the time and is skied well inside the five minutes of a match. Which way to take is up to the players.
Writes web/data/versus.json (for the game) and server/src/routes.js (names and distances, for the server)."""
import heapq,json,math,pathlib,sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
ROOT=pathlib.Path(__file__).resolve().parent.parent;DATA=ROOT/'web'/'data'
SKIP={'hehuan','hehuan2','hehuan3','hehuan4'}  # Hehuanshan belongs to the end of the story
CELL=20;FAR=2500;NEAR=900;KEEP=12;FLAT=140;LAST=240;LOW=.06
SP=([-.12,-.04,0,.05,.10,.20,.35,.60,.85,1.2],[.7,1.6,4.2,7.2,9.8,13,14.5,11.5,5,1.2])  # m/s for a slope, + is down
def grid(k):
    m=json.loads((DATA/k/'meta.json').read_text('utf8'));c=m['cell'];h=np.asarray(Image.open(DATA/k/'height.png')).astype(np.float32)
    if h.ndim==3: h=h[...,0]*256+h[...,1]
    h=h*m['hs']+m['h0'];hx=(m['nx']-1)*c/2;hz=(m['nz']-1)*c/2;n=int(2*hx//CELL)+1;r=int(2*hz//CELL)+1
    def at(a,f):
        s=(a.shape[1]-1)/(2*hx);x=np.clip((np.arange(n)*CELL*s).round().astype(int),0,a.shape[1]-1);z=np.clip((np.arange(r)*CELL*s).round().astype(int),0,a.shape[0]-1);return a[np.ix_(z,x)].astype(f)
    M1=np.asarray(Image.open(DATA/k/'mask1.png').convert('RGB'));M3=np.asarray(Image.open(DATA/k/'mask3.png').convert('RGB'))
    H=at(h,float);sd=(at(M1[...,0],float)-128)/2;tree=at(M1[...,1],float)/255;wet=at(M3[...,0],float)/255;built=at(M3[...,1],float)/255
    # off the runs it is slower, in the forest much more so; water and houses are in the way
    drag=np.where(sd>-6,1.,1.35+2.2*tree)+np.where(sd>0,0,6*(wet>.4)+6*(built>.4));return m,H,drag,hx,hz
def ways(H,drag,i0,j0):
    """backwards from B: seconds to it from every place within reach, and the next step of the way"""
    r,n=H.shape;R=int(FAR/CELL)+14;D={(j0,i0):0.};nx={};Q=[(0.,j0,i0)];done=set()
    while Q:
        t,j,i=heapq.heappop(Q)
        if (j,i) in done: continue
        done.add((j,i))
        if t>250: break
        for dj in(-1,0,1):
            for di in(-1,0,1):
                a,b=j+dj,i+di
                if not(dj or di) or not(2<=a<r-2 and 2<=b<n-2) or abs(a-j0)>R or abs(b-i0)>R or (a,b) in done: continue
                d=CELL*math.hypot(dj,di);s=(H[a,b]-H[j,i])/d;q=t+d/np.interp(s,*SP)*max(drag[a,b],drag[j,i])
                if q<D.get((a,b),1e9): D[a,b]=q;nx[a,b]=(j,i);heapq.heappush(Q,(q,a,b))
    return D,nx
def level(H,q,nx,a,b,d,hx,hz):
    """how level it gets: the longest stretch under 5 % on the way, how far from B its last 12 m of height begin, and how much of the land
    between A and B lies as low as B but far from it, where somebody who goes down too early would have to push"""
    P=[q]
    while P[-1] in nx: P.append(nx[P[-1]])
    h=np.array([H[p] for p in P]);s=np.concatenate([[0],np.cumsum([CELL*math.hypot(u[0]-v[0],u[1]-v[1]) for u,v in zip(P,P[1:])])]);run=worst=0.
    for i in range(1,len(P)):
        j=min(int(np.searchsorted(s,s[i]+60)),len(P)-1);i0=i if s[j]-s[i]>=40 else max(0,j-3)
        if (h[i0]-h[j])/max(20,s[j]-s[i0])<.05: run+=s[i]-s[i-1];worst=max(worst,run)
        else: run=0.
    last=s[-1]-s[np.argmax(h-h[-1]<12)]
    if worst>FLAT or last>LAST: return worst,last,1.
    # only the part of the mountain between the two is looked at
    m=.12*d+60;i0,i1=(int(max(0,(f(a[0],b[0])+g*m+hx)//CELL)) for f,g in((min,-1),(max,1)));j0,j1=(int(max(0,(f(a[1],b[1])+g*m+hz)//CELL)) for f,g in((min,-1),(max,1)))
    Q=H[j0:j1+1,i0:i1+1];z,x=np.mgrid[j0:j0+Q.shape[0],i0:i0+Q.shape[1]]*float(CELL);x-=hx;z-=hz;db=np.hypot(x-b[0],z-b[1]);C=np.hypot(x-a[0],z-a[1])+db<1.12*d+60
    return worst,last,float((C&(db>300)&(Q<h[-1]+15)).sum()/max(1,C.sum()))
def resort(k):
    m,H,drag,hx,hz=grid(k);C=[(i,c) for i,c in enumerate(m['courses']) if not(c.get('race') or c.get('jump') or c.get('park') or c.get('feat'))]
    I=lambda p:(int(round((p[1]+hz)/CELL)),int(round((p[0]+hx)/CELL)))
    ends=[]
    for i,c in C:
        p=c['pts'][-1]
        if all(math.hypot(p[0]-q[0],p[1]-q[1])>120 for q in ends) and abs(p[0])<hx-60 and abs(p[1])<hz-60: ends.append(p)
    err=[abs(H[I(c['pts'][0])]-c['top']) for _,c in C];L=[]
    for b in ends:
        near=[(i,c['pts'][0],math.hypot(c['pts'][0][0]-b[0],c['pts'][0][1]-b[1])) for i,c in C];near=[q for q in near if NEAR<=q[2]<=FAR]
        if not near: continue
        jb,ib=I(b);D,nx=ways(H,drag,ib,jb)
        for i,a,d in near:
            q=I(a);t=D.get(q)
            if t is None or not 60<=t<=205: continue
            drop=H[q]-H[jb,ib];up=flat=ln=0.;p=q
            while p in nx:
                o=nx[p];e=CELL*math.hypot(o[0]-p[0],o[1]-p[1]);dh=H[p]-H[o];ln+=e;up+=max(0,-dh);flat+=e if dh/e<.035 else 0;p=o
            if drop<max(110,.09*d) or up>max(6,.02*drop) or flat>.10*ln+30: continue
            worst,last,low=level(H,q,nx,a,b,d,hx,hz)
            if worst>FLAT or last>LAST or low>LOW: continue
            L.append(dict(i=i,b=b,d=round(d),drop=round(drop),t=round(t),up=round(up,1),flat=round(flat),ln=round(ln),worst=round(worst),last=round(last),low=round(low,3),z=(t/150)-abs(drop/d-.26)*1.2-up*.02-flat/ln-worst/400-last/600-low*3))
    # the best ones, spread over the mountain
    L.sort(key=lambda q:-q['z']);T=[];nA={};nB={}
    for lim in(1,2,3):
        for q in L:
            A=tuple(round(v/90) for v in m['courses'][q['i']]['pts'][0]);B=tuple(q['b'])
            if len(T)<KEEP and q not in T and nA.get(A,0)<lim and nB.get(B,0)<lim+1: T.append(q);nA[A]=nA.get(A,0)+1;nB[B]=nB.get(B,0)+1
    return k,T,len(L),float(np.median(err)) if err else 0
# long flats on the way a player takes there, found by skiing them in the game: [run, x, z of the finish]
BAD={"myoko":[[13,3000.3,-1869.7]],"appi":[[6,-1636.1,-89.2]],"jackson":[[9,145.2,1957.8]],"kiroro":[[21,-210.3,-407.0]],"shiga":[[41,323.8,-559.4]],"tsugaike":[[27,2157.6,-127.9],[23,2349.9,-170.7]],"chongli":[[1,-3640.0,-4957.8],[72,-3251.5,-4953.8]],"courchevel":[[28,2187.5,-1853.1],[109,2860.0,-1372.8],[198,2187.5,-1853.1]],"high1":[[14,-306.8,556.6],[16,-416.3,254.5]],"muju":[[29,-449.7,-1142.6]],"rusutsu":[[34,2260.8,2186.5],[0,-1351.8,-2837.2]],"zao":[[14,-1924.7,-132.5]]}
fit=lambda k,q:not any(q[0]==i and math.hypot(q[1]-x,q[2]-z)<15 for i,x,z in BAD.get(k,[]))
def main():
    K=sys.argv[1:] or sorted(p.parent.name for p in DATA.glob('*/meta.json') if p.parent.name not in SKIP)
    with ProcessPoolExecutor(6) as p: R=list(p.map(resort,K))
    for k,T,n,e in R: print(f"{k:11} {n:4} fit, {len(T):2} kept, height check {e:5.1f} m |",' '.join(f"{q['d']}m/-{q['drop']}/{q['t']}s" for q in T[:6]))
    few=[k for k,T,_,_ in R if len(T)<3];print('too few:',few)
    if sys.argv[1:]: return
    J={k:[[q['i'],round(q['b'][0],1),round(q['b'][1],1),q['d'],q['drop'],q['t']] for q in T] for k,T,_,_ in R if len(T)>=3};J={k:[q for q in v if fit(k,q)] for k,v in J.items()}
    (DATA/'versus.json').write_text(json.dumps(J,separators=(',',':')),'utf8',newline='\n')
    S=ROOT/'server'/'src';S.mkdir(parents=True,exist_ok=True)
    (S/'routes.js').write_text('// written by tools/versus_routes.py: straight distance in metres of every route of a resort\nexport const ROUTES='+json.dumps({k:[q[3] for q in v] for k,v in J.items()},separators=(',',':'))+';\n','utf8',newline='\n')
    print(len(J),'resorts,',sum(map(len,J.values())),'routes, longest',max(q[3] for v in J.values() for q in v),'m')
if __name__=='__main__': main()
