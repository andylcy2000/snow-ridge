"""People for the story scenes, made from the CC0 MakeHuman assets (base mesh, targets, skins, hair, clothes).
python build_people.py <folder with the unpacked packs> [ids...]  ->  web/data/people/{people.json,*.bin,*.webp}
The folder holds x/repo (makehuman source tree), x/sys, x/shirts01, x/pants01, x/suits01, x/hats02, x/glasses01."""
import sys,json,glob,pathlib,numpy as np
from PIL import Image,ImageFilter
from scipy.ndimage import gaussian_filter,uniform_filter
X=pathlib.Path(sys.argv[1])/'x';D=X/'repo/makehuman-master/makehuman/data';OUT=pathlib.Path(__file__).resolve().parent.parent/'web/data/people';OUT.mkdir(parents=True,exist_ok=True)
def obj(p):
    V=[];T=[];F=[];FT=[];G=[];g=''
    for l in open(p,encoding='utf8',errors='replace'):
        s=l.split()
        if not s:continue
        if s[0]=='v':V.append([float(a) for a in s[1:4]])
        elif s[0]=='vt':T.append([float(a) for a in s[1:3]])
        elif s[0]=='g':g=s[1] if len(s)>1 else ''
        elif s[0]=='f':
            q=[a.split('/') for a in s[1:]];F.append([int(a[0])-1 for a in q]);FT.append([int(a[1])-1 if len(a)>1 and a[1] else 0 for a in q]);G.append(g)
    return np.array(V),np.array(T or [[0,0]]),F,FT,G
BV,BT,BF,BFT,BG=obj(D/'3dobjs/base.obj')
_t={}
def tg(name):
    if name in _t:return _t[name]
    p=D/'targets'/(name+'.target');I=[];O=[]
    for l in open(p,encoding='utf8',errors='replace'):
        s=l.split()
        if len(s)==4 and s[0].isdigit():I.append(int(s[0]));O.append([float(a) for a in s[1:]])
    _t[name]=(np.array(I,int),np.array(O).reshape(-1,3));return _t[name]
def add(V,name,w):
    if abs(w)<1e-4:return
    i,o=tg(name);V[i]+=o*w
# ---------- shape of one person
def shape(c):
    V=BV.copy();y=c['y'];a=(y-1)/24*.5 if y<25 else .5+(y-25)/65*.5
    if a<.5:young=max(0,(a-.1875)*3.2);child=max(0,min(1-young,5.333*a));baby=max(0,1-young-child);old=0
    else:old=(a-.5)*2;young=1-old;child=baby=0
    A=dict(baby=baby,child=child,young=young,old=old);g=c['g'];S=dict(male=g,female=1-g);R=c.get('race',{'asian':1});m=c.get('mus',.5);w=c.get('wt',.5)
    M={'averagemuscle':1-abs(m-.5)*2,'maxmuscle':max(0,m*2-1),'minmuscle':max(0,1-m*2)};Wt={'averageweight':1-abs(w-.5)*2,'maxweight':max(0,w*2-1),'minweight':max(0,1-w*2)};h=c.get('ht',.5)
    for s,sw in S.items():
        for k,aw in A.items():
            if sw*aw<1e-4:continue
            for r,rw in R.items():add(V,f'macrodetails/{r}-{s}-{k}',sw*aw*rw)
            for mk,mw in M.items():
                for wk,ww in Wt.items():
                    add(V,f'macrodetails/universal-{s}-{k}-{mk}-{wk}',sw*aw*mw*ww)
                    if h!=.5:add(V,f"macrodetails/height/{s}-{k}-{mk}-{wk}-{'max' if h>.5 else 'min'}height",sw*aw*mw*ww*abs(h-.5)*2)
    for n,v in(('eyebrows-left-inner-up',.30),('eyebrows-right-inner-up',.30),('eyebrows-left-extern-up',.05),('eyebrows-right-extern-up',.05),('mouth-corner-puller',.10),('eye-left-opened-up',.10),('eye-right-opened-up',.10)):add(V,'expression/units/asian/'+n,v)
    for k,v in c.get('face',{}).items():
        for n in([k.replace('*','l'),k.replace('*','r')] if '*' in k else [k]):add(V,n,v)
    return V
EX='expression/units/asian/'
MORPH={'open':{'mouth-open':.62,'mouth-retraction':.1},'smile':{'mouth-corner-puller':.75,'eye-left-slit':.22,'eye-right-slit':.22,'mouth-retraction':.15},'blink':{'eye-left-closure':1,'eye-right-closure':1},'brow':{'eyebrows-left-up':.6,'eyebrows-right-up':.6,'eye-left-opened-up':.18,'eye-right-opened-up':.18},'round':{'mouth-pursing':.5,'mouth-protusion':.35,'mouth-open':.18},'sad':{'mouth-depression':.55,'eyebrows-left-inner-up':.7,'eyebrows-right-inner-up':.7,'eye-left-slit':.2,'eye-right-slit':.2}}
MN=list(MORPH)
def morphs():
    R=[]
    for k in MN:
        d=np.zeros_like(BV)
        for n,w in MORPH[k].items():i,o=tg(EX+n);d[i]+=o*w
        R.append(d)
    return R
