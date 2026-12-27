// Story mode, rules only: the life that starts in 1990, what each year offers, what it pays and how one path turns into another.
// No drawing and no page elements here, so that a whole life can also be simulated in a test (see run() at the end).
import {Tr,LANG} from './i18n.js';
// amounts are kept in units of 10,000 NTD
export const money=n=>{n=Math.round(n);return LANG==='zh'?`${n.toLocaleString('en-US')} 萬`:LANG==='ja'?`${n.toLocaleString('en-US')}万台湾ドル`:n>=100?`NT$${(n/100).toLocaleString('en-US',{maximumFractionDigits:n<1000?2:1})}M`:n?`NT$${n*10}K`:'NT$0';};
export const GOAL=7000,END=2050; // assets (in units of 10,000 NTD) and the year after which the ending can come
export const CAR={ath:Tr('選手'),train:Tr('雪場苦練'),staff:Tr('雪場員工'),coach:Tr('教練'),shop:Tr('雪具店老闆')};
const JP=['naeba','gala','rusutsu','furano','appi','zao','nozawa','myoko','shiga','happo','tsugaike','tomamu','kiroro','teine','niseko'],AS=['jiangjun','pyeongchang','muju','high1','chongli'],/* the far ends of the world */SA=['valle','catedral','treble','gulmarg'],EU=['zermatt','chamonix','verbier','wengen','alpedhuez','stanton','courchevel','cortina','avoriaz','etna','narvik'],NA=['jackson','palisades','vail','snowmass','alta','bigsky','whistler'];
export const HOSTS={2010:'whistler',2018:'pyeongchang',2022:'chongli',2026:'cortina',2030:'courchevel'},HOST=['chongli','whistler','pyeongchang','cortina','courchevel'];
const FILMS=g=>{const p=g.pool();return ['jiangjun',...HOST].filter(k=>k==='jiangjun'||p.includes(k));};
const TESTS=['naeba','gala','rusutsu','furano','appi','zao','nozawa','myoko','shiga','happo','tomamu'];
const cl=(x,a,b)=>x<a?a:x>b?b:x;
export class Saga{
  constructor(s,name){this.s=s;this.rn=name||(k=>k);if(s?.year===2016&&s.off?.some(o=>o.r!=='yangming'))this.offers();/* a saved game from before that rule */}
  static fresh(o){return {v:1,g:o.g||'m',name:o.name||'',gear:o.gear||'ski',year:1998,q:0,money:0,fame:0,skill:.4,car:'kid',oly:0,games:[],un:[],gp:'alive',shares:[],log:[],off:[],seen:{},seed:o.seed??(Math.random()*2**31|0),rc:0,step:'open',n:0,score:[],hurt:0,sit:0,kin:0};}
  r(){const s=this.s;let t=(s.seed+Math.imul(++s.rc,0x6D2B79F5))|0;t=Math.imul(t^t>>>15,1|t);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;}
  pick(a){return a[this.r()*a.length|0];}
  get age(){return this.s.year-1990;}
  log(t){this.s.log.push([this.s.year,t]);if(this.s.log.length>160)this.s.log.shift();}
  unlock(k){const s=this.s;if(!k||k==='hehuan'||s.un.includes(k))return false;s.un.push(k);(s.fresh||=[]).push(k);return true;}
  // resorts that a person at this stage could be sent to
  pool(){const s=this.s,f=s.fame,p=[...JP];if(this.age>=16||f>12)p.push(...AS);if(this.age>=18&&f>18||this.age>24)p.push(...EU);if(this.age>=18&&f>26||this.age>27)p.push(...NA);if(this.age>=18&&f>32||this.age>29)p.push(...SA);return p;}
  // mostly a familiar mountain, often a new one
  where(only,fresh=.5){const s=this.s,P=(only||this.pool()),n=P.filter(k=>!s.un.includes(k)),o=P.filter(k=>s.un.includes(k));return n.length&&(this.r()<fresh||!o.length)?this.pick(n):this.pick(o.length?o:P);}
  // ---------- what can be done this year
  offers(){const s=this.s,a=this.age,L=[],c=s.car,big=Math.min(1.9,1+(s.year-2000)*.018),add=o=>{o.pay=Math.round(o.pay*big);o.id=s.year+'_'+L.length;L.push(o);};
    // the winter of the cold wave is spent on 陽明山, whatever the trade
    if(s.year===2016){for(const k of['rescue','find','haul'])add({k,r:'yangming',pay:230,cold:1});add(c==='coach'?{k:'coach',r:'yangming',pay:90}:c==='ath'||c==='train'?{k:'run',r:'yangming',pay:60}:{k:'snap',r:'yangming',pay:95});return this.set(L);}
    if(c==='ath'){if(HOSTS[s.year]&&s.oly<4&&a>=18){for(const e of['race','jump','oly'])add({k:e,r:HOSTS[s.year],pay:620,tier:4});return this.set(L);}
      if(a<18){add({k:'trial',r:this.where(JP),pay:26,tier:1,lv:a<14?2:3});add({k:'run',r:this.where(JP),pay:12});}
      else{add({k:'trial',r:this.where(),pay:s.fame>30?120:70,tier:s.fame>30?3:2,lv:3});add({k:this.pick(['race','jump','oly']),r:this.where(HOST,.35),pay:s.fame>25?170:110,tier:s.fame>25?3:2});}}
    else if(c==='train'){add({k:'run',r:this.where(a<18?JP:null),pay:a<18?10:26});add(a>14&&this.r()<.45?{k:'shop',r:this.where(JP,.2),pay:a<18?16:34,help:1}:{k:'trial',r:this.where(a<18?JP:null),pay:a<18?22:52,tier:1,lv:2+(this.r()<.5)});}
    else if(c==='staff'){if(a<18){add({k:'shop',r:this.where(JP,.3),pay:16,help:1});add({k:'run',r:this.where(JP),pay:9});}else{add({k:'groom',r:this.where(),pay:64});add({k:'rescue',r:this.where(),pay:68});}}
    else if(c==='coach'){add({k:'coach',r:this.where(),pay:74});add(this.r()<.5?{k:'coach',r:this.where(),pay:80,race:1}:{k:'run',r:this.where(),pay:42,demo:1});}
    else if(c==='shop'){add({k:'shop',r:this.where(null,.35),pay:78});add(this.r()<.5?{k:'film',r:this.where(FILMS(this),.4),pay:60,ad:1}:{k:'shop',r:this.where(null,.35),pay:84,rush:1});}
    const S=SIDE.filter(q=>(!q.if||q.if(s,a))&&!(q.once&&s.seen[q.id])&&s.last!==q.id);if(S.length&&(L.length<3||this.r()<.8)){let w=S.reduce((t,q)=>t+q.w,0)*this.r();const q=S.find(q=>(w-=q.w)<=0)||S[0];add({...q.make(this),side:q.id});}
    return this.set(L);}
  set(L){this.s.off=L;return L;}
  // ---------- result of a task: x = {score 0..1, rank, n, pieces, crash, detail}
  settle(o,x){const s=this.s,sc=cl(x.score||0,0,1);let pay,fame=0;
    if(x.rank){const T=[0,1,.62,.42,.27,.23,.2,.17,.15];pay=o.pay*(T[x.rank]??(x.dnf?.02:.08));fame=(o.tier||1)*(x.rank===1?5:x.rank<=3?3.2:x.rank<=8?1.2:.2);}
    else if(x.pieces!==undefined)pay=o.pay*x.pieces/3*(.55+.6*sc);else pay=o.pay*(.3+.85*sc);
    if(!x.rank)fame=sc>.8?1.3:sc>.5?.5:0;if(o.side){fame+=(SIDE.find(q=>q.id===o.side).fame||0)*sc;s.seen[o.side]=(s.seen[o.side]||0)+1;s.last=o.side;}if(o.cold)fame+=4;
    if(x.dnf)pay=fame=0;else pay=Math.max(1,Math.round(pay));if(o.give)pay=Math.round(pay*.25);s.money+=pay;s.fame=cl(s.fame+fame,0,100);if(o.k!=='shop'&&o.k!=='groom'&&o.k!=='rescue'&&o.k!=='haul')s.skill=cl(s.skill*.72+sc*.28,0,1);s.score.push(+sc.toFixed(2));if(s.score.length>8)s.score.shift();
    if(!x.dnf)this.unlock(o.r);s.q++;s.n++;if(o.tier===4){s.oly++;s.games.push([s.year,o.k,x.rank||0]);}if(o.car)s.car=o.car;if(x.rank&&x.crash&&this.r()<.16)s.hurt=1;s.off=s.off.filter(q=>q!==o&&!(o.tier===4&&q.tier===4));
    this.log(x.dnf?Tr`${this.rn(o.r)}:${title(o,this)},中途放棄`:x.rank?Tr`${this.rn(o.r)}:${title(o,this)},第 ${x.rank} 名,收入 ${money(pay)}`:Tr`${this.rn(o.r)}:${title(o,this)},收入 ${money(pay)}`);return {pay,fame:Math.round(fame*10)/10};}
  // the first test decides where it starts
  tested(x){const s=this.s,t=x.score;s.skill=t;s.test=t;s.car=t>=.72?'ath':t>=.45?'train':'staff';s.year=2000;s.step='year';s.fame=t>=.72?4:0;this.log(t>=.72?Tr('滑雪測試表現出色,被選進青少年培訓隊'):t>=.45?Tr('滑雪測試中等,留在雪場繼續苦練'):Tr('滑雪測試不理想,先在雪場幫忙'));return s.car;}
  // ---------- a new year: returns the story events that happen, in order
  next(){const s=this.s,ev=[];s.year++;s.q=0;const a=this.age;s.inc=0;
    if(s.shares.length){const warm=this.r()<.16;for(const h of s.shares){const g=Math.round(h.v*(warm?.015+.03*this.r():.05+.065*this.r()));s.inc+=g;h.v=Math.round(h.v*(warm?.985:1.012));}s.money+=s.inc;s.warm=warm;}
    if(s.year>END&&s.money>=GOAL){s.step='end';s.off=[];return [EV.ending];}
    const F=EV.list.filter(e=>e.now&&(!s.seen[e.id]||e.rep)&&e.now(s,a,this));for(const e of F)ev.push(e);
    if(!ev.length&&this.r()<.62){const P=EV.list.filter(e=>!e.now&&(!e.car||e.car.includes(s.car))&&a>=(e.a?.[0]??10)&&a<=(e.a?.[1]??99)&&!(e.once&&s.seen[e.id])&&s.lastE!==e.id&&(!e.if||e.if(s,a)));let w=P.reduce((t,e)=>t+(typeof e.w==='function'?e.w(s,a):e.w),0)*this.r();const e=P.find(e=>(w-=typeof e.w==='function'?e.w(s,a):e.w)<=0);if(e)ev.push(e);}
    for(const e of ev){s.seen[e.id]=(s.seen[e.id]||0)+1;s.lastE=e.id;}s.hurt=0;return ev;}
  begin(){const s=this.s;s.step='year';this.offers();}
}
// ---------- names and descriptions of tasks
const KN={race:Tr('旗門競速'),jump:Tr('跳台滑雪'),oly:Tr('自由式技巧賽')};
export function title(o,g){if(o.side)return SIDE.find(q=>q.id===o.side).n;if(o.cold)return {rescue:Tr('陽明山寒流救援'),find:Tr('陽明山搜尋受困遊客'),haul:Tr('陽明山道路除雪')}[o.k];const T=[,Tr('地區賽'),Tr('全國賽'),Tr('國際巡迴賽'),Tr('冬季世界大賽')][o.tier||1];
  return {run:o.demo?Tr('示範滑行'):Tr('雪道集訓'),trial:T+Tr(' 計時賽'),race:T+' '+KN.race,jump:T+' '+KN.jump,oly:T+' '+KN.oly,coach:o.race?Tr('帶選手學員練滑'):Tr('教練課'),shop:o.help?Tr('雪具店打工'):o.rush?Tr('連假出租潮'):Tr('雪具出租與保養'),groom:Tr('夜間壓雪'),rescue:Tr('雪地救援'),find:Tr('搜尋'),haul:Tr('搶運積雪'),film:o.ad?Tr('拍攝店裡的宣傳片'):Tr('拍攝滑雪影片'),torch:Tr('火把滑行'),duel:Tr('挑戰賽'),snap:Tr('幫網美拍照'),stray:Tr('失控的雪板'),flee:Tr('雪崩警報'),lost:Tr('暴風雪歸途'),pack:Tr('七人齊發'),balls:Tr('滾落的雪塊'),dark:Tr('停電之夜'),gaps:Tr('冰河裂隙'),eights:Tr('雙人八字'),eclipse:Tr('日全食'),flyby:Tr('小行星之夜'),ribbon:Tr('只剩一條白帶'),years:Tr('冰河的年份'),lead:Tr('換孩子帶路'),rematch:Tr('最後一場對決'),light:Tr('換你點火把')}[o.k]||'';}
