/** Sound of the run: engine, rolling, wind, tyres, and what happens. */
const A='../../slot08-ignition/assets/audio54/',LOOPS=['motore-basso','motore-medio','motore-alto','rotolamento','vento','stridio','raschio'],SHOTS=['turbo','urto-leggero','urto-forte','urto-enorme','sgommata','esplosione','folla-ooh'];
/** How each road sounds under the wheels: brightness and loudness. */
const ROAD={cameretta:[900,.5],davanzale:[2600,.42],grondaia:[5200,.62],giardino:[420,.75],serra:[6800,.40],garage:[1500,.7],citta:[1900,.45]};
export class Suono{
 constructor(){this.ready=false;this.on=true;}
 async start(){
  if(this.context){this.context.resume?.();return;}
  const c=this.context=new (window.AudioContext||window.webkitAudioContext)();this.out=c.createGain();this.out.gain.value=.8;const lim=c.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=9;this.out.connect(lim).connect(c.destination);
  const get=async n=>{try{const r=await fetch(new URL(A+n+'.mp3',import.meta.url));return await c.decodeAudioData(await r.arrayBuffer());}catch{return null;}};
  const names=[...LOOPS,...SHOTS,'musica-gara'],list=await Promise.all(names.map(get));this.b=Object.fromEntries(names.map((n,i)=>[n,list[i]]));
  this.l={};for(const n of LOOPS){if(!this.b[n])continue;const s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=this.b[n];s.loop=true;g.gain.value=0;f.type='lowpass';f.frequency.value=18000;s.connect(f).connect(g).connect(this.out);s.start();this.l[n]={s,g,f};}
  if(this.b['musica-gara']){const s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=this.b['musica-gara'];s.loop=true;f.type='lowpass';f.frequency.value=9000;g.gain.value=.26;s.connect(f).connect(g).connect(this.out);s.start();this.music={s,g,f};}
  this.ready=true;
 }
 to(p,v,k=.05){p.setTargetAtTime(v,this.context.currentTime,k);}
 frame(run,place,alive){
  if(!this.ready)return;const m=run.me,v=alive&&m.out<=0?m.v:0,k=Math.min(1.35,v/11),on=alive?1:0,G=(n,x,r)=>{const l=this.l[n];if(!l)return;this.to(l.g.gain,x*on);if(r)this.to(l.s.playbackRate,r);};
  const gas=m.gas?1:.55,giri=Math.min(1.35,(alive&&m.out<=0?(m.w??m.v):0)/11),rev=.72+giri*.62+(m.turbo>0?.22:0)-(m.h>.02?-.12:0);G('motore-basso',.34*Math.max(0,1-k*1.4)*gas,rev+.2);G('motore-medio',.34*Math.max(0,1-Math.abs(k-.62)*2.1)*gas,rev);G('motore-alto',.36*Math.max(0,(k-.6)*1.8)*gas,rev*.92);
  const [tone,loud]=ROAD[place]??[1500,.5];G('rotolamento',loud*Math.min(1,k*1.2)*.5,.8+k*.5);if(this.l.rotolamento)this.to(this.l.rotolamento.f.frequency,tone*(.7+k*.6),.12);
  G('vento',Math.max(0,k-.45)*.42,.8+k*.4);{const f=run.fondo(m.s),s=Math.min(1,Math.max(0,(m.scivola??0)-.55)/3+Math.max(0,(m.pattina??0)-1.6)*.14+(m.giro>0?.6:0))*(m.h>.02||m.out>0?0:1);
   // Rubber sings, water hisses, earth and iron grind.
   const canta={gomma:1,acqua:.38,solco:0,graffio:.35}[f.segno]??1,gratta={gomma:0,acqua:.16,solco:.75,graffio:.7}[f.segno]??0;G('stridio',s*.46*canta,.84+k*.22+s*.10);G('raschio',s*.5*gratta,f.segno==='solco'?.62+k*.2:.95+k*.25);if(this.l.raschio)this.to(this.l.raschio.f.frequency,f.segno==='graffio'?7000:f.segno==='acqua'?3800:1300,.1);if(this.l.stridio)this.to(this.l.stridio.f.frequency,f.segno==='acqua'?3200:14000,.1);}
  if(this.music){this.to(this.music.f.frequency,run.me.s-run.wave<9?1400:m.turbo>0?18000:7500,.2);this.to(this.music.g.gain,on?.27:.13,.3);}
 }
 shot(n,g=.6,rate=1){if(!this.ready||!this.b[n])return;const c=this.context,s=c.createBufferSource(),v=c.createGain();s.buffer=this.b[n];s.playbackRate.value=rate;v.gain.value=g;s.connect(v).connect(this.out);s.start();}
 /** Small tuned sounds made on the spot: nothing to download, always in time. */
 ping(f,len=.16,g=.16,type='triangle',slide=1){if(!this.ready)return;const c=this.context,t=c.currentTime,o=c.createOscillator(),v=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*slide,t+len);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.006);v.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(v).connect(this.out);o.start(t);o.stop(t+len+.02);}
 event(e){switch(e.type){case'luce':this.ping(440,.16,.2,'triangle');break;case'via':this.ping(880,.5,.24,'triangle');this.shot('sgommata',.5);break;case'spin':this.shot('sgommata',.75,.92);break;case'land':this.shot('urto-leggero',Math.min(.9,.35+e.botta*.3),.8);break;case'codata':this.shot('urto-forte',.6,1.15);break;
  case'hop':this.ping(190,.09,.20,'sine',.55);this.ping(2400,.03,.05,'square',.8);break;case'turbo':this.shot('turbo',.75);break;case'energy':this.ping(880+((this.n=(this.n??0)+1)%5)*110,.14,.12);break;case'kick':this.ping(320,.22,.18,'sawtooth',2.2);break;case'fast':this.ping(660,.18,.14,'triangle',1.6);break;
  case'late':this.ping(1320,.2,.16,'triangle',1.35);break;case'empty':this.ping(150,.08,.1,'square',.8);break;case'smash':case'hit':this.shot('urto-forte',.6,1.1);break;case'knock':this.shot('urto-forte',.8);this.shot('folla-ooh',.25);break;case'bump':case'push':case'rammed':this.shot('urto-leggero',.7);break;case'crash':this.shot('urto-enorme',.8);break;case'lost':this.shot('esplosione',.8);break;case'threat':this.ping(520,.1,.14,'square',.7);break;}}
 mute(v){this.on=!v;if(this.out)this.to(this.out.gain,v?0:.8);}
}