MD=morphs()
# ---------- skeleton: fewer bones than the source rig, fingers kept
SK=json.load(open(D/'rigs/default.mhskel',encoding='utf8'));WT=json.load(open(D/'rigs/default_weights.mhw',encoding='utf8'))['weights']
BO=[('hips',None,'root'),('spine','hips','spine05'),('spine2','spine','spine03'),('chest','spine2','spine01'),('neck','chest','neck01'),('head','neck','head'),('eyeL','head','eye.L'),('eyeR','head','eye.R')]
for s in 'LR':
    BO+=[('clav'+s,'chest','clavicle.'+s),('ua'+s,'clav'+s,'upperarm01.'+s),('fa'+s,'ua'+s,'lowerarm01.'+s),('fb'+s,'fa'+s,'lowerarm02.'+s),('hand'+s,'fb'+s,'wrist.'+s)]
    for f in range(1,6):
        for k in range(1,4):BO.append((f'f{f}{k}{s}',f'f{f}{k-1}{s}' if k>1 else 'hand'+s,f'finger{f}-{k}.{s}'))
    BO+=[('ul'+s,'hips','upperleg01.'+s),('ll'+s,'ul'+s,'lowerleg01.'+s),('foot'+s,'ll'+s,'foot.'+s)]
BI={b[0]:i for i,b in enumerate(BO)}
def bmap(b):
    s=b[-1] if b[-2:] in('.L','.R') else '';n=b[:-2] if s else b
    if n in('root','pelvis'):return 'hips'
    if n in('spine05','spine04'):return 'spine'
    if n in('spine03','spine02','breast'):return 'spine2'
    if n=='spine01':return 'chest'
    if n in('neck01','neck02'):return 'neck'
    if n=='eye':return 'eye'+s
    if n in('clavicle','shoulder01'):return 'clav'+s
    if n.startswith('upperarm'):return 'ua'+s
    if n=='lowerarm01':return 'fa'+s
    if n=='lowerarm02':return 'fb'+s
    if n=='wrist' or n.startswith('metacarpal'):return 'hand'+s
    if n.startswith('finger'):return f'f{n[6]}{n[8]}{s}'
    if n.startswith('upperleg'):return 'ul'+s
    if n.startswith('lowerleg'):return 'll'+s
    if n=='foot' or n.startswith('toe'):return 'foot'+s
    return 'head'
W=np.zeros((len(BV),len(BO)))
for b,L in WT.items():
    k=BI[bmap(b)]
    for v,w in L:W[int(v),k]+=w
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
def joints(V):return np.array([V[SK['joints'][SK['bones'][b[2]]['head']]].mean(0) for b in BO]),{s:V[SK['joints'][SK['bones'][f'foot.{s}']['tail']]].mean(0) for s in 'LR'}
# ---------- things worn: fitted to the body through the .mhclo file
_c={}
def clo(path):
    if path in _c:return _c[path]
    p=X/path;m=next(p.glob('*.mhclo')) if p.is_dir() else p;R=[];sc={};dl=[];st='';o=None
    for l in open(m,encoding='utf8',errors='replace'):
        s=l.split()
        if not s or s[0]=='#':continue
        if s[0]=='obj_file':o=m.parent/s[1]
        elif s[0] in('x_scale','y_scale','z_scale'):sc[s[0][0]]=(int(s[1]),int(s[2]),float(s[3]))
        elif s[0]=='verts':st='v'
        elif s[0]=='delete_verts':st='d'
        elif s[0] in('weights','faces','tag','material','uuid','name','basemesh','z_depth','max_pole','special_pose','description'):st='' if s[0]=='weights' else st
        elif st=='v':
            if len(s)>=9:R.append([int(a) for a in s[:3]]+[float(a) for a in s[3:9]])
            elif len(s)==1:R.append([int(s[0])]*3+[1,0,0,0,0,0])
        elif st=='d':
            i=0
            while i<len(s):
                if i+2<len(s) and s[i+1]=='-':dl+=range(int(s[i]),int(s[i+2])+1);i+=3
                else:dl.append(int(s[i]));i+=1
    R=np.array(R);_c[path]=(R[:,:3].astype(int),R[:,3:6],R[:,6:9],sc,dl,obj(o));return _c[path]
def fit(V,path):
    I,w,off,sc,dl,o=clo(path);S=np.ones(3)
    for k,ax in(('x',0),('y',1),('z',2)):
        if k in sc:a,b,r=sc[k];S[ax]=abs(V[a,ax]-V[b,ax])/r
    return (V[I]*w[:,:,None]).sum(1)+off*S
def cw(path):
    I,w=clo(path)[:2];q=np.zeros((len(I),len(BO)))
    for k in range(3):q+=W[I[:,k]]*w[:,k:k+1]
    q=np.maximum(q,0);return q/np.maximum(q.sum(1,keepdims=True),1e-9)
