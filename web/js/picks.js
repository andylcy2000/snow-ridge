// Five runs worth skiing first at every resort, with one line about each: resort | run | Chinese ¦ English ¦ Japanese.
// The remarks come from the map data of the game (length, slope, height) and from what a run is commonly known for.
import {LANG} from './i18n.js';
const T=`
niseko|ホリデーコース|全區最長,坡度一路很緩,適合第一趟暖身 ¦ The longest run here and gentle all the way: a good first lap ¦ エリア最長で終始ゆるやか。最初の足慣らしに
niseko|羊蹄サンセット|名字來自對面的羊蹄山,中級坡裡夾一段陡的 ¦ Named after Mt Yotei across the valley, with one steep pitch halfway ¦ 向かいの羊蹄山が名前の由来。途中に一段だけ急斜面
niseko|シルバードリーム|超過兩公里半的中級道,可以一直保持節奏 ¦ Over 2.5 km of steady intermediate cruising ¦ 2.5 km を超える中級コース。同じリズムで滑り続けられる
niseko|ジャンボコース|從高處出發的中級坡,練刻滑正好 ¦ An even intermediate slope from high up, made for carving ¦ 標高の高い所から始まる中級斜面。カービングの練習に
niseko|スーパーコース|落差將近五百公尺,最陡超過 35°,先控速再轉彎 ¦ Nearly 500 m of drop and pitches over 35°: slow down first, then turn ¦ 標高差は約 500 m、最大 35° 超。まず減速、それからターン
rusutsu|イゾラグランドコース|從伊佐拉山頂滑三公里,坡度平均 ¦ Three kilometres from the top of Isola with an even slope ¦ イゾラ山頂から 3 km。斜度がそろって滑りやすい
rusutsu|ヘブンリー・ビュー・コース|長而順的中級道,名字就叫「天堂般的景色」 ¦ A long, smooth intermediate run named for its view ¦ 長くなめらかな中級コース。名前のとおり眺めが主役
rusutsu|フリコ沢コース|兩公里多的緩坡,初學者也能一路到底 ¦ More than 2 km of easy slope that a beginner can finish ¦ 2 km を超える緩斜面。初心者でも最後まで滑れる
rusutsu|ヘブンリーキャニオン|落差將近四百公尺的上級道,中段變陡 ¦ Almost 400 m of advanced terrain that steepens in the middle ¦ 標高差約 400 m の上級コース。中盤で急になる
rusutsu|スーパーイーストコース|短,但平均就有 25°,是這裡的膽量測試 ¦ Short, but 25° on average: the test of nerve here ¦ 短いが平均 25°。ここの度胸試し
furano|A2 ザイラー|將近兩公里的中級道,最能代表富良野的節奏 ¦ Close to 2 km of intermediate slope, Furano at its most typical ¦ 約 2 km の中級コース。富良野らしいリズムで滑れる
furano|A3 チャレンジ|落差四百多公尺,前緩後陡,腿力要留到最後 ¦ Over 400 m of drop; save some strength for the lower half ¦ 標高差 400 m 超。後半まで脚を残しておきたい
furano|K1 レディースダウンヒル|從高處直下的一公里,中級裡的快速道 ¦ One fast kilometre from high up, the quick one among the reds ¦ 上部から一気に 1 km。中級の中の高速コース
furano|F1 林間|穿過樹林的長緩坡,下雪天能見度也比較好 ¦ A long, easy run through the trees, easier to read when it snows ¦ 林の中の長い緩斜面。雪の日も見通しがきく
furano|プレミアムゾーン|不壓雪的陡坡,平均 20°,深雪日最好玩 ¦ Ungroomed and 20° on average: best on a powder day ¦ 平均 20° の非圧雪エリア。新雪の日が一番楽しい
tomamu|シルバーベル|從高處一路三公里的初級道,落差四百公尺 ¦ A 3 km beginner run from high up with 400 m of drop ¦ 上部から 3 km 続く初級コース。標高差 400 m
tomamu|クネクネフォレスト|名字就是「彎來彎去的森林」,練連續轉彎 ¦ The name means winding forest: turn after turn ¦ 名前のとおり曲がりくねった森のコース。連続ターンの練習に
tomamu|パノラマリッジ|這裡最高的起點之一,沿著稜線往下 ¦ One of the highest starts here, down along the ridge ¦ ここで最も高い出発点のひとつ。尾根に沿って下る
tomamu|ノーグラビティ|落差兩百多公尺的上級坡,名字叫「無重力」 ¦ An advanced slope of more than 200 m, called No Gravity ¦ 標高差 200 m 超の上級斜面。名前は「無重力」
tomamu|グローリー|平均 20°,短而直接,適合練陡坡控速 ¦ 20° on average, short and direct: practise speed control here ¦ 平均 20°。短く直線的で、急斜面の減速練習に
kiroro|余市第1-B|將近兩公里的初級道,落差三百公尺 ¦ Almost 2 km for beginners with 300 m of drop ¦ 約 2 km の初級コース。標高差は 300 m
kiroro|朝里ダイナミックコース|朝里側的長中級道,起伏比較多 ¦ The long intermediate run on the Asari side, with more changes of slope ¦ 朝里側の長い中級コース。斜度の変化が多い
kiroro|長峰第2-A|平均 17° 的中級坡,坡面整齊,適合刻滑 ¦ A regular 17° intermediate slope for carving ¦ 平均 17° のそろった中級斜面。カービング向き
kiroro|朝里第2-C|前段接近 38°,是這裡最陡的地方之一 ¦ Close to 38° in one place, among the steepest here ¦ 最大約 38°。ここで最も急な場所のひとつ
kiroro|エキスパートA|不壓雪的長上級道,陡緩交錯 ¦ A long ungroomed run that keeps changing between steep and flat ¦ 長い非圧雪の上級コース。急と緩が交互に来る
teine|ナチュラル|從山頂繞下來的三公里初級道,景色最好 ¦ Three easy kilometres round the mountain from the top, with the best views ¦ 山頂から回り込む 3 km の初級コース。眺めが一番いい
teine|女子大回転(1972 札幌オリンピック)|1972 年札幌冬奧女子大回轉的比賽場地 ¦ Where the women's giant slalom of the 1972 Sapporo Olympics was held ¦ 1972 年札幌五輪、女子大回転の舞台
teine|男女回転(1972 札幌オリンピック)|1972 年札幌冬奧的迴轉賽場地,短而陡 ¦ The slalom hill of the 1972 Sapporo Olympics: short and steep ¦ 1972 年札幌五輪の回転競技の舞台。短くて急
teine|シティビューパノラマ|面向札幌市區滑下去,傍晚特別值得 ¦ Skiing toward the city of Sapporo, best near dusk ¦ 札幌の街に向かって滑る。夕方が特におすすめ
teine|北かべ|平均 22° 的北面陡坡,雪況硬的時候別逞強 ¦ A north face of 22° on average; take care when it is hard ¦ 平均 22° の北斜面。硬い日は無理をしない
appi|ヤマバトコース|超過四公里的初級道,安比最長的一條 ¦ More than 4 km and still a beginner run, the longest at Appi ¦ 4 km を超える初級コース。安比で最長
appi|ハヤブサコース|落差六百多公尺的長上級道,適合高速刻滑 ¦ An advanced run with over 600 m of drop, built for fast carving ¦ 標高差 600 m 超の上級ロングコース。高速カービングに
appi|オオタカコース|將近三公里,坡度平均,考驗腿力 ¦ Nearly 3 km at an even pitch that tests your legs ¦ 約 3 km。斜度がそろい、脚力が試される
appi|セカンド第1コース|寬而直的兩公里中級道 ¦ Two straight, wide intermediate kilometres ¦ 広くまっすぐな 2 km の中級コース
appi|第2ザイラーAコース|最陡約 36°,前段先控速 ¦ Up to about 36°: control your speed early ¦ 最大約 36°。前半はまず減速
zao|樹氷原コース|穿過藏王樹冰的長路線,這裡的代表 ¦ The long route among the snow monsters that Zao is known for ¦ 蔵王の樹氷の間を抜ける看板コース
zao|大平コース|將近三公里的初級道,一路滑回山下 ¦ Nearly 3 km of easy slope back down to the valley ¦ 約 3 km の初級コースでふもとまで戻れる
zao|黒姫スーパージャイアントコース|落差將近四百公尺的中級道,可以放大轉彎 ¦ Close to 400 m of intermediate slope for big turns ¦ 標高差約 400 m の中級コース。大きなターンで
zao|ハーネンカムAコース|名字借自奧地利的著名賽道,平均 16° ¦ Borrows the name of a famous Austrian race hill; 16° on average ¦ オーストリアの有名コースから名をもらった斜面。平均 16°
zao|横倉の壁 38°|藏王最有名的陡壁,站在上緣看不到底 ¦ The best-known wall at Zao: from the edge you cannot see the bottom ¦ 蔵王で最も有名な壁。上からは下が見えない
naeba|ゴンドラコース|三公里半的初級道,落差四百公尺 ¦ An easy 3.5 km with 400 m of drop ¦ 3.5 km の初級コース。標高差 400 m
naeba|大斜面～一般コース|從高處接兩公里半,落差超過六百公尺 ¦ Two and a half kilometres from the top with more than 600 m of drop ¦ 上部から 2.5 km、標高差は 600 m を超える
naeba|かぐらメインゲレンデ|神樂的主坡,標高高,雪質通常比較乾 ¦ The main slope of Kagura, high up where the snow stays drier ¦ かぐらの主役。標高が高く、雪は乾きやすい
naeba|男子リーゼン|平均 21° 的比賽型斜坡,坡面沒有喘息處 ¦ A racer's slope of 21° on average with nowhere to rest ¦ 平均 21° の競技向き斜面。休める場所がない
naeba|男子スラローム|短,但最陡約 37°,轉彎要乾脆 ¦ Short, but up to about 37°: make crisp turns ¦ 短いが最大約 37°。切れのあるターンで
gala|エーデルワイス|平均 7° 的長緩坡,新手教學也在這裡 ¦ A long slope of 7° on average; the tutorial takes place here ¦ 平均 7° の長い緩斜面。チュートリアルもここ
gala|ファルコン|兩公里半的下山道,落差將近六百公尺 ¦ A 2.5 km way down with nearly 600 m of drop ¦ 2.5 km の下山コース。標高差は約 600 m
gala|グルノーブル|從最高點附近出發的中級坡 ¦ An intermediate slope that starts near the highest point ¦ 最高点の近くから始まる中級斜面
gala|ブロンコ|最陡約 30° 的上級道,名字是「野馬」 ¦ Up to about 30° and named after a wild horse ¦ 最大約 30° の上級コース。名前は「野生馬」
gala|コマクサ下山コース|落差四百多公尺,最陡約 35°,累的時候不要走 ¦ Over 400 m of drop and up to 35°: not for tired legs ¦ 標高差 400 m 超、最大約 35°。疲れた脚では行かない
myoko|A1 白樺コース|超過四公里,初級就能滑七百公尺落差 ¦ Over 4 km: 700 m of drop on a beginner run ¦ 4 km を超え、初級のまま標高差 700 m を滑れる
myoko|E1 しゃくなげコース|從杉之原高處出發的中級長道 ¦ A long intermediate run from high up ¦ 標高 1850 m 付近から始まる中級ロングコース
myoko|ヤッホーコース|坡度很平均,練節奏的好地方 ¦ Very even all the way, a good place to find a rhythm ¦ 斜度がそろっていて、リズム作りに最適
myoko|チャンピオンAコース|落差三百多公尺的上級道,最陡約 31° ¦ An advanced run of over 300 m with pitches of about 31° ¦ 標高差 300 m 超の上級コース。最大約 31°
myoko|E3 スーパーモーグルコース|將近一公里半的饅頭坡,膝蓋要軟 ¦ Almost 1.5 km of moguls: keep your knees soft ¦ 約 1.5 km のコブ斜面。ひざは柔らかく
nozawa|26 スカイラインコース|沿著稜線下到溫泉街,落差七百多公尺 ¦ Down the ridge toward the hot-spring village, over 700 m of drop ¦ 尾根を伝って温泉街へ。標高差 700 m 超
nozawa|21 林間コース|四公里的緩坡,繞過所有陡坡回到山下 ¦ Four gentle kilometres that go round all the steep parts ¦ 急斜面を避けてふもとへ戻る 4 km の緩斜面
nozawa|1 やまびこAコース|野澤最高處的中級坡,雪質最好 ¦ The intermediate slope at the very top, where the snow is best ¦ 野沢の最上部にある中級斜面。雪質がいい
nozawa|16 シュナイダーコース|紀念 1930 年來訪的滑雪家施奈德,平均 19° ¦ Named after Hannes Schneider, who skied here in 1930; 19° on average ¦ 1930 年に訪れたシュナイダーにちなむ。平均 19°
nozawa|18 チャレンジ39°のカベ|名字寫著 39°,野澤最直接的挑戰 ¦ The sign says 39°: the plainest challenge at Nozawa ¦ 名前に 39° とある、野沢で一番の挑戦
shiga|国道292号 林間コース|冬天封閉的公路變成三公里雪道,平均只有 4° ¦ A road closed in winter becomes 3 km of run at only 4° ¦ 冬季閉鎖の国道が 3 km のコースに。平均わずか 4°
shiga|A1 ジャイアントスラロームコース|燒額山的長中級道,落差四百五十公尺 ¦ The long intermediate run of Yakebitaiyama, 450 m of drop ¦ 焼額山の長い中級コース。標高差 450 m
shiga|東館山林間コース|將近兩公里的林間緩坡 ¦ Almost 2 km of easy slope among the trees ¦ 約 2 km の林間緩斜面
shiga|ワールドカップコース|平均 15°,坡面開闊,適合放大轉彎 ¦ Open and 15° on average, for wide turns ¦ 平均 15° の開けた斜面。大きなターンに
shiga|A5 YAKEBI WALL|短短一段,最陡約 36° ¦ Short, and up to about 36° ¦ 短いが最大約 36°
happo|リーゼンスラロームコース|八方的代表,落差七百公尺,腿會記得 ¦ The signature run of Happo: 700 m of drop your legs will remember ¦ 八方の代名詞。標高差 700 m は脚が覚える
happo|オリンピックコースI|1998 年長野冬奧滑降賽用過的山坡 ¦ On the hill used for the downhill of the 1998 Nagano Olympics ¦ 1998 年長野五輪の滑降で使われた山腹
happo|黒菱林道コース|將近五公里的林道,慢慢看北阿爾卑斯 ¦ Nearly 5 km of forest road with time to look at the Northern Alps ¦ 約 5 km の林道。北アルプスを眺めながら
happo|スカイラインコース|平均 17° 的中級道,接在兎平下面 ¦ An intermediate run of 17° on average below Usagidaira ¦ 平均 17° の中級コース。兎平の下に続く
happo|黒菱ゲレンデ|平均 22° 的陡坡,常常整面都是饅頭 ¦ 22° on average and often covered in moguls ¦ 平均 22° の急斜面。一面コブになることが多い
tsugaike|(栂池林道コース)|將近七公里的林道,慢慢滑也要好幾分鐘 ¦ Nearly 7 km of forest road: minutes of easy gliding ¦ 約 7 km の林道。のんびり滑れば何分もかかる
tsugaike|鐘の鳴る丘ゲレンデ|平均 8° 的寬緩坡,初學者的天堂 ¦ Wide and 8° on average: a paradise for beginners ¦ 平均 8° の広い緩斜面。初心者の楽園
tsugaike|ハンの木ゲレンデ|落差五百多公尺的中級道,栂池的主軸 ¦ Over 500 m of intermediate slope, the backbone of Tsugaike ¦ 標高差 500 m 超の中級コース。栂池の主軸
tsugaike|馬の背コース|從最高處沿著「馬背」下來,平均 17° ¦ Down the horse's back from the top, 17° on average ¦ 最上部から「馬の背」を下る。平均 17°
tsugaike|稗田山コース 2|平均 25°,最陡約 36°,只給有把握的人 ¦ 25° on average, up to 36°: only if you are sure ¦ 平均 25°、最大約 36°。自信がある人だけ
fuji|御殿場ルート(下り・大砂走り)|落差兩千兩百公尺,全遊戲最大的一條 ¦ 2200 m of drop, the biggest in the game ¦ 標高差 2200 m。このゲームで最大
fuji|須走ルート(下り・砂走り)|從山頂直直往東,一路朝著日出的方向 ¦ Straight east from the summit, toward the sunrise ¦ 山頂からまっすぐ東へ、日の出の方向に下る
fuji|吉田口全程 山頂~馬返し|從山頂到馬返,古時登山者走的全程 ¦ From the summit to Umagaeshi, the whole way pilgrims once climbed ¦ 山頂から馬返しまで。昔の登拝者が歩いた全行程
fuji|富士宮ルート|平均 23°,四條登山道中最短最陡的一側 ¦ 23° on average, the shortest and steepest of the four sides ¦ 平均 23°。四つの登山道で最も短く急
fuji|精進口登山道|森林裡的緩坡,富士山上少見的輕鬆路線 ¦ A mild slope in the forest, rare on Mt Fuji ¦ 森の中のゆるやかな道。富士山では珍しい
hehuan|東峰滑雪場 主坡(1966)|爺爺口中的那條坡,1966 年纜車旁的主坡 ¦ The slope from grandfather's stories, beside the lift of 1966 ¦ おじいさんの話に出てくる斜面。1966 年のリフトの脇
hehuan|東峰山頂至松雪樓|從東峰山頂直接滑到松雪樓門口 ¦ From the east peak straight to the door of Songsyue Lodge ¦ 東峰の山頂から松雪楼の前まで
hehuan|台14甲 武嶺至昆陽|沿著台灣最高的公路往下滑,經過武嶺牌樓 ¦ Down the highest road in Taiwan, past the Wuling arch ¦ 台湾で最も高い道路を滑る。武嶺の牌楼から
hehuan|台8線 九曲洞至燕子口|貼著大理石峭壁的公路,立霧溪就在腳邊 ¦ The road along the marble cliffs, with the Liwu River just below ¦ 大理石の絶壁に沿う道路。すぐ下を立霧渓が流れる
hehuan|峽谷溪床 慈母橋至燕子口|沿著峽谷底部滑行,兩側是上百公尺的岩壁 ¦ Along the floor of the gorge between walls more than a hundred metres high ¦ 峡谷の底を滑る。両側は高さ百メートルを超える岩壁
yangming|七星山主峰往小油坑|從台北最高點滑進噴氣孔的白煙裡 ¦ From the highest point of Taipei into the steam of the fumaroles ¦ 台北の最高点から噴気の白煙の中へ
yangming|七星山東峰往冷水坑|另一側的陡坡,往冷水坑和夢幻湖方向 ¦ The steep other side, toward Lengshuikeng ¦ 反対側の急斜面。冷水坑の方向へ
yangming|石梯嶺往擎天崗|滑進擎天崗的草原,小心水牛 ¦ Into the grassland of Qingtiangang; mind the buffalo ¦ 擎天崗の草原へ。水牛に注意
yangming|大屯山車道|彎彎曲曲的車道,台北盆地就在旁邊 ¦ A winding road with the Taipei basin beside you ¦ 曲がりくねった車道。横に台北盆地が見える
yangming|二子坪步道|幾乎平的步道,用滑冰步慢慢推進 ¦ Almost flat: skate along at your own pace ¦ ほとんど平らな遊歩道。スケーティングでゆっくり
jiangjun|向光道|公布的最大坡度 40°,阿勒泰最出名的一條 ¦ Announced at up to 40°, the best-known run of Altay ¦ 公表の最大斜度 40°。アルタイで最も有名な一本
jiangjun|銀光大道|三公里的中級道,從山頂附近一路到底 ¦ Three intermediate kilometres from near the top ¦ 頂上付近から 3 km の中級コース
jiangjun|金光大道|兩公里多,坡度平均,刻滑很舒服 ¦ Over 2 km at an even pitch, pleasant for carving ¦ 2 km 超。斜度がそろいカービングが気持ちいい
jiangjun|開心谷|平均 4° 的長緩坡,名字就叫開心 ¦ A long slope of 4° on average, called Happy Valley ¦ 平均 4° の長い緩斜面。名前は「楽しい谷」
jiangjun|天然蘑菇牆|天然的雪包陡坡,比壓過的雪道顛得多 ¦ A steep natural mogul wall, far rougher than a groomed run ¦ 天然のコブの急斜面。圧雪コースよりずっと揺れる
chongli|1 長龍道|將近四公里的中級道,從山頂滑到底 ¦ Nearly 4 km of intermediate slope from the top ¦ 頂上から約 4 km の中級コース
chongli|26 雲龍道|落差五百多公尺的長上級道 ¦ A long advanced run with over 500 m of drop ¦ 標高差 500 m 超の上級ロングコース
chongli|1E 蒲公英|兩公里多,名字是蒲公英,坡度不輕鬆 ¦ Over 2 km, named after the dandelion, but not a light one ¦ 2 km 超。名前はタンポポ、斜度は軽くない
chongli|4J salsa|用舞蹈命名的中級道,節奏明快 ¦ An intermediate run named after a dance, with a quick rhythm ¦ ダンスの名がついた中級コース。テンポよく
chongli|10D Modern Dancing|平均 19° 的最上級道,轉彎要連得起來 ¦ An expert run of 19° on average: link your turns ¦ 平均 19° の最上級コース。ターンをつなげて
zermatt|7 Ventina Ghiacciaio|從瑞士滑過國界,進入義大利切爾維尼亞 ¦ Across the border from Switzerland into Cervinia, Italy ¦ 国境を越えてイタリアのチェルヴィニアへ
zermatt|69 Matterhorn|名字就是馬特洪峰,將近五公里 ¦ Named after the Matterhorn itself, nearly 5 km long ¦ その名もマッターホルン。約 5 km
zermatt|36 Gornergrat 2|從戈爾內格拉特往下的初級道,正對群峰 ¦ An easy run below Gornergrat, facing the great peaks ¦ ゴルナーグラートから下る初級コース。正面に名峰
zermatt|8 Obere National|落差將近五百公尺的比賽型上級道 ¦ A racer's run with nearly 500 m of drop ¦ 標高差約 500 m の競技向き上級コース
zermatt|33 Triftji|不壓雪的長陡坡,雪包一路到底 ¦ Long, steep and ungroomed, with bumps to the bottom ¦ 長く急な非圧雪斜面。下までコブが続く
chamonix|Vallée Blanche classique|白色山谷冰河路線的一段,現實中要有嚮導 ¦ Part of the Vallée Blanche glacier route; in reality you go with a guide ¦ 氷河ルート「バレーブランシュ」の一部。現実ではガイドと
chamonix|Pierre à Ric|落差七百多公尺,一路滑回山谷 ¦ Over 700 m of drop back down to the valley ¦ 標高差 700 m 超で谷まで戻る
chamonix|Nants|將近四公里的下山道,回到霞慕尼谷底 ¦ Almost 4 km down to the floor of the Chamonix valley ¦ シャモニーの谷底へ戻る約 4 km
chamonix|Charles Bozon|以出身霞慕尼的滑雪世界冠軍命名 ¦ Named after the world champion skier from Chamonix ¦ シャモニー出身の世界チャンピオンの名を持つ
chamonix|Pas du Chevre|落差將近九百公尺的陡野雪,局部超過 45° ¦ Nearly 900 m of steep off-piste, over 45° in places ¦ 標高差約 900 m の急なオフピステ。一部 45° 超
verbier|Mont-Fort|從三千兩百多公尺的峰頂出發,第一段最陡 ¦ From a summit above 3200 m; the first pitch is the steepest ¦ 標高 3200 m 超の頂上から。最初が一番急
verbier|Chassoure-Tortin|韋爾比耶有名的大雪包坡,一條超過四公里 ¦ The famous mogul face of Verbier, over 4 km in all ¦ ヴェルビエの有名なコブ斜面。全長 4 km 超
verbier|FIS|落差將近八百公尺的比賽道 ¦ A race run with nearly 800 m of drop ¦ 標高差約 800 m のレースコース
verbier|Attelas|兩公里多的中級道,韋爾比耶的日常路線 ¦ Over 2 km of intermediate slope, everyday Verbier ¦ 2 km 超の中級コース。ヴェルビエの定番
verbier|Route des Ruinettes|將近五公里的緩坡林道,回到村子 ¦ Nearly 5 km of mild road back to the village ¦ 村へ戻る約 5 km のゆるやかな道
wengen|Lauberhorn Weltcup-Abfahrt|世界盃最長的滑降賽道,落差一千公尺 ¦ The longest downhill of the World Cup, 1000 m of drop ¦ ワールドカップ最長の滑降コース。標高差 1000 m
wengen|22 號雪道|八公里半的初級道,落差超過一千公尺 ¦ 8.5 km for beginners with more than 1000 m of drop ¦ 8.5 km の初級コース。標高差は 1000 m 超
wengen|Wengernalp - Allmend|沿著少女峰鐵路的方向緩緩下山 ¦ Gently down beside the line of the mountain railway ¦ 登山鉄道に沿うようにゆるやかに下る
wengen|Engi|將近兩公里半的中級道,艾格北壁就在旁邊 ¦ Almost 2.5 km of intermediate slope near the Eiger ¦ 約 2.5 km の中級コース。アイガーのそばを滑る
wengen|Oh - God|名字就是「天啊」,平均 19° 的陡坡 ¦ It is really called that: a steep face of 19° on average ¦ 本当にこの名前。平均 19° の急斜面
alpedhuez|Sarenne|全世界最有名的長黑道之一,八公里 ¦ One of the most famous long black runs in the world, 8 km ¦ 世界で最も有名なロング黒コースのひとつ。8 km
alpedhuez|Tunnel 2|從穿過山體的隧道出來,接著就是陡坡 ¦ Comes out of a tunnel through the mountain onto a steep face ¦ 山を貫くトンネルを出ると、すぐ急斜面
alpedhuez|Château Noir|「黑色城堡」,超過兩公里的最上級道 ¦ The Black Castle: more than 2 km of expert terrain ¦ 「黒い城」。2 km 超の最上級コース
alpedhuez|Bartavelles|落差七百多公尺的中級道 ¦ An intermediate run with over 700 m of drop ¦ 標高差 700 m 超の中級コース
alpedhuez|Couloir 2|初級就有五百公尺落差,坡度很平均 ¦ 500 m of drop on an even beginner run ¦ 初級ながら標高差 500 m。斜度はそろっている
stanton|Kandahar-Galzig 2|阿爾貝格坎達哈賽的山坡,平均 20° ¦ On the hill of the Arlberg-Kandahar race, 20° on average ¦ アールベルク・カンダハー大会の山。平均 20°
stanton|Valfagehr 2|將近三公里的初級道,落差六百多公尺 ¦ Nearly 3 km for beginners with over 600 m of drop ¦ 約 3 km の初級コース。標高差 600 m 超
stanton|Steißbachtal|各條路線匯合的山谷,一路滑回聖安東 ¦ The valley where the runs meet on the way to St. Anton ¦ コースが合流する谷。サンクト・アントンへ戻る
stanton|Schindlerrinnen|從辛德勒峰下來的陡溝,最陡約 38° ¦ Steep gullies below the Schindler, up to about 38° ¦ シンドラーから落ちる急な沢。最大約 38°
stanton|Valluga - Pazieltal|從最高峰背面下到齊爾斯,現實中要有嚮導 ¦ Off the back of the highest peak; in reality only with a guide ¦ 最高峰の裏側を下る。現実ではガイドが必要
courchevel|L'Éclipse 2|2023 年世錦賽男子滑降用過的賽道 ¦ Used for the men's downhill at the 2023 World Championships ¦ 2023 年世界選手権の男子滑降で使われたコース
courchevel|Grand Couloir|庫雪維爾最有名的陡溝,最陡約 37° ¦ The famous couloir of Courchevel, up to about 37° ¦ クールシュベルで有名なクーロワール。最大約 37°
courchevel|Creux|四公里多的長道,落差八百公尺,坡度不陡 ¦ Over 4 km and 800 m of drop without being steep ¦ 4 km 超、標高差 800 m。それでも急ではない
courchevel|Combe de la Saulire|從索利爾峰下來的寬中級道 ¦ The wide intermediate run down from the Saulire ¦ ソリール山頂から下る広い中級コース
courchevel|Mauduit|落差超過一千公尺的中級道,中途記得休息 ¦ More than 1000 m of drop on an intermediate run: take a break ¦ 標高差 1000 m 超の中級コース。途中で休もう
cortina|Schuss (Olimpia delle Tofane)|夾在兩片岩壁之間的直衝段,賽道的招牌 ¦ The straight shot between two rock walls, the emblem of the race course ¦ 二枚の岩壁の間を抜ける直滑降。コースの象徴
cortina|Stratofana Olimpica|2026 年冬奧女子高山滑雪的山坡 ¦ On the hill of the women's alpine races of the 2026 Olympics ¦ 2026 年冬季五輪、女子アルペンの舞台となった山
cortina|Tofanina 2|三公里半的初級道,在多洛米蒂岩峰下面 ¦ An easy 3.5 km below the towers of the Dolomites ¦ ドロミテの岩峰の下を行く 3.5 km の初級コース
cortina|Forcella Rossa|落差六百公尺,名字是「紅色埡口」 ¦ 600 m of drop; the name means red notch ¦ 標高差 600 m。名前は「赤い鞍部」
cortina|Vertigine Bianca|「白色暈眩」,平均 24° ¦ White Vertigo, 24° on average ¦ 「白いめまい」。平均 24°
jackson|Corbet's Couloir|要先跳進去才開始的岩溝,傑克遜的傳說 ¦ The rock couloir you have to jump into, a legend of Jackson Hole ¦ 飛び込んで始まる岩のクーロワール。ジャクソンの伝説
jackson|Rendezvous Bowl|空中纜車頂站下面的大碗,第一趟就看得到全谷 ¦ The big bowl under the top of the tram, with the whole valley below ¦ トラム山頂駅の下の大きなボウル。谷が一望できる
jackson|Gros Ventre|落差將近八百公尺的中級道 ¦ An intermediate run with nearly 800 m of drop ¦ 標高差約 800 m の中級コース
jackson|North Hoback|平均 25° 的長野雪坡,下過雪馬上去 ¦ A long natural slope of 25° on average: go right after a storm ¦ 平均 25° の長い非圧雪斜面。降った直後に
jackson|Lower Werner|平緩的初級道,暖身或收尾都好 ¦ A mild beginner run to warm up or to finish ¦ ゆるやかな初級コース。始めにも締めにも
palisades|Mountain Run|三公里半的中級道,從高處一路滑回山腳 ¦ An intermediate 3.5 km back down to the base ¦ 上部からふもとまで 3.5 km の中級コース
palisades|Moseley's (aka West Face)|以 1998 年冬奧雪上技巧金牌莫斯利命名 ¦ Named after Jonny Moseley, mogul gold medallist of 1998 ¦ 1998 年五輪モーグル金メダリスト、モズリーの名を持つ
palisades|Siberia Bowl|寬大的高山碗,最陡約 31° ¦ A broad alpine bowl, up to about 31° ¦ 広大なボウル。最大約 31°
palisades|Gold Coast|高處的初級坡,不用下山也能慢慢滑 ¦ An easy slope high on the mountain ¦ 山の上にある初級斜面
palisades|Sherwood Run|山背面的中級道 ¦ An intermediate run on the far side of the mountain ¦ 山の裏側にある中級コース
vail|Riva Ridge|韋爾有名的長道,名字紀念第十山地師的戰役 ¦ A Vail classic named after a battle of the 10th Mountain Division ¦ ヴェイルの名コース。第 10 山岳師団の戦いにちなむ
vail|Born Free|從鷹巢滑回獅首的三公里中級道 ¦ Three intermediate kilometres down toward Lionshead ¦ ライオンズヘッドの方へ下る 3 km の中級コース
vail|Forever|後碗的長坡,名字是「永遠」 ¦ The long slope in the Back Bowls that seems to go on ¦ バックボウルの長い斜面。名前は「永遠」
vail|Inner Mongolia Bowl|韋爾最遠的一個碗,安靜而開闊 ¦ The farthest of the bowls, quiet and open ¦ 一番奥のボウル。静かで開けている
vail|Prima Cornice|雪簷下面的陡坡,局部超過 40° ¦ The steep below a cornice, over 40° in places ¦ 雪庇の下の急斜面。一部 40° 超
snowmass|Long Shot|將近四公里的自然雪長坡,落差八百公尺 ¦ Almost 4 km and 800 m of drop on a long, natural run ¦ 約 4 km、標高差 800 m の長い斜面
snowmass|Cirque Headwall|從將近 3800 公尺出發,全山最高 ¦ Starts near 3800 m, the highest on the mountain ¦ 標高約 3800 m から。山で一番高い
snowmass|Powderhorn|落差七百公尺的最上級道,一路到山腳 ¦ An expert run of 700 m all the way down ¦ 標高差 700 m の最上級コース
snowmass|Sandy Park|兩公里多的中級道,坡度溫和 ¦ Over 2 km of mild intermediate slope ¦ 2 km 超のおだやかな中級コース
snowmass|Wall 1|懸谷上方的岩壁區,平均 20° ¦ The walls above the hanging valley, 20° on average ¦ 懸谷の上の壁。平均 20°
alta|Collins Face|柯林斯纜車旁的上級坡,阿爾塔的門面 ¦ The advanced face beside the Collins lift ¦ コリンズリフト脇の上級斜面。アルタの顔
alta|Devil's Elbow|兩公里多的中級道,中間一個大彎 ¦ Over 2 km of intermediate slope with a big bend ¦ 2 km 超の中級コース。途中に大きなカーブ
alta|Chip's Run|雪鳥從空中纜車頂往下的經典路線 ¦ The classic way down from the tram at Snowbird ¦ スノーバードのトラム山頂から下る定番
alta|Gad Chutes|平均 27° 的陡溝,雪深的日子才好玩 ¦ Chutes of 27° on average, best when the snow is deep ¦ 平均 27° の急な沢。雪が深い日に
alta|Devil's Castle|「魔鬼城堡」岩壁下的陡坡 ¦ The steep slope under the cliffs of Devil's Castle ¦ 岩壁「悪魔の城」の下の急斜面
bigsky|Big Couloir|孤峰正面的大溝,最陡約 43° ¦ The great couloir on Lone Peak, up to about 43° ¦ ローンピーク正面の大クーロワール。最大約 43°
bigsky|Liberty Bowl|從孤峰頂南側下來,比較容易的那一面 ¦ Off the south side of Lone Peak, the milder way down ¦ ローンピーク南側から。頂上から下る中では易しい
bigsky|Horseshoe|四公里多的中級長道 ¦ Over 4 km of intermediate slope ¦ 4 km 超の中級ロングコース
bigsky|Mr. K|兩公里半的初級道,落差四百公尺 ¦ 2.5 km for beginners with 400 m of drop ¦ 2.5 km の初級コース。標高差 400 m
bigsky|Elkhorn|落差將近五百公尺的上級道 ¦ An advanced run with nearly 500 m of drop ¦ 標高差約 500 m の上級コース
whistler|Peak to Creek - Lower|落差一千公尺,從高山一路到溪邊的村子 ¦ 1000 m of drop from the alpine to the village at Creekside ¦ 標高差 1000 m。高山帯からクリークサイドの村へ
whistler|Dave Murray Downhill - Upper|2010 年冬奧高山滑雪的賽道上段 ¦ The upper part of the alpine course of the 2010 Olympics ¦ 2010 年五輪アルペンコースの上部
whistler|Burnt Stew Trail 2|繞過後山的緩道,初學者也能到高山區 ¦ An easy way round the back that opens the alpine to beginners ¦ 山の裏を回る緩やかな道。初心者も高山帯へ行ける
whistler|Harmony Ridge|兩公里半的中級稜線道 ¦ 2.5 km of intermediate ridge ¦ 2.5 km の中級の尾根コース
whistler|Saudan Couloir|以極限滑雪先驅索當命名,局部超過 40° ¦ Named after Sylvain Saudan, pioneer of steep skiing; over 40° in places ¦ 急斜面滑降の先駆者ソーダンの名を持つ。一部 40° 超
pyeongchang|彩虹 1 Rainbow 1|2018 年平昌冬奧大回轉與迴轉的賽道 ¦ Slalom and giant slalom course of the 2018 Olympics ¦ 2018 年平昌五輪の大回転と回転のコース
pyeongchang|彩虹樂園 Rainbow Paradise|從山頂滑四公里多,落差六百五十公尺 ¦ Over 4 km from the summit with 650 m of drop ¦ 頂上から 4 km 超、標高差 650 m
pyeongchang|黃金幻想 Gold Fantastic|黃金區的長上級道,坡度不會太兇 ¦ A long advanced run in the Gold area, not too fierce ¦ ゴールドエリアの長い上級コース。斜度はほどほど
pyeongchang|黃金樂園 Gold Paradise|一公里半的溫和中級道 ¦ A mild intermediate 1.5 km ¦ 1.5 km のおだやかな中級コース
pyeongchang|彩虹 2 Rainbow 2|平均 20°,彩虹區最陡的一條 ¦ 20° on average, the steepest of the Rainbow runs ¦ 平均 20°。レインボーで最も急
high1|宙斯 2 Zeus 2|從山頂一路緩坡滑三公里多,初學者也能滑完 ¦ Over 3 km of easy slope from the top, fine for beginners ¦ 頂上から 3 km 超の緩斜面。初心者でも最後まで滑れる
high1|雅典娜 2 Athena 2|一公里半以上的中級長坡,一路滑到谷底方向 ¦ A long intermediate run of more than 1.5 km toward the valley ¦ 谷へ向かう 1.5 km 超の中級コース
high1|維多利亞 1 Victoria 1|從山頂下降將近四百公尺,坡度一直維持 ¦ Nearly 400 m of drop from the top without letting up ¦ 頂上から標高差約 400 m。斜度がゆるまない
high1|阿波羅 6 Apollo 6|一公里長的上級坡,接回山下的渡假村 ¦ A 1 km advanced run back to the resort below ¦ ふもとのリゾートへ戻る 1 km の上級コース
high1|維多利亞 3 Victoria 3|這裡最難的一條,先控速再轉彎 ¦ The hardest run here: slow down first, then turn ¦ ここで最も難しい一本。まず減速、それからターン
muju|絲路 上段 Silk Road Upper|從雪川峰出發的長坡,接下段共四公里多 ¦ From Seolcheonbong; with the lower part it makes well over 4 km ¦ 雪川峰から始まる長いコース。下段と合わせて 4 km 超
muju|絲路 下段 Silk Road Lower|接續絲路的後半,坡度溫和 ¦ The second half of the Silk Road, mild all the way ¦ シルクロードの後半。終始おだやか
muju|尖峰 上段 Spitz Upper|下降超過六百公尺,前段陡、後段順 ¦ More than 600 m of drop on an advanced run ¦ 標高差 600 m 超の上級コース
muju|突擊者 上段 Raiders Upper|茂朱最陡的壓雪坡,最陡 33° ¦ The steepest groomed slope at Muju, 33° at most ¦ 茂朱で最も急な圧雪バーン。最大 33°
muju|小步舞曲 Minuet|一公里多的上級道,在絲路旁邊穿過樹林 ¦ An advanced run of over 1 km through the trees beside the Silk Road ¦ シルクロードの横、林の中を行く 1 km 超の上級コース
valle|Camino Alto|三公里多的緩道,沿著山腰看遍安地斯山 ¦ Over 3 km of gentle road across the slope with the Andes all around ¦ 3 km 超の緩やかな道。アンデスを眺めながら山腹を行く
valle|Portezuelo|將近四公里,下降五百多公尺的中級長道 ¦ Nearly 4 km and over 500 m of drop ¦ 約 4 km、標高差 500 m 超のロングコース
valle|Manantiales|三公里多的長坡,全程在樹線以上 ¦ More than 3 km, all of it above the trees ¦ 3 km 超のロングコース。全線が森林限界より上
valle|Súper Amarillo|一公里多,坡度平均,適合練刻滑 ¦ Over 1 km with an even slope, made for carving ¦ 1 km 超で斜度がそろい、カービングの練習に
valle|Chimenea|拉帕爾瓦的陡溝,最陡超過 40°,摔倒會滑很遠 ¦ A steep chute at La Parva, over 40°: a fall goes a long way ¦ ラパルバの急なシュート。最大 40° 超、転ぶと長く滑り落ちる
catedral|ABC Norte|將近五公里,從山腰一路緩緩滑回村子 ¦ Nearly 5 km of easy slope back to the village ¦ 約 5 km。中腹から村までゆるやかに戻る
catedral|Del Bosque|穿過假山毛櫸林的長道,下降五百多公尺 ¦ A long way through the southern beech forest, over 500 m of drop ¦ ナンキョクブナの森を抜ける長いコース。標高差 500 m 超
catedral|Panoramica|從兩千公尺的稜線出發,可以看到納韋爾瓦皮湖 ¦ Starts on the 2,000 m ridge with a view of Lake Nahuel Huapi ¦ 標高 2,000 m の稜線から。ナウエル・ウアピ湖が見える
catedral|Punta Nevada|一公里半的中級坡,下降三百多公尺 ¦ 1.4 km of intermediate slope with over 300 m of drop ¦ 1.4 km の中級コース。標高差 300 m 超
catedral|La laguna|沒有壓雪的野雪路線,局部 35° ¦ An ungroomed line with pitches of 35° ¦ 圧雪していない自然の斜面。一部 35°
avoriaz|瑞士牆 Chavanette (Le Mur Suisse)|號稱全世界最難滑的雪道:從法瑞國界直落瑞士,最陡超過 40°,滿坡都是雪包 ¦ Often called the hardest run in the world: straight off the French-Swiss border, over 40° at its steepest and covered in moguls ¦ 「世界一難しいコース」とも呼ばれる。フランスとスイスの国境から一気に落ち、最大 40° 超、全面コブ
avoriaz|Ripaille - Grand Paradis|七公里長道,從瑞士側的高原一路滑到尚佩里谷底 ¦ 7 km from the Swiss plateau down to the valley at Champéry ¦ 7 km のロングコース。スイス側の高原からシャンペリーの谷まで
avoriaz|Jean Vuarnet|以催生阿沃里亞的 1960 年冬奧滑降金牌得主命名 ¦ Named after the 1960 Olympic downhill champion who helped to create Avoriaz ¦ アヴォリアーズ誕生に尽くした 1960 年五輪滑降金メダリストの名を冠する
avoriaz|Crôt|三公里的初級道,從禁止汽車的山城滑到纜車谷底站 ¦ 3 km of easy skiing from the car-free village to the valley cable car ¦ 3 km の初級コース。車の入れない山の街からロープウェイの谷駅へ
avoriaz|Abricotine|從兩千兩百公尺出發,四公里都是緩坡 ¦ 4 km of gentle slope from 2,200 m ¦ 標高 2,200 m から 4 km、ずっと緩斜面
etna|(火山口南坡滑降 Crater Descent South)|從冒煙的火山口旁往下五公里,腳下是黑色熔岩,遠方是地中海 ¦ 5 km from beside the smoking craters, over black lava with the Mediterranean in the distance ¦ 噴煙を上げる火口のそばから 5 km。黒い溶岩の上を、地中海を望みながら
etna|(火山口北坡滑降 Crater Descent North)|從三千兩百公尺往北滑六公里,落差將近一千四百公尺 ¦ 6 km north from 3,200 m, with a drop of nearly 1,400 m ¦ 標高 3,200 m から北へ 6 km、標高差約 1,400 m
etna|蒙塔尼奧拉滑雪道 Montagnola–Piccolo Rifugio|從老火山錐往下的主要雪道,一路面向西西里海岸 ¦ The main run off an old volcanic cone, facing the coast of Sicily all the way ¦ 古い火山錐から下るメインコース。シチリアの海岸へ向かって滑る
etna|(北坡 Etna Nord 4)|北側雪場的中級坡,旁邊就是 2002 年噴發留下的地形 ¦ An intermediate slope on the north side, beside the ground left by the 2002 eruption ¦ 北側スキー場の中級斜面。2002 年の噴火跡のすぐ隣
etna|(普羅文札納 Piano Provenzana 3)|松林邊的初級道,適合第一次在火山上滑 ¦ An easy run beside the pines, good for a first time on a volcano ¦ 松林沿いの初級コース。初めての火山スキーに
gulmarg|Apharwat S Bowl|從四千一百公尺的稜線滑進喜馬拉雅粉雪盆地 ¦ From a ridge at 4,100 m into a bowl of Himalayan powder ¦ 標高 4,100 m の稜線からヒマラヤの粉雪ボウルへ
gulmarg|Apharwat N Bowl|纜車二段山頂旁的大盆地,全程沒有壓雪 ¦ The wide bowl beside the top of the upper gondola, never groomed ¦ ゴンドラ上部区間の山頂わきに広がる非圧雪の大きなボウル
gulmarg|Drung Bowls|四公里多,從高山一路穿過雪松林滑到河谷 ¦ Over 4 km from the high mountain through the forest to the river ¦ 4 km 超。高山から森を抜けて川沿いの谷まで
gulmarg|Shaggy's Face|三十度以上的長陡面,新雪後最受歡迎 ¦ A long face of over 30°, the one to go for after fresh snow ¦ 30° を超える長い斜面。新雪の後に人気
gulmarg|Groomer Run|唯一有壓雪的長坡,從三千公尺的中間站滑回草原 ¦ The one groomed run, from the mid station at 3,000 m back towards the meadow ¦ 唯一の圧雪コース。標高 3,000 m の中間駅から草原へ
narvik|(從山頂滑到峽灣 Summit to Fjord)|從一千公尺的山頂直落到接近海平面,正對北極圈的峽灣 ¦ From a summit at 1,000 m almost to sea level, facing an Arctic fjord ¦ 標高 1,000 m の山頂からほぼ海抜まで。正面は北極圏のフィヨルド
narvik|Black Kid|從纜車山頂往下的陡坡,城市與海就在腳下 ¦ A steep line from the cable car, with the town and the sea right below ¦ ロープウェイ山頂からの急斜面。足元に街と海
narvik|12 號雪道|一公里長的上級道,下降將近三百公尺 ¦ 1 km of advanced slope with nearly 300 m of drop ¦ 1 km の上級コース。標高差約 300 m
narvik|(林肯峰 Linken 1)|從最高的纜車站出發,冬夜晴朗時抬頭就能看極光 ¦ Starts at the highest lift. On a clear winter night, look up for the northern lights ¦ 最上部のリフトから。晴れた冬の夜は見上げればオーロラ
narvik|Familien|山腳的家庭坡道,對著峽灣慢慢滑 ¦ The family slope at the foot, taken slowly with the fjord in view ¦ 麓のファミリーコース。フィヨルドを見ながらゆっくりと
treble|Triple Treat|將近三公里的長道,瓦納卡一帶的高山盡收眼底 ¦ Nearly 3 km long, with the mountains around Wānaka in full view ¦ 約 3 km のロングコース。ワナカ周辺の山々を一望
treble|Main Street|主盆地正中央的寬坡,五百公尺落差一口氣滑完 ¦ The broad slope down the middle of Home Basin, 500 m of drop in one go ¦ ホームベイスン中央の広い斜面。標高差 500 m を一気に
treble|Saddle Back|馬鞍盆地的長坡,壓雪平整,適合刻滑 ¦ The long groomed slope of Saddle Basin, made for carving ¦ サドルベイスンの長い圧雪バーン。カービング向き
treble|Hollywood Bowl 3|開闊的天然雪碗,最陡超過 35° ¦ An open natural bowl, over 35° at its steepest ¦ 開けた天然のボウル。最大 35° 超
treble|Chute 9|莫塔塔普溝槽裡最長的一條,岩壁夾道,約 40° ¦ The longest of the Motatapu Chutes: rock on both sides and about 40° ¦ モタタプ・シュートで最も長い 1 本。両側は岩、約 40°
`;
// how many differently named runs a resort has
export const COUNT={avoriaz:154,etna:14,gulmarg:23,narvik:16,treble:67,high1:18,muju:32,valle:196,catedral:57,alpedhuez:128,alta:251,appi:21,bigsky:260,chamonix:80,chongli:100,cortina:65,courchevel:231,fuji:13,furano:29,gala:67,happo:31,hehuan:61,jackson:161,jiangjun:50,kiroro:27,myoko:62,naeba:54,niseko:76,nozawa:43,palisades:229,pyeongchang:34,rusutsu:38,shiga:95,snowmass:136,stanton:172,teine:15,tomamu:32,tsugaike:54,vail:234,verbier:66,wengen:74,whistler:346,yangming:29,zao:41,zermatt:146};
export const PICKS={};for(const l of T.trim().split('\n')){const [k,n,...t]=l.split('|');(PICKS[k]||=[]).push([n,t.join('|').split(' ¦ ')[{zh:0,en:1,ja:2}[LANG]]]);}
export const isPick=(k,n)=>!!PICKS[k]?.some(p=>p[0]===n),about=(k,n)=>PICKS[k]?.find(p=>p[0]===n)?.[1]||'';