const HOW={flee:Tr('雪崩在你身後崩落。趕在它前面滑到谷底'),lost:Tr('暴風雪裡只看得到一百多公尺。沿著火光下山,別讓身體冷透'),pack:Tr('七個人同時出發,路線自己選,先到終點的贏'),balls:Tr('大雪塊從後面滾下來。看畫面下方的箭頭,閃到旁邊'),dark:Tr('全山停電,只剩頭燈。把三個同伴帶下山,電池用完就看不見了'),gaps:Tr('按住空白鍵蓄力,在裂隙邊緣放開跳過去,或找到雪橋'),eights:Tr('新雪上兩個人各畫一條線。他往右,你往左'),eclipse:Tr('先在山脊上等全食開始,再趁月影還在時滑下山'),flyby:Tr('整座山關了燈。在 23:45 以前滑到觀景處停下來'),ribbon:Tr('草地上只剩一條雪。留在雪上,融雪的缺口要跳過去'),years:Tr('沿著標示牌往下滑,經過冰河從前到過的地方'),lead:Tr('孩子滑在前面。跟著那道雪痕,不要跟丟'),rematch:Tr('和第一次測試時的對手再滑一次同一條雪道'),light:Tr('暴風雪裡把沿路的火把點亮,帶四個人下山')};
export function brief(o){if(HOW[o.k])return HOW[o.k];if(o.cold)return {rescue:Tr('寒流讓陽明山積雪,有人在步道上受傷。開救援摩托車把傷者送到救護站'),find:Tr('有遊客在大雪中迷路。依距離提示滑過去找到人'),haul:Tr('山路積雪封閉,開壓雪機把指定路段推平')}[o.k];
  return {run:Tr('依序滑完三條雪道,看時間、穩定和摔倒次數'),trial:Tr('滑一條雪道計時,和其他選手排名'),race:Tr('從旗門外側繞過,漏一支加 3 秒,依排名給獎金'),jump:Tr('飛得遠、姿勢穩、落地弓步,依總分排名'),oly:Tr('雪上技巧、坡面障礙或空中技巧,依得分排名'),coach:Tr('跟著學員滑 5 分鐘,保持距離,跌倒時過去扶起來'),shop:Tr('清掉雪具上的積雪、上蠟、調整固定器'),groom:Tr('把指定路段壓平,按段計酬'),rescue:Tr('找到傷者並平穩送到救護站,按件計酬'),find:Tr('依距離提示在雪場裡找到目標'),haul:Tr('趁夜把積雪推到缺雪的路段,有時間限制'),film:Tr('在時間內用跳躍和花式累積分數'),torch:Tr('夜裡依序點亮雪道上的火把,不能摔倒'),duel:Tr('和對手同時出發,先到終點的贏'),snap:Tr('跟著網美滑到三個地方,照對方要的構圖拍照,每個地方留最好的一張'),stray:Tr('兩片雪板先後從雪道上方滑走,在撞到人之前追上去抓住,或吹哨讓人閃開')}[o.k];}