# ---------- one draw group
class Part:
    def __init__(s,mat,P,T,F,FT,Wt,M=None):
        # corners with the same position and the same picture point become one vertex
        key={};vi=[];ti=[];idx=[]
        for f,ft in zip(F,FT):
            q=[]
            for a,b in zip(f,ft):
                k=(a,b)
                if k not in key:key[k]=len(vi);vi.append(a);ti.append(b)
                q.append(key[k])
            for i in range(1,len(q)-1):idx+= [q[0],q[i],q[i+1]]
        vi=np.array(vi,int);N=np.zeros_like(P)
        for f in F:
            for i in range(1,len(f)-1):
                n=np.cross(P[f[i]]-P[f[0]],P[f[i+1]]-P[f[0]])
                for v in(f[0],f[i],f[i+1]):N[v]+=n
        N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
        s.mat=mat;s.P=P[vi];s.N=N[vi];s.T=T[np.array(ti,int)];s.I=np.array(idx,int);s.W=Wt[vi];s.M=[m[vi] for m in M] if M is not None else None
def hat(V,kind,kid=False):
    """Knitted cap: a shell over the skull with a ribbed band and a bobble."""
    j=joints(V)[0];hd=[i for i in range(13380) if W[i,BI['head']]>.7];H=V[hd];top=H[:,1].max();eye=(j[BI['eyeL']]+j[BI['eyeR']])/2;s=(top-eye[1]);cz=(H[H[:,1]>eye[1]+.2*s][:,2].min()+H[H[:,1]>eye[1]+.2*s][:,2].max())/2;C=np.array([0,eye[1]+.30*s,cz]);S=H[H[:,1]>eye[1]+.1*s]-C
    nu,nv=48,18;P=[];T=[];th=.13*(s/1.05)
    def rad(d):
        c=S@d/np.maximum(np.linalg.norm(S,axis=1),1e-9);k=np.argsort(-c)[:14];return np.mean([np.linalg.norm(S[i]) for i in k])
    tilt=.20
    for iv in range(nv+1):
        v=iv/nv
        for iu in range(nu+1):
            u=iu/nu*2*np.pi;ph=(1-v)*(np.pi/2+.10);d=np.array([np.sin(ph)*np.sin(u),np.cos(ph),np.sin(ph)*np.cos(u)]);p2=min(ph,np.pi/2-.22);r=min(rad(d),rad(np.array([np.sin(p2)*np.sin(u),np.cos(p2),np.sin(p2)*np.cos(u)]))*1.0)+th*(.85+(.38*np.sin(min(1,v/.26*1.15)*np.pi*.87+.2) if v<.26 else .25*np.sin(min(1,(v-.26)*2)*np.pi)))+(.012*np.cos(u*24) if v<.26 else .006*np.cos(u*24))
            p=d*r;p[1]+=.5*th*v*v;c,q=np.cos(-tilt),np.sin(-tilt);p=np.array([p[0],p[1]*c-p[2]*q,p[1]*q+p[2]*c]);P.append(C+p);T.append([iu/nu*6,v*1.6+(0 if v<.26 else .3)])
    F=[]
    for iv in range(nv):
        for iu in range(nu):a=iv*(nu+1)+iu;F.append([a,a+1,a+nu+2,a+nu+1])
    if not kid:P=np.array(P);Q=np.zeros((len(P),len(BO)));Q[:,BI['head']]=1;return P,np.array(T),F,F,Q,(C,tilt)
    n0=len(P);tp=np.array(P[-1])+[0,.13*s*.9,0];R=.20*s
    for iv in range(9):
        for iu in range(17):
            a=iv/8*np.pi;u=iu/16*2*np.pi;w=R*(1+.10*np.sin(iu*7.3+iv*3.1));P.append(tp+[w*np.sin(a)*np.sin(u),w*np.cos(a),w*np.sin(a)*np.cos(u)]);T.append([iu/16*3+7,iv/8*2])
    for iv in range(8):
        for iu in range(16):a=n0+iv*17+iu;F.append([a,a+17,a+18,a+1])
    P=np.array(P);Q=np.zeros((len(P),len(BO)));Q[:,BI['head']]=1;return P,np.array(T),F,F,Q,(C,tilt)
