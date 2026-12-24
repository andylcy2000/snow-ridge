"""首頁世界地圖:把 Natural Earth 1:50m(公有領域)的陸地、國界、湖泊化簡成 web/data/world.json。"""
import json,math,os,sys,urllib.request
HERE=os.path.dirname(os.path.abspath(__file__)); RAW=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'raw','ne'); OUT=os.path.join(HERE,'..','web','data')
SRC='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
Q=200  # 1/200 度
def load(n):
    p=os.path.join(RAW,n+'.geojson')
    if not os.path.exists(p):
        os.makedirs(RAW,exist_ok=True); r=urllib.request.Request(SRC+n+'.geojson',headers={'User-Agent':'ski-terrain-prototype/0.1'}); open(p,'wb').write(urllib.request.urlopen(r,timeout=120).read())
    return json.load(open(p,encoding='utf8'))['features']
def near(): 
    o=[]
    for k in os.listdir(OUT):
        f=os.path.join(OUT,k,'meta.json')
        if os.path.exists(f): m=json.load(open(f,encoding='utf8')); o.append((m['lon'],m['lat']))
    return o
SITES=near()
def tol(x,y): return .008 if any(abs(x-a)<9 and abs(y-b)<7 for a,b in SITES) else .045
def simp(P):
    if len(P)<3: return P
    keep=[0]*len(P); keep[0]=keep[-1]=1; st=[(0,len(P)-1)]
    while st:
        a,b=st.pop(); ax,ay=P[a]; bx,by=P[b]; dx,dy=bx-ax,by-ay; l=math.hypot(dx,dy); m=0; i=-1
        for k in range(a+1,b):
            x,y=P[k]; d=abs((x-ax)*dy-(y-ay)*dx)/l if l>1e-9 else math.hypot(x-ax,y-ay); d/=tol(x,y)
            if d>m: m,i=d,k
        if m>1: keep[i]=1; st+=[(a,i),(i,b)]
    return [p for p,k in zip(P,keep) if k]
def pack(P):
    o=[]; px=py=0
    for x,y in P:
        a,b=round(x*Q),round(y*Q)
        if o and a==px and b==py: continue
        o+=[a-px,b-py]; px,py=a,b
    return o
def rings(F,poly):
    for f in F:
        g=f['geometry']; c=g['coordinates']; t=g['type']
        if poly:
            for p in ([c] if t=='Polygon' else c): yield from p
        else: yield from ([c] if t=='LineString' else c)
def area(P): return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(P,P[1:])))/2
def go(n,poly,mn=0):
    o=[]
    for P in rings(load(n),poly):
        P=[p[:2] for p in P]
        if max(p[1] for p in P)<-60: continue
        if poly and area(P)<(mn*.08 if tol(*P[0])<.02 else mn): continue
        h=len(P)//2; s=(simp(P[:h+1])[:-1]+simp(P[h:])) if poly and len(P)>4 else simp(P)
        q=pack(s)
        if len(q)>=(6 if poly else 4): o.append(q)
    return o
d=dict(q=Q,land=go('ne_50m_land',True,.03),border=go('ne_50m_admin_0_boundary_lines_land',False),lakes=go('ne_50m_lakes',True,.25))
p=os.path.join(OUT,'world.json'); json.dump(d,open(p,'w'),separators=(',',':')); print({k:len(v) for k,v in d.items() if k!='q'},os.path.getsize(p)//1024,'KB')
