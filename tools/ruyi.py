"""National Ski Jumping Centre 雪如意: axis from OpenStreetMap; hill profiles are typical K125 / K95 dimensions (the certificate is not freely available)."""
import math
import numpy as np
from scipy import ndimage as ndi
O=(2776.0,1531.0); U=(.9567,.2910); FLOOR=1634.0
# s = metres down the axis, q = metres to the rider's right. edge = take-off edge, y = its height
HILLS=dict(o=O,u=U,floor=FLOOR,list=[
 dict(n="HS140 大跳台",K=125,HS=140,s=100,q=0,sh=3.2,xk=108.4,yk=62.3,bk=34.5,bp=36.6,r2=104,e=99,gam=35,al=11,r1=103,t=6.7,w0=9,wk=25),
 dict(n="HS106 標準跳台",K=95,HS=106,s=132,q=29,sh=2.5,xk=83.2,yk=46.6,bk=34.0,bp=36.2,r2=92,e=90,gam=35,al=11,r1=90,t=6.4,w0=8,wk=20)])
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def landing(h,n=4000):
    """Height below the take-off edge as a function of the distance from it, and the distance where it is flat."""
    x=np.linspace(0,400,n); dx=x[1]-x[0]
    def slope(b0,r):
        b=b0+(h["bp"]-b0)*ss(0,h["xk"]*r,x); b=np.where(x>h["xk"]*r,h["bp"]+(h["bk"]-h["bp"])*np.clip((x-h["xk"]*r)/(h["xk"]*(1-r)),0,1),b); xl=h["xk"]*1.10; b=np.where(x>h["xk"],h["bk"]-2*np.clip((x-h["xk"])/(xl-h["xk"]),0,1),b); th=np.radians(h["bk"]-2)-np.clip(x-xl,0,None)/(h["r2"]*.93)
        return np.where(x>xl,np.degrees(np.maximum(th,0)),b)
    lo,hi=.2,.98
    for _ in range(40):  # length of the knoll that brings the K point to its height
        r=(lo+hi)/2; y=h["sh"]+np.cumsum(np.tan(np.radians(slope(5.5,r))))*dx; lo,hi=(r,hi) if np.interp(h["xk"],x,y)>h["yk"] else (lo,r)
    return x,y
for h in HILLS["list"]: x,y=landing(h); h["y"]=round(float(FLOOR+y[-1]),2); h["flat"]=round(float(x[np.argmax(y>y[-1]-.02)]),1); h["prof"]=[round(float(v),3) for v in np.interp(np.arange(0,h["flat"]+4,2),x,y)]
def place(o,u,floor):
    """The same two hills at another place: axis origin, direction and stadium height."""
    d=floor-FLOOR; return dict(o=[round(v,1) for v in o],u=[round(v,5) for v in u],floor=floor,plain=1,list=[dict(h,y=round(h["y"]+d,2)) for h in HILLS["list"]])
def sculpt(h0,W,H,nx,nz,cell,hills=HILLS):
    O,U,F=hills["o"],hills["u"],hills["floor"]; X,Z=np.meshgrid(-W/2+np.arange(nx)*cell-O[0],-H/2+np.arange(nz)*cell-O[1]); s=X*U[0]+Z*U[1]; q=-X*U[1]+Z*U[0]; A,B=hills["list"]
    f=lambda h:h["y"]-np.interp(np.clip(s-h["s"],0,300),np.arange(len(h["prof"]))*2,h["prof"])
    ya,yb=f(A),f(B); t=ss(12,20,q); y=ya*(1-t)+yb*t; edge=np.where(t>.5,B["s"],A["s"])
    # below the take-off: the landing slopes and the stadium floor; above it: a trough under the raised in-runs
    up=np.interp(s,[-90,-60,-20,60,100],[F+140,F+134,F+118,F+88,F+74]); y=np.where(s<edge,np.minimum(y,up),y); y=np.where((s<edge),up*(1-ss(edge-14,edge,s))+y*ss(edge-14,edge,s),y)
    half=np.interp(s,[-90,100,230,300,395],[20,30,40,74,74]); lat=np.abs(q-14.5)-half; bw=np.interp(s,[-90,100,300],[30,75,70]); end=450
    if hills.get("plain"):  # a hill placed on other ground: the deeper the cut or fill at a spot, the wider the bank that meets it (no walls)
        deep=ndi.gaussian_filter(np.abs(y-h0),10/cell*2); bw=np.maximum(bw,3.0*deep); end=398+np.maximum(52,2.5*deep)
    k=(1-ss(0,bw,lat))*ss(-95,-60,s)*(1-ss(398,end,s)); return (h0*(1-k)+y*k).astype(h0.dtype)