// ---------- side missions
export const SIDE=[
 {id:'photo',n:Tr('爺爺當年的合照'),w:1.2,fame:2,once:1,if:(s,a)=>a>=14&&s.gp!=='gone',make:g=>({k:'find',r:g.where(JP,.3),pay:30,what:'photo'}),txt:Tr('聽說當年部隊借用過的雪具小屋裡,還留著一張合照。去把它找回來')},
 {id:'balls',n:Tr('滾落的雪塊'),w:.8,fame:3,if:s=>!!s.seen.mBalls&&s.year>s.mY,make:g=>({k:'balls',r:g.where(),pay:g.age<18?24:72}),txt:Tr('氣溫回升,上面的雪塊開始滾落。趕在封閉以前把最後一趟滑完')},
 {id:'dark',n:Tr('又停電了'),w:.7,fame:4,if:s=>!!s.seen.mDark&&s.year>s.mY,make:g=>({k:'dark',r:g.where(JP,.3),pay:g.age<18?26:80}),txt:Tr('夜間滑雪的燈全滅了,還有三個人在雪道上。只有你帶著頭燈')},
 {id:'gaps',n:Tr('冰河巡查'),w:.8,fame:4,if:s=>!!s.seen.mGaps&&s.year>s.mY,make:g=>({k:'gaps',r:g.pick(['zermatt','whistler','chamonix']),pay:92}),txt:Tr('冰河又移動了。滑過去,把新裂開的地方一道道記下來')},
 {id:'aval',n:Tr('雪崩警報'),w:1,fame:3,if:(s,a)=>a>=20,make:g=>({k:'flee',r:g.where(),pay:85}),txt:Tr('一夜大雪之後,巡邏隊需要人在開放前滑過雪道確認狀況。上面的新雪隨時可能滑落')},
 {id:'lost',n:Tr('走失的孩子'),w:1.1,fame:3,if:(s,a)=>a>=16,make:g=>({k:'find',r:g.where(),pay:70,what:'kid'}),txt:Tr('一個孩子和家人走散了。天黑之前依線索把孩子找回來')},
 {id:'torch',n:Tr('夜間火把滑行'),w:.9,fame:2,if:(s,a)=>a>=12,make:g=>({k:'torch',r:g.where(null,.35),pay:48}),txt:Tr('雪場的年末活動。舉著火把滑下雪道,把沿路的火把全部點亮')},
 {id:'film',n:Tr('滑雪影片邀約'),w:1,fame:4,if:(s,a)=>a>=15,make:g=>({k:'film',r:g.where(FILMS(g),.4),pay:78}),txt:Tr('影像團隊想拍一段跳躍和花式。在時間內累積分數')},
 {id:'rival',n:Tr('老對手的挑戰'),w:1.1,fame:3,if:(s,a)=>a>=13,make:g=>({k:'duel',r:g.where(null,.4),pay:66}),txt:Tr('第一次測試時排在你前面的那個孩子,又來找你比一場')},
 {id:'warm',n:Tr('暖冬缺雪'),w:1,fame:2,if:(s,a)=>a>=22,make:g=>({k:'haul',r:g.where(),pay:92}),txt:Tr('今年雪下得太少,雪道露出地面。連夜把積雪推回去,才能如期開放')},
 {id:'docu',n:Tr('紀錄片採訪'),w:.8,fame:5,once:1,if:(s,a)=>a>=30&&s.first,make:g=>({k:'run',r:g.s.first.r,pay:90,first:1}),txt:Tr('紀錄片團隊請你回到第一次測試的雪場,把當年的三條雪道再滑一次')},
 {id:'charity',n:Tr('慈善滑雪日'),w:.9,fame:9,if:(s,a)=>a>=24,make:g=>({k:g.pick(['trial','torch']),r:g.where(null,.3),pay:80,give:1,tier:1,lv:2}),txt:Tr('收入大部分捐出去,自己只留一小部分,但會有更多人記得你')},
 {id:'gpa',n:Tr('陪爺爺看雪'),w:3,fame:1,once:1,if:(s,a)=>a>=17&&s.gp==='alive',make:g=>({k:'run',r:g.where(JP,.1),pay:20,easy:1,lv:1}),txt:Tr('爺爺說想再看你滑一次。挑最平緩的雪道,慢慢滑、不要摔倒')},
 {id:'school',n:Tr('台灣孩子的第一堂雪課'),w:.9,fame:4,if:(s,a)=>a>=28,make:g=>({k:'coach',r:g.where(JP,.2),pay:60}),txt:Tr('一群從沒看過雪的台灣孩子來上課,帶其中一個滑 5 分鐘')},
 {id:'star',n:Tr('幫網美拍照'),w:1.1,fame:5,if:(s,a)=>a>=15&&s.year>=2012,make:g=>({k:'snap',r:g.where(null,.3),pay:72}),txt:Tr('有位網美想拍一組滑雪照片,指定要會滑雪的人來掌鏡。拍得越好,越多人看到你的名字')},
 {id:'stray',n:Tr('失控的雪板'),w:1.1,fame:4,if:(s,a)=>a>=16,make:g=>({k:'stray',r:g.where(),pay:76}),txt:Tr('沒綁好的雪板會自己往下衝,雪場的人叫它魚雷。在撞到人之前把它攔下來')}];
