import {R} from './run.js';
import {LANES} from './road.js';
import {moverLane} from './course.js';
/** People with one thumb. They see late, forget, and get better. */
export const PEOPLE=Object.freeze({
 principiante:{aim:.80,noise:.10,see:.34,eyes:.80,far:11,turbo:.35},
 medio:{aim:.93,noise:.055,see:.22,eyes:.93,far:13,turbo:.75},
 bravo:{aim:1.0,noise:.02,see:.12,eyes:.992,far:16,turbo:1}
});
export class Pilot{
 constructor(run,kind='medio',seed=1){this.g=run;this.kind=kind;this.p=PEOPLE[kind]??PEOPLE.medio;this.s=(seed*2654435761)>>>0;for(let i=0;i<5;i++)this.n();this.wait=0;this.gas=true;this.look=0;this.aim=this.p.aim;}
 n(){this.s=(Math.imul(1664525,this.s)+1013904223)>>>0;return this.s/4294967296;}
 input(dt){
  const g=this.g,m=g.me,p=this.p,out={gas:this.gas,left:0,right:0,boost:false};
  if(this.kind==='sempre')return{gas:true,left:0,right:0,boost:false};
  this.wait-=dt;this.look-=dt;
  if(this.wait<=0){this.wait=p.see*.45;if(this.n()<.12)this.aim=p.aim+(this.n()-.5)*2*p.noise;
   let want=Infinity;for(let d=0;d<24;d+=.5){const l=g.limit(m.s+m.v*p.see*.5+d,m.lane);if(l<Infinity)want=Math.min(want,Math.sqrt((l*this.aim)**2+2*R.brake*.85*d));}
   this.gas=m.v<want;if(g.road.part(m.s).loop)this.gas=true;}
  if(this.kind==='fermo')return{...out,gas:this.gas};
  if(this.look<=0&&m.out<=0){this.look=p.see*(.8+this.n()*.6);
   const cost=l=>{let c=Math.abs(l-m.lane)*.9;const far=p.far;for(const t of g.course.things){const d=t.s-m.s;if(d<.3||d>far||g.used.has(t.id))continue;if(t.kind==='mover'){const at=moverLane(t,g.time+d/Math.max(4,m.v));if(Math.abs(at-l)<.75)c+=9*(1-d/far*.5);continue;}if(t.lane!==l)continue;if(this.n()>p.eyes&&d<6)continue;const w=1-d/far*.6;c+=t.kind==='solid'?12*w:t.kind==='crate'?(m.turbo>0?-2:7*w):t.kind==='energy'?-1.6*w:t.kind==='kick'?-1.8*w:t.kind==='fast'?(m.v>8.5?-2:3):0;}
    for(const k of g.course.closed)if(k.lane===l&&k.to>m.s+.2&&k.from-m.s<far)c+=12*(1-Math.max(0,k.from-m.s)/far*.6);
    for(const r of g.rivals)if(r.out<=0&&r.lane===l){const d=r.s-m.s;if(d>.7&&d<4&&r.v<m.v+.3)c+=2.2;if(Math.abs(d)<.7&&l!==m.lane)c+=m.v>r.v-.6?-2.5:3;}
    return c;};
   const now=cost(m.lane),best=[0,1,2].filter(l=>l!==m.lane).map(l=>[l,cost(l)]).sort((a,b)=>a[1]-b[1])[0],near=[m.lane+Math.sign(best[0]-m.lane),best[1]];
   const threat=g.rivals.some(r=>r.aim>0&&Math.abs(r.s-m.s)<.9);
   if(near&&(near[1]<now-.8||(threat&&near[1]<now+2&&this.n()<p.eyes)))out[near[0]<m.lane?'left':'right']=1;
   if(m.charge>=1&&m.turbo<=0&&this.n()<p.turbo){let bend=0;for(let d=0;d<18;d+=1)bend=Math.max(bend,Math.abs(g.road.value('bend',m.s+d)));if(bend<.03)out.boost=true;}}
  return out;
 }
}
