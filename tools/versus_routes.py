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
CELL=20;FAR=2500;NEAR=900;KEEP=12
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
            L.append(dict(i=i,b=b,d=round(d),drop=round(drop),t=round(t),up=round(up,1),flat=round(flat),ln=round(ln),z=(t/150)-abs(drop/d-.26)*1.2-up*.02-flat/ln))
    # the best ones, spread over the mountain
    L.sort(key=lambda q:-q['z']);T=[];nA={};nB={}
    for lim in(1,2,3):
        for q in L:
            A=tuple(round(v/90) for v in m['courses'][q['i']]['pts'][0]);B=tuple(q['b'])
            if len(T)<KEEP and q not in T and nA.get(A,0)<lim and nB.get(B,0)<lim+1: T.append(q);nA[A]=nA.get(A,0)+1;nB[B]=nB.get(B,0)+1
    return k,T,len(L),float(np.median(err)) if err else 0
def main():
    K=sys.argv[1:] or sorted(p.parent.name for p in DATA.glob('*/meta.json') if p.parent.name not in SKIP)
    with ProcessPoolExecutor(6) as p: R=list(p.map(resort,K))
    for k,T,n,e in R: print(f"{k:11} {n:4} fit, {len(T):2} kept, height check {e:5.1f} m |",' '.join(f"{q['d']}m/-{q['drop']}/{q['t']}s" for q in T[:6]))
    few=[k for k,T,_,_ in R if len(T)<3];print('too few:',few)
    if sys.argv[1:]: return
    J={k:[[q['i'],round(q['b'][0],1),round(q['b'][1],1),q['d'],q['drop'],q['t']] for q in T] for k,T,_,_ in R if len(T)>=3}
    (DATA/'versus.json').write_text(json.dumps(J,separators=(',',':')),'utf8',newline='\n')
    S=ROOT/'server'/'src';S.mkdir(parents=True,exist_ok=True)
    (S/'routes.js').write_text('// written by tools/versus_routes.py: straight distance in metres of every route of a resort\nexport const ROUTES='+json.dumps({k:[q[3] for q in v] for k,v in J.items()},separators=(',',':'))+';\n','utf8',newline='\n')
    print(len(J),'resorts,',sum(map(len,J.values())),'routes, longest',max(q[3] for v in J.values() for q in v),'m')
if __name__=='__main__': main()
