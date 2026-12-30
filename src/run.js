import {laneSide,LANES} from './road.js';
import {moverLane} from './course.js';
/** The whole run, without a screen: same input, same seed, same run. */
export const R=Object.freeze({top:11.2,turbo:16.4,push:1.25,turboPush:3.4,brake:6.6,slide:3.0,hill:5,grip:9.7,hop:.19,late:1.17,edge:.84,charge:2,turboTime:1.35,out:1.05,wave:8.5,waveEnd:9.9,leash:31});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dice=s=>()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};
export class Run{
 constructor(course,{seed=1,rivals=5,onEvent=()=>{}}={}){
  this.course=course;this.road=course.road;this.random=dice(seed*7919+17);this.onEvent=onEvent;this.time=0;this.status='run';this.style=0;this.used=new Set();
  this.me={s:6,v:0,lane:1,from:1,hop:0,since:9,load:0,charge:.35,turbo:0,out:0,shield:0,slide:0,gas:false,next:0};
  this.wave=-26;this.stats={hops:0,turbos:0,slides:0,crashes:0,hits:0,knocks:0,near:0,energy:0,fast:0};
  this.rivals=Array.from({length:rivals},(_,i)=>({id:i,s:9+i*3.2,v:0,lane:[0,2,1,0,2][i%5],from:[0,2,1,0,2][i%5],hop:0,out:0,pace:.985+.022*i,nerve:.5+.12*i,think:this.random(),aim:0}));
 }
 emit(type,more={}){this.onEvent({type,at:this.time,s:this.me.s,...more});}
 /** Fastest speed a rail allows here: the inside is shorter, and tighter. */
 limit(s,lane){const b=this.road.value('bend',s);if(Math.abs(b)<.02)return Infinity;const r=Math.max(1.2,1/Math.abs(b)-laneSide(lane)*Math.sign(b)),bank=Math.abs(this.road.value('bank',s));return Math.sqrt(R.grip*this.road.grip(s)*r)*(1+Math.min(.25,this.road.part(s).roll?0:bank*.55));}
 gone(s,lane){return this.course.closed.some(c=>c.lane===lane&&s>c.from&&s<c.to);}
 side(c){const k=c.hop>0?1-c.hop/R.hop:1,e=k*k*(3-2*k);return laneSide(c.from)+(laneSide(c.lane)-laneSide(c.from))*e;}
 crash(why){const m=this.me;if(m.shield>0||m.out>0)return false;m.out=R.out;m.v=0;m.load=0;m.turbo=0;m.slide=0;this.stats.crashes++;this.style=Math.max(0,this.style-150);this.emit('crash',{why});return true;}
 score(n,what){this.style+=n;this.emit('style',{n,what});}
 hopTo(dir){
  const m=this.me,to=m.lane+dir;if(m.out>0||to<0||to>=LANES)return false;if(m.hop>.06){m.next=dir;return false;}
  const other=this.rivals.find(r=>r.out<=0&&r.lane===to&&Math.abs(r.s-m.s)<.72);
  if(other){if(m.turbo>0||m.v>other.v-.8){other.out=2.6;other.v=0;this.stats.knocks++;m.charge=Math.min(R.charge,m.charge+.5);this.score(300,'spallata');this.emit('knock',{id:other.id,dir});}
   else{m.v*=.86;this.emit('bump',{id:other.id,dir});return false;}}
  m.from=m.left=m.lane;m.lane=to;m.hop=R.hop;m.since=0;this.stats.hops++;this.emit('hop',{dir});return true;
 }
 update(dt,input){
  if(this.status!=='run')return;this.time+=dt;const m=this.me,road=this.road;
  if(m.out>0){m.out-=dt;if(m.out<=0){m.out=0;m.v=6;m.shield=1.1;m.s+=.6;const free=[1,0,2].find(l=>!this.blocked(m.s,m.s+9,l))??1;m.lane=m.from=free;m.hop=0;this.emit('back');}}
  else this.drive(dt,input);
  this.others(dt);
  // Behind, the road falls to pieces: it hurries when far, holds its breath when close.
  const p=m.s/road.length,near=m.s-this.wave,pace=(R.wave+(R.waveEnd-R.wave)*p)*(near<7?.82:1);
  if(this.time>2.5)this.wave=Math.max(this.wave+pace*dt,m.s-R.leash);
  if(this.wave>m.s-.5){this.status='lost';this.emit('lost');}
  else if(m.s>=road.length-3){this.status='won';this.rank=1+this.rivals.filter(r=>r.s>m.s).length;this.emit('won',{rank:this.rank,time:this.time});}
 }
 drive(dt,input){
  const m=this.me,road=this.road,s0=m.s,was=m.gas;m.gas=!!input.gas;m.shield=Math.max(0,m.shield-dt);
  const dir=(input.right||0)-(input.left||0);if(dir)this.hopTo(Math.sign(dir));
  m.since+=dt;if(m.hop>0){m.hop=Math.max(0,m.hop-dt);if(m.hop<=0){m.from=m.lane;if(m.next){const n=m.next;m.next=0;this.hopTo(n);}}}
  if(input.boost&&m.turbo<=0){if(m.charge>=1){m.charge-=1;m.turbo=R.turboTime;this.stats.turbos++;this.emit('turbo');}else this.emit('empty');}
  const part=road.part(m.s),b=road.value('bend',m.s),lim=this.limit(m.s,m.lane),over=m.v/lim,pitch=road.value('pitch',m.s);
  m.over=over;const sliding=!m.gas&&over>R.edge&&m.v>4;
  if(sliding){
   if(was&&m.load>.3){this.score(80,"all'ultimo");m.charge=Math.min(R.charge,m.charge+.22);this.emit('late');}
   if(!m.slide){this.stats.slides++;this.emit('slide');}m.slide+=dt;m.charge=Math.min(R.charge,m.charge+(over-R.edge+.12)*1.25*dt);this.style+=60*dt;
  }else if(m.slide){m.slide=0;this.emit('grip');}
  const eff=over/(sliding?R.late:1);m.load=clamp(m.load+(eff>1?(eff-1)*5.4:-2.1)*dt,0,1);
  if(m.load>=1){if(this.crash('curva'))return;m.load=.6;}
  // Lifting the thumb always brakes, turbo included: there is a way out of every mistake.
  if(m.turbo>0&&!m.gas){m.turbo=0;this.emit('turbo-end');}
  if(m.turbo>0){m.turbo-=dt;m.v+=(R.turbo-m.v)*R.turboPush*dt;if(m.turbo<=0){m.turbo=0;this.emit('turbo-end');}}
  else if(m.gas)m.v+=(R.top-m.v)*(m.v>R.top?1.1:R.push)*dt;else m.v-=(sliding?R.slide:R.brake)*dt;
  if(!part.loop)m.v-=R.hill*Math.sin(pitch)*dt;m.v=Math.max(2.4,m.v);
  if(part.loop&&m.v<5.4&&Math.cos(pitch)<-.2&&this.crash('troppo piano'))return;
  m.s+=m.v*dt/Math.max(.55,1-b*this.side(m));
  this.touch(s0,m.s);
 }
 blocked(a,b,lane){return this.course.closed.some(c=>c.lane===lane&&c.to>a&&c.from<b)||this.course.things.some(t=>t.s>a&&t.s<b&&!this.used.has(t.id)&&(t.kind==='solid'||t.kind==='crate')&&t.lane===lane);}
 touch(a,b){
  const m=this.me;if(m.hop<=0&&this.gone(m.s,m.lane)&&this.crash('binario rotto'))return;
  for(const t of this.course.things){
   if(t.s>b+.6)break;if(t.s<a-.6||this.used.has(t.id))continue;
   if(t.kind==='mover'){if(Math.abs(t.s-b)<.4&&Math.abs(moverLane(t,this.time)*1-(this.side(m)/laneSide(2)+1))<.42){this.used.add(t.id);if(m.turbo>0){this.score(150,'sfondato');this.emit('smash',{id:t.id});}else if(this.crash('ostacolo'))return;}continue;}
   if(!(t.s>a&&t.s<=b))continue;const on=(m.hop>R.hop*.5?m.from:m.lane)===t.lane;
   if(!on){if((t.kind==='solid'||t.kind==='crate')&&m.since<.34&&m.left===t.lane){this.stats.near++;m.charge=Math.min(R.charge,m.charge+.1);this.score(50,'di un pelo');}continue;}
   this.used.add(t.id);
   if(t.kind==='energy'){m.charge=Math.min(R.charge,m.charge+.16);this.stats.energy++;this.emit('energy',{id:t.id});}
   else if(t.kind==='kick'){m.v=Math.min(R.turbo,m.v+2.2);this.emit('kick',{id:t.id});}
   else if(t.kind==='fast'){if(m.v>=9.3){m.v=Math.min(R.turbo,m.v+1.6);m.s+=1.5;this.stats.fast++;this.score(60,'scorciatoia');this.emit('fast',{id:t.id});}else{m.v*=.72;this.emit('slow',{id:t.id});}}
   else if(t.kind==='crate'){if(m.turbo>0){this.score(150,'sfondato');this.emit('smash',{id:t.id});}else if(m.shield<=0){this.stats.hits++;m.v*=.45;m.load=0;this.emit('hit',{id:t.id});}}
   else if(this.crash('muro'))return;
  }
 }
 others(dt){
  const m=this.me;
  for(const r of this.rivals){
   if(r.out>0){r.out-=dt;if(r.out<=0){r.out=0;r.v=6;}continue;}
   if(r.hop>0){r.hop=Math.max(0,r.hop-dt);if(r.hop<=0)r.from=r.lane;}
   const gap=r.s-m.s,help=clamp(1-gap*.0075,.90,1.13),lim=this.limit(r.s,r.lane)*(.93+.02*r.id),want=Math.min(R.top*r.pace*help,lim);
   r.v+=clamp(want-r.v,-7*dt,5.5*dt);r.s+=r.v*dt;r.think-=dt;
   // Same rail, nose to tail: nobody drives through anybody.
   if(m.out<=0&&r.lane===m.lane&&m.hop<=0&&r.hop<=0){const d=r.s-m.s;if(d>0&&d<.62&&m.v>r.v){if(m.turbo>0){r.out=2.6;r.v=0;this.stats.knocks++;this.score(300,'travolto');this.emit('knock',{id:r.id,dir:0});}else{m.v=r.v*.96;r.v=Math.min(R.top*1.05,r.v+.5);if(!r.touch)this.emit('push',{id:r.id});r.touch=1;}}else{r.touch=0;if(d<=0&&d>-.62&&r.v>m.v)r.v=m.v*.95;}}
   if(r.aim>0){r.aim-=dt;if(r.aim<=0){r.aim=0;if(m.out<=0&&Math.abs(r.lane-m.lane)===1&&Math.abs(r.s-m.s)<.8&&m.hop<=0&&m.shield<=0){m.v*=.72;m.load=Math.min(.95,m.load+.3);this.stats.hits++;this.emit('rammed',{id:r.id,dir:Math.sign(m.lane-r.lane)});}}continue;}
   if(r.think<=0){r.think=.22+this.random()*.25;const ahead=l=>this.blockedFor(r.s+.4,r.s+7.5,l)||this.rivals.some(o=>o!==r&&o.out<=0&&o.lane===l&&Math.abs(o.s-r.s)<1.1);
    if(m.out<=0&&m.shield<=0&&Math.abs(gap)<.8&&Math.abs(r.lane-m.lane)===1&&this.random()<r.nerve*.5){r.aim=.42;this.emit('threat',{id:r.id,dir:Math.sign(m.lane-r.lane)});continue;}
    const slow=gap<0&&gap>-3&&r.lane===m.lane;
    if(ahead(r.lane)||slow){const c=[r.lane-1,r.lane+1].filter(l=>l>=0&&l<LANES&&!ahead(l)&&!(l===m.lane&&Math.abs(gap)<1));if(c.length){r.from=r.lane;r.lane=c[Math.floor(this.random()*c.length)];r.hop=R.hop;}}}
  }
 }
 blockedFor(a,b,lane){return this.course.closed.some(c=>c.lane===lane&&c.to>a&&c.from<b)||this.course.things.some(t=>t.s>a&&t.s<b&&(t.kind==='solid'||t.kind==='crate')&&t.lane===lane);}
}
