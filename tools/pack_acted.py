"""Makes the files of the acted story scenes small (web/data/acted): python tools/pack_acted.py <folder with the plain files>
Every list of numbers in a file is stored as differences and split into low and high bytes, whichever packs best; what several files hold alike (how a sweater is
sewn) is kept once in acts/shared_*.bin. All of it comes out bit for bit, but for places, which are rounded to
some hundredths of a millimetre (movements of the cloth to ERR metres, hair to a 4096th of its box), and places on a picture (to a 32768th).
js/acted.js (unpack) puts the plain file together again, so nothing else has to know."""
import sys,json,gzip,zlib,hashlib,shutil
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import numpy as np
ERR=.00002;OUT=Path('web/data/acted')
def split(a):
    w=a.dtype.itemsize;b=a.view(np.uint8).reshape(-1,w);return b.T.tobytes()
def diff(a,s):
    r=a.copy();r[s:]-=a[:-s];return r
def segs(j,n):
    """(offset, bytes per number, count, how far back a like number stands, name)"""
    L=[];add=lambda o,w,c,s,k='':L.append((o,w,c,s,k))
    def part(p):
        N=p['n'];add(p['p'],2,N*3,(3,));add(p['nr'],1,N*3,(3,));add(p['uv'],4,N*2,(2,),'u');add(p['si'],1,N*4,(4,));add(p['sw'],1,N*4,(4,));add(p['ix'],2 if N<65536 else 4,p['i'],(1,3))
        for c,s,a,d,e in p.get('mo') or []:add(a,2,c,(1,));add(d,2,c*3,(3,));add(e,1,c*3,(3,))
        if 'hr' in p:add(p['hr'],1,N,(1,))
    if 'anim' in j:
        a=j['anim'];e=min(x for x in (a['t'],a['f'],n) if x>a['q']);nb=round((a['t']-a['q'])/a['n']/8);add(a['q'],2,a['n']*nb*4,(nb*4,4));add(a['t'],4,a['n']*3,(3,))
        if j.get('wool'):part(j['wool'])
        for k in('cloth','pants'):
            C=j.get(k)
            if not C:continue
            nv=C['nv'];add(C['mu'],4,nv*3,(3,),'m');add(C['rw'],1,C['nf'],(1,),'=');add(C['cc'],2,C['nw'],(1,),'=');add(C['cw'],2,C['nw'],(1,),'=');add(C['vi'],2,C['n'],(1,),'=');add(C['ix'],2,C['i'],(1,3),'=');add(C['uv'],4,C['n']*2,(2,),'=u')
            if 'aD' in C:add(C['aD'],4,C['n']*4,(4,),'=');add(C['aR'],4,C['n']*3,(3,),'=')
            if C.get('k'):add(C['B'],2,C['k']*nv*3,(3,),'B'+k);add(C['U'],4,C['k']*C['frames'],(C['k'],))
    if 'bones' in j:
        for p in j['parts']:part(p)
        if j.get('hair'):h=j['hair'];add(h['p'],2,h['n']*h['k']*3,(3,h['k']*3),'h');add(h['a'],1,h['n']*3,(3,))
    if 'mats' in j:
        for p in j['parts']:add(p['o'],4,p['n']*7,(7,),'v');add(p['o']+p['n']*28,1,p['n']*4,(4,));add(p['o']+p['n']*32,4,p['i'],(1,3))
    L.sort();R=[];at=0
    for o,w,c,s,k in L:
        assert o>=at,(o,at)
        if o>at:R.append((at,1,o-at,(1,),''))
        R.append((o,w,c,s,k));at=o+w*c
    assert at<=n;at<n and R.append((at,1,n-at,(1,),''));return R