def brows(c,P,o,M,w):
    """Single eyebrow hairs, sown where the picture of the source brow is dark and combed outwards."""
    im=np.asarray(Image.open(X/f"sys/eyebrows/eyebrow{c.get('brow','001')}/eyebrow{c.get('brow','001')}.png").convert('RGBA')).astype(float)[...,3]/255;im=np.minimum(gaussian_filter(im,7),.62);h,wd=im.shape;R=np.random.default_rng(7);T=o[1];TR=[]
    for f,ft in zip(o[2],o[3]):
        for i in range(1,len(f)-1):TR.append(([f[0],f[i],f[i+1]],[ft[0],ft[i],ft[i+1]]))
    A=np.array([np.linalg.norm(np.cross(P[a[1]]-P[a[0]],P[a[2]]-P[a[0]])) for a,_ in TR]);A/=A.sum();n=0;man=c['g']>.5;want=1000 if man else 720;PP=[];NN=[];II=[];WW=[];MM=[[] for _ in M];bx={s:(lambda q:(q.min(),q.max()))(np.abs(P[P[:,0]*s>0][:,0])) for s in(1,-1)}
    for _ in range(60000):
        if n>=want:break
        k=R.choice(len(TR),p=A);a,b=TR[k];u,v=R.random(2)
        if u+v>1:u,v=1-u,1-v
        q=np.array([1-u-v,u,v]);t=(T[b]*q[:,None]).sum(0);al=im[int(np.clip((1-t[1]%1)*h,0,h-1)),int(np.clip(t[0]%1*wd,0,wd-1))]
        if R.random()>al*1.5-.16:continue
        p=(P[a]*q[:,None]).sum(0);nn=np.cross(P[a[1]]-P[a[0]],P[a[2]]-P[a[0]]);nn/=np.linalg.norm(nn);nn*=np.sign(nn[2]) or 1;s=1 if p[0]>0 else -1;x=(abs(p[0])-bx[s][0])/max(1e-6,bx[s][1]-bx[s][0])
        d=np.array([s*(.35+.75*x),.95-1.25*x+(.25-.5*R.random()),0])+R.normal(0,.10,3);d-=nn*(d@nn);d/=np.linalg.norm(d);L=(.046+.034*R.random())*(1.0 if man else .85)*(1-.35*x);e=np.cross(nn,d);W0=.0011*(1.15 if man else .95);b0=len(PP);cu=np.array([s*.35,-.5,0])
        for i,(l,ww) in enumerate(((0,1),(.45,.9),(.8,.55),(1,.08))):
            z=p+nn*(.004+.010*np.sin(l*2.6))+(d*l+cu*l*l*.28)*L
            for g in(-1,1):PP.append(z+e*g*W0*ww);NN.append(nn*.9+e*g*.3);WW.append((w[a]*q[:,None]).sum(0))
            for j,m in enumerate(M):
                dz=(m[a]*q[:,None]).sum(0);MM[j]+=[dz,dz]
        for i in range(3):z=b0+i*2;II+=[z,z+1,z+2,z+1,z+3,z+2]
        n+=1
    g=Part.__new__(Part);g.mat='bh'+('_g' if c.get('grey') else '');g.P=np.array(PP);g.N=np.array(NN);g.N/=np.linalg.norm(g.N,axis=1,keepdims=True);g.T=np.zeros((len(PP),2));g.I=np.array(II,int);g.W=np.array(WW);g.M=[np.array(m) for m in MM];return g
def gaiter(V,j,col=0):
    """Knitted tube round the neck, tucked into the jacket."""
    dom=np.argmax(W,1);nk=j[BI['neck']];hd=j[BI['head']];SC=np.clip((hd[1]-nk[1])/1.0,.55,1.1);Q=V[:13380];D=dom[:13380];ok=np.isin(D,[BI[n] for n in('neck','head','chest','spine2','clavL','clavR')]);Q=Q[ok];chin=Q[(np.abs(Q[:,0])<.12)&(Q[:,1]>nk[1])&(Q[:,1]<hd[1]+.25)];y1=hd[1]-(.74 if col else .62)*SC;y0=nk[1]-(.40 if col else .34)*SC;nu,nv=56,16;PP=[];TT=[];RR=np.zeros((nv+1,nu))
    for iv in range(nv+1):
        t=iv/nv;y=y0+(y1-y0)*t;c=nk*(1-t)+(hd-[0,0,.12])*t;c=np.array([0,y,c[2]]);L=Q[np.abs(Q[:,1]-y-.10)<.17];d=L-c;a=np.arctan2(d[:,0],d[:,2]);r=np.hypot(d[:,0],d[:,2])
        for iu in range(nu):
            z=np.abs((a-iu/nu*2*np.pi+np.pi)%(2*np.pi)-np.pi)<.22;q=r[z];q=q[q<1.02-.34*np.clip(t*1.6-.4,0,1)];RR[iv,iu]=np.max(q) if len(q) else np.nan
    for iv in range(nv+1):
        m=np.isnan(RR[iv]);RR[iv][m]=np.nanmean(RR[iv]) if not m.all() else .6
    for _ in range(3):RR=(np.roll(RR,1,1)+2*RR+np.roll(RR,-1,1))/4;RR[1:-1]=(RR[:-2]+2*RR[1:-1]+RR[2:])/4
    for iv in range(nv+1):
        t=iv/nv;y=y0+(y1-y0)*t;c=nk*(1-t)+(hd-[0,0,.12])*t
        for iu in range(nu+1):
            u=iu/nu*2*np.pi+(1e-4 if col and iu==0 else -1e-4 if col and iu==nu else 0);fo=.028*np.sin(t*17+1.7*np.sin(u*2+.6)+.8*np.cos(u*3))*np.sin(t*np.pi);r=RR[iv,iu%nu]+.05-.10*max(0,1-t*3)+fo+.03*np.sin(t*np.pi)-(.05*max(0,t-.93)/.07)
            if col:r=RR[iv,iu%nu]+.17+.10*t+.035*np.abs(np.sin(t*np.pi*2.5))-.05*max(0,t-.9)*10;z=abs((u+np.pi)%(2*np.pi)-np.pi);gap=.10+.42*t;r+=.05*max(0,1-abs(z-gap)/.35)*t;u=np.sign((u+np.pi)%(2*np.pi)-np.pi)*(gap+(np.pi-gap)*z/np.pi)
            PP.append([r*np.sin(u),y+.05*np.cos(u)*t-.03*np.sin(u*2+1)*np.sin(t*3),c[2]+r*np.cos(u)]);TT.append([20+t*2.5,z/np.pi] if col else [iu/nu*5,t*2.0])
    F=[]
    for iv in range(nv):
        for iu in range(nu):
            if col and iu==nu//2-0 and 0:continue
            a=iv*(nu+1)+iu;F.append([a,a+1,a+nu+2,a+nu+1])
    PP=np.array(PP);w=np.zeros((len(PP),len(BO)));t=np.clip((PP[:,1]-y0)/(y1-y0),0,1);w[:,BI['head']]=np.clip((t-.70)*1.2,0,1);w[:,BI['chest']]=np.clip(1-t*2.2,0,1);w[:,BI['neck']]=1-w[:,BI['head']]-w[:,BI['chest']];return PP,np.array(TT),F,F,w
