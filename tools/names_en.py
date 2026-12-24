# English display names for runs, areas, lifts and peaks -> web/js/names_en.js
# Loan words are put back into English, place names with a well known reading are romanised, kana is romanised letter by letter.
# A name with a character whose reading is not certain is left out, and the game then shows the original name.
import json,glob,re,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T={}
def add(s):
    for p in s.strip().split('\n'):
        for q in p.split('|'):
            if '=' in q:
                a,b=q.split('=',1);T[a.strip()]=b.strip()
add('''
コース=Course|ゲレンデ=Slope|リフト=Lift|ペア=Pair|クワッド=Quad|トリプル=Triple|フォー=Quad|クワトロ=Quad|ロマンス=Romance|ゴンドラ=Gondola|ロープウェイ=Ropeway|ロープウェー=Ropeway|チェア=Chair|エクスプレス=Express|エキスペレス=Express|高速=High-Speed|超高速=Super High-Speed|フード付き=(hooded)|フード付=(hooded)|フーディ=Hoodie|風防付=Covered|スノーエスカレーター=Snow Escalator|スカイケーブル=Sky Cable|ケーブル=Cable|カプセル=Capsule|スカイ=Sky|サマー=Summer
林間=Forest|連絡=Link|迂回=Bypass|迂回路=Bypass|上部=Upper|下部=Lower|中央=Central|正面=Front|裏側=Back|外周=Perimeter|外回り=Outer|右=Right|左=Left|北=North|南=South|東=East|西=West|北側=North Side|南側=South Side|東側=East Side|側=Side|急斜面=Steep Slope|中斜面=Middle Slope|緩斜面=Gentle Slope|大斜面=Big Slope|南斜面=South Face|斜滑降=Traverse|初級=Beginner|中級=Intermediate|上級=Advanced|初級者=Beginner|山頂=Summit|山麓=Base|ふもと=Base|林道=Forest Road|尾根=Ridge|下山=Descent|女子=Women's|男子=Men's|男女=Men's & Women's|大回転=Giant Slalom|回転=Slalom|大会=Race|検定=Test|中間=Middle|接続=Connector|連絡通路=Link|分岐=Branch|入口=Entrance|山岳観光=Mountain Sightseeing|休止中=closed|壁=Wall|のカベ=Wall|カベ=Wall|かべ=Wall|の壁=Wall|小壁=Small Wall|方面=side|通路=Path|ロング=Long|ショートカット=Shortcut|連絡コース=Link Course|線=Line|号線=Line|番線=Line|号=|深雪=Deep Snow|粉雪=Powder Snow|森=Forest|湖=Lake|札幌=Sapporo|国道=Route|号=
''')
add('''
アクロス=Across|アストリア=Astoria|アスペン=Aspen|バーン=Bahn|アルペン=Alpen|アルプス=Alps|アンフォゲッタブル=Unforgettable|アンヌプリ=Annupuri|イゾラ=Isola|グランド=Grand|イヌワシ=Inuwashi|イライザ=Eliza|イースト=East|ウエスト=West|ティーニュ=Tignes|トレイル=Trail|ヴィヴァルディ=Vivaldi|エキシビジョン=Exhibition|エキスパート=Expert|エバー=Ever|エリート=Elite|エレガント=Elegant|エンゼル=Angel|エンターテインメント=Entertainment|エンチャントメント=Enchantment|エーデルワイス=Edelweiss|エース=Ace|エイト=Eight|オリンピック=Olympic|オリンピア=Olympia|キング=King|クイーン=Queen|エリア=Area|クリスタル=Crystal|ガーデン=Garden|クルーザー=Cruiser|クルーズ=Cruise|グランプリ=Grand Prix|グリーン=Green|グルノーブル=Grenoble|グローリー=Glory|ゲートウェイ=Gateway|コスモス=Cosmos|ライン=Line|サンシャイン=Sunshine|サンバレー=Sun Valley|サンライズ=Sunrise|サンダンス=Sundance|サントラップ=Suntrap|サンセット=Sunset|ザイラー=Sailer|シティビュー=City View|シューノケル=Snorkel|ショートストーリー=Short Story|シルキーウェイ=Silky Way|シルバー=Silver|ドリーム=Dream|ベル=Bell|ジェミニ=Gemini|ジグザグ=Zigzag|ジャイアント=Giant|ジャンクヤード=Junkyard|ジャンボ=Jumbo|ジュニア=Junior|ジューシーフルーツ=Juicy Fruits|ジョアンナ=Joanna|ビュー=View|スカイライン=Skyline|スカイライナー=Skyliner|スティームボート=Steamboat|スネーク=Snake|スプラッシュボウル=Splash Bowl|スラローム=Slalom|スワン=Swan|スーパー=Super|スーパースティション=Superstition|ブロードウェイ=Broadway|セカンド=Second|センター=Center|セントラル=Central|リンク=Link|セーラー=Sailor|タイガー=Tiger|ダイナミック=Dynamic|ダイヤモンド=Diamond|バレー=Valley|ダウンヒル=Downhill|チャレンジ=Challenge|チャンピオン=Champion|テクニカル=Technical|テレイン=Terrain|パーク=Park|デビルダウン=Devil Down|ドラゴンドラ=Dragondola|ドラゴン=Dragon|リッジ=Ridge|ナスター=NASTAR|ナチュラル=Natural|ネクストステージ=Next Stage|ノーグラビティ=No Gravity|ノーススター=North Star|ハイウェイコースター=Highway Coaster|ハイウェイ=Highway|ハッピー=Happy|バイパス=Bypass|ファミリー=Family|ハローニポ=Hello Nipo|ニポ=Nipo|バットマン=Batman|バンビ=Bambi|バードウォッチャー=Bird Watcher|パインロード=Pine Road|パウダー=Powder|ライド=Ride|パノラマ=Panorama|パブリック=Public|パラダイス=Paradise|パラレル=Parallel|パーフェクター=Perfector|スキーラン=Ski Run|ヒルサイド=Hillside|ビギナーズ=Beginners'|ビギナー=Beginner|チョイス=Choice|ピュアマジック=Pure Magic|ファイナルフリング=Final Fling|ファルコン=Falcon|フェアリーウッズ=Fairy Woods|フリーウェイ=Freeway|ブロンコ=Bronco|ブーメラン=Boomerang|プラチナ=Platinum|プレミアムゾーン=Premium Zone|ゾーン=Zone|ヘブンリー=Heavenly|キャニオン=Canyon|スピリット=Spirit|ホタルストリート=Hotaru Street|ストリート=Street|ホテル=Hotel|メイン=Main|スロープ=Slope|ホリデー=Holiday|ホワイトラバー=White Lover|マンゴーサラダ=Mango Salad|ムーンシャイン=Moonshine|メイク・センス=Make Sense|メルヘン=Märchen|メロディ=Melody|モンキー=Monkey|モーグル=Mogul|ヤッホー=Yahoo|ヤードセール=Yard Sale|ユートピア=Utopia|ラビット=Rabbit|ラージ=Large|リッツ=Ritz|リーゼングラート=Riesengrat|リーゼン=Riesen|リーセン=Riesen|グラート=Grat|ルスツ=Rusutsu|レインボー=Rainbow|レジェンド・オブ・シンヤ=Legend of Shinya|ロードトゥゴンドラ=Road to Gondola|ローマンホリデー=Roman Holiday|ワイド=Wide|ロングラン=Long Run|ワンダーランド=Wonderland|ワールドカップ=World Cup|ヴィーナス=Venus|コネクション=Connection|オーシャン=Ocean|ストリーム=Stream|ダイブ=Dive|ウェーブ=Wave|イベント=Event|ゲミュート=Gemüt|ウェーバー=Weber|シュナイダー=Schneider|カンダハー=Kandahar|スピース=Spieß|プリンス=Prince|イン=Inn|ミドル=Middle|サウス=South|レッスン=Lesson|トレーニング=Training|アゼリア=Azalea|レディース=Ladies|ホピヒラー=Hoppichler|ハーネンカム=Hahnenkamm|ガッシュタイナー=Gasteiner|アリエスカ=Alyeska|オフピステ=Off-Piste|ダラー=Dollar|シンフォニー=Symphony|ビレッジ=Village|アッパー=Upper|ブリック=Blick|カントリーロード=Country Road|キロロ=Kiroro|コミュニティー=Community|コルチナ=Cortina|コーチ=Coach|サミット=Summit|シャリオ=Chariot|スインギングモンキー=Swinging Monkey|ソーシャブル=Sociable|タワー=Tower|マウンテン=Mountain|チロル=Tirol|ティルバリー=Tilbury|ディリジャンス=Diligence|トマム=Tomamu|ニセコ=Niseko|ノア=Noah|バギー=Buggy|バルーシュ=Barouche|バンザイ=Banzai|ビクトリア=Victoria|ビスタ=Vista|フェートン=Phaeton|ランドー=Landau|ワゴネット=Wagonette|アダム=Adam|テラス=Terrace|リゾート=Resort|マンモス=Mammoth|ハイランド=Highland|グラン・ヒラフ=Grand Hirafu|スポーツ=Sports|ロード=Road|キャンプ=Camp|タンネ=Tanne|ミニ=Mini
''')
# places and words with an established reading
add('''
八方=Happo|黒菱=Kurobishi|兎平=Usagidaira|名木山=Nakiyama|咲花=Sakka|国際=Kokusai|白樺=Shirakaba|北尾根=Kitaone|唐松=Karamatsu|国体=Kokutai|長坂=Nagasaka|日影=Hikage|日陰=Hikage|上ノ平=Uenotaira|柄沢=Karasawa|水無=Mizunashi|湯の峰=Yunomine|小毛無=Kokenashi|牛首=Ushikubi|黒鞍=Kurokura|伊勢宮=Isemiya|向林=Mukobayashi|ブナ林=Buna Forest|横倉=Yokokura|大森=Omori|中森=Nakamori|西森山=Nishimoriyama|前森山=Maemoriyama|安比=Appi|上の台=Uwanodai|百万人=Hyakumannin|片貝=Katakai|竜山=Ryuzan|海和=Kaiwa|樹氷原=Juhyogen|東館山=Higashitateyama|西館山=Nishitateyama|西館=Nishitate|寺小屋=Terakoya|蓮池=Hasuike|丸池=Maruike|高天ヶ原=Takamagahara|一の瀬=Ichinose|焼額山=Yakebitaiyama|奥志賀=Okushiga|志賀高原=Shiga Kogen|熊の湯=Kumanoyu|横手山=Yokoteyama|渋峠=Shibutoge|山の神=Yamanokami|池の平=Ikenotaira|杉ノ原=Suginohara|赤倉=Akakura|関温泉=Seki Onsen|休暇村=Kyukamura|関見=Sekimi|黒姫=Kurohime|三田原=Mitahara|妙高高原=Myoko Kogen|妙高=Myoko|栂池高原=Tsugaike Kogen|栂池=Tsugaike|栂の森=Tsuganomori|親の原=Oyanohara|稗田山=Hiedayama|若栗=Wakaguri|里見=Satomi|板平=Itadaira|白馬乗鞍=Hakuba Norikura|白馬=Hakuba|朝里=Asari|朝里岳=Mt. Asari|余市=Yoichi|長峰=Nagamine|筍山=Takenokoyama|筍平=Takenokodaira|田代=Tashiro|火打=Hiuchi|湯沢高原=Yuzawa Kogen|湯沢=Yuzawa|布場=Nunoba|石打丸山=Ishiuchi Maruyama|石打=Ishiuchi|大丸山=Omaruyama|北丸山=Kitamaruyama|丸山=Maruyama|銀座=Ginza|高津倉山=Takatsukurayama|銀嶺=Ginrei|聖火台=Seikadai|北の峰=Kitanomine|富良野=Furano|蔵王=Zao|刈田=Katta|苗場=Naeba|天狗=Tengu|法坂=Hosaka|鐘の鳴る丘=Kanenonaruoka|温泉=Onsen|観光=Kanko|一本松=Ipponmatsu|高原=Kogen|展望=Observation|望羊=Boyo|羊蹄=Yotei|見晴=Miharashi|見返り=Mikaeri|前山=Maeyama|青いケシ=Blue Poppy|馬の背=Umanose|花園=Hanazono|はくのり=Hakunori|つが=Tsuga|ブナ平=Bunadaira|ブナ=Buna|ハツカ石=Hatsukaishi|鐘=Bell|雲海=Unkai|公園=Park|親切=Friendly|裏黒=Urakuro|温泉沢=Onsenzawa|フリコ沢=Furikozawa|ザンゲ坂=Zangezaka|クマ落とし=Kuma-otoshi|湯の沢=Yunosawa|若栗=Wakaguri|中央斜滑降=Central Traverse|七曲り=Nanamagari|白熊=Polar Bear|森の迷路=Forest Maze|根っこの壁=Nekko Wall|田代湖=Lake Tashiro|一般=General|遊=Yu|菖蒲沼=Shobunuma
''')
for c in 'のハガ': pass
KA={}
for row in '''ア a イ i ウ u エ e オ o カ ka キ ki ク ku ケ ke コ ko サ sa シ shi ス su セ se ソ so タ ta チ chi ツ tsu テ te ト to ナ na ニ ni ヌ nu ネ ne ノ no ハ ha ヒ hi フ fu ヘ he ホ ho マ ma ミ mi ム mu メ me モ mo ヤ ya ユ yu ヨ yo ラ ra リ ri ル ru レ re ロ ro ワ wa ヲ o ン n ガ ga ギ gi グ gu ゲ ge ゴ go ザ za ジ ji ズ zu ゼ ze ゾ zo ダ da ヂ ji ヅ zu デ de ド do バ ba ビ bi ブ bu ベ be ボ bo パ pa ピ pi プ pu ペ pe ポ po'''.split('\n'):
    q=row.split();KA.update(zip(q[::2],q[1::2]))