def rounded(r,o,w,c,k):
    if k=='h':a=np.frombuffer(r,'<u2',c,o).astype(int);return np.minimum((a+8)//16*16,65520).astype('<u2')
    if k not in('u','m','v'):return np.frombuffer(r,f'<u{w}',c,o)
    a=np.frombuffer(r,'<f4',c,o).astype(float).reshape(-1,7 if k=='v' else 1);q=2.**(np.array([17,17,17,15,15,16,16]) if k=='v' else 15 if k=='u' else 18);return (np.round(a*q)/q+0.).astype('<f4').ravel().view('<u4')
def best(r,o,w,c,S,k=''):
    a=rounded(r,o,w,c,k);T=[(0,a)]+[(s,diff(a,s)) for s in S if s<c];Q=[(len(zlib.compress(split(x),6)),s,x) for s,x in T];_,s,x=min(Q,key=lambda q:q[0]);return s,split(x)
def pack(f):
    f=Path(f);r=f.read_bytes();r=gzip.decompress(r) if r[:2]==b'\x1f\x8b' else r;j=json.load(open(f.with_suffix('.json'),encoding='utf8'));H=[];P=[];sh={}
    for o,w,c,S,k in segs(j,len(r)):
        if k[:1]=='=':
            b=r[o:o+w*c];h=hashlib.md5(b).hexdigest()[:8];s,d=best(r,o,w,c,S,k[1:]);sh[h]=(w,c,s,d);H.append([o,w,c,h]);continue
        if k[:1]=='B':
            C=j[k[1:]];K=C['k'];A=np.frombuffer(r,'<i2',c,o).reshape(K,-1).astype(float);U=np.frombuffer(r,'<f4',K*C['frames'],C['U']).reshape(-1,K);amp=np.abs(U).max(0)*np.array(C['s'][:K]);st=[round(float(x),3) for x in np.maximum(1,ERR*2/np.maximum(amp,1e-9)*32767)]
            Q=np.array([np.round(a/s) for a,s in zip(A,st)]).astype('<i2');back=np.clip(np.floor(Q*np.array(st)[:,None]+.5),-32767,32767);e=np.abs(back-A).max(1)*amp/32767;assert e.max()<ERR*1.3,e.max();D=np.array([diff(q,3) for q in Q],'<i2').ravel();H.append([o,w,c,3,st]);P.append(split(D.view('<u2')));continue
        s,d=best(r,o,w,c,S,k);H.append([o,w,c,s]);P.append(d)
    return f,len(r),H,P,sh
def wrap(size,H,P):
    h=json.dumps([size,H],separators=(',',':')).encode();h+=b' '*(-len(h)%4);return gzip.compress(b'SRP1'+len(h).to_bytes(4,'little')+h+b''.join(P),9,mtime=0)
if __name__=='__main__':
    I=Path(sys.argv[1]);F=sorted(I.rglob('*.bin'));SH={};use={};R=[]
    with ProcessPoolExecutor(6) as X:
        for f,n,H,P,sh in X.map(pack,map(str,F)):R.append((f,n,H,P));[SH.__setitem__(k,v) or use.setdefault(k,[]).append(f.name) for k,v in sh.items()]
    # pieces that always go together make one file
    G={}
    for k,v in use.items():G.setdefault(tuple(v),[]).append(k)
    name={};old=set(OUT.glob('acts/shared_*.bin'));new=set()
    for v,ks in G.items():
        n='shared_'+hashlib.md5(''.join(sorted(ks)).encode()).hexdigest()[:6];at=0;H=[];P=[]
        for k in ks:
            w,c,s,d=SH[k];at+=-at%4;name[k]=(n,at);H.append([at,w,c,s]);P.append(d);at+=w*c
        p=OUT/'acts'/(n+'.bin');p.write_bytes(wrap(at,H,P));new.add(p);print(n,p.stat().st_size,len(v),'files')
    for p in old-new:p.unlink()
    a=b=0
    for f,n,H,P in R:
        H=[[h[0],h[1],h[2],-1,*name[h[3]]] if isinstance(h[3],str) else h for h in H];p=OUT/f.relative_to(I);p.write_bytes(wrap(n,H,P));a+=f.stat().st_size;b+=p.stat().st_size;print(f'{p.name:16}{f.stat().st_size/1e6:6.2f} -> {p.stat().st_size/1e6:.2f}')
    print(f'{a/1e6:.1f} -> {b/1e6:.1f} MB')
