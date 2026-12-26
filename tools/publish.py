"""Makes the edition for a public web site:  python tools/publish.py [--url https://name.pages.dev]
Writes dist/ski-web/ (the folder to upload) from web/. Needs Python, and Chrome or Edge to try the saves of earlier versions with it (check_saves.py): when progress
of players would be lost, the folder is moved to dist/ski-web-rejected and there is nothing to upload. The result needs no server program, any host for plain files will do.
What is different from web/: no developer mode, no checking tools, code files are announced in the page head so that they arrive together,
and what a site needs is added (404.html, _headers, picture and text for shared links). The game data stays readable, as the ODbL asks.
Addresses carry a mark of what the files hold, so a browser asks for each file once and not again until it changes (js/file.js); .bin and .rgbe files are packed
with gzip, and the pictures of the terrain become WebP without loss (a third smaller; needs Pillow, without it they stay PNG)."""
import concurrent.futures,gzip,hashlib,html,io,json,pathlib,re,shutil,sys
import check_saves
ROOT=pathlib.Path(__file__).resolve().parent.parent;W=ROOT/'web';OUT=ROOT/'dist'/'ski-web'
LIMIT=dict(files=1000,size=25*1024*1024)  # Cloudflare Pages, upload by drag and drop
SKIP={'js/check.js','js/shots.js'}
REPO=b'https://github.com/andylcy2000/snow-ridge'  # the link on the home page
WORKER='''const no=why=>Response.json({ok:false,why},{status:503});
export default{async fetch(q,env){if(new URL(q.url).pathname!=='/live')return env.ASSETS.fetch(q);if(!env.LIVE)return no('down');try{return await env.LIVE.fetch(q);}catch(e){return no(/limit|exceed|quota/i.test(String(e?.message))?'quota':'down');}}};
'''
def modules():
    """every code file the game loads at the start, in the order they are met"""
    seen=[];Q=['js/boot.js','js/main.js']
    while Q:
        f=Q.pop(0)
        if f in seen: continue
        seen.append(f);t=(W/f).read_text('utf8');d=(W/f).parent
        for m in re.findall(r'''(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"\n]+\.js|three)['"]''',t):
            p=W/'lib/three.module.js' if m=='three' else d/m
            if not p.resolve().is_file(): raise SystemExit(f'{f} asks for {m}, which is not there')
            Q.append(p.resolve().relative_to(W).as_posix())
    return seen
def mark(*parts):
    """eight letters that stand for the contents"""
    h=hashlib.sha256()
    for b in parts: h.update(hashlib.sha256(b).digest())
    return h.hexdigest()[:8]
def terrain():
    """PNG -> WebP without loss, checked pixel by pixel; the results are kept in dist/.webp for the next time"""
    try: from PIL import Image
    except ImportError: print('Pillow is missing: the terrain stays PNG');return False
    keep=ROOT/'dist'/'.webp';keep.mkdir(parents=True,exist_ok=True);L=sorted((OUT/'data').rglob('*.png'));used=set()
    def one(f):
        b=f.read_bytes();k=keep/(hashlib.sha256(b).hexdigest()[:24]+'.webp')
        if not k.exists():
            im=Image.open(io.BytesIO(b));im.load()
            if im.mode not in('RGB','L'): raise SystemExit(f'{f}: {im.mode} is not a kind of picture that can be packed')
            im=im.convert('RGB');o=io.BytesIO();im.save(o,'WEBP',lossless=True,quality=70,method=4,exact=True)
            if Image.open(io.BytesIO(o.getvalue())).convert('RGB').tobytes()!=im.tobytes(): raise SystemExit(f'{f}: the packed picture is not the same')
            t=k.with_suffix('.tmp');t.write_bytes(o.getvalue());t.replace(k)
        shutil.copyfile(k,f.with_suffix('.webp'));f.unlink();return k.name
    with concurrent.futures.ThreadPoolExecutor(6) as X: used=set(X.map(one,L))
    for k in keep.iterdir():
        if k.name not in used: k.unlink()
    return True