// ---------- story events. scene = list of [set, who, lines]; ask = choices
const A=(...l)=>l,me='me',gp='gp';
const EV={};
EV.open=[['living','gp me',A([gp,Tr('來,你看這張舊報紙。')],[me,Tr('這是哪裡?怎麼有這麼多雪?')],[gp,Tr('合歡山,在我們台灣。以前那上面有滑雪場,還有纜車。')]),'paper'],
 ['paper','hehuan',A(['',Tr('報紙上的照片裡,一群年輕人踩著木製雪板,站在合歡山的雪坡上。')],[gp,Tr('我年輕當兵的時候,就在這裡做過雪地訓練。早上起來,棉被外面全是霜。')])],
 ['living','gp me badge',A([me,Tr('那現在還可以去滑嗎?')],[gp,Tr('雪越來越少,早就關了。這枚徽章是那時候發的,先借你保管。')],[gp,Tr('等哪一天雪回來了,你再替我去滑一趟。')]),'badge']];
EV.trip=(g)=>[['plane','me dad',A(['',Tr('1999 年冬天,家裡決定帶你去日本,參加一場兒童滑雪測試。')],['dad',Tr('三條雪道,由簡單到難。滑成怎樣都沒關係,別受傷就好。')])],['slope','me coach',A(['coach',Tr`歡迎來到${g.rn(g.s.first.r)}。雙板或單板都可以,選你習慣的就好。`],['coach',Tr('我會從頭看到尾,滑完再告訴你結果。')])]];
EV.after={ath:[['lodge','me coach',A(['coach',Tr('我帶過很多孩子,第一次就能這樣滑的不多。')],['coach',Tr('明年冬天過來跟培訓隊一起練吧,我會跟你的家人說。')],[me,Tr('爺爺知道了一定會很高興。')]),'lodge'],['living','gp me badge',A([gp,Tr('真的?選上了?')],[gp,Tr('那徽章你先別還我,帶著去練。')]),'after:ath']],
 train:[['lodge','me coach',A(['coach',Tr('基礎還可以,轉彎太急了。')],['coach',Tr('想進步就多滑。這裡的雪季很長,有空就來。')],[me,Tr('我會再來的。')]),'lodge'],['living','gp me badge',A([gp,Tr('沒選上也沒關係,我當年第一天摔了三十幾次。')],[me,Tr('那我只摔了幾次而已。')]),'after:train']],
 staff:[['lodge','me coach',A(['coach',Tr('今天的雪對你來說太難了。')],['coach',Tr('不過你收雪具收得比誰都仔細。要不要先在雪場幫忙?')],[me,Tr('我可以每天看到雪嗎?')],['coach',Tr('每天都看得到。')]),'lodge'],['living','gp me badge',A([gp,Tr('雪場不是只有滑雪的人,壓雪的、救人的,少一個都開不成。')]),'after:staff']]};
