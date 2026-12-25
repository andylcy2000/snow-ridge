"""Makes the edition for a public web site:  python tools/publish.py [--url https://name.pages.dev]
Writes dist/ski-web/ (the folder to upload) from web/. Needs only Python; the result needs no server program, any host for plain files will do.
What is different from web/: no developer mode, no checking tools, code files are announced in the page head so that they arrive together,
and what a site needs is added (404.html, _headers, picture and text for shared links). The game data stays readable, as the ODbL asks."""
import pathlib,re,shutil,sys,html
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
def private():
    """nothing of the computer it was made on may go out"""
    bad=re.compile(rb'[A-Za-z]:[\\/]+(?:Users|D)[\\/]|localhost|AppData|'+re.escape(pathlib.Path.home().name.encode()),re.I)
    for f in OUT.rglob('*'):
        if f.is_file() and f.suffix in('.js','.json','.html','.css','.txt') or f.name=='_headers':
            m=bad.search(f.read_bytes().replace(REPO,b''))
            if m: raise SystemExit(f'{f}: {m[0]!r} should not be published')
def main():
    url=sys.argv[sys.argv.index('--url')+1].rstrip('/') if '--url' in sys.argv else ''
    if url and not re.fullmatch(r'https://[\w.-]+(/[\w./-]*)?',url): raise SystemExit('--url needs an address that starts with https://')
    if OUT.exists():
        if not (OUT/'_headers').exists() and any(OUT.iterdir()): raise SystemExit(f'{OUT} holds something else; empty it first')
        shutil.rmtree(OUT)
    M=modules()
    if set(M)&SKIP: raise SystemExit('a checking tool is part of the game')
    shutil.copytree(W,OUT,ignore=lambda d,n:[x for x in n if (pathlib.Path(d)/x).relative_to(W).as_posix() in SKIP or x in('Thumbs.db','.DS_Store')])
    p=OUT/'index.html';t=p.read_text('utf8')
    def put(a,b):
        nonlocal t
        if t.count(a)!=1: raise SystemExit('index.html has changed: '+a)
        t=t.replace(a,b)
    text='免費的 3D 滑雪遊戲:真實地形的世界雪場,雙板與單板,探索模式與故事模式。Free 3D ski and snowboard game on real terrain.'
    e=html.escape(text,quote=True);head=f'<meta name="description" content="{e}"><meta property="og:type" content="website"><meta property="og:title" content="雪稜 Snow Ridge"><meta property="og:description" content="{e}">'
    if url: head+=f'<meta property="og:url" content="{url}/"><meta property="og:image" content="{url}/data/home.webp"><meta name="twitter:card" content="summary_large_image">'
    put('<html lang="zh-Hant">','<html lang="zh-Hant" data-pub>')
    put('<link rel="stylesheet" href="style.css">',head+'<link rel="stylesheet" href="style.css">')
    # after the import map: some browsers ignore a map that comes later than the first module
    put('</script></head>','</script>'+''.join(f'<link rel="modulepreload" href="{m}">' for m in M)+'</head>')
    p.write_text(t,'utf8',newline='\n')
    # without it a missing file would be answered with the start page
    (OUT/'404.html').write_text('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>404</title><body style="font-family:sans-serif;padding:12vh 8vw;color:#132133"><h1>找不到這個頁面</h1><p>Page not found / ページが見つかりません</p><p><a href="/">雪稜 Snow Ridge</a></p></body></html>\n','utf8',newline='\n')
    (OUT/'_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n','utf8',newline='\n')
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
if __name__=='__main__': main()
