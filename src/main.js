import * as THREE from 'three';
import {Lens55} from '../../slot08-ignition/src/render/lens55.js';
import {installVividTone} from '../../slot08-ignition/src/render/world-look53.js';
import {buildCourse} from './course.js';import {Run} from './run.js';import {Thumb} from './thumb.js';import {Mondo,MOOD} from './mondo.js';import {weight} from './materia.js';import {Suono} from './suono.js';import {Pilot} from './pilots.js';import {Bagliori,hdrScreen} from './bagliori.js';import {SKY} from './cielo.js';
const $=id=>document.getElementById(id),q=new URLSearchParams(location.search),canvas=$('scena'),phone=matchMedia('(pointer:coarse)').matches||innerWidth<1000;
const gl=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false});gl.outputColorSpace=THREE.SRGBColorSpace;gl.toneMapping=installVividTone();gl.toneMappingExposure=1.12;gl.setPixelRatio(1);gl.setClearColor('#05070c',1);
const course=buildCourse(),mondo=new Mondo(gl,course),lens=new Lens55(gl,{mobile:phone}),suono=new Suono(),hdr=new Bagliori(canvas);if(q.get('hdr')||hdrScreen())hdr.start();mondo.thunder=()=>setTimeout(()=>suono.shot('esplosione',.35,.42+Math.random()*.16),180+Math.random()*500);let run,thumb=new Thumb(),robot=null,stato='porta',seed=1,scala=+(q.get('scala')||(phone?.5:.8)),lento=0,rapido=0,corse=0,piano=0,attesa=0,shown=0;
const NOMI={davanzale:'Sul davanzale',grondaia:'Nella grondaia',giardino:'In giardino',serra:'Nella serra',garage:'Nel garage allagato',citta:'In città'};let dove='cameretta';const DICE={spallata:'Spallata!',travolto:'Travolto!',"all'ultimo":"All'ultimo!",'di un pelo':'Di un pelo!',sfondato:'Sfondato!',scorciatoia:'Scorciatoia!'},PERSO={curva:'Troppo forte!',muro:'Botta!',ostacolo:'Preso in pieno!','binario rotto':'Nel vuoto!','troppo piano':'Serviva più gas!'};
function dice(t,colour=''){const e=$('dice');e.textContent=t;e.style.color=colour;e.classList.remove('vivo');void e.offsetWidth;e.classList.add('vivo');}
function nuova(){mondo.reset();run=new Run(course,{seed:seed++,onEvent:e=>{mondo.event(e,run);suono.event(e);if(e.type==='knock')piano=.30;else if(e.type==='smash')piano=.12;if(e.type==='style'&&DICE[e.what])dice(DICE[e.what],e.what==='scorciatoia'?'#4fd6ff':'');else if(e.type==='crash')dice(PERSO[e.why]??'Fuori!','#ff7a55');else if(e.type==='threat'&&!robot)dice(e.dir>0?'Attento a sinistra':'Attento a destra','#ffb020');else if(e.type==='won')fine(true);else if(e.type==='lost')fine(false);}});
 const da=corse++<2?+q.get('da'):0;if(da){run.me.s=da;run.wave=da-30;run.me.v=9;run.rivals.forEach((r,i)=>{r.s=da+3+i*3.4;r.v=8;});}
 robot=q.get('robot')?new Pilot(run,q.get('robot'),7):null;}