def build(k,c):
    V=shape(c);j,toe=joints(V);G=[];dl=set()
    worn=c['wear']
    for m,p in worn:dl|=set(clo(p)[4])
    keep=[(f,ft) for f,ft,g in zip(BF,BFT,BG) if g=='body' and not all(v in dl for v in f)]
    # everybody is dressed: skin is only needed where it shows (it would poke through the cloth at the knees otherwise)
    dom=np.argmax(W,1);nk=j[BI['neck']][1];show=np.zeros(len(V),bool)
    for n,i in BI.items():
        if n in('neck','head') or n.startswith(('hand','f1','f2','f3','f4','f5','fb')):show|=dom==i
        elif n.startswith(('clav','chest','ua')):show|=(dom==i)&(V[:,1]>nk-1.9)&(np.abs(V[:,0])<1.5)
    keep=[(f,ft) for f,ft in keep if any(show[v] for v in f)]
    G.append(Part('skin_'+c['skin'],V,BT,[a for a,_ in keep],[b for _,b in keep],W,MD))
    def wear(mat,p,mo=False,cut=None,C0=c):
        P=fit(V,p);o=clo(p)[5];F,FT=o[2],o[3];M=[fit(V+d,p)-P for d in MD] if mo else None;w=cw(p)
        if mat.startswith('brow'):G.append(brows(C0,P,o,M,w));return
        if cut is not None:
            z=[i for i,f in enumerate(F) if not all(cut(P[v]) for v in f)];F=[F[i] for i in z];FT=[FT[i] for i in z]
        if 'm1_helmet' in p:
            # the source is far too dense: merge points that share a small cell
            cell=np.round(P/.16).astype(int);u,first,inv=np.unique(cell,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();tm={}
            nf=[];nt=[]
            for a,b in zip(F,FT):
                c=[];d=[]
                for v,tt in zip(a,b):
                    q=inv[v];tm.setdefault(q,tt)
                    if q not in c:c.append(q);d.append(tm[q])
                if len(c)>2:nf.append(c);nt.append(d)
            P=P[first];w=w[first];F,FT=nf,nt
        if 'eyes' in p:
            w=np.zeros_like(w)
            for i in range(len(P)):w[i,BI['eyeL' if P[i,0]>0 else 'eyeR']]=1
        g=Part(mat,P,o[1],F,FT,w,M)
        if mat.startswith('jk_'):
            # a padded jacket: the knit body blown up, with the seams of the padding as picture coordinates
            # (u: along the body from the hem up, or 10 + along the sleeve; v: 0 at the zip, 1 at the back)
            ar=w[:,[BI[n+s] for n in('ua','fa','fb','hand') for s in 'LR']].sum(1);q=g.P;W2=g.W[:,[BI[n+s] for n in('ua','fa','fb','hand') for s in 'LR']].sum(1);sh=j[BI['uaL']];x=np.abs(q[:,0]);el=np.linalg.norm(np.c_[x-sh[0],q[:,1]-sh[1],q[:,2]-sh[2]],axis=1);lo=q[:,1].min();cu=np.clip((el-(el[W2>.6].max()-.55))/.45,0,1)*(W2>.6);he=np.clip(1-(q[:,1]-lo)/.55,0,1)*(W2<.5);k=.20-.10*cu-.06*he;up=np.clip((q[:,1]-j[BI['neck']][1]+.15)/.35,0,1);k*=1-.65*up
            g.P=q+g.N*k[:,None];bd=W2<.5;g.T=np.c_[np.where(bd,q[:,1]-lo,10+el),np.where(bd,np.arctan2(x,q[:,2]-j[BI['chest']][2])/np.pi,.5)]
            NI=[[] for _ in range(0)]
        G.append(g)
    wear('eye_'+c.get('eye','brown'),'sys/eyes/high-poly/high-poly.mhclo');wear('teeth','sys/teeth/teeth_base',True);wear('brow_'+c.get('brow','001')+('_g' if c.get('grey') else ''),'sys/eyebrows/eyebrow'+c.get('brow','001'),True);wear('lash','sys/eyelashes/eyelashes01',True)
    cut=None
    if c.get('hat'):
        P,T,F,FT,Q,(C,ti)=hat(V,1,c['y']<15);G.append(Part('hat_'+c['hat'],P,T,F,FT,Q))
        def cut(p,C=C,ti=ti):
            q=p-C;y=q[1]*np.cos(ti)-q[2]*np.sin(ti);return y>-.06
    if 0:wear('hair_'+c['hair']+('_g' if c.get('grey') else ''),'sys/hair/'+c['hair'],False,cut)
    if any(m.startswith('jk_') for m,_ in worn):
        P,T,F,FT,Q=gaiter(V,j);G.append(Part('nk_'+c.get('nk','black'),P,T,F,FT,Q));P,T,F,FT,Q=gaiter(V,j,1);G.append(Part([m for m,_ in worn if m.startswith('jk_')][0]+'_c',P,T,F,FT,Q))
    hem=None
    for m,p in worn:
        if 'sweater' in p:
            P=fit(V,p);hem=float(np.percentile(P[:,1],3))
    for m,p in worn:
        wear(m,p,cut=(lambda q:q[1]>hem+1.5) if hem is not None and 'pants' in p else None)
        if hem is not None:
            g=G[-1]
            if 'sweater' in p and m.startswith('jk_'):pass
            elif 'sweater' in p:
                # the hem hangs a little away from the hips
                kk=np.clip((hem+1.3-g.P[:,1])/1.0,0,1)[:,None];g.P+=g.N*np.array([1,0,1])*.11*kk
            elif 'pants' in p:kk=np.clip((g.P[:,1]-hem+.35)/.5,0,1)[:,None];g.P-=g.N*np.array([1,0,1])*.16*kk
    # write
    lo=min(V[list({v for f,_ in keep for v in f})][:,1].min(),min(g.P[:,1].min() for g in G));S=.1;off=np.array([0,-lo,0]);parts=[];buf=bytearray()
    for g in G:
        P=(g.P+off)*S;b0=P.min(0);b1=P.max(0);e=np.maximum(b1-b0,1e-6);o=np.argsort(-g.W,axis=1)[:,:4];w=np.take_along_axis(g.W,o,1);w/=w.sum(1,keepdims=True);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1)
        q=dict(m=g.mat,n=len(P),i=len(g.I),b0=b0.round(5).tolist(),e=e.round(6).tolist(),o=len(buf))
        for a in(np.round((P-b0)/e*65535).astype('<u2'),np.round(np.clip(g.N,-1,1)*127).astype('i1'),g.T.astype('<f4'),o.astype('u1'),w8.astype('u1')):
            b=a.tobytes();buf+=b+b'\0'*(-len(b)%4)
        b=g.I.astype('<u2' if len(P)<65536 else '<u4').tobytes();buf+=b+b'\0'*(-len(b)%4)
        if g.M is not None:
            q['mo']=[]
            for d in g.M:
                d=d*S;u=np.nonzero(np.abs(d).max(1)>1e-5)[0];s=float(np.abs(d).max() or 1e-6);q['mo'].append([len(u),round(s,6)])
                for a in(u.astype('<u2'),np.round(d[u]/s*32767).astype('<i2')):
                    b=a.tobytes();buf+=b+b'\0'*(-len(b)%4)
        parts.append(q)
    (OUT/(k+'.bin')).write_bytes(buf);jj=((j+off)*S).round(5).tolist();P=(V[:13380]+off)*S
    return dict(j=jj,**({'hair':c['hair']+('_g' if c.get('grey') else '')} if c.get('hair') else {}),toe={s:((toe[s]+off)*S).round(4).tolist() for s in toe},h=round(float(P[:,1].max()),4),p=parts)