def pack():
    """gzip for what the host does not pack by itself; js/file.js unpacks it"""
    for f in (OUT/'data').rglob('*'):
        if f.suffix in('.bin','.rgbe'):
            b=f.read_bytes()
            if b[:2]==b'\x1f\x8b': gzip.decompress(b);continue  # packed already
            z=gzip.compress(b,9,mtime=0)
            if len(z)<len(b)*.95: f.write_bytes(z)
def versions(webp):
    """one mark for every folder of data and for every file that lies directly in data/"""
    D=OUT/'data';V={'webp':1} if webp else {}
    for d in sorted({f.parent for f in D.rglob('*') if f.is_file()}):
        F=sorted(f for f in d.iterdir() if f.is_file())
        if d==D: V.update({f.name:mark(f.read_bytes()) for f in F if f.suffix!='.txt'})
        else: V[d.relative_to(D).as_posix()]=mark(*[x for f in F for x in(f.name.encode(),f.read_bytes())])
    return V
def private():
    """nothing of the computer it was made on may go out"""
    bad=re.compile(rb'[A-Za-z]:[\\/]+(?:Users|D)[\\/]|localhost|AppData|'+re.escape(pathlib.Path.home().name.encode()),re.I)
    for f in OUT.rglob('*'):
        if f.is_file() and f.suffix in('.js','.json','.html','.css','.txt') or f.name=='_headers':
            m=bad.search(f.read_bytes().replace(REPO,b''))
            if m: raise SystemExit(f'{f}: {m[0]!r} should not be published')
