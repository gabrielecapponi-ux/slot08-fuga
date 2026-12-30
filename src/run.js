import {laneSide,LANES,GAP} from './road.js';
import {moverLane,fondoDi,pace} from './course.js';
import {auto,passo,limite,AUTO} from './dinamica.js';
/** The whole run, without a screen: same input, same seed, same run. */
export const R=Object.freeze({hop:.21,charge:2,turboTime:1.35,out:1.0,giro:1.35,attesa:2.7,scivola:.20,rientra:.11,wave:6.6,waveEnd:7.9,leash:40});
export const ALTRI=9;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dice=s=>()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};
/** Who else is on the grid. nerve: how readily he shoves; stile: how far over the limit he likes to drive. */
export const PILOTI=Object.freeze([
 {nome:'Kiro',stile:1.03,nerve:.9},{nome:'Vela',stile:.97,nerve:.3},{nome:'Brando',stile:1.01,nerve:.8},{nome:'Nives',stile:.96,nerve:.2},{nome:'Otto',stile:1.00,nerve:.5},
 {nome:'Zara',stile:1.045,nerve:.6},{nome:'Dino',stile:.95,nerve:.4},{nome:'Iris',stile:.99,nerve:.4},{nome:'Rocco',stile:1.02,nerve:1}]);