# ---------- pictures
POOL=None;FAST='fast' in sys.argv
def _save(im,p,q):im.save(p,quality=q,method=4,alpha_quality=88)
def tex(im,n,sz=1024,q=84):
    if FAST and (OUT/(n+'.webp')).exists():return
    im=im.resize((sz,sz),Image.LANCZOS) if im.size!=(sz,sz) else im;im.load();POOL.append(EX.submit(_save,im,OUT/(n+'.webp'),q))
def pad(a):
    """grow the colour under the transparent parts so that no dark rim shows at the edges"""
    r=np.asarray(a.convert('RGBA')).astype(float);al=r[...,3:]/255;c=r[...,:3]*al
    for k in(2,5,12,30):
        b=uniform_filter(c.astype('f4'),(2*k+1,2*k+1,0));w=uniform_filter(al[...,0].astype('f4'),2*k+1)[...,None];m=al<.98;c=np.where(m,c*al+(b/np.maximum(w,1e-3))*(1-al)*(w>1e-3)*1.0,c);al=np.maximum(al,(w>.02)*1.0)
    return Image.fromarray(np.dstack([np.clip(c,0,255),r[...,3]]).astype('u1'),'RGBA')
def lum(a):return a[...,0]*.3+a[...,1]*.59+a[...,2]*.11
def relief(a,k=2.0):
    """pores, wrinkles and weave from the brightness of the picture, as a normal map"""
    l=gaussian_filter(lum(a).astype('f4'),.7);b=gaussian_filter(l,9);h=np.clip((l-b)/40,-1,1)*k;gx=np.roll(h,-1,1)-np.roll(h,1,1);gy=np.roll(h,-1,0)-np.roll(h,1,0);n=np.dstack([-gx,gy,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True);return Image.fromarray(((n*.5+.5)*255).astype('u1'))
def tint(a,m,rgb,contrast=1.0):
    l=lum(a);mu=l[m].mean();q=np.clip(1+(l/mu-1)*contrast,0,3)[...,None]*np.array(rgb,float);a[m]=np.clip(q[m],0,255)
def pictures(C):
    global POOL,EX;import concurrent.futures as cf;POOL=[];EX=cf.ThreadPoolExecutor(6)
    S=X/'sys';used={p[0] for c in C.values() for p in c['wear']}
    for s in sorted({c['skin'] for c in C.values()}):
        f=[p for p in (S/'skins'/s).glob('*.png')][0];a=np.asarray(Image.open(f).convert('RGB')).astype(float);tex(Image.fromarray(a.astype('u1')),'skin_'+s,2048,80);tex(relief(a,1.7 if 'old' in s else 1.15),'skin_'+s+'_n',2048,72)
    for e in sorted({c.get('eye','brown') for c in C.values()}):tex(Image.open(S/f'eyes/materials/{e}_eye.png').convert('RGBA'),'eye_'+e,512,90)
    tex(Image.open(S/'teeth/teeth_base/teeth.png').convert('RGB'),'teeth',512);tex(pad(Image.open(next((S/'eyelashes/eyelashes01').glob('*.png')))),'lash',512)
    # hair and eyebrows are single strands (web/js/hair.js, brows() above), so they need no pictures
    for u in used:
        if u.startswith('jk_'):pass
        elif u.startswith('sw_'):
            a=np.asarray(Image.open(X/'shirts01/clothes/toigo_fisherman_sweater/shirt-knit.png').convert('RGB')).astype(float).copy();tint(a,lum(a)>12,dict(red=(168,52,42),beige=(176,156,122),green=(70,92,74),cream=(214,204,182),grey=(116,118,120),blue=(58,84,118),mustard=(188,136,48))[u[3:]]);tex(Image.fromarray(a.astype('u1')),u)
        elif u.startswith('cg_'):
            a=np.asarray(Image.open(X/'pants01/clothes/cortu_cargo_pants/cargo_pants_diff.png').convert('RGB')).astype(float).copy();tint(a,lum(a)>4,dict(brown=(84,68,52),grey=(82,84,88),navy=(40,48,66),khaki=(120,108,78))[u[3:]],.8);tex(Image.fromarray(a.astype('u1')),u)
        elif u.startswith('wk_'):
            a=np.asarray(Image.open(S/'clothes/male_casualsuit01/male_casualsuit01_diffuse.png').convert('RGB')).astype(float).copy()
            if u=='wk_khaki':a=np.clip(lum(a)[...,None]/92*np.array([128,116,84.]),0,255)
            tex(Image.fromarray(a.astype('u1')),u)
        elif u=='suit':tex(Image.open(X/'suits01/clothes/toigo_male_suit_3/NewSuit3.png').convert('RGB'),u)
        elif u.startswith('shoe'):tex(Image.open(next((S/('clothes/shoes'+u[4:6])).glob('*diffuse.png'))).convert('RGB'),u,512)
        elif u=='helmet':tex(Image.open([p for p in (X/'hats02/clothes/mrgreaterthan_m1_helmet').glob('*.png')][0]).convert('RGB'),u,512)
        elif u.startswith('gl_'):pass
    N={'sw_n':X/'shirts01/clothes/toigo_fisherman_sweater/shirt-knit-NORM.png','cg_n':X/'pants01/clothes/cortu_cargo_pants/cargo_pants_norm.png','wk_n':S/'clothes/male_casualsuit01/male_casualsuit01_normal.png','suit_n':X/'suits01/clothes/toigo_male_suit_3/NewSuit3-norm.png'}
    for n,p in N.items():tex(Image.open(p).convert('RGB'),n,1024,78)
    for n,q in(('shirt-knit.png','knit'),('shirt-knit-NORM.png','knit_n')):
        a=Image.open(X/'shirts01/clothes/toigo_fisherman_sweater'/n).convert('RGB').crop((190,1150,190+596,1150+596));a=a if q!='knit' else Image.fromarray(np.dstack([np.clip(lum(np.asarray(a).astype(float))*2.1,0,255)]*3).astype('u1'));tex(a,q,512)
    for p in POOL:p.result()
JK=lambda j,p='d':[('jk_'+j,'shirts01/clothes/toigo_fisherman_sweater'),('cg_'+dict(d='navy',n='navy',g='grey',k='khaki')[p],'pants01/clothes/cortu_cargo_pants'),('shoe03','sys/clothes/shoes03')]
SW=lambda s,p,sh='01':[('sw_'+s,'shirts01/clothes/toigo_fisherman_sweater'),('cg_'+p,'pants01/clothes/cortu_cargo_pants'),('shoe'+sh,'sys/clothes/shoes'+sh)]
A={'asian':1};E={'caucasian':1}
F1={'head/head-oval':.45,'nose/nose-scale-horiz-decr':.2,'cheek/*-cheek-bones-incr':.2};F2={'head/head-square':.35,'chin/chin-width-incr':.3,'nose/nose-scale-vert-incr':.15};F3={'head/head-rectangular':.3,'cheek/*-cheek-bones-incr':.4,'chin/chin-prominent-incr':.25}
ME=lambda **k:dict(race=A,face=F1,**k)
C={}
for g,s in((1,'m'),(0,'f')):
    H=dict(m=('short03','short02','short04','short02'),f=('ponytail01','ponytail01','ponytail01','bob02'))[s];K=lambda a:f'{a}_asian_'+('male' if g else 'female');b='002' if g else '001'
    kid=dict(g=g*.9+.05,y=9,skin=K('young'),brow=b);teen=dict(g=g*.92+.04,y=16.5,skin=K('young'),brow=b);ad=dict(g=g*.96+.02,y=30,skin=K('young'),brow=b,ht=.55);mid=dict(g=g*.96+.02,y=52,skin=K('middleage'),brow=b,ht=.55);old=dict(g=g*.96+.02,y=74,skin=K('old'),brow=b,grey=1,ht=.52)
    C|={f'kid{s}_in':ME(**kid,hair=H[0],wear=SW('mustard','navy','06')),f'kid{s}_out':ME(**kid,hair=('short04','ponytail01')[s=='f'],hat='navy',wear=JK('yellow')),f'teen{s}_out':ME(**teen,hair=H[1],wear=JK('blue')),f'ad{s}_out':ME(**ad,hair=H[2],wear=JK('navy')),f'ad{s}_in':ME(**ad,hair=H[2],wear=SW('blue','grey')),f'mid{s}_out':ME(**mid,hair=H[2],wear=JK('navy')),f'old{s}_in':ME(**old,hair=H[3],wear=SW('green','brown')),f'old{s}_out':ME(**old,hair=H[3],hat='navy',wear=JK('navy'))}
C|={'gp_in':dict(g=1,y=76,race=A,face=F3,skin='old_asian_male',brow='003',grey=1,hair='short02',ht=.45,wt=.42,wear=SW('beige','brown')),
 'dad_in':dict(g=1,y=38,race=A,face=F2,skin='middleage_asian_male',brow='002',hair='short04',wear=SW('grey','navy','04')),
 'coach_out':dict(g=1,y=44,race=A,face=F3,skin='middleage_asian_male',brow='003',hair='short02',hat='black',ht=.6,mus=.65,wear=JK('red')),
 'boss_out':dict(g=1,y=63,race={'asian':.6,'caucasian':.4},face=F2,skin='old_caucasian_male',brow='002',grey=1,hair='short01',wt=.66,wear=JK('grey','g')),
 'scout_out':dict(g=0,y=41,race=E,face=F3,skin='middleage_caucasian_female',brow='001',eye='green',hair='ponytail01',ht=.6,wear=JK('yellow')),
 'stud_out':dict(g=.05,y=12,race=A,face={'head/head-round':.4},skin='young_asian_female',brow='001',hair='ponytail01',hat='orange',wear=JK('teal')),
 'lovem_out':dict(g=.98,y=31,race=A,face=F2,skin='young_asian_male',brow='002',hair='short02',hat='white',wear=JK('grey')),
 'lovef_out':dict(g=.02,y=30,race=A,face={'head/head-oval':.5,'chin/chin-triangle':.3},skin='young_asian_female',brow='001',hair='ponytail01',hat='white',wear=JK('rose')),
 'tycoon_in':dict(g=1,y=61,race=E,face=F2,skin='old_caucasian_male',brow='003',eye='blue',grey=1,hair='short04',wt=.6,ht=.6,wear=[('suit','suits01/clothes/toigo_male_suit_3'),('shoe04','sys/clothes/shoes04')]),
 'baby_in':dict(g=.5,y=1.2,ht=.15,race=A,face={'head/head-round':.5},skin='young_asian_female',brow='001',hat='white',wear=SW('beige','navy','06')),
 'gkid_in':dict(g=.5,y=8,race=A,face={'head/head-round':.4},skin='young_asian_female',brow='001',hair='short04',wear=SW('red','navy','06')),
 'gkid_out':dict(g=.5,y=8,race=A,face={'head/head-round':.4},skin='young_asian_female',brow='001',hair='short04',hat='red',wear=JK('yellow')),
 'soldier_out':dict(g=1,y=22,race=A,face=F3,skin='young_asian_male',brow='002',hair=None,wear=[('wk_khaki','sys/clothes/male_casualsuit01'),('shoe03','sys/clothes/shoes03'),('helmet','hats02/clothes/mrgreaterthan_m1_helmet')])}
if __name__=='__main__':
    if 'texonly' in sys.argv:pictures(C);sys.exit()
    want=[a for a in sys.argv[2:] if a in C];J=OUT/'people.json';R=json.loads(J.read_text(encoding='utf8')) if J.exists() and want else dict(P={})
    R['bones']=[[b[0],BI[b[1]] if b[1] else -1] for b in BO];R['morphs']=MN
    for k in want or C:R['P'][k]=build(k,C[k]);print(k,R['P'][k]['h'],sum(p['n'] for p in R['P'][k]['p']),(OUT/(k+'.bin')).stat().st_size//1000,'KB',flush=True)
    J.write_text(json.dumps(R,separators=(',',':')),encoding='utf8')
    if 'notex' not in sys.argv:pictures(C)
    print('total',sum(f.stat().st_size for f in OUT.iterdir())//10**6,'MB')