def build():
    url=sys.argv[sys.argv.index('--url')+1].rstrip('/') if '--url' in sys.argv else ''
    if url and not re.fullmatch(r'https://[\w.-]+(/[\w./-]*)?',url): raise SystemExit('--url needs an address that starts with https://')
    if OUT.exists():
        if not (OUT/'_headers').exists() and any(OUT.iterdir()): raise SystemExit(f'{OUT} holds something else; empty it first')
        shutil.rmtree(OUT)
    M=modules()
    if set(M)&SKIP: raise SystemExit('a checking tool is part of the game')
    shutil.copytree(W,OUT,ignore=lambda d,n:[x for x in n if (pathlib.Path(d)/x).relative_to(W).as_posix() in SKIP or x in('Thumbs.db','.DS_Store')])
    V=versions(terrain() if pack() is None else False)
    # the code moves to a folder named after its contents: a new version never meets files of an old one
    C=[OUT/m for m in M];c='c/'+mark(*[x for f in sorted((OUT/'js').rglob('*'))+sorted((OUT/'lib').rglob('*')) if f.is_file() for x in(f.name.encode(),f.read_bytes())])
    (OUT/c).mkdir(parents=True);shutil.move(OUT/'js',OUT/c/'js');shutil.move(OUT/'lib',OUT/c/'lib');M=[c+'/'+m for m in M]
    q=OUT/'style.css';t=re.sub(r'url\((data/[\w./-]+)\)',lambda m:f"url({m[1]}?{V.get(m[1][5:]) or V[m[1][5:].rsplit('/',1)[0]]})",q.read_text('utf8'));q.write_text(t,'utf8',newline='\n');css='style.css?'+mark(q.read_bytes())
    p=OUT/'index.html';t=p.read_text('utf8')
    def put(a,b):
        nonlocal t
        if t.count(a)!=1: raise SystemExit('index.html has changed: '+a)
        t=t.replace(a,b)
    text='免費的 3D 滑雪遊戲:真實地形的世界雪場,雙板與單板,探索模式與故事模式。Free 3D ski and snowboard game on real terrain.'
    e=html.escape(text,quote=True);head=f'<meta name="description" content="{e}"><meta property="og:type" content="website"><meta property="og:title" content="雪稜 Snow Ridge"><meta property="og:description" content="{e}">'
    if url: head+=f'<meta property="og:url" content="{url}/"><meta property="og:image" content="{url}/data/home.webp"><meta name="twitter:card" content="summary_large_image">'
    put('<html lang="zh-Hant">','<html lang="zh-Hant" data-pub>')
    put('<link rel="stylesheet" href="style.css">',head+f'<link rel="stylesheet" href="{css}">')
    put('"./lib/three.module.js"',f'"./{c}/lib/three.module.js"');put('src="js/boot.js"',f'src="{c}/js/boot.js" onerror="try{{if(!sessionStorage.mend){{sessionStorage.mend=1;mend();}}}}catch{{}}"')
    # after the import map: some browsers ignore a map that comes later than the first module
    put('</script></head>','</script><script>window.VER='+json.dumps(V,separators=(',',':'))+';/* a phone shows only a page of text and pictures, so it fetches none of the game */if(!/iPhone|iPod|iPad|Android/i.test(navigator.userAgent)&&(!navigator.maxTouchPoints||matchMedia("(any-pointer:fine)").matches))for(const m of "'+' '.join(M)+'".split(" ")){const l=document.createElement("link");l.rel="modulepreload";l.href=m;document.head.append(l);}/* the browser keeps the code for good, so a copy that came down broken has to be fetched past its store */window.mend=()=>Promise.allSettled([...document.querySelectorAll("link[rel=modulepreload]")].map(l=>fetch(l.href,{cache:"reload"}))).then(()=>location.reload());</script></head>')
    p.write_text(t,'utf8',newline='\n')
    # without it a missing file would be answered with the start page
    (OUT/'404.html').write_text('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>404</title><body style="font-family:sans-serif;padding:12vh 8vw;color:#132133"><h1>找不到這個頁面</h1><p>Page not found / ページが見つかりません</p><p><a href="/">雪稜 Snow Ridge</a></p></body></html>\n','utf8',newline='\n')
    (OUT/'_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n'+''.join(f'{u}\n  Cache-Control: public, max-age={31536000}{x}\n' for u,x in [('/c/*',', immutable'),('/style.css',''),('/data/:folder/*',''),*[(f'/data/{k}','') for k in sorted(V) if '.' in k]]),'utf8',newline='\n')
    # the only address that is more than a file: /live, handed on to the room service for two players (server/), bound to the site as LIVE
    (OUT/'_routes.json').write_text('{"version":1,"include":["/live"],"exclude":[]}\n','utf8',newline='\n')
    (OUT/'_worker.js').write_text(WORKER,'utf8',newline='\n')
    private()
    F=[f for f in OUT.rglob('*') if f.is_file()];big=max(F,key=lambda f:f.stat().st_size);n=big.stat().st_size;low={}
    for f in F:
        k=f.relative_to(OUT).as_posix()
        if low.setdefault(k.lower(),k)!=k: raise SystemExit(f'{k} and {low[k.lower()]} differ only in upper and lower case')
        if not re.fullmatch(r'[\w./-]+',k,re.A): raise SystemExit(f'{k}: letters that not every host takes')
    print(f'{OUT}\n{len(F)} files, {sum(f.stat().st_size for f in F)/1048576:.0f} MB, largest {big.name} {n/1048576:.1f} MB, {len(M)} code files')
    if len(F)>LIMIT['files'] or n>LIMIT['size']: raise SystemExit('over the limit of an upload by drag and drop')
def main():
    """what has not been tried does not stay where it would be uploaded from"""
    BAD=OUT.with_name('ski-web-rejected');shutil.rmtree(BAD,ignore_errors=True);build();ok=False
    try:
        bad=check_saves.check(OUT)
        if bad: raise SystemExit('Progress of players would be lost:\n  '+'\n  '.join(bad[:40]))
        ok=True
    finally:
        if not ok: OUT.rename(BAD);print('moved to',BAD)
if __name__=='__main__': main()