export class Run{
 /** livello: 0 easy, 1 hard. It follows how one has been doing (see livello.js). */
 constructor(course,{seed=1,rivals=ALTRI,livello=.35,attesa=R.attesa,mia={},onEvent=()=>{}}={}){
  this.course=course;this.road=course.road;this.random=dice(seed*7919+17);this.onEvent=onEvent;this.time=0;this.status='run';this.style=0;this.used=new Set();this.attesa=attesa;this.luci=0;this.livello=livello;
  this.mia={forte:1,presa:1,peso:1,...mia};
  this.me={...auto(0),s:8.6,lane:2,from:2,hop:0,since:9,charge:.35,turbo:0,out:0,shield:0,slide:0,punti:0,gradi:0,giro:0,gas:false,next:0,burn:0,urto:0};
  this.wave=-30;this.stats={hops:0,turbos:0,slides:0,crashes:0,spins:0,hits:0,knocks:0,near:0,energy:0,fast:0,jumps:0,tails:0,gradi:0,deriva:0};
  // Two rows of five; the player starts from the back, in the middle.
  const posti=[[13,2],[13,1],[13,3],[13,0],[13,4],[8.6,1],[8.6,3],[8.6,0],[8.6,4]];
  this.rivals=Array.from({length:rivals},(_,i)=>{const [s,lane]=posti[i]??[8.6-i,i%5],p=PILOTI[i%PILOTI.length];return{...auto(0),id:i,nome:p.nome,s:s-Math.abs(lane-2)*.22,lane,from:lane,hop:0,out:0,giro:0,turbo:0,stile:p.stile*(.865+.135*livello),nerve:p.nerve,forte:.90+.13*livello+.011*((i*5)%rivals),think:this.random(),aim:0,urto:0,scatto:this.random()*.22,slide:0};});
 }
 emit(type,more={}){this.onEvent({type,at:this.time,s:this.me.s,...more});}
 fondo(s){return fondoDi(this.road.part(s));}
 /** Fastest speed at which the tail still follows on this rail. */
 limit(s,lane){return limite(this.road,s,laneSide(lane),this.fondo(s));}
 gone(s,lane){return this.course.closed.some(c=>c.lane===lane&&s>c.from&&s<c.to);}
 side(c){const k=c.hop>0?1-c.hop/R.hop:1,e=k*k*(3-2*k);return laneSide(c.from)+(laneSide(c.lane)-laneSide(c.from))*e;}
 crash(why){const m=this.me;if(m.shield>0||m.out>0)return false;m.out=R.out;m.v=m.w=0;m.beta=m.om=0;m.h=m.vh=0;m.turbo=0;this.chiudi(false);this.stats.crashes++;this.style=Math.max(0,this.style-100);this.emit('crash',{why});return true;}
 score(n,what,more){this.style+=n;this.emit('style',{n,what,...more});}
 /** Round it goes: the tail passes the nose, speed is lost, the pin holds. */
 gira(c,mine){c.giro=R.giro;c.da=c.beta;c.verso=Math.sign(c.beta)||1;c.turbo=0;if(mine){this.chiudi(false);this.stats.spins++;this.emit('spin');}}
 giro(c,dt){c.giro-=dt;const k=1-Math.max(0,c.giro)/R.giro,e=1-(1-k)**2;c.beta=c.da+(c.verso*2*Math.PI-c.da)*e;c.v*=Math.exp(-2.3*dt);c.v=Math.max(1.2,c.v);c.s+=c.v*dt;c.scivola=c.v;if(c.giro<=0){c.giro=0;c.beta=c.om=0;c.w=c.v;c.scivola=0;c.shield=.7;}}
 hopTo(dir){
  const m=this.me,to=m.lane+dir;if(m.out>0||m.giro>0||to<0||to>=LANES)return false;if(m.hop>.07){m.next=dir;return false;}
  const other=this.rivals.find(r=>r.out<=0&&r.lane===to&&Math.abs(r.s-m.s)<.76);
  if(other){if(m.turbo>0||m.v>other.v-.8)this.fuori(other,dir,'spallata');else{m.v*=.9;this.emit('bump',{id:other.id,dir});return false;}}
  m.from=m.left=m.lane;m.lane=to;m.hop=R.hop;m.since=0;this.stats.hops++;this.emit('hop',{dir});return true;
 }
 fuori(r,dir,what){r.out=2.4;r.v=r.w=0;r.beta=r.om=0;r.giro=0;this.stats.knocks++;this.me.charge=Math.min(R.charge,this.me.charge+.4);this.score(300,what);this.emit('knock',{id:r.id,dir});}
 update(dt,input){
  if(this.status!=='run')return;const m=this.me,road=this.road;
  if(this.attesa>0)return this.griglia(dt,input);
  this.time+=dt;
  if(m.out>0){m.out-=dt;if(m.out<=0){m.out=0;m.v=m.w=6;m.shield=1.3;m.s+=.6;const free=[2,1,3,0,4].sort((a,b)=>Math.abs(a-m.lane)-Math.abs(b-m.lane)).find(l=>!this.blocked(m.s,m.s+9,l))??2;m.lane=m.from=free;m.hop=0;this.emit('back');}}
  else this.drive(dt,input);
  this.others(dt);
  // Behind, the road falls to pieces: it hurries when far, holds its breath when close.
  const p=m.s/road.length,near=m.s-this.wave,pace=(R.wave+(R.waveEnd-R.wave)*p)*(.88+.24*this.livello)*(near<8?.72:1);
  if(this.time>3)this.wave=Math.max(this.wave+pace*dt,m.s-R.leash);
  if(this.wave>m.s-.5){this.status='lost';this.emit('lost');}
  else if(m.s>=road.length-3){this.status='won';this.rank=1+this.rivals.filter(r=>r.s>m.s).length;this.chiudi(true);this.emit('won',{rank:this.rank,time:this.time});}
 }
 /** Three lights. Hold the gas and the tyres burn; catch the last light and the car shoots away. */
 griglia(dt,input){
  const m=this.me,prima=this.attesa;this.attesa-=dt;for(const [k,t] of [[1,2.4],[2,1.6],[3,.8]])if(prima>t&&this.attesa<=t){this.luci=k;this.emit('luce',{n:k});}
  m.gas=!!input.gas;m.burn=m.gas?m.burn+dt:0;m.w+=((m.gas?9.5:0)-m.w)*Math.min(1,dt*5);m.pattina=m.w;
  for(const r of this.rivals)r.w=2+3*Math.max(0,Math.sin(this.attesa*9+r.id*2));
  if(this.attesa<=0){this.attesa=0;this.luci=4;this.emit('via');if(m.gas){if(m.burn<.55){m.v=3.4;m.charge=Math.min(R.charge,m.charge+.35);this.score(150,'partenza');}else this.score(60,'sgommata');}}
 }
 drive(dt,input){
  const m=this.me,road=this.road,s0=m.s;m.gas=!!input.gas;m.shield=Math.max(0,m.shield-dt);m.urto=Math.max(0,m.urto-dt);
  if(m.giro>0){this.giro(m,dt);this.touch(s0,m.s);return;}
  const dir=(input.right||0)-(input.left||0);if(dir)this.hopTo(Math.sign(dir));
  m.since+=dt;if(m.hop>0){m.hop=Math.max(0,m.hop-dt);if(m.hop<=0){m.from=m.lane;if(m.next){const n=m.next;m.next=0;this.hopTo(n);}}}
  if(input.boost&&m.turbo<=0){if(m.charge>=1){m.charge-=1;m.turbo=R.turboTime;this.stats.turbos++;this.emit('turbo');}else this.emit('empty');}
  // Lifting the thumb always brakes, turbo included: there is a way out of every mistake.
  if(m.turbo>0){m.turbo-=dt;if(!m.gas||m.turbo<=0){m.turbo=0;this.emit('turbo-end');}}
  const part=road.part(m.s),side=this.side(m),f=fondoDi(part),aria=m.h>0;let botta=0;
  for(let k=0;k<2;k++)botta=Math.max(botta,passo(m,road,m.s,side,f,{gas:m.gas?1:0,turbo:m.turbo>0,grip:this.mia.presa*(this.mia.casa?.includes(part.fondo??'legno')?1.04:1),forte:this.mia.forte},dt/2));
  if(!aria&&m.h>0&&!part.loop&&!part.roll)this.emit('air');if(botta>.25){this.stats.jumps++;this.emit('land',{botta});if(botta>1)this.score(80,'volo');}
  if((part.loop||part.roll)&&(m.v<1.3||m.h>.34)&&this.crash('troppo piano'))return;
  this.deriva(dt,part);if(m.giro>0||m.out>0)return;
  m.over=m.v/this.limit(m.s,m.lane);m.s+=m.v*dt/Math.max(.45,1-road.value('bend',m.s)*side);
  this.touch(s0,m.s);
 }
 /** The slide is the heart of it: wide, long and clean is worth turbo and points. */
 deriva(dt,part){
  const m=this.me,a=Math.abs(m.beta);if(a>1.48){this.gira(m,true);return;}if(part.loop||part.roll)return;
  if(a>R.scivola&&m.v>3.2){if(!m.slide){this.stats.slides++;m.punti=0;m.gradi=0;this.emit('slide');}m.slide+=dt;m.quieta=0;m.punti+=a*m.v*22*dt;m.gradi=Math.max(m.gradi,a*180/Math.PI);m.charge=Math.min(R.charge,m.charge+a*m.v*.085*dt);this.stats.deriva+=dt;}
  else if(m.slide&&a<R.rientra){m.quieta=(m.quieta??0)+dt;if(m.quieta>.12)this.chiudi(true);}
 }
 chiudi(pulita){const m=this.me;if(!m.slide)return;const n=Math.round(m.punti/10)*10,g=Math.round(m.gradi);this.stats.gradi=Math.max(this.stats.gradi,g);m.slide=0;m.quieta=0;if(pulita&&n>=50){this.style+=n;this.emit('deriva',{n,gradi:g});}else this.emit('grip');}
 blocked(a,b,lane){return this.course.closed.some(c=>c.lane===lane&&c.to>a&&c.from<b)||this.course.things.some(t=>t.s>a&&t.s<b&&!this.used.has(t.id)&&(t.kind==='solid'||t.kind==='crate')&&t.lane===lane);}
 touch(a,b){
  const m=this.me;if(m.hop<=0&&m.h<.05&&this.gone(m.s,m.lane)&&this.crash('binario rotto'))return;
  for(const t of this.course.things){
   if(t.s>b+.6)break;if(t.s<a-.6||this.used.has(t.id))continue;
   if(t.kind==='mover'){if(Math.abs(t.s-b)<.4&&Math.abs(moverLane(t,this.time)-(this.side(m)/GAP+(LANES-1)/2))<.42){this.used.add(t.id);if(m.turbo>0){this.score(150,'sfondato');this.emit('smash',{id:t.id});}else if(m.shield<=0){this.stats.hits++;m.v*=.5;m.w=m.v;m.om+=(this.random()<.5?-1:1)*3.2;this.emit('hit',{id:t.id});}}continue;}
   if(!(t.s>a&&t.s<=b))continue;const on=(m.hop>R.hop*.5?m.from:m.lane)===t.lane;
   if(!on){if((t.kind==='solid'||t.kind==='crate')&&m.since<.34&&m.left===t.lane){this.stats.near++;m.charge=Math.min(R.charge,m.charge+.1);this.score(50,'di un pelo');}continue;}
   this.used.add(t.id);
   if(t.kind==='energy'){m.charge=Math.min(R.charge,m.charge+.16);this.stats.energy++;this.emit('energy',{id:t.id});}
   else if(t.kind==='kick'){m.v=Math.min(AUTO.turboTop,m.v+2.2);m.w=Math.max(m.w,m.v);this.emit('kick',{id:t.id});}
   else if(t.kind==='fast'){if(m.v>=8.8){m.v=Math.min(AUTO.turboTop,m.v+1.6);m.w=Math.max(m.w,m.v);m.s+=1.5;this.stats.fast++;this.score(60,'scorciatoia');this.emit('fast',{id:t.id});}else{m.v*=.8;this.emit('slow',{id:t.id});}}
   else if(t.kind==='crate'){if(m.turbo>0){this.score(150,'sfondato');this.emit('smash',{id:t.id});}else if(m.shield<=0){this.stats.hits++;m.v*=.62;m.w=m.v;this.emit('hit',{id:t.id});}}
   else if(this.crash('muro'))return;
  }
 }
 others(dt){
  const m=this.me;
  for(const r of this.rivals){
   if(r.out>0){r.out-=dt;if(r.out<=0){r.out=0;r.v=r.w=6;}continue;}
   r.urto=Math.max(0,r.urto-dt);if(r.giro>0){this.giro(r,dt);continue;}
   if(r.scatto>0&&(r.scatto-=dt)>0)continue;
   if(r.hop>0){r.hop=Math.max(0,r.hop-dt);if(r.hop<=0)r.from=r.lane;}
   const gap=r.s-m.s,help=clamp(1-gap*.0065,.88,1.12),side=this.side(r),part=this.road.part(r.s),want=Math.min(AUTO.top*r.forte*help,pace(this.course,r.s+r.v*.10,r.lane)*r.stile*(.94+.06*help));
   if(r.turbo>0){r.turbo-=dt;}else if(gap<-5&&r.think<.03&&this.random()<.05+.1*this.livello&&pace(this.course,r.s+12,r.lane)>15)r.turbo=.9;
   r.gas=part.loop||part.roll||r.v<want;passo(r,this.road,r.s,side,fondoDi(part),{gas:r.gas?1:0,turbo:r.turbo>0,forte:r.forte},dt);
   if(part.loop||part.roll){r.v=Math.max(r.v,4.5);r.h=0;r.vh=0;}else if(r.time===undefined&&this.time>2)r.v=Math.max(r.v,1.5);
   r.slide=Math.abs(r.beta)>R.scivola?r.slide+dt:0;if(Math.abs(r.beta)>1.48){this.gira(r,false);continue;}
   r.s+=r.v*dt/Math.max(.45,1-this.road.value('bend',r.s)*side);r.think-=dt;
   this.contatto(r);if(r.out>0)continue;
   if(r.aim>0){r.aim-=dt;if(r.aim<=0){r.aim=0;if(m.out<=0&&m.giro<=0&&Math.abs(r.lane-m.lane)===1&&Math.abs(r.s-m.s)<.85&&m.hop<=0&&m.shield<=0){const d=Math.sign(m.lane-r.lane);m.v*=.86;m.om-=d*3.4;this.stats.hits++;this.emit('rammed',{id:r.id,dir:d});}}continue;}
   if(r.think<=0){r.think=.22+this.random()*.25;const ahead=l=>this.blockedFor(r.s+.4,r.s+7.5,l)||this.rivals.some(o=>o!==r&&o.out<=0&&o.lane===l&&o.s-r.s>-1&&o.s-r.s<1.4&&o.v<r.v+.6);
    if(this.time>6&&m.out<=0&&m.giro<=0&&m.shield<=0&&Math.abs(gap)<.8&&Math.abs(r.lane-m.lane)===1&&this.random()<r.nerve*(.12+.45*this.livello)){r.aim=.5;this.emit('threat',{id:r.id,dir:Math.sign(m.lane-r.lane)});continue;}
    const slow=gap<0&&gap>-3&&r.lane===m.lane,vai=l=>pace(this.course,r.s+7,l);
    if(ahead(r.lane)||slow||this.random()<.16){const c=[r.lane-1,r.lane+1].filter(l=>l>=0&&l<LANES&&!ahead(l)&&!(l===m.lane&&Math.abs(gap)<1.1));if(c.length){const best=c.sort((a,b)=>vai(b)-vai(a))[0];if(ahead(r.lane)||slow||vai(best)>vai(r.lane)+.15){r.from=r.lane;r.lane=best;r.hop=R.hop;}}}}
  }
  // Among themselves too: nobody drives through anybody.
  for(const r of this.rivals)for(const o of this.rivals)if(o!==r&&o.lane===r.lane&&o.out<=0&&r.out<=0){const d=o.s-r.s;if(d>0&&d<.82&&r.v>o.v){r.v=o.v*.97;r.w=Math.min(r.w,r.v);}}
 }
 contatto(r){
  const m=this.me;if(m.out>0||m.hop>0||r.hop>0||m.giro>0)return;const d=r.s-m.s;
  // Same rail, nose to tail.
  if(r.lane===m.lane){if(d>0&&d<.82&&m.v>r.v){if(m.turbo>0)this.fuori(r,0,'travolto');else{m.v=r.v*.97;m.w=Math.min(m.w,m.v);r.v=Math.min(AUTO.top*1.05,r.v+.5);if(!r.touch)this.emit('push',{id:r.id});r.touch=1;}}else{r.touch=0;if(d<=0&&d>-.82&&r.v>m.v){r.v=m.v*.96;r.w=Math.min(r.w,r.v);}}return;}
  // Side by side: a tail that swings wide sweeps the next rail.
  if(Math.abs(r.lane-m.lane)!==1||Math.abs(d)>.8)return;const verso=Math.sign(r.lane-m.lane);
  if(m.urto<=0&&m.v>4&&-Math.sign(m.beta)===verso&&Math.abs(m.beta)>.42){m.urto=.8;r.om-=verso*(3+4*Math.abs(m.beta));r.v*=.86;m.om+=verso*1.6;this.stats.tails++;m.charge=Math.min(R.charge,m.charge+.15);this.score(150,'codata');this.emit('codata',{id:r.id,dir:verso});}
  else if(r.urto<=0&&m.shield<=0&&r.v>4&&-Math.sign(r.beta)===-verso&&Math.abs(r.beta)>.5){r.urto=1.2;m.om+=verso*2.2;m.v*=.95;r.om-=verso*1.6;this.emit('rammed',{id:r.id,dir:-verso});}
 }
 blockedFor(a,b,lane){return this.course.closed.some(c=>c.lane===lane&&c.to>a&&c.from<b)||this.course.things.some(t=>t.s>a&&t.s<b&&(t.kind==='solid'||t.kind==='crate')&&t.lane===lane);}
}
