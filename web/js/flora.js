// Which trees grow at which resort. Each entry: conifers low|high, broadleaves low|high (kind + weight),
// the two heights between which the lower mix turns into the upper one, and o: extras
//   min, max   least and largest share of conifers (the maps only know "tree" and an estimate from the photograph)
//   top        share of the conifers that gives way to broadleaves just under the treeline
//   s          size of all trees
const O={},J=['niseko','happo','nozawa','zao','furano','rusutsu','appi','naeba','shiga','myoko','gala','tsugaike','teine','kiroro','tomamu','fuji'];
const T={
  // Hokkaido: Sakhalin fir and planted larch below, oak and white birch, then Erman birch by itself up to the treeline
  niseko:['fir8 larch2|fir','oak5 birch5|pale9 birch1',350,700,{min:.06}],
  kiroro:['fir8 larch2|fir','oak5 birch5|pale9 birch1',500,850,{min:.10}],
  teine:['fir8 larch2|fir','oak6 birch4|pale8 birch2',350,750,{min:.15}],
  rusutsu:['fir6 larch4|fir','oak4 birch6|pale8 birch2',450,800,{min:.10}],
  furano:['fir7 larch3|fir','oak4 birch6|pale8 birch2',500,900],
  tomamu:['fir6 larch4|fir8 larch2','oak4 birch6|pale8 birch2',650,1000],
  // the snow side of Honshu: beech, with cedar below and Maries' fir above; larch and white birch on the plateaus
  appi:['larch4 fir6|fir','birch4 pale4 oak2|pale8 birch2',850,1150],
  zao:['fir|fir','pale6 oak4|pale8 birch2',900,1300,{juhyo:1}],
  happo:['fir7 larch3|fir','oak3 pale7|pale8 birch2',900,1450,{min:.24}],
  tsugaike:['fir7 larch3|fir','oak3 pale7|pale8 birch2',900,1450,{min:.25}],
  nozawa:['fir|fir','oak3 pale7|pale',700,1100,{min:.10}],
  myoko:['larch5 fir5|fir8 larch2','birch6 oak4|pale8 birch2',850,1350,{min:.20}],
  shiga:['larch5 fir5|fir','birch8 oak2|pale5 birch5',1450,1800],
  naeba:['larch4 fir6|fir','oak3 pale7|pale7 birch3',1000,1500],
  gala:['fir|fir','oak2 pale6 birch2|pale8 birch2',500,900,{min:.28}],
  fuji:['fir7 larch3|larch6 fir4','oak2 pale5 birch3|birch',1700,2350,{min:.36}],
  // Taiwan: Yushan pine and hemlock-spruce forest below, Taiwan fir above
  hehuan:['pine5 fir5|fir','oak5 pale5|oak5 pale5',2300,2900],
  // Korea: Mongolian oak with red pine and planted larch; firs and yews on the crest of Deogyusan
  pyeongchang:['pine5 larch5|larch5 fir5','oak8 pale2|oak7 birch3',900,1250,{min:.28,s:.86}],
  high1:['pine4 larch6|larch6 fir4','oak8 pale2|oak7 birch3',900,1250,{min:.28,s:.86}],
  muju:['pine7 larch3|fir8 pine2','oak8 pale2|oak8 pale2',900,1350,{min:.28,s:.86}],
  // China: birch with larch
  chongli:['larch7 pine3|larch8 fir2','aspen8 oak2|aspen',1700,2000,{min:.12}],
  jiangjun:['larch6 fir4|larch7 fir3','aspen6 oak4|aspen',1000,1500,{min:.20,s:.62}],
  gulmarg:['pine6 fir4|fir9 pine1','oak|mbirch',2650,3000,{min:.9,top:.6}],
  // the Alps: spruce; larch and stone pine take over towards the treeline, most of all in the dry inner valleys
  zermatt:['larch6 fir4|larch6 arolla4','birch|birch',1650,2050,{min:.85}],
  verbier:['fir8 larch2|larch5 fir3 arolla2','oak6 pale4|birch',1300,1800,{min:.7}],
  chamonix:['fir9 larch1|larch5 fir4 arolla1','oak6 pale4|birch',1300,1800,{min:.7}],
  wengen:['fir|fir8 arolla2','oak6 pale4|birch',1300,1850,{min:.7}],
  stanton:['fir|fir6 arolla3 larch1','oak6 pale4|birch',1500,1850,{min:.75}],
  alpedhuez:['fir9 larch1|fir6 larch2 arolla2','oak5 pale5|birch',1300,1750,{min:.5}],
  courchevel:['fir|fir7 arolla3','oak6 pale4|birch',1500,1950,{min:.75}],
  avoriaz:['fir|fir','oak5 pale5|birch',1200,1700,{min:.65}],
  cortina:['fir7 larch3|larch5 fir3 arolla2','pale|birch',1450,1900,{min:.85}],
  // Etna: laricio pine, and the birch that grows nowhere else
  etna:['pine|pine','oak5 pale5|aspen',1300,1650,{min:.55}],
  narvik:['fir|fir','mbirch|mbirch',100,300,{min:.02,max:.05}],
  // the Rockies: lodgepole pine and aspen below, slender subalpine fir and Engelmann spruce above
  jackson:['pine6 fir4|spire8 pine2','aspen|aspen',2150,2600,{min:.6}],
  bigsky:['pine8 fir2|spire6 pine4','aspen|aspen',2300,2700,{min:.85}],
  vail:['pine6 spire4|spire','aspen|aspen',2750,3100],
  snowmass:['spire7 fir3|spire','aspen|aspen',2750,3150],
  alta:['fir6 spire4|spire9 pine1','aspen|aspen',2550,2900,{min:.5}],
  palisades:['pine5 fir5|fir7 spire3','aspen|aspen',1950,2400,{min:.95}],
  whistler:['fir|spire7 fir3','oak|oak',950,1500,{min:.92}],
  // the southern beeches: bare lenga above, evergreen coihue only near the lake
  catedral:['ever8 pine2|ever','pale|pale6 mbirch4',1050,1200,{min:0,max:.30,top:.95}],
  treble:['ever|ever','ever|mbirch',750,1050,{s:.72}],
  valle:['ever|ever','ever|ever',2000,2500,{s:.30}]};
