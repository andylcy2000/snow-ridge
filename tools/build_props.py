"""Furniture and surfaces for the story scenes, from CC0 Poly Haven assets.  python build_props.py <folder with m/ t/ h/>"""
import sys,json,pathlib,shutil,numpy as np
from PIL import Image
S=pathlib.Path(sys.argv[1]);O=pathlib.Path(__file__).resolve().parent.parent/'web/data/sets';O.mkdir(parents=True,exist_ok=True)
CT={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'};NC=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4)
BIG={'ArmChair_01','Television_01','vintage_wooden_drawer_01','wooden_bookshelf_worn','barrel_stove'}
SKIP={'fir_tree_01','potted_plant_01'}
def save(im,n,sz,q=80):
    im=im.convert('RGB');k=sz/max(im.size);im=im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS) if k<1 else im;im.save(O/(n+'.webp'),quality=q,method=6)
R={}
for d in sorted((S/'m').iterdir()):
    if d.name in SKIP:continue
    g=json.load(open(next(d.glob('*.gltf')),encoding='utf8'));B=[(d/b['uri']).read_bytes() for b in g['buffers']]
    def acc(i):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];n=NC[a['type']];t=np.dtype(CT[a['componentType']]);o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0)
        if st and st!=t.itemsize*n:return np.array([np.frombuffer(B[v['buffer']],t,n,o+k*st) for k in range(a['count'])])
        return np.frombuffer(B[v['buffer']],t,a['count']*n,o).reshape(-1,n)
    def mat(n):
        if 'matrix' in n:return np.array(n['matrix'],float).reshape(4,4).T
        t=n.get('translation',[0,0,0]);x,y,z,w=n.get('rotation',[0,0,0,1]);s=n.get('scale',[1,1,1]);M=np.eye(4);M[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*np.array(s);M[:3,3]=t;return M
    parts={}
    def walk(i,M):
        n=g['nodes'][i];M=M@mat(n)
        if 'mesh' in n:
            for p in g['meshes'][n['mesh']]['primitives']:
                A=p['attributes'];P=acc(A['POSITION'])@M[:3,:3].T+M[:3,3];N=acc(A['NORMAL'])@np.linalg.inv(M[:3,:3]);N=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);parts.setdefault(p.get('material',0),[]).append((P,N,acc(A['TEXCOORD_0']),acc(p['indices']).ravel()))
        for c in n.get('children',[]):walk(c,M)
    for r in g['scenes'][g.get('scene',0)]['nodes']:walk(r,np.eye(4))
    buf=bytearray();L=[]
    for m,ps in parts.items():
        o=0;P=[];N=[];T=[];I=[]
        for a,b,c,i in ps:P.append(a);N.append(b);T.append(c);I.append(i.astype(int)+o);o+=len(a)
        P,N,T,I=map(np.concatenate,(P,N,T,I));M=g['materials'][m];pb=M.get('pbrMetallicRoughness',{});q=dict(n=len(P),i=len(I),o=len(buf))
        for a in(P.astype('<f4'),np.round(N*127).astype('i1'),T.astype('<f4'),I.astype('<u4')):
            b=a.tobytes();buf+=b+b'\0'*(-len(b)%4)
        im=lambda t:Image.open(d/g['images'][g['textures'][t['index']]['source']]['uri']);nm=f'{d.name}_{m}';sz=1024 if d.name in BIG else 512
        if M.get('alphaMode')=='BLEND' or 'glass' in M['name']:q['glass']=1
        else:
            if 'baseColorTexture' in pb:save(im(pb['baseColorTexture']),nm+'_d',sz,82);q['d']=1
            if 'normalTexture' in M:save(im(M['normalTexture']),nm+'_n',sz,80);q['nm']=1
            if 'metallicRoughnessTexture' in pb:save(im(pb['metallicRoughnessTexture']),nm+'_r',sz//2,75);q['r']=1
            if 'emissiveTexture' in M or 'light' in M['name'] or 'globe' in M['name']:q['em']=1
        L.append(q)
    (O/(d.name+'.bin')).write_bytes(buf);R[d.name]=L
for f in sorted((S/'t').glob('*.jpg')):save(Image.open(f),'t_'+f.stem,1024 if f.stem.endswith(('_d','_n')) else 512,78)
for f in sorted((S/'h').glob('*.hdr')):
    # radiance picture -> small RGBE that the page can read as raw bytes (256x128 is plenty for lighting)
    b=f.read_bytes();p=b.index(b'\n\n')+2;e=b.index(b'\n',p);h,w=int(b[p:e].split()[1]),int(b[p:e].split()[3]);k=e+1;A=np.zeros((h,w,4),'u1')
    for y in range(h):
        k+=4
        for c in range(4):
            x=0
            while x<w:
                n=b[k];k+=1
                if n>128:A[y,x:x+n-128,c]=b[k];k+=1;x+=n-128
                else:A[y,x:x+n,c]=np.frombuffer(b,'u1',n,k);k+=n;x+=n
    F=A[...,:3].astype(float)*np.exp2(A[...,3:].astype(float)-136);F=F.reshape(128,h//128,256,w//256,3).mean((1,3));m=F.max(2);ex=np.where(m>1e-9,np.floor(np.log2(np.maximum(m,1e-9)))+1,-128);q=np.dstack([np.clip(F/np.exp2(ex)[...,None]*256,0,255),ex+128]).astype('u1');(O/('h_'+f.stem+'.rgbe')).write_bytes(q.tobytes())
(O/'sets.json').write_text(json.dumps(R,separators=(',',':')));print(len(R),sum(f.stat().st_size for f in O.iterdir())/1e6,'MB')
