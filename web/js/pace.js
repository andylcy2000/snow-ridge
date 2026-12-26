// Keeps the pictures coming evenly. The graphics card itself says how long it worked on one (the time between two pictures says little: it is the same
// whether the card was busy for 5 ms or for 16, and it also grows when the processor is late). If that is too long, fewer points are drawn and post.js
// enlarges them; only when that is not enough does the distance get less detail.
const STEPS=[[1,1],[.88,1],[.77,1],[.68,1],[.68,.8],[.59,.8],[.5,.8],[.5,.6]]; // [part of the width and height, detail]
const FULL=.90,GOAL=.80; // parts of the time there is for one picture: too slow, with the rest of the browser's work; room enough to go up again
// Which refreshes of the screen get a picture: at most 60 a second, whatever the screen can do (120 only for those who ask for it). A graphics chip inside the processor shares its power with it:
// drawing 144 pictures a second uses that up within seconds and both slow down to half their speed, and a big card gets hot and loud for something hardly
// anybody sees. On a screen that is no multiple of 60 the refresh nearest to the due time is taken, so the gaps differ by one refresh at most.
export class Beat{
  // want: 'low' = 30 a second, 'high' = 120, otherwise 60
  constructor(want){this.want=want;this.D=[];this.gap=1000/60;this.due=0;}
  // one picture in so many milliseconds; `calm`: another window is in front, so half as many will do
  get per(){return this.calm||this.want==='low'?1000/30:this.want==='high'?1000/120:1000/60;}
  // the same for a screen that cannot show so many
  get every(){return this.want==='high'?Math.max(this.per,Math.min(this.gap,1000/60)):this.per;}
  // true if this refresh gets a picture
  tick(now){const d=now-(this.l??now),T=this.per;this.l=now;if(d>1&&d<60)this.D.push(d);if(this.D.length>=60){this.gap=this.D.sort((a,b)=>a-b)[12];this.D=[];}
    // a screen of about this speed itself: every refresh, or now and then one would be left out
    if(this.gap>T*.94)return true;if(now+this.gap*.5<this.due)return false;this.due=Math.max(this.due+T,now+T-this.gap*.5);return true;}
  set(want,calm){this.want=want;this.calm=calm;}
  // the time a picture may take: the shortest gap there is
  get time(){return Math.max(this.want==='high'?1000/144:12.5,Math.min(1000/60,Math.max(1,Math.floor(this.per/this.gap+.06))*this.gap));}
}
export class Pace{
  constructor(gl,start=0){this.gl=gl;this.first=start;this.x=gl.getExtension('EXT_disjoint_timer_query_webgl2');this.i=start;this.q=null;this.g=0;this.n=0;this.am=0;this.wait=2000;this.t=0;this.time=this.per=1000/60;/* what there is for one, and from one to the next */}
  // new shaders and a new mountain: the first pictures are slow and say nothing about the ones to come
  rest(ms){this.t=performance.now()+ms;this.n=0;this.am=0;this.k=0;this.up=0;this.wait=2000;}
  get step(){return STEPS[this.i];}
  // nothing left to give up
  get last(){return this.i>=STEPS.length-1;}
  begin(){if(!this.x||this.q||this.off)return;this.q=this.gl.createQuery();this.gl.beginQuery(this.x.TIME_ELAPSED_EXT,this.q);this.open=true;}
  end(){if(this.open){this.gl.endQuery(this.x.TIME_ELAPSED_EXT);this.open=false;}}
  read(){const {gl,q}=this;if(!q||this.open||!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return;const v=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6,bad=gl.getParameter(this.x.GPU_DISJOINT_EXT);gl.deleteQuery(q);this.q=null;if(bad||!(v>0&&v<400)||this.skip-->0)return;this.g=this.n++?this.g+(v-this.g)*.12:v;}
  // how long a picture would take on step j; about a third of the work does not depend on the number of points
  guess(j){const a=STEPS[this.i],b=STEPS[j];return this.g*(.34*b[1]/a[1]+.66*(b[0]*b[0])/(a[0]*a[0]));}
  go(j,now){this.i=j;this.skip=6;/* the first pictures with new buffers take longer */this.t=now;this.n=0;this.am=0;this.k=0;return STEPS[j];}
  // called once per picture with the time since the last one; returns the new step if there is one
  tick(ms,now=performance.now()){this.read();if(ms>49)return null;/* a hitch, not the pace */this.am=this.am?this.am*.96+ms*.04:ms;const since=now-this.t;if(since<0){this.n=0;this.am=0;this.k=0;return null;}this.k=(this.k||0)+1;const last=STEPS.length-1;if(this.k<24||since<500)return null;
    if(this.x&&this.n<8)return null;const slow=this.x?this.g>FULL*this.time:this.am>this.per*1.116;
    if(slow&&this.i<last){if(this.up&&now-this.up<15000)this.wait=Math.min(60000,this.wait*2);this.up=0;let j=this.i+1;if(this.x&&j<last&&this.guess(j)>FULL*this.time)j++;return this.go(j,now);}
    if(!slow&&this.i>0&&since>this.wait&&(this.x?this.guess(this.i-1)<GOAL*this.time:this.am<this.per*1.044&&since>20000)){this.up=now;return this.go(this.i-1,now);}
    return null;}
}
