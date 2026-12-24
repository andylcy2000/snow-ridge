// How well a run was skied: clean edges, even rhythm, speed kept in hand. Three marks out of 100, a total and one thing to try next.
import {Tr} from './i18n.js';
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const WORD=n=>n>=88?Tr('大師級'):n>=75?Tr('行家'):n>=60?Tr('熟練'):n>=42?Tr('進步中'):Tr('起步');
export class Judge{
  constructor(){Object.assign(this,{t:0,cw:0,cs:0,edge:0,L:0,R:0,side:0,t0:0,flat:0,T:[],turns:0,over:0,wob:0,slow:0,v1:0,v2:0,hard:0,b0:0});}
  step(dt,ph){
    if(ph.crash>0||!ph.grounded||ph.rail){this.side=0;return;}const v=ph.speed,e=ph.edge,a=Math.abs(e);if(v<1.5&&this.t<2)return;this.t+=dt;
    this.v1+=v*dt;this.v2+=v*v*dt;if(v<2.5)this.slow+=dt;const m=ph.vmax||27;if(v>m*.86)this.over+=dt*cl((v/m-.86)/.14,.25,1);this.wob+=(1-ph.bal)*dt;
    /* one long press or a few quick dabs count once */if(ph.brk>.5&&v>13){if(this.b0<=0)this.hard++;this.b0=1.6;}else this.b0-=dt;
    // skis that point where they travel leave a line; skis pushed sideways scrape
    if(a>.22&&v>4&&ph.brk<.3){const w=dt*a;this.cw+=w;this.cs+=w*cl(1-(Math.abs(ph.slip)-.07)/.27);}
    // one turn lasts from edge to edge; a long straight stretch ends the chain
    if(a>.2&&v>2.5){this.edge+=dt;e>0?this.R+=dt:this.L+=dt;const s=Math.sign(e);if(s!==this.side){if(this.side&&this.t-this.t0>.3){this.turns++;this.T.push(this.t-this.t0);}else if(!this.side)this.T.push(0);this.side=s;this.t0=this.t;}this.flat=0;}
    else if((this.flat+=dt)>1.3&&this.side){this.turns++;this.side=0;}
  }
  // null where there is too little to judge
  end(run){const t=this.t;if(t<12||run.c.L<150)return null;const mean=this.v1/t,cv=Math.sqrt(Math.max(0,this.v2/t-mean*mean))/Math.max(1,mean);
    const clean=this.cw>.3?this.cs/this.cw:0,share=cl(this.edge/t/.55);let q=0,n=0;for(let i=1;i<this.T.length;i++)if(this.T[i]>0&&this.T[i-1]>0){q+=Math.abs(Math.log(this.T[i]/this.T[i-1]));n++;}
    const even=n>1?1-cl((q/n-.12)/.80):0,sum=this.L+this.R,sym=sum?1-cl((Math.abs(this.L-this.R)/sum-.10)/.60):0,few=cl(this.turns/Math.max(4,Math.min(14,run.c.L/110)));
    const over=this.over/t,wob=this.wob/t,slow=cl(this.slow/t-.08),falls=run.crash||0,back=run.rs||0;
    const carve=Math.round(100*cl((.22+.78*clean)*(.35+.65*few))),rhythm=Math.round(100*cl((.48*even+.20*sym+.32*share)*(.4+.6*few))),speed=Math.round(100*cl(1-1.5*over-1.1*wob-.17*falls-.10*back-.35*cl((cv-.34)/.4)-.9*slow-Math.min(.24,.04*Math.max(0,this.hard-2))));
    const total=Math.round(.36*carve+.32*rhythm+.32*speed);
    const D=[[.36*(100-carve),()=>few<.5?Tr('多轉幾個彎。連續的弧線比直衝更能練到用刃。'):clean<.5?Tr('轉彎時按住 W,讓板子立起來走弧線,少一點側滑。'):Tr('弧線已經出來了。入彎早一點立刃,出彎前別急著推板尾。')],
      [.32*(100-rhythm),()=>few<.6||share<.5?Tr('整趟幾乎都在直衝。試著左右各數兩拍,把彎連起來。'):sym<.5?this.L>this.R?Tr('左彎比右彎長很多。右彎也多撐一下,左右一樣長。'):Tr('右彎比左彎長很多。左彎也多撐一下,左右一樣長。'):even<.5?Tr('彎的長短差很多。心裡數拍子,每個彎用一樣的時間。'):Tr('彎與彎之間別停在平板上,一放刃就接下一個彎。')],
      [.32*(100-speed),()=>falls?Tr('摔倒前速度都已經太快。陡的地方把彎畫圓一點,用轉彎來減速。'):over>.12?Tr('速度常常貼著極限。彎多畫半拍,讓板子橫過坡面再放。'):slow>.1?Tr('停下來的時間有點多。先看好前面三個彎再出發。'):this.hard>3?Tr('急煞太多次。提早轉彎控速,就不用踩死煞車。'):wob>.15?Tr('穩定度常常往下掉。換刃慢一點,先站穩再加速。'):Tr('速度忽快忽慢。每個彎都收到差不多的速度再接下一個。')]].sort((a,b)=>b[0]-a[0]);
    return {total,carve,rhythm,speed,turns:this.turns,tip:total>=92?Tr('這一趟很完整。換一條更陡的雪道,看看還能不能滑成這樣。'):D[0][1]()};}
}
export const sheet=(q,o,nb)=>`<div class="rate"><p><b>${q.total}</b><span>${Tr('滑行評價')}<small>${WORD(q.total)}${nb?Tr(',個人最佳'):Tr`,最佳 ${o}`}</small></span></p>${[[Tr('刻滑品質'),q.carve],[Tr('節奏'),q.rhythm],[Tr('控速'),q.speed]].map(([n,v])=>`<div><span>${n}</span><i><u style="width:${v}%"></u></i><em>${v}</em></div>`).join('')}<p class="tp">${q.tip}</p></div>`;
