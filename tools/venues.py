"""Olympic competition venues on the real ground of a host resort: finds straight pieces of slope that need the least earthwork.
Every venue is the same set as at 崇禮: two jumping hills, parallel giant slalom, giant slalom, moguls, slopestyle, aerials."""
import math
import numpy as np
from scipy import ndimage as ndi
KEYS=("whistler","pyeongchang","cortina","courchevel")
# hint = where the real venue is (lat, lon, search radius m) when it lies on this map; without one the best slope of the resort is used
JUMP={"pyeongchang":(37.6606,128.6795,450),"cortina":(46.5107,12.1462,500),"courchevel":(45.4315,6.6285,900)}
GS={"whistler":("Dave Murray","Lower Dave Murray","Franz"),"pyeongchang":("彩虹 1","Rainbow 1","레인보우1","레인보우 1","Rainbow"),"cortina":("Olympia","Stratofana","Vertigine"),"courchevel":("L'Éclipse","Roc de Fer","Face","Eclipse","Éclipse")}
def _ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def _angles(G,L,ds=6):
    s=np.arange(0,L+.1,ds); a=np.interp(s,*zip(*G)); y=-np.r_[0,np.cumsum(np.tan(np.radians((a[1:]+a[:-1])/2))*ds)]; return s,y
PGS=[(0,11),(30,16),(90,19),(230,17),(330,14),(430,14.5),(563,12.5)]
KIND={ # name: (length, half width, target profile, earthwork weight)
 "pgs":(563,34,PGS),"mogul":(306,24,[(0,6),(16,10),(22,25.1),(250,25.1),(262,14),(400,5)]),"slope":(690,50,[(0,14),(690,14)]),"air":(140,28,[(0,8),(6,20.2),(45,20.2),(51,3),(66,3),(69,33),(93,33),(104,7),(300,5)])}
def find(h,W,H,cell,fr,key,avoid,sd,ruyi):
    """h: smoothed height grid; avoid: grid, 1 where buildings, lifts, lakes or roads are; sd: grid, >0 on pistes"""
    n=max(1,int(round(10/cell))); g=ndi.gaussian_filter(h,1.2)[::n,::n]; av=ndi.uniform_filter(avoid.astype(np.float32),n)[::n,::n]; pi=(sd>0)[::n,::n].astype(np.float32); c=cell*n; nz,nx=g.shape
    busy=np.zeros_like(g); by=(ndi.distance_transform_edt(pi<.5)*c<150).astype(np.float32) if pi.any() else np.ones_like(g)  # within 150 m of a piste: a venue is part of the resort
    S=lambda a,x,z,o=1:ndi.map_coordinates(a,[(z+H/2)/c,(x+W/2)/c],order=o,mode="nearest")
    def search(prof_s,prof_y,hw,near=None,margin=60,step=20,na=32,piste=0.):
        """best (score,x,z,ux,uz): profile heights relative to the first point"""
        gx=np.arange(-W/2+margin,W/2-margin,step*(1 if near else 2)); gz=np.arange(-H/2+margin,H/2-margin,step*(1 if near else 2)); X,Z=[q.ravel() for q in np.meshgrid(gx,gz)]
        if near: k=np.hypot(X-near[0],Z-near[1])<near[2]; X,Z=X[k],Z[k]
        qs=np.array([-1,-.5,0,.5,1])*hw; best=[]
        L=prof_s[-1]
        for a in np.arange(na)/na*2*math.pi:
            u=(math.sin(a),math.cos(a)); v=(-u[1],u[0]); ex,ez=X+u[0]*L,Z+u[1]*L
            ok=(abs(ex)<W/2-margin)&(abs(ez)<H/2-margin); xs,zs=X[ok],Z[ok]
            if not len(xs): continue
            # quick test on the end points first
            d=S(g,xs,zs)-S(g,xs+u[0]*L,zs+u[1]*L); w=abs(d-(prof_y[0]-prof_y[-1]))<.45*(prof_y[0]-prof_y[-1])+12; xs,zs=xs[w],zs[w]
            if not len(xs): continue
            px=xs[:,None,None]+u[0]*prof_s[None,:,None]+v[0]*qs[None,None,:]; pz=zs[:,None,None]+u[1]*prof_s[None,:,None]+v[1]*qs[None,None,:]
            y=S(g,px,pz); e=y-prof_y[None,:,None]; e=e-np.median(e,axis=(1,2),keepdims=True); work=np.sqrt((e**2).mean((1,2)))
            bad=(S(av,px,pz)>.12).mean((1,2)); b2=(S(busy,px,pz)>.5).mean((1,2)); on=S(pi,px,pz).mean((1,2)); away=1-S(by,px,pz).mean((1,2)); sc=work+90*bad+1e3*b2-piste*on+25*away
            k=int(np.argmin(sc)); best.append((float(sc[k]),float(xs[k]),float(zs[k]),u[0],u[1],float(work[k]),float(bad[k])))
        return min(best)
    def take(x,z,u,L,hw):
        xs,zs=np.meshgrid(-W/2+np.arange(nx)*c,-H/2+np.arange(nz)*c); s=(xs-x)*u[0]+(zs-z)*u[1]; q=-(xs-x)*u[1]+(zs-z)*u[0]; busy[(s>-70)&(s<L+60)&(abs(q)<hw+45)]=1
    out={}
    # jumping hills: heights along the axis relative to the stadium floor
    A=ruyi.HILLS["list"][0]; ps=np.r_[np.arange(-90,100,15.),np.arange(100,396,15.)]; dy=np.array(A["prof"]); land=A["y"]-ruyi.FLOOR-np.interp(np.clip(ps-A["s"],0,300),np.arange(len(dy))*2,dy); up=np.interp(ps,[-90,-60,-20,60,100],[140,134,118,88,74]); py=np.where(ps<100,up,np.maximum(land,0))
    near=None
    if key in JUMP: la,lo,r=JUMP[key]; x,z=map(float,fr.xz(la,lo)); near=(x,z,r)
    b=search(ps-ps[0],py,46,near,margin=150,na=40); u=(b[3],b[4]); o=(b[1]+u[0]*90,b[2]+u[1]*90); y=S(g,o[0]+u[0]*ps,o[1]+u[1]*ps); fl=float(np.median(y-py)); out["jump"]=dict(o=o,u=u,floor=round(fl,1),work=b[5],bad=b[6]); take(b[1],b[2],u,ps[-1]-ps[0],80)
    for k in("mogul","pgs","slope","air"):
        L,hw,G=KIND[k]; s,y=_angles(G,L,12 if L>300 else 7); b=search(s,y,hw*.8,piste=6 if k in("pgs","slope") else 2); out[k]=dict(p=(b[1],b[2]),u=(b[3],b[4]),L=L,work=b[5],bad=b[6]); take(b[1],b[2],(b[3],b[4]),L,hw)
    return out
NAME={"mogul":"雪上技巧(奧運)","slope":"坡面障礙技巧(奧運)","air":"空中技巧(奧運)","pgs":"平行大回轉賽道"}
def runs(v,zone):
    o=[]
    for k,l in(("pgs",3),("mogul",4),("slope",4),("air",4)):
        d=v[k]; q=np.arange(0,d["L"]+1,12.)[:,None]; o.append((NAME[k],l,"g",[("line",*(np.array(d["p"])+q*np.array(d["u"])).tolist())],583 if k=="pgs" else None,None,zone))
    return o