const to=(c,t)=>(s,g)=>{s.car=c;g.log(t);};
// What the player has to come through in person: played, not told, and never skipped by a choice of tasks. They come in this order, the first ones early in
// life, two years apart at least; a life that is older than that meets them one after the other. `play` is the task
const who=a=>a<18?'coach':'boss',PERIL=[['mBalls',11],['mDark',13],['mFlee',15],['mPack',17],['mGaps',19],['mLost',21],['mEights',27],['mLead',42],['mRival',48],['mLight',58]],
 /* what a life has to bring first */NEED={mLead:s=>s.kidY&&s.year-s.kidY>=8,mRival:s=>s.year>=2034,mLight:s=>s.year>=2048},
 /* what happens in its own time, whatever the age: first and last year */TIMED={mFlyby:[2029,2029],mRibbon:[2036,2041],mYears:[2043,2046]},timed=(s,id)=>{const [a,b]=TIMED[id];return !s.seen[id]&&s.year>=a&&s.year<=b&&(a===b||s.year-(s.mY||0)>=2)&&!(s.car==='ath'&&HOSTS[s.year]);},
 due=id=>(s,a)=>{const L=PERIL.filter(q=>!s.seen[q[0]]&&a>=q[1]&&(!NEED[q[0]]||NEED[q[0]](s))),k=(a>=40?L[L.length-1]:L[0])?.[0]/* somebody older than that when this came into the game meets the late ones first */;return k===id&&s.year-(s.mY||0)>=2&&s.year!==2016&&s.year!==2028&&!Object.keys(TIMED).some(k=>timed(s,k))&&!(s.car==='ath'&&HOSTS[s.year]);},
 peril=(id,k,r,run,t,scene)=>({id,peril:k,now:due(id),play:()=>({k,r,run,ev:id}),do:(s,g)=>{s.mY=s.year;if(r!=='hehuan')g.unlock(r);g.log(t);},scene:g=>scene(who(g.age),g)});
