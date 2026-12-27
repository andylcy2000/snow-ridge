"""Tries the saves of all earlier versions with a new one:  python tools/check_saves.py [folder]     (dist/ski-web when none is given)
tools/publish.py runs it on every release and stops when progress would be lost. What it looks at:
  1. every save in tools/saves/, made by playing the version named in it: the game has to start with it, keep all of it, write it back whole and take it as a backup file
  2. broken saves: put aside, not deleted, and joined to the newer progress when they can be read again
  3. the names of the runs, which records hang on (tools/saves/runs.json): none may vanish without an entry in MOVED (web/js/keep.js)
After a change in what is saved, add a save of that version:  python tools/check_saves.py --add NAME [folder [folder with the data]]
Needs Chrome or Edge."""
import functools,http.server,json,os,pathlib,shutil,subprocess,sys,tempfile,threading,time
ROOT=pathlib.Path(__file__).resolve().parent.parent;SAVES=ROOT/'tools'/'saves'
PAGE=r'''<!doctype html><meta charset="utf-8"><body style="margin:0"><iframe id="f" style="width:1280px;height:720px;border:0"></iframe><script type="module">
const say=(p,o)=>fetch('/__'+p,{method:'POST',body:JSON.stringify(o)}),f=document.getElementById('f'),wait=t=>new Promise(r=>setTimeout(r,t));let G,w;
const until=async(q,s,n)=>{const t=performance.now();for(;;){let r;try{r=q();}catch{}if(r)return r;if(performance.now()-t>s*1e3)throw new Error('waited too long: '+n);await wait(40);}};
// the game writes its progress once more when its page closes: storage may be filled only after that
const shut=async()=>{f.src='about:blank';await until(()=>f.contentWindow.location.href==='about:blank',5,'blank page');};
const open=async()=>{await shut();f.src='/index.html';await until(()=>f.contentWindow.location.pathname==='/index.html'&&f.contentWindow.G?.ready,40,'the game to start');w=f.contentWindow;G=w.G;};
const module=n=>w.eval(`import('${new URL(n,[...w.document.scripts].find(s=>/boot\.js/.test(s.src)).src)}')`);
// the records are behind `G` only in newer versions; what is stored is the same
const ghosts=async L=>{const m=await module('ghost.js');if(L)await m.store.fill(L.map(([k,g])=>[k,{...g,d:Uint8Array.from(g.d)}]));return (await m.store.all()).map(([k,g])=>[k,{...g,d:[...g.d]}]);};
const parsed=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);try{o[k]=JSON.parse(localStorage[k]);}catch{o[k]=localStorage[k];}}return o;};
const QUIET=JSON.stringify({lang:'zh',quality:'low',qa:2,vol:0});
const enter=async(k,name)=>{await G.loadResort(k);G.world.hide?.();G.tale.hide();G.tale.mode='free';const c=G.W.meta.courses.find(c=>name?c.name===name:!c.jump&&!c.park&&!c.race&&c.L>300&&c.L<900);G.pick(c);G.core.stage?.();G.go();return c;};
const make=async n=>{ // play a little of everything
  localStorage.clear();localStorage.ski2=QUIET;await open();await ghosts([]);const c=await enter('gala'),P=c.pts,ph=G.ph;
  for(let i=0,s=0,t=0;G.run&&!G.run.done&&t<9000;t++){s+=.2;while(i<P.length-2&&s>Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1])){s-=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);i++;}const [a,b]=P[i],[x,y]=P[i+1],l=Math.hypot(x-a,y-b)||1,q=Math.min(s,l);ph.p[0]=a+(x-a)/l*q;ph.p[2]=b+(y-b)/l*q;ph.yaw=Math.atan2(x-a,y-b);ph.v[0]=(x-a)/l*12;ph.v[2]=(y-b)/l*12;G.npcs.length=0;G.tickAll(1/60);}
  if(!G.run.done)throw new Error('the run did not end');
  const D=G.daily;D.done(D.now,83.4,71);D.done(D.now,80.1,0,true);G.free.save();const {Saga}=await module('saga.js'),T=G.tale,g=new Saga(Saga.fresh({seed:4242+n*31,g:n%2?'m':'f',name:'Yuki'}),T.rn),s=g.s,R=()=>g.r();
  s.first={r:'zao',runs:[]};g.unlock('zao');g.tested({score:.8});g.begin();while(s.year<2004+n*8&&s.step!=='end'){while(s.q<2&&s.off.length){const o=g.pick(s.off),x={score:.5+R()*.4};if(/^(trial|race|jump|oly)$/.test(o.k))x.rank=1+(R()*9|0);if(/^(groom|rescue|haul)$/.test(o.k))x.pieces=3;g.settle(o,x);}for(const e of g.next()){if(e.end)break;const L=e.ask?.(g);if(L)g.pick(L)[1](s);e.do?.(s,g);}if(s.step==='end')break;g.begin();}
  T.g=g;T.trial=false;T.save();T.bk=0;T.save();if([...w.performance.getEntriesByType('resource')].some(r=>/\/live\.js/.test(r.name))){const m=await module('live.js');m.mine.n='Yuki';m.keepMine();}localStorage.skidone='1';localStorage.skitut='1';
  const best=JSON.parse(localStorage.skibest);best['jump|@chongli|HS140']=112.5;best['park|0|ski']=640;best['nrescue|zao']=3;localStorage.skibest=JSON.stringify(best);
  if(T.moments)localStorage.skimom=JSON.stringify({balls:{n:2,t:61.5},dark:{n:0,t:0},eclipse:{n:3,t:171.2}});if(T.moments)localStorage.skiline=JSON.stringify({['gala|'+c.name]:5,'zao|大森ゲレンデ':3});
  const data={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k!=='ski2'&&!/_old$/.test(k))data[k]=localStorage[k];}return {data,ghosts:await ghosts()};};
// `more`: numbers may have grown
const same=(a,b,at='',more=false)=>{if(a&&typeof a==='object'){const L=[];for(const k in a)L.push(...(b&&typeof b==='object'&&k in b?same(a[k],b[k],at+'/'+k,more):[at+'/'+k+' is gone']));return L;}return Object.is(a,b)||more&&typeof a==='number'&&b>=a?[]:[`${at}: ${JSON.stringify(a)} became ${JSON.stringify(b)}`];};
// everything of the old save has to be in what the game holds now
let MV=o=>o,KP={MOVED:{},said:t=>t};/* names of runs that have changed since */const mv=(k,a)=>k==='skifree'?{...a,seen:MV({...a.seen}),on:MV({...a.on})}:/^ski(best|rate)$/.test(k)?MV({...a}):k==='skiday'?Object.fromEntries(Object.entries(a).map(([d,o])=>[d,{...o,r:KP.MOVED[o.r]||o.r}])):k==='skistory'&&a.s?.log?{...a,s:{...a.s,log:a.s.log.map(([y,t])=>[y,KP.said(t)])}}:a;
const held=(old,E)=>{const now=k=>({skistory:{s:G.tale.g?.s},skifree:G.free.s,skibest:G.best,skirate:G.marks,skiday:G.daily.s,skiduel:G.live}[k]??parsed()[k]);
  for(const k in old){if(k==='skistory_b')continue;let a=JSON.parse(old[k]),b=now(k);if(k==='skistory')a={s:a.s};if(k==='skibest'&&a._phys!==2){a=Object.fromEntries(Object.entries(a).map(([n,v])=>[/\|(ski|board)$/.test(n)&&!/^(jump|park|v1)\|/.test(n)?'v1|'+n:n,v]));}a=mv(k,a);if(!b){E.push(k+' is not there');continue;}E.push(...same(a,b,k).slice(0,6));}};
const load=async(data,L)=>{await shut();localStorage.clear();localStorage.ski2=QUIET;for(const k in data)localStorage[k]=data[k];if(L){await open();await ghosts(L);await shut();localStorage.clear();localStorage.ski2=QUIET;for(const k in data)localStorage[k]=data[k];}await open();G.live=(await module('live.js')).mine;KP=await module('keep.js');MV=KP.moved;};
const olds=()=>Object.keys(parsed()).filter(k=>/_old$/.test(k));
const test=async F=>{const E=[];await load(F.data,F.first?F.ghosts:null);held(F.data,E);if(olds().length)E.push('put aside as unreadable: '+olds());
  if(F.first)for(const [k,g] of F.ghosts){const [r,n]=Object.keys(MV({[k]:1}))[0].split('|');await enter(r,n);await until(()=>G.ghost.old===g.t,6,'the ghost of '+k);}
  if(G.tale.g){G.tale.bk=0;G.tale.save();}G.free.save();localStorage.skibest=JSON.stringify(G.best);const D=parsed(),b=[];for(const k in F.data){const a=mv(k,JSON.parse(F.data[k]));if(k==='skistory'||k==='skifree')b.push(...same(k==='skistory'?a.s:a,k==='skistory'?D[k]?.s:D[k],'written back '+k,k==='skifree'));}E.push(...b.slice(0,6));
  const B=await module('backup.js'),q={app:'snow-ridge',v:1,at:1,data:Object.fromEntries(Object.entries(F.data).map(([k,v])=>[k,JSON.parse(v)])),ghosts:F.ghosts.map(([k,g])=>[k,{...g,d:btoa(String.fromCharCode(...g.d))}])};
  try{const u=B.unpack(JSON.stringify(q));for(const k in q.data)if(!(k in u.data))E.push('backup file: '+k+' is left out');if(u.ghosts.length!==q.ghosts.length)E.push('backup file: ghosts are left out');}catch(e){E.push('backup file: '+e.message);}return E;};
// saves this version cannot read, and the same ones after they can be read again
const broken=async F=>{const E=[],bad={};const K=['skistory','skifree','skibest','skirate','skiday','skiduel'].filter(k=>F.data[k]);for(const k of K)bad[k]='{"v":99,'+F.data[k].slice(1,-9);await load(bad);
  for(const k of K){const o=JSON.parse(localStorage[k+'_old']||'[]');if(o[0]?.t!==bad[k])E.push(k+': the unreadable text was not kept');}if(G.tale.g)E.push('a story out of nothing');
  // some progress made meanwhile, then a version that reads the old text
  const n=G.free.s;n.km=.1;n.pts=.1;n.seen['zao|new run']=1;G.free.save();const b=G.best;b['zao|new run|ski']=50;localStorage.skibest=JSON.stringify(b);const D=G.daily;D.s['2099-01-01']={t:9,s:9,r:'zao|new run'};localStorage.skiday=JSON.stringify(D.s);
  const q=await (await module('backup.js')).pack();if(K.some(k=>!q.left?.[k]))E.push('the backup file does not carry what was put aside');
  await shut();for(const k of K)localStorage[k+'_old']=JSON.stringify([{at:1,t:F.data[k]}]);await open();G.live=(await module('live.js')).mine;held(Object.fromEntries(K.map(k=>[k,F.data[k]])),E);if(!G.free.s.seen['zao|new run']||!G.best['zao|new run|ski']||!G.daily.s['2099-01-01'])E.push('the newer progress was lost in the joining');if(olds().length)E.push('still aside after the joining: '+olds());
  // two different lives: the present one stays, the other can be fetched back
  const s=JSON.parse(F.data.skistory);s.s.seed=7;s.s.year=2001;await shut();localStorage.skistory_old=JSON.stringify([{at:1,t:F.data.skistory}]);localStorage.skistory=JSON.stringify(s);await open();const T=G.tale;if(T.g?.s.year!==2001||T.lost?.length!==1)E.push('two lives: the present one did not stay');else{T.swap(T.lost[0]);T.load();if(T.g.s.seed===7||T.lost.length!==1)E.push('two lives: changing places failed');}return E;};
try{const J=await fetch('/__job').then(r=>r.json());if(J.make){await say('out',await make(J.make-1));}
else{const R={};let first=true;for(const F of J.saves){F.first=first;first=false;try{R[F.from]=await test(F);}catch(e){R[F.from]=[String(e.message||e)];}}try{R['broken saves']=await broken(J.saves.at(-1));}catch(e){R['broken saves']=[String(e.message||e)];}const m=await module('keep.js');await say('out',{R,moved:m.MOVED});}}
catch(e){await say('out',{error:String(e.stack||e)});}
</script>'''
def browser():
    L=[os.environ.get('BROWSER')]+[shutil.which(n) for n in('chrome','google-chrome','chromium','msedge')]
    for p in('PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'):
        for q in(r'Google\Chrome\Application\chrome.exe',r'Microsoft\Edge\Application\msedge.exe'): L.append(os.path.join(os.environ.get(p,''),q))
    L+=['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
    for p in L:
        if p and os.path.isfile(p): return p
    raise SystemExit('Chrome or Edge is needed to try the saves (its path can be given as BROWSER)')
def names(D):
    """resort -> names of its runs"""
    o={}
    for f in sorted((D/'data').glob('*/*.json')):
        if f.name in('meta.json','runs.json'):
            for c in json.loads(f.read_text('utf8')).get('courses',[]): o.setdefault(f.parent.name,set()).add(c['name'])
    return o
def play(folders,job,limit):
    """opens the page above over the given folders (the first that has a file counts) and returns what it sends"""
    done=threading.Event();out={}
    class S(http.server.SimpleHTTPRequestHandler):
        extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.json':'application/json'}
        def log_message(s,*a): pass
        def translate_path(s,p):
            for d in folders:
                s.directory=str(d);q=super().translate_path(p)
                if os.path.exists(q): return q
            return q
        def answer(s,b,t):
            s.send_response(200);s.send_header('Content-Type',t);s.send_header('Content-Length',str(len(b)));s.end_headers();s.wfile.write(b)
        def do_GET(s):
            if s.path=='/__page': s.answer(PAGE.encode(),'text/html')
            elif s.path=='/__job': s.answer(json.dumps(job).encode(),'application/json')
            else: super().do_GET()
        def do_POST(s):
            out.update(json.loads(s.rfile.read(int(s.headers['Content-Length']))));s.answer(b'','text/plain');done.set()
        def handle(s):
            try: super().handle()
            except ConnectionError: pass
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),S);threading.Thread(target=srv.serve_forever,daemon=True).start();tmp=tempfile.mkdtemp(prefix='snow-ridge-');p=None
    try:
        p=subprocess.Popen([browser(),'--headless=new','--user-data-dir='+tmp,'--no-first-run','--mute-audio','--window-size=1280,720','--disable-background-timer-throttling',f'http://127.0.0.1:{srv.server_port}/__page'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        if not done.wait(limit): raise SystemExit(f'the trial of the saves did not finish in {limit} s')
    finally:
        if p:
            p.terminate()
            try: p.wait(10)
            except subprocess.TimeoutExpired: p.kill()
        srv.shutdown()
        for i in range(20):  # the browser lets go of its files a little later
            shutil.rmtree(tmp,ignore_errors=True)
            if not os.path.exists(tmp): break
            time.sleep(.3)
        else: print('left behind:',tmp)
    if 'error' in out: raise SystemExit(out['error'])
    return out
def check(D):
    """list of what would be lost; empty when all is well"""
    J=[json.loads(f.read_text('utf8')) for f in sorted(SAVES.glob('save_*.json'))]
    if not J: return ['no saves of earlier versions in tools/saves']
    r=play([D],dict(saves=J),150);bad=[f'{k}: {e}' for k,L in r['R'].items() for e in L]
    f=SAVES/'runs.json';was=json.loads(f.read_text('utf8'));now=names(D);M=r['moved']
    for k in was:
        for n in was[k]:
            if n not in now.get(k,()) and f'{k}|{n}' not in M: bad.append(f'the run {k}|{n} is gone; give its new name in MOVED (web/js/keep.js)')
    for a,b in M.items():
        k,n=b.split('|',1)
        if n not in now.get(k,()): bad.append(f'MOVED leads to {b}, which is not there')
    if not bad:
        new={k:sorted(set(was.get(k,()))|now.get(k,set())) for k in sorted(set(was)|set(now))}
        if new!=was: write_runs(new)
        print(f'{len(J)} saves of earlier versions, broken saves and {sum(map(len,was.values()))} names of runs: nothing is lost')
    return bad
def write_runs(o): (SAVES/'runs.json').write_text('{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in o.items())+'\n}\n','utf8',newline='\n')
def main():
    a=sys.argv[1:]
    if a[:1]==['--add']:
        name=a[1];F=[pathlib.Path(p).resolve() for p in a[2:]] or [ROOT/'dist'/'ski-web'];r=play(F,dict(make=1+len([f for f in SAVES.glob('save_*.json') if f.name!=f'save_{name}.json'])),90);SAVES.mkdir(exist_ok=True)
        (SAVES/f'save_{name}.json').write_text(json.dumps({'from':name,**r},ensure_ascii=False,separators=(',',':'))+'\n','utf8',newline='\n')
        if not (SAVES/'runs.json').exists(): write_runs({k:sorted(v) for k,v in names(F[-1]).items()})
        print('added',name,{k:len(v) for k,v in r['data'].items()},'ghosts',len(r['ghosts']));return
    bad=check(pathlib.Path(a[0]).resolve() if a else ROOT/'dist'/'ski-web')
    if bad: raise SystemExit('Progress of players would be lost:\n  '+'\n  '.join(bad[:40]))
if __name__=='__main__': main()
