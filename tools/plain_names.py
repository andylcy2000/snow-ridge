"""Names of runs, areas, lifts and buildings that the game shows under another, neutral name. build.py runs every resort through plain().
Old run names stay readable for the records of players: MOVED in web/js/keep.js holds the same pairs.
  python tools/plain_names.py     brings the resorts in web/data up to date and prints what is missing in MOVED"""
import json,pathlib,re
RUNS={
 'happo':{'オリンピック女子DH連絡':'女子DH連絡','オリンピックコースI':'大会コースI','オリンピックコースII':'大会コースII'},
 'avoriaz':{'Coupe du Monde':'Piste Internationale'},
 'naeba':{'ワールドカップモーグルバーン':'国際モーグルバーン'},
 'wengen':{'Lauberhorn Weltcup-Abfahrt':'Lauberhorn Abfahrt','Lauberhorn Weltcup-Abfahrt 2':'Lauberhorn Abfahrt 2','Lauberhorn Weltcup Slalom':'Lauberhorn Slalom'},
 'shiga':{'ワールドカップコース':'国際コース','A4 オリンピックコース':'A4 大会コース','東館山オリンピックコース':'東館山大会コース'},
 'teine':{'女子大回転(1972 札幌オリンピック)':'女子大回転コース','男女回転(1972 札幌オリンピック)':'男女回転コース','聖火台オーシャンダイブ':'オーシャンダイブ','聖火台オーシャンクルーズ':'オーシャンクルーズ','聖火台オーシャンストリーム':'オーシャンストリーム'},
 'whistler':{'Upper Olympic':'Upper Championship','Lower Olympic':'Lower Championship','Olympic - Upper':'Championship - Upper','Olympic - Lower':'Championship - Lower','Olympic Learning Zone':'Learning Zone'},
 'palisades':{'Olympic High':'Championship High'},
 'cortina':{'Olympia Pocol':'Pocol','Schuss (Olimpia delle Tofane)':'Schuss (Tofane)','Stratofana (Olimpia delle Tofane)':'Stratofana (Tofane)','Stratofana Olimpica':'Stratofana'},
 'alpedhuez':{'Olympique':'Compétition','Olympique 2':'Compétition 2'}}
VENUES={'雪上技巧(奧運)':'雪上技巧(賽場)','坡面障礙技巧(奧運)':'坡面障礙技巧(賽場)','空中技巧(奧運)':'空中技巧(賽場)','U 型場地(奧運)':'U 型場地(賽場)','障礙追逐道(奧運)':'障礙追逐道(賽場)'}
ZONES={'奧運賽場':'國際賽場','雲頂(奧運場地)':'雲頂(賽事場地)','オリンピアゾーン':'山麓ゾーン'}
LIFTS={'聖火台第1リフト':'オーシャン第1リフト','Olympic Chair':'Learning Zone Chair','Olympic Lady':'Lady Chair','Olympia':'Tofane','Olympe 2':'Brides 2'}
BLD={'Les Olympiades':'','Olympie':'','Olympie 2':'','Olympie 3':'','Hotel Olimpia':'Hotel','Haus Olympia':'Haus','Sports Club Olympia':'Sports Club','Télécabine de l\'Olympe':'Télécabine','Parc Olympique de Méribel':'Parc de Méribel','Teine Olympia Ski School':'Teine Ski School','オリンピックハウス':'スキーハウス','志賀高原オリンピックホテル':'志賀高原ホテル','평창올림픽기념관':''}
BAD=re.compile('奧運|冬奧|オリンピ|올림픽|聖火|ol[iy]mp|世界盃|world ?cup|ワールド ?カップ|weltcup|coupe du monde',re.I)
def run(k,n): return RUNS.get(k,{}).get(n) or VENUES.get(n,n)
def building(n): return BLD[n] if n in BLD else re.sub(r' {2,}',' ',re.sub(r'\b(2010 )?(Olympic|Olympique|Olimpico) ?','',n)).strip() if isinstance(n,str) and BAD.search(n) else n
def plain(m):
    """a resort as in meta.json, changed in place"""
    k=m['key'];had={c['name'] for c in m['courses']}
    for c in m['courses']:
        n=run(k,c['name'])
        if n!=c['name']:
            assert n not in had,(k,n)  # two runs of one name would share their records
            c['name']=n
        c['zone']=ZONES.get(c['zone'],c['zone'])
    for l in m['lifts']: l['name']=LIFTS.get(l['name'],l['name'])
    for b in m['buildings']:
        if len(b)>6: b[6]=building(b[6])
    for n in [c[q] for c in m['courses'] for q in('name','zone')]+[l['name'] for l in m['lifts']]+[b[6] for b in m['buildings'] if len(b)>6]: assert not (n and BAD.search(n)),(k,n)
    return m
def moved():
    o={f'{k}|{a}':f'{k}|{b}' for k,q in RUNS.items() for a,b in q.items()}
    for k in('chongli','whistler','pyeongchang','cortina','courchevel'):
        for a,b in VENUES.items():
            if k=='chongli' or a[:2] in('雪上','坡面','空中'): o[f'{k}|{a}']=f'{k}|{b}'
    return o
if __name__=='__main__':
    R=pathlib.Path(__file__).resolve().parent.parent;js=(R/'web/js/keep.js').read_text('utf8')
    for f in sorted((R/'web/data').glob('*/meta.json')):
        t=f.read_text('utf8');m=json.loads(t);assert json.dumps(m,ensure_ascii=False,separators=(',',':'))==t.strip(),f
        u=json.dumps(plain(m),ensure_ascii=False,separators=(',',':'))
        if u!=t.strip(): f.write_bytes(u.encode('utf8'));print('changed',m['key'])
    for a,b in moved().items():
        if f"'{a}':'{b}'" not in js: print('MOVED lacks',a)