EV.gp=[['living','gp me badge',A([gp,Tr('有一天傍晚,暴風雪突然來了。我們幾個人還在山頂上,下面什麼都看不見。')],[me,Tr('那你們怎麼下山?')],[gp,Tr('營房那邊的人出來點火把,一支接一支。看到火光就滑過去,烤一下手,再找下一支。')],['',Tr('你閉上眼睛,想像自己就在那片風雪裡。')])]];
EV.gp2=[['living','gp me badge',A([me,Tr('爺爺,我剛才好像真的在那裡。')],[gp,Tr('那一夜每個人都平安回來了。雪會嚇人,可是雪裡面也有人等你。')])]];
EV.list=[
 peril('mBalls','balls','happo','リーゼンスラロームコース',Tr('在滾落的大雪塊之間滑下山'),w=>[['slope','me '+w,A([w,Tr('今天太熱了。你聽,上面的雪開始鬆了。')],[me,Tr('那個聲音是什麼?')],[w,Tr('雪塊,比你還高。別回頭等它,現在就往下滑!')])]]),
 peril('mDark','dark','nozawa','1 やまびこAコース',Tr('停電的夜裡,把同伴帶下山'),w=>[['night','me '+w,A([w,Tr('夜間滑雪再一趟就結束。三個人先下去了,你殿後。')],[me,Tr('燈怎麼一直在閃?')],[w,Tr('老線路了。頭燈帶著,以防萬一。')])]]),
 peril('mFlee','flee','niseko','ジャンボコース',Tr('從雪崩前面滑了出來'),w=>[['slope','me '+w,A([w,Tr('一夜下了七十公分。繩子外面的雪還沒站穩,誰都不准過去。')],[me,Tr('我只在繩子裡面滑。')],['',Tr('雪沒有看見那條繩子。')])]]),
 peril('mPack','pack','stanton','Skiroute - Mattunjoch',Tr('七個人同時從山頂出發'),w=>[['stadium','me '+w,A([w,Tr('沒有旗門,沒有分道。七個人一起出發,先到村子的贏。')],[me,Tr('那如果大家搶同一條路呢?')],[w,Tr('所以才好看。')])]]),
 peril('mGaps','gaps','zermatt','84 Ventina Glacier',Tr('越過冰河上的裂隙'),w=>[['lodge','me '+w,A([w,Tr('昨晚冰河動了,回程的路上裂開好幾道。')],[me,Tr('繞得過去嗎?')],[w,Tr('有些地方有雪橋,有些沒有。繩子綁好,該跳的時候不要猶豫。')])]]),
 peril('mLost','lost','niseko','シルバードリーム',Tr('在暴風雪中跟著火光下山'),w=>[['night','me '+w,A([w,Tr('纜車停了,上面還有人。我們會沿路點火把,看得到多少算多少。')],[me,Tr('爺爺說過這件事。看到火光就滑過去,烤一下手,再找下一支。')])]]),
 peril('mEights','eights','whistler',"Hugh's Heaven",Tr('和同伴在新雪上畫出一串 8'),()=>[['slope','me love',A(['love',Tr('整面坡都還沒有人滑過。一個人只能畫出一條線。')],[me,Tr('那兩個人呢?')],['love',Tr('我往右,你就往左。滑完回頭看,就知道了。')])]]),
 {...peril('mEclipse','eclipse','treble','Main Street',Tr('在紐西蘭看見日全食'),()=>[['tv','',A(['news',Tr('2028 年 7 月 22 日下午,月亮的影子會掃過紐西蘭南島。')])],['slope','me love',A(['love',Tr('全世界的人都在找地方看。你卻想在滑雪的時候看?')],[me,Tr('全食快三分鐘。夠我停下來看,再滑完最後一段。')])]]),now:s=>s.year===2028},
 {...peril('mFlyby','flyby','chamonix','Bochard Bas',Tr('在山上看見小行星飛過地球旁邊'),()=>[['tv','',A(['news',Tr('2029 年 4 月 13 日晚上,三百多公尺寬的小行星阿波菲斯會從離地面不到三萬兩千公里處飛過,比同步衛星還近。它不會撞上地球。')])],['night','me love',A(['love',Tr('整個山谷說好了,今晚把燈全部關掉。用眼睛就看得到它。')],[me,Tr('23 點 45 分最近。那我們要在那之前滑到觀景處。')])]]),now:s=>timed(s,'mFlyby')},
 {...peril('mRibbon','ribbon','wengen','Standard Innerwengen',Tr('在暖冬的山谷裡滑過最後一條雪'),w=>[['tv','',A(['news',Tr('暖冬又來了。早在 2023 年,瑞士的雪地研究所就推估,若不減緩暖化,零度線到 2050 年會升到海拔 1,100 到 1,300 公尺。')])],['slope','me '+w,A([w,Tr('村子就在 1,274 公尺。今年山谷裡只剩造雪機鋪的這一條,中間還融了幾個洞。')],[me,Tr('那就跳過去。只要還有一條雪,就滑得到家。')])]]),now:s=>timed(s,'mRibbon')},
 {...peril('mYears','years','zermatt','71 Theodulgletscher',Tr('沿著冰河從前的邊緣滑下山'),w=>[['slope','me '+w,A([w,Tr('最上面那支牌子是 2040 年。再往下是 2035,一直到 2000。每一支都是冰河到過的地方。')],[me,Tr('所以往下滑,就是往回走。')],['',Tr('2019 年的研究推估,阿爾卑斯山的冰河到 2050 年會少掉大約一半的體積。你想起這些年份裡的自己。')])]]),now:s=>timed(s,'mYears')},
 peril('mLead','lead','niseko','センターコース',Tr('跟著孩子的雪痕滑下山'),()=>[['slope','me child',A(['child',Tr('今天換我帶路。你不可以超過我。')],[me,Tr('好,你轉哪裡,我就轉哪裡。')],['',Tr('以前都是你在前面回頭看。今天換孩子回頭看你。')])]]),
 peril('mRival','rematch','happo','兎平ゲレンデ',Tr('和老對手比了最後一場'),()=>[['slope','me rival',A(['rival',Tr('膝蓋的醫生說,今年是最後一年。')],[me,Tr('所以你就打電話給我?')],['rival',Tr('九歲那年我滑在你前面。我想知道現在還是不是。')])]]),
 peril('mLight','light','hehuan','主峰往武嶺',Tr('在合歡山的暴風雪裡點亮火把'),()=>[['lodge','me boss',A(['',Tr('雪回來以後,你常常上合歡山量積雪。那天傍晚,天氣說變就變,四個人還在山頂。')],[me,Tr('火把給我。我知道要怎麼帶他們下來。')])]]),
 // fixed points
 {id:'gpill',now:(s,a,g)=>s.gp==='alive'&&a>=21&&(a>=24||g.r()<.4),do:(s,g)=>{s.gp='gone';g.log(Tr('爺爺過世了。他把合歡山的雪訓徽章留給你'));},scene:g=>[['ward','gp me',A([gp,Tr('最近又滑了哪座山?')],[me,Tr`${g.rn(g.s.un[g.s.un.length-1]||'naeba')}。那邊的雪好乾,踩下去沒有聲音。`],[gp,Tr('合歡山的雪比較濕,滑起來很重。可是站在上面,看得到自己家的方向。')]),'ward'],['empty','badge',A(['',Tr('那年春天,爺爺走了。')],['',Tr('舊報紙折得整整齊齊,上面壓著那枚徽章,旁邊有一張紙條。')],[gp,Tr('雪回來的時候,替我去滑一趟。')]),'empty']]},
 {id:'cold',now:s=>s.year===2016,do:(s,g)=>{g.unlock('yangming');g.log(Tr('大寒流來襲,陽明山下雪'));},scene:g=>[['tv','',A(['',Tr('2016 年 1 月,強烈寒流籠罩台灣,平地氣溫降到四度以下。')],['news',Tr('陽明山出現多年難得一見的積雪,上山的道路已經塞滿車輛,有民眾受困。')])],['yangming','me',A(['',Tr('你從沒想過,會在台北的山上看到雪。')],[me,Tr('他們需要會在雪地上移動的人。我去。')])]]},
 ...[2010,2018,2022,2026,2030].map(y=>({id:'games'+y,now:(s,a)=>s.year===y&&s.car==='ath'&&s.oly<4&&a>=18,do:(s,g)=>{g.unlock(HOSTS[y]);g.log(Tr`入選 ${y} 年冬季世界大賽代表隊`);},scene:g=>[['stadium','me coach',A(['',Tr`${y} 年冬季世界大賽,${g.rn(HOSTS[y])}。`],['coach',Tr('名單出來了,有你。')],[me,g.s.oly?Tr('又回到這個舞台了。'):Tr('我把徽章縫在外套裡面了。')])]]})),
 {id:'retire',now:(s,a)=>s.car==='ath'&&(s.oly>=4||a>=41),ask:g=>[[Tr('留在雪道上,當教練'),s=>{s.car='coach';g.log(Tr('退役,成為教練'));}],[Tr('開一間雪具店'),s=>{s.car='shop';g.log(Tr('退役,開了雪具店'));}]],scene:()=>[['podium','me coach',A(['',Tr('最後一場比賽結束後,你在終點多站了一會兒。')],['coach',Tr('膝蓋還好嗎?')],[me,Tr('下樓梯的時候會提醒我。是時候把位子讓給年輕人了。')])]]},
 {id:'hurt',now:s=>!!s.hurt&&s.car==='ath',ask:g=>[[Tr('休養期間當助理教練'),s=>{s.car='coach';g.log(Tr('受傷休養,改當助理教練'));}],[Tr('去雪具店幫忙顧店'),s=>{s.car='shop';g.log(Tr('受傷休養,接手雪具店'));}],[Tr('咬牙復健,留在隊上'),s=>{s.fame=Math.max(0,s.fame-6);s.skill*=.9;g.log(Tr('完成復健,回到賽場'));}]],scene:()=>[['ward','me coach',A(['coach',Tr('醫生說這一季不能再比了。')],[me,Tr('那我這一季要做什麼?')],['coach',Tr('雪場的工作很多,不是只有比賽。你自己選。')])]],rep:1},
 {id:'adult',now:(s,a)=>a>=18&&s.car==='staff'&&!s.seen.adult,do:(s,g)=>g.log(Tr('滿 18 歲,開始駕駛壓雪機與救援摩托車')),scene:()=>[['night','me boss',A(['boss',Tr('鑰匙給你。壓雪機一台比一棟房子還貴,別開進溝裡。')],[me,Tr('救援的摩托車也可以開嗎?')],['boss',Tr('有人受傷的時候,你跑得快就由你去。')])]]},
 {id:'wed',now:(s,a,g)=>a>=30&&!s.kin&&(a>=38||g.r()<.16),do:(s,g)=>{s.kin=1;s.kidY=s.year+2;g.log(Tr('成家了'));},scene:()=>[['slope','me love',A(['love',Tr('你每次說只滑一趟,都滑到纜車停。')],[me,Tr('那以後你來叫我回家?')],['',Tr('那一年,你有了自己的家。兩年後,家裡多了一個孩子。')])]]},
 {id:'grand',now:(s,a)=>a>=58&&s.kin,do:(s,g)=>g.log(Tr('孫子出生')),scene:()=>[['living2','me baby',A(['',Tr('孩子的孩子出生了。')],[me,Tr('等你會走路,我帶你去看雪。')],['',Tr('你把爺爺的徽章放在搖籃旁邊,又收了回來。它還有事情沒做完。')])]]},
 {id:'cool',now:s=>s.year===2047,do:(s,g)=>g.log(Tr('全球氣溫連年下降')),scene:()=>[['tv','',A(['news',Tr('國際氣象組織宣布,全球平均氣溫已連續第六年下降,許多高山的雪季正在恢復。')],['news',Tr('台灣合歡山今年一月的積雪超過一公尺,是有紀錄以來少見的厚度。')])],['living2','me',A([me,Tr('爺爺,雪回來了。')])]]},
 // from one road to another
 {id:'scout',car:['train'],a:[13,34],w:(s,a)=>s.skill>.62?3.2:s.skill>.5?1.1:.25,do:to('ath',Tr('被球探發現,成為選手')),scene:()=>[['slope','me scout',A(['scout',Tr('剛才那趟是你滑的?我在纜車上看了三趟。')],[me,Tr('我只是照平常那樣練。')],['scout',Tr('下週有一場選拔,名單上還有一個空位。')])]]},
 {id:'scout2',car:['staff'],a:[18,30],w:s=>s.skill>.6?1.3:.3,do:(s,g)=>{to('ath',Tr('救援途中的滑行被拍下,獲邀參賽'))(s,g);s.fame+=6;},scene:()=>[['night','me scout',A(['scout',Tr('昨天那個受傷的人是我們贊助商的經理。他說你滑得比救護隊還快。')],['scout',Tr('下個月有場比賽,我幫你報名。')],[me,Tr('我只有工作用的舊雪板。')],['scout',Tr('雪板我們出。')])]]},
 {id:'cut',car:['ath'],a:[16,34],w:s=>s.skill<.35?2:.35,do:(s,g)=>{to('train',Tr('落選培訓隊,回到雪場自己練'))(s,g);},scene:()=>[['lodge','me coach',A(['coach',Tr('明年的名單沒有你。')],[me,Tr('差多少?')],['coach',Tr('零點四秒。你可以自己追回來。')])]]},
 {id:'cat',car:['coach'],a:[26,60],w:.5,do:to('staff',Tr('壓雪團隊缺人,去幫忙開壓雪機')),scene:()=>[['night','me boss',A(['boss',Tr('老師傅退休了,整座山沒有人會壓那條陡坡。')],[me,Tr('我白天教課,晚上可以來。')],['boss',Tr('那白天就別教了,先救這一季。')])]]},
 {id:'coach1',car:['staff'],a:[24,60],w:.9,do:to('coach',Tr('學員指名要你教,當上教練')),scene:()=>[['slope','me kid',A(['kid',Tr('上次是你把我從樹林裡帶出來的。')],['kid',Tr('我想學會自己滑出來,可以教我嗎?')],[me,Tr('先從怎麼停下來開始。')])]]},
 {id:'coach2',car:['shop'],a:[26,62],w:.6,do:to('coach',Tr('把店交給夥伴,回到雪道教課')),scene:()=>[['shop','me kid',A(['kid',Tr('你講得比我的教練還清楚。')],[me,Tr('那是因為你在店裡,不會摔倒。')],['',Tr('隔天,你把店交給夥伴,帶著那個學員上了山。')])]]},
 {id:'shop1',car:['coach','staff'],a:[26,60],w:.6,do:to('shop',Tr('頂下一間雪具店')),scene:()=>[['shop','me boss',A(['boss',Tr('我老了,這間店想找個懂雪板的人接。')],[me,Tr('我只懂怎麼用,不懂怎麼賣。')],['boss',Tr('懂怎麼用,就會賣了。')])]]},
 {id:'broke',car:['shop'],a:[26,64],w:.55,do:(s,g)=>{s.money=Math.round(s.money*.93);to('staff',Tr('暖冬讓雪具店虧損,回去開壓雪機'))(s,g);},scene:()=>[['paper','warm',A(['',Tr('那年冬天幾乎沒有下雪,倉庫裡的雪板一副也租不出去。')],[me,Tr('先把店關起來,回去壓雪還錢。')])]]},
 {id:'poach',car:['coach'],a:[26,60],w:.9,do:(s,g)=>{const k=g.where([...EU,...NA],.95);g.unlock(k);s.fame+=5;s.money+=60;g.log(Tr`學員奪牌,被挖角到${g.rn(k)}`);},scene:()=>[['podium','kid me',A(['kid',Tr('教練,我站上來了!')],['',Tr('領獎台旁邊,有人遞了一張名片給你,上面是另一個國家的雪場。')])]]},
 // chances and setbacks
 {id:'send',car:['ath','coach'],a:[17,45],w:1.3,do:(s,g)=>{const k=g.where(null,.95);g.unlock(k);g.log(Tr`被派往${g.rn(k)}`);},scene:()=>[['plane','me',A(['',Tr('通知來得很突然:下週出發,行李不要超過三十公斤。')],[me,Tr('雪板就佔了一半。')])]]},
 {id:'groomer',car:['staff'],a:[24,60],w:.8,do:(s,g)=>{const k=g.where(HOST,.9);g.unlock(k);s.money+=90;s.fame+=4;g.log(Tr`受邀整理${g.rn(k)}的比賽賽道`);},scene:()=>[['night','me boss',A(['boss',Tr('賽道總監點名要你。他說你壓的雪道,邊緣直得像用尺畫的。')],[me,Tr('那是因為我怕掉下去。')])]]},
 {id:'letter',w:.8,a:[12,60],once:1,if:s=>s.gp==='alive',do:(s,g)=>{s.skill=Math.min(1,s.skill+.05);g.log(Tr('收到爺爺的信'));},scene:()=>[['letter','',A([gp,Tr('我在電視上看到日本下大雪,你的雪板夠寬嗎?')],[gp,Tr('報紙又翻了一次,發現照片後排第三個人就是我。以前都沒跟你說。')])]]},
 {id:'award',a:[25,70],w:s=>s.fame>40?.9:.2,do:(s,g)=>{s.money+=120;s.fame+=4;g.log(Tr('獲選年度雪上運動人物'));},scene:()=>[['paper','award',A(['',Tr('你的名字登上了報紙。')],[me,Tr('爺爺如果看到,一定會把這一頁剪下來。')])]]},
 {id:'storm',a:[28,70],w:.7,if:s=>!!s.seen.mLost,do:(s,g)=>{s.money+=40;g.log(Tr('暴風雪中協助疏散遊客'));},scene:()=>[['night','me',A(['',Tr('暴風雪來得比預報快,纜車停了,山上還有三十幾個人。')],[me,Tr('跟著我的燈,一個接一個。')],['',Tr('最後一個人下山時,天已經亮了。')])]]},
 {id:'sponsor',car:['ath','shop','coach'],a:[18,55],w:s=>s.fame>22?1:.3,do:(s,g)=>{s.money+=110;g.log(Tr('簽下雪具品牌贊助'));},scene:()=>[['office','me boss',A(['boss',Tr('我們不找最快的人,找摔倒還會自己站起來的人。')],[me,Tr('那我應該合格。')])]]},
 {id:'thief',car:['shop'],a:[24,64],w:.5,do:(s,g)=>{s.money=Math.max(0,s.money-50);g.log(Tr('店裡的雪板被偷'));},scene:()=>[['shop','me',A(['',Tr('早上開門,牆上少了六副雪板。')],[me,Tr('起碼他們挑的是舊款。')])]]},
 {id:'partner',a:[32,64],w:(s,a)=>s.shares.length>=3||s.money<350?0:.7+s.fame*.016+(a>44?1.1:0),ask:g=>{const s=g.s,k=g.where(null,.6),v=p=>Math.round(s.money*p/10)*10,buy=p=>()=>{const x=v(p);s.money-=x;s.shares.push({k,v:Math.round(x*1.15),y:s.year});g.unlock(k);g.log(Tr`投資 ${money(x)},成為${g.rn(k)}的股東`);};return [[Tr`投入 ${money(v(.6))},買下較多股份`,buy(.6)],[Tr`投入 ${money(v(.3))},先試試看`,buy(.3)],[Tr('婉拒,專心做現在的工作'),()=>g.log(Tr('婉拒了入股邀請'))]];},scene:()=>[['office','me tycoon',A(['tycoon',Tr('我有錢,可是我不懂雪。董事會裡沒有一個人壓過雪道。')],['tycoon',Tr('你出一部分,我出大部分。每年的分紅照股份算。')])]]}];