def roma(s):
    s=''.join(chr(ord(c)+96) if 'ぁ'<=c<='ゖ' else c for c in s);o='';dbl=False
    for c in s:
        if c=='ッ':dbl=True;continue
        if c=='ー':continue
        if c in 'ャュョ':
            v={'ャ':'a','ュ':'u','ョ':'o'}[c];o=o[:-1]+(v if o.endswith(('shi','chi','ji')) else 'y'+v);continue
        if c not in KA:return None
        r=KA[c]
        if dbl:o+='t' if r[0]=='c' else r[0];dbl=False
        o+=r
    return o.capitalize()
CJ=re.compile('[\u3040-\u30ff\u3400-\u9fff]');KN=re.compile('[\u3041-\u3096\u30a1-\u30fa\u30fc]+');keys=sorted(T,key=len,reverse=True)
HAND={}
def en(s):
    if s in HAND:return HAND[s]
    s=s.translate(str.maketrans('０１２３４５６７８９（）～「」','0123456789()–“”')).replace('①',' 1 ').replace('②',' 2 ')
    s=re.sub(r'第([0-9一]+)(号|)',lambda m:f' No. {m[1].replace("一","1")} ',s);out='';i=0
    while i<len(s):
        k=next((k for k in keys if s.startswith(k,i)),None)
        if k and k in('線','側') and not out.strip():k=None
        if k:out+=f' {T[k]} ';i+=len(k);continue
        c=s[i]
        if c=='の' or c=='ノ' and out and i+1<len(s) and not KN.match(s[i+1]):
            return None
        m=KN.match(s,i)
        if m:
            e=i+1
            while e<m.end() and not any(s.startswith(k,e) for k in keys):e+=1
            r=roma(s[i:e])
            if r is None:return None
            out+=f' {r} ';i=e;continue
        if CJ.match(c) and c!='・':return None
        out+=' / ' if c=='・' else c;i+=1
    out=re.sub(r'\s+',' ',out).strip();out=re.sub(r'\( ','(',out);out=re.sub(r' ([),])',r'\1',out);out=re.sub(r'“ ?(.*?) ?”',r'“\1”',out);out=re.sub(r'(\w)(\()',r'\1 (',out)
    return out.replace('((','(').replace('Slope Slope','Slope').replace(' Course Course',' Course')