const RECORD='slot08-fuga-record';function record(ok){let r={};try{r=JSON.parse(localStorage.getItem(RECORD))??{};}catch{}const nuovo=ok&&!robot&&(!r.tempo||run.time<r.tempo);if(nuovo){r={tempo:run.time,posto:run.rank};try{localStorage.setItem(RECORD,JSON.stringify(r));}catch{}}return nuovo?' Nuovo record!':r.tempo?` Il tuo record è ${r.tempo.toFixed(1).replace('.',',')} s.`:'';}
function fine(ok){setTimeout(()=>{stato='porta';document.body.classList.remove('corre');$('porta').querySelector('h1').textContent=ok?`${run.rank}° in ${run.time.toFixed(1).replace('.',',')} s`:'Preso!';$('porta').querySelector('p').textContent=ok?`${Math.round(run.style)} punti di stile, ${run.stats.knocks} spallate, ${run.stats.crashes} cadute.${record(true)}`:`Il crollo ti ha raggiunto al ${Math.round(run.me.s/course.road.length*100)}% della strada.${record(false)}`;$('via-ora').textContent='Ancora';},ok?700:900);}
function via(){suono.start();nuova();stato='corre';document.body.classList.add('corre');}
$('via-ora').addEventListener('click',()=>stato==='pausa'?riprendi():via());
// A pause is a pause: the thumb still on the glass does not restart the race.
function pausa(){if(stato!=='corre'||run.status!=='run')return;stato='pausa';thumb=new Thumb();keys.gas=false;$('pollice').classList.remove('giu');document.body.classList.remove('corre');const p=$('porta');p.querySelector('h1').textContent='Pausa';p.querySelector('p').textContent='La pista aspetta. Il crollo anche.';$('via-ora').textContent='Riprendi';suono.context?.suspend?.();}
function riprendi(){stato='corre';document.body.classList.add('corre');suono.context?.resume?.();}
$('ferma').addEventListener('click',pausa);document.addEventListener('visibilitychange',()=>{if(document.hidden)pausa();});
// The thumb: anywhere on the glass, drawn on the right where it rests.
const T=()=>performance.now()/1000;
addEventListener('pointerdown',e=>{if(stato!=='corre'||e.target.closest?.('button'))return;e.preventDefault();thumb.down(e.pointerId,e.clientX,e.clientY,T());$('pollice').classList.add('giu');},{passive:false});
addEventListener('pointermove',e=>{for(const p of e.getCoalescedEvents?.()??[e])thumb.move(e.pointerId,p.clientX,p.clientY,T());});
for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{thumb.up(e.pointerId);if(!thumb.gas)$('pollice').classList.remove('giu');});
for(const n of ['touchstart','touchmove','gesturestart','contextmenu'])addEventListener(n,e=>{if(stato==='corre')e.preventDefault();},{passive:false});
const keys={gas:false,left:0,right:0,boost:false};addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Escape'){stato==='pausa'?riprendi():pausa();}if(e.code==='Space'){keys.gas=true;if(stato==='porta'&&!$('via-ora').disabled)via();}if(e.code==='ArrowLeft')keys.left=1;if(e.code==='ArrowRight')keys.right=1;if(e.code==='ArrowUp')keys.boost=true;});addEventListener('keyup',e=>{if(e.code==='Space')keys.gas=false;});
function size(){const d=Math.min(devicePixelRatio||1,phone?3:2),w=Math.round(innerWidth*d),h=Math.round(innerHeight*d);if(canvas.width!==w||canvas.height!==h){gl.setSize(w,h,false);}return[w,h];}
let filmT,last=performance.now(),acc=0,hit=0,passo=1;
function frame(now){
 if(!film)requestAnimationFrame(frame);const vero=film?1/30:Math.min(.05,(now-last)/1000);last=now;if(!run)return;
 // A shoulder that lands is worth a breath: time slows, then runs again.
 piano=Math.max(0,piano-vero);passo+=((piano>0?.30:1)-passo)*Math.min(1,vero*(piano>0?26:9));const dt=vero*passo;
 // Slow frames shrink the scene, quick ones give the detail back.
 if(!q.get('scala')&&stato==='corre'){if(vero>.0215)lento++;else rapido++;if(lento+rapido>=45){if(lento>12)scala=Math.max(.34,scala*.9);else if(lento<2)scala=Math.min(phone?.75:1,scala*1.04);lento=rapido=0;}}
 const t=thumb.read();let first=true;
 // On a slow network the race waits for the road instead of running into nothing.
 if(stato==='corre'&&run.status==='run'&&!mondo.ready(run.me.s+4)){acc=0;attesa+=vero;if(attesa>.35){dice(navigator.onLine===false?'Senza rete: aspetto':'Preparo la strada');attesa=-1.2;}}else{acc=Math.min(.08,acc+dt);attesa=0;}
 while(acc>=1/120){acc-=1/120;let i={gas:t.gas||keys.gas,left:0,right:0,boost:false};if(first){i.left=t.left||keys.left;i.right=t.right||keys.right;i.boost=t.boost||keys.boost;keys.left=keys.right=0;keys.boost=false;first=false;}if(robot)i=robot.input(1/120);if(stato==='porta')i={gas:false,left:0,right:0};if(stato==='corre')run.update(1/120,i);}
 const m=run.me,place=course.road.place(m.s).id;if(place!==dove){dove=place;if(stato==='corre'&&NOMI[place])dice(NOMI[place]);}mondo.frame(run,dt,now/1000);suono.frame(run,place,stato==='corre'&&run.status==='run');
 hit=m.out>.8?1:Math.max(0,hit-dt*3);const[w,h]=size(),sw=Math.max(320,Math.round(w*scala)),sh=Math.max(160,Math.round(h*scala));
 lens.render(mondo.scene,mondo.camera,sw,sh,{output:canvas,speed:Math.max(0,(m.v-8)/9)+(m.turbo>0?.35:0),hit:hit*.5,crash:false,subject:mondo.subject,mood:{grade:MOOD[place].grade,neon:0,adapt:.30},dt,road:true});
 const i=course.places.findIndex(p=>(p.id??p)===place);hdr.frame(mondo.camera,[i,i+1].map(k=>course.places[k]).map(p=>p&&mondo.places.get(p.id??p)),m.s,SKY[place].disc?SKY[place].sun:null,Math.min(.9,SKY[place].disc/28),false,[0,4,9,16,26].map(d=>course.road.frame(Math.min(m.s+d,course.road.length-1),0,.3).p));
 if(stato==='corre'&&now-shown>90){shown=now;const L=course.road.length;$('posto').textContent=1+run.rivals.filter(r=>r.s>m.s).length+'°';$('tempo').textContent=run.time.toFixed(1).replace('.',',');$('io').style.left=100*m.s/L+'%';$('onda').style.width=Math.max(0,100*run.wave/L)+'%';$('c1').style.strokeDasharray=Math.min(1,m.charge)*100+' 100';$('c2').style.strokeDasharray=Math.max(0,m.charge-1)*100+' 100';$('pollice').classList.toggle('pronto',m.charge>=1&&m.turbo<=0);$('velo').style.opacity=Math.max(0,1-(m.s-run.wave)/10);}
 frames++;
}
let frames=0;const film=!!q.get('film');
(async()=>{nuova();const primi=q.get('da')?[course.road.place(+q.get('da')).id]:['cameretta'];await Promise.all([mondo.garage([0,2,8,4,3,6]),...primi.map(p=>mondo.place(p))]);$('via-ora').disabled=false;$('via-ora').textContent='Parti';last=performance.now();if(!film)requestAnimationFrame(frame);
 mondo.keep(run.me.s);await mondo.busy;while(mondo.warm.length)mondo.renderer.initTexture(mondo.warm.shift());window.fuga.tutto=true;if(q.get('robot')&&!film)via();
 // The rest of the journey comes down quietly while one plays: read into the browser's own store, not held in memory.
 try{const list=await (await fetch(new URL('../luoghi/elenco.json',import.meta.url))).json();for(const [l,files] of Object.entries(list))for(const f of files){if(mondo.places.has(l))break;await fetch(new URL('../'+f,import.meta.url),{priority:'low'}).then(r=>r.blob());}window.fuga.scaricato=true;}catch{}})();
window.fuga={peso:weight,scatto(){filmT=(filmT??0)+1000/30;frame(filmT);},via,get run(){return run;},mondo,lens,gl,get scala(){return scala;},get frames(){return frames;},tutto:false};