EV.ending={id:'ending',end:1,do:(s,g)=>{s.un.push('hehuan');g.log(Tr('合歡山滑雪場重新開幕'));},scene:g=>[['letter','gov',A(['',Tr`${g.s.year} 年冬天,你收到一封從台灣寄來的信。`],['gov',Tr('合歡山的積雪已穩定多年。我們希望重新開設滑雪場,誠摯邀請您回來主持。')])],['living2','me grandkid badge',A(['grandkid',Tr('爺爺的爺爺,真的在那裡滑過雪嗎?')],[me,Tr('他說雪很重,可是看得到家的方向。')],[me,Tr('走吧,我們去看看。')]),'hero'],['gate','me grandkid',A(['',Tr('武嶺的風和當年一樣冷。新的纜車塔架旁邊,留著舊纜車站的水泥牆。')],['',Tr('你從外套內側拿出那枚徽章,別在胸前。')],[me,Tr('爺爺,我替你來滑這一趟。')])]]};
EV.credits=g=>[['gate2','me grandkid',A(['',Tr('滑到坡底,你回頭看了一眼。雪面上只有一道痕跡,旁邊很快又多了一道小的。')],['grandkid',Tr('可以再滑一次嗎?')],[me,Tr('當然,今天才剛開幕。')])],['paper','reopen',A(['',Tr('隔天的報紙上,是合歡山的雪坡,和一群笑著的人。')],['',Tr('有人把它折好,收進抽屜裡,留給下一個孩子。')])]];
export {EV};
// a whole life with a player of a given ability, for checking the balance: resolves to the ending year and the assets
export function run(seed,skill=.7,rest=.12){const g=new Saga(Saga.fresh({seed}));const s=g.s,R=()=>g.r();s.first={r:g.pick(TESTS),runs:[]};g.unlock(s.first.r);g.tested({score:cl(skill+(R()-.5)*.3,0,1)});const cars=[s.car];let t=0;g.begin();const by={};
  while(s.step!=='end'&&s.year<2110){while(s.q<2&&s.off.length&&R()>rest){const o=g.pick(s.off),q=cl(skill+(R()-.5)*.4,0,1),x={score:q};if(['trial','race','jump','oly'].includes(o.k)){x.rank=Math.max(1,Math.round((1-q)*(o.tier>2?26:16)*(.6+.8*R())));}if(['groom','rescue','haul'].includes(o.k))x.pieces=o.k==='haul'?3:1+Math.round(2*q);g.settle(o,x);t++;by[o.k]=(by[o.k]||0)+1;}
    for(const e of g.next()){if(e.end)break;const L=e.ask?.(g);if(L)g.pick(L)[1](s);e.do?.(s,g);}if(s.step==='end')break;if(cars[cars.length-1]!==s.car)cars.push(s.car);g.begin();if(s.year===2050)s.m50=s.money;}
  return {year:s.year,money:s.money,m50:s.m50,tasks:t,cars,un:s.un.length,oly:s.oly,shares:s.shares.length,by,seen:Object.keys(s.seen).length};}
export {TESTS,JP,AS,EU,NA};