exec(open(os.path.join(os.path.dirname(__file__),'names_hand.py'),encoding='utf8').read())
keys=sorted(T,key=len,reverse=True)
PLACES=re.findall(r"tg_\w+:'([^']+)'",open(ROOT+'/web/js/taroko-marks.js',encoding='utf8').read())
def main():
    N={};miss=[]
    for f in sorted(glob.glob(ROOT+'/web/data/*/meta.json')):
        m=json.load(open(f,encoding='utf8'))
        L=[c['name'] for c in m['courses']]+[c['zone'] for c in m['courses']]+[l['name'] for l in m['lifts']]+[p[0] if isinstance(p,list) else p['n'] if 'n' in p else p['name'] for p in m.get('peaks',[])]+[l['n'] for l in m.get('lakes',[]) if l.get('n')]
        if m.get('part'): L+=[l for l in HAND if m['key']=='hehuan4' and l in PLACES]
        for s in L:
            if s in N or not CJ.search(s) or s.startswith('未命名雪道'):continue
            r=HAND.get(s); u=re.fullmatch(r'(\w+) 號雪道(.*)',s)
            if r is None and u: r=f'Run {u[1]}{u[2]}'
            if r is None and m['key'] in('avoriaz','etna','gulmarg','narvik','treble'):
                q=re.fullmatch(r'(\(?)[\u3400-\u9fff・]+(?: \d+)? ([A-ZÀ-Þ].*)',s); r=q[1]+q[2] if q else None
            if r is None:
                q=re.fullmatch(r'[^A-Za-z]*?[\u3400-\u9fff)]\s?([A-ZÀ-Ý][\w .–\-\'’À-ÿ()]{3,})',s)
                r=q[1] if q and m['key'] in('zermatt','chamonix','jackson','palisades','verbier','wengen','alpedhuez','stanton','vail','snowmass','alta','bigsky','whistler','pyeongchang','cortina','courchevel','high1','muju','valle','catedral','avoriaz','etna','gulmarg','narvik','treble') else en(s)
            if r:N[s]=r
            else:miss.append((m['key'],s))
    with open(ROOT+'/web/js/names_en.js','w',encoding='utf8',newline='\n') as o:
        o.write('// made by tools/names_en.py: English display names for runs, areas, lifts and peaks\nexport const NAMES_EN='+json.dumps(N,ensure_ascii=False,separators=(',',':'),indent=0).replace('\n','\n')+';\n')
    return N,miss
if __name__=='__main__':
    N,miss=main();print(len(N),'names;',len(miss),'kept as they are:',' | '.join(k+':'+s for k,s in miss))