const parse=s=>{const L=s.split(' ').map(q=>{const m=/^([a-z]+)(\d*)$/.exec(q);return [m[1],+(m[2]||10)];}),S=L.reduce((a,q)=>a+q[1],0);return L.map(q=>[q[0],q[1]/S]);};
const def=['fir|fir','oak3 pale7|oak3 pale7',500,1500];
export function flora(key,low){ // {con:[low,high],leaf:[low,high],z0,z1,min,max,top,s,cherry,kinds}
  const t=key==='yangming'?['fir|fir','ever|ever',500,900]:T[key]||def,o=t[4]||O,two=s=>s.split('|').map(parse),f={con:two(t[0]),leaf:two(t[1]),z0:t[2],z1:t[3],min:o.min??.30,max:o.max??1,top:o.top||0,s:o.s||1,cherry:J.includes(key),juhyo:!!o.juhyo},K=new Set(['fir']);
  if(low){f.leaf=two('ever|ever');f.min=0;}
  for(const m of[...f.con,...f.leaf])for(const [k] of m)K.add(k);if(f.juhyo)K.add('juhyo');if(key==='yangming')K.add('grass');if(f.cherry)K.add('cherry');f.kinds=[...K];
  // what the woods look like from far away, where they are only a colour on the ground
  const sh=(M,k)=>(M[0].concat(M[1])).reduce((a,q)=>a+(q[0]===k?q[1]/2:0),0);f.larch=sh(f.con,'larch');f.white=sh(f.leaf,'birch')+sh(f.leaf,'aspen')+sh(f.leaf,'mbirch')*.6;f.green=sh(f.leaf,'ever');return f;
}
// one kind out of a mix: u 0..1, t how far up between the two heights
export function pick(M,t,u){const a=M[0],b=M[1];let s=0;for(const [k,w] of a){s+=w*(1-t);if(u<s)return k;}for(const [k,w] of b){s+=w*t;if(u<s)return k;}return (t>.5?b:a)[0][0];}
