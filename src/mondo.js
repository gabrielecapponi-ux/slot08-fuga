import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VIVE,surface,baked,around,picture,owned,loaded,release} from './materia.js';import {servono} from './tappe.js';import {sguardi} from './occhio.js';import {VESTE,FORME,SCHEGGE,ROTTURA,palla,svanisce} from './arredi.js';
import {laneSide,GAP,LANES} from './road.js';
import {moverLane} from './course.js';import {vicini} from './vicini.js';
import {stampo,nuova,posa,dettaglio,ruotaDietro,PERNO} from './auto.js';import {GARAGE,DECIMA} from './garage.js';import {Segni,Nuvole,Schizzi} from './effetti.js';
import {Cielo,SKY} from './cielo.js';
import {Pioggia} from './pioggia.js';
const at=p=>new URL('../'+p,import.meta.url).href,V=(a)=>new THREE.Vector3(...a);
const V0=new THREE.Vector3(),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),HIDE=new THREE.Matrix4().makeScale(0,0,0),WHITE=new THREE.Color(1,1,1);
const unzip=async url=>{const r=await fetch(url);if(!r.ok)throw new Error(r.status+' '+url);return new GLTFLoader().parseAsync(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),'');};
/** What each place feels like: haze, colour of the film, strength of the light on the cars. */
export const MOOD={
 cameretta:{fog:'#2a3240',fari:0.45,near:30,far:120,grade:[1.02,1,.98],fov:47,high:.80},davanzale:{fog:'#6b7f9c',fari:0.35,near:24,far:140,grade:[.97,1,1.05],fov:50,high:.76},grondaia:{fog:'#33465e',fari:1,near:16,far:90,grade:[.93,1,1.08],fov:54,high:.80},
 giardino:{fog:'#1b2f2a',fari:1,near:14,far:80,grade:[.96,1.03,.98],fov:50,high:.84},serra:{fog:'#3a6b60',fari:0.6,near:16,far:80,grade:[.96,1.04,1],fov:52,high:.76},garage:{fog:'#2b1d12',fari:1,near:14,far:80,grade:[1.05,1,.93],fov:50,high:.80},citta:{fog:'#1a1030',fari:0.8,near:18,far:130,grade:[1.02,.97,1.06],fov:56,high:.72}
};
export class Mondo{
 constructor(renderer,course){
  this.renderer=renderer;this.course=course;this.road=course.road;this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(47,2,.05,320);this.places=new Map();this.probe=new Map();this.warm=[];this.poi=[];this.far=sguardi(this.road,s=>MOOD[this.road.place(s).id]);this.cars=[];this.scene.fog=new THREE.Fog('#000',30,120);this.scene.background=new THREE.Color('#05070c');
  this.key=new THREE.DirectionalLight('#fff',1);this.scene.add(this.key,this.key.target);this.shake=0;this.kick=0;this.vivi=[];this.deriva=0;this.vetrina=false;this.arrivo=0;this.eye=null;this.up=new THREE.Vector3(0,1,0);this.fov=47;this.sky=new Cielo();this.scene.add(this.sky.mesh);this.rain=new Pioggia();this.scene.add(this.rain.mesh,this.rain.rings);this.bolt=4;this.thunder=null;this.build();
 }
 async place(id){
  if(this.places.has(id))return this.places.get(id);const slot={id,root:null};this.places.set(id,slot);const dir='luoghi/'+id+'/';
  try{
   const [glb,env,probe,looks]=await Promise.all([unzip(at(dir+'scena.glb.gz')),this.riflesso(id),fetch(at(dir+'sonda.json')).then(r=>r.json()),fetch(at(dir+'materie.json')).then(r=>r.json())]);
   const lights={arredi:'punti'},light=g=>lights[g]??=picture(dir+'luce-'+g+'.webp',{data:true,repeat:false,aniso:4,channel:1});if(slot.gone)return slot;owned(id);
   // Opening the file and dressing it are two jobs: a frame goes by in between.
   const respiro=()=>new Promise(k=>setTimeout(k,34));await respiro();if(slot.gone)return slot;
   const mats=new Map();glb.scene.traverse(o=>{if(!o.isMesh)return;let g=o;while(g&&!/^(strada|vicino|lontano|arredi|fondo)/.test(g.name))g=g.parent;const group=(g?.name.match(/^(strada|vicino|lontano|arredi|fondo)/)??['vicino'])[0],key=group+o.material.name;
    if(!mats.has(key)){const m=surface(o.material.name,light(group),looks);if(m.isMeshStandardMaterial)m.envMap=env;mats.set(key,m);}
    o.material=mats.get(key);if(group==='fondo')(slot.far??=[]).push(o);o.matrixAutoUpdate=false;o.updateMatrix();});owned(null);slot.mats=[...mats.values()];const images=await loaded(id);if(slot.gone)return slot;
   slot.env=env;slot.probe=probe;await respiro();await this.renderer.compileAsync(glb.scene,this.camera,this.scene).catch(()=>{});if(slot.gone)return slot;
   // One picture a frame goes to the screen, long before the place is seen: no jolt at the door.
   glb.scene.visible=false;this.scene.add(glb.scene);slot.root=glb.scene;this.warm.push(...images);
  }catch(e){owned(null);slot.error=String(e);slot.when=performance.now();console.warn('luogo',id,e);}
  return slot;
 }
 leave(id){
  const p=this.places.get(id);if(!p)return;p.gone=true;this.places.delete(id);const next=this.places.values().next().value?.env;
  for(const c of this.cars)if(c.env&&c.env===p.env){c.env=next;for(const m of c.mats)m.envMap=next??null;}
  if(p.root){this.scene.remove(p.root);const G=[];p.root.traverse(o=>o.geometry&&G.push(o.geometry));while(G.length){const g=G.splice(0,6);this.poi.push(()=>g.forEach(x=>x.dispose()));}}this.poi.push(()=>{for(const m of p.mats??[])m.dispose();});const gone=release(id,this.poi);this.warm=this.warm.filter(t=>!gone.has(t)); }
 /** What each place mirrors: small, so all are made before the start and kept. */
 riflesso(id){return(this.riflessi??=new Map()).get(id)??this.riflessi.set(id,around(this.renderer,'luoghi/'+id+'/intorno.webp').catch(e=>{this.riflessi.delete(id);throw e;})).get(id);}
 /** Keeps in memory only what the road needs now; one place is prepared at a time. */
 keep(s,over){
  const names=this.course.places.map(p=>p.id??p),here=this.road.place(s),want=servono(names.indexOf(here.id),names.length,s-here.from,over).map(i=>names[i]);
  // A place that did not arrive is asked for again after a moment.
  for(const [id,p] of [...this.places])if(!want.includes(id)||(p.error&&performance.now()-p.when>2500))this.leave(id);
  // Thrown away a little each frame, and the next place waits until the room is empty.
  if(this.poi.length){this.poi.shift()();return;}
  if(!this.busy)for(const id of want)if(!this.places.has(id)){this.busy=this.place(id).finally(()=>{this.busy=null;});break;}
  if(this.warm.length)this.renderer.initTexture(this.warm.shift());
 }
 ready(s){const p=this.places.get(this.road.place(Math.min(s,this.road.length-1)).id);return !!p?.root;}
 /** The light that falls on the road at s, so a car is never brighter than its place. */
 light(s,out){const id=this.road.place(s).id,p=this.places.get(id)?.probe;if(!p)return out.setRGB(.5,.5,.55);const i=Math.max(0,Math.min(p.luce.length-1.001,s-p.da)),k=Math.floor(i),t=i-k,a=p.luce[k],b=p.luce[k+1]??a;return out.setRGB(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t);}
 /** Nine shapes, ten cars. The first ones on the grid come first: the race can start before the last has landed. */
 async garage(scelta=0,pronte=()=>{}){
  this.modelli=[];const ordine=[scelta,...GARAGE.keys()].filter((v,i,l)=>l.indexOf(v)===i);
  const leggi=async k=>{const [g,l]=await Promise.all([`../slot08-ignition/assets/mobile-fleet/fleet-${GARAGE[k].id}.glb.gz`,`auto/leggera-${GARAGE[k].id}.glb.gz`].map(p=>unzip(at(p))));this.modelli[k]=[stampo(g.scene),stampo(l.scene)];const c=this.tutte[k]=nuova(this.modelli[k][0],GARAGE[k].vernice,this.shadeMat,this.modelli[k][1]);c.box.visible=false;this.scene.add(c.box);};
  this.tutte=[];this.scelta=scelta;await leggi(ordine[0]);this.schiera(this.scelta);pronte();for(let i=1;i<ordine.length;i+=3){await Promise.all(ordine.slice(i,i+3).map(leggi));if(this.tutte[this.scelta])this.schiera(this.scelta);}
  const d=nuova(this.modelli[0][0],DECIMA.vernice,this.shadeMat,this.modelli[0][1]);d.box.visible=false;this.scene.add(d.box);this.tutte[9]=d;this.schiera(this.scelta);
 }
 /** Yours is always the first; the other nine take the grid. */
 schiera(k){this.scelta=k;const l=[k,...this.tutte.keys()].filter((v,i,q)=>q.indexOf(v)===i&&this.tutte[v]);for(const c of this.tutte)if(c){c.box.visible=false;c.spin=null;}this.cars=l.map(i=>this.tutte[i]);this.cars.forEach((c,i)=>{c.scheda=GARAGE[l[i]]??DECIMA;});}
 build(){
  const c=document.createElement('canvas');c.width=128;c.height=80;const x=c.getContext('2d'),g=x.createRadialGradient(64,40,6,64,40,62);g.addColorStop(0,'rgba(0,0,0,.92)');g.addColorStop(.55,'rgba(0,0,0,.72)');g.addColorStop(1,'rgba(0,0,0,0)');x.setTransform(1,0,0,.62,0,15);x.fillStyle=g;x.fillRect(0,-20,128,130);
  this.shadeMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false,blending:THREE.NormalBlending,polygonOffset:true,polygonOffsetFactor:-2});
  // Headlights: warm light thrown on the road ahead, stronger where it is dark.
  const bc=document.createElement('canvas');bc.width=256;bc.height=128;const bx=bc.getContext('2d'),im=bx.createImageData(256,128);for(let j=0;j<128;j++)for(let i=0;i<256;i++){const u=i/255,v=(j/127-.5)*2,w=.16+.62*u;let a=0;for(const o of [-.17,.17]){const d=(v-o*(1+u*.5))/w;a+=Math.exp(-d*d*2.6);}a*=Math.pow(1-u,1.5)*Math.min(1,u*9)*.62;im.data.set([255,226,180,255*Math.min(1,a)],(j*256+i)*4);}bx.putImageData(im,0,0);
  const bt=new THREE.CanvasTexture(bc);bt.colorSpace=THREE.SRGBColorSpace;const bg=new THREE.PlaneGeometry(4.6,1.9,30,8);bg.rotateX(-Math.PI/2);this.beam=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({map:bt,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3}));this.beam.frustumCulled=false;this.beamRest=bg.attributes.position.array.slice();this.scene.add(this.beam);
  // Things on the road, one draw call for each kind.
  this.file=[];const things=this.course.things,make=(kind,geo,mat,place)=>{const list=things.filter(t=>t.kind===kind&&(!place.where||place.where(this.road.place(t.s).id)));const m=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length));m.frustumCulled=false;m.userData.list=list;const f={};list.forEach((t,i)=>{this.road.frame(t.s,laneSide(t.lane),place.lift??0,f);M4.makeBasis(V(f.t),V(f.u),V(f.r)).setPosition(...f.p);if(place.scale)M4.scale(S.set(...place.scale));(t.posti??=new Map()).set(m,M4.clone());});m.count=0;this.file.push(m);this.scene.add(m);return m;};
  const glow=(hex,k)=>new THREE.MeshBasicMaterial({color:new THREE.Color(hex).multiplyScalar(k),toneMapped:false});
  const pill=new THREE.CapsuleGeometry(.075,.16,12,28);pill.rotateZ(Math.PI/2);this.energy=make('energy',pill,glow('#39ffb0',3.2),{lift:.24});
  const chev=new THREE.Shape();for(const k of [0,1,2]){const a=k*.36;chev.moveTo(a,-.24);chev.lineTo(a+.2,0);chev.lineTo(a,.24);chev.lineTo(a+.13,.24);chev.lineTo(a+.33,0);chev.lineTo(a+.13,-.24);}const cg=new THREE.ShapeGeometry(chev);cg.rotateX(-Math.PI/2);cg.translate(-.5,.016,0);this.kickMesh=make('kick',cg,glow('#ffb020',3),{});
  // The same rule everywhere, a different object in every place.
  const carta=picture('../slot08-ignition/assets/real56/cardboard.webp'),oak=picture('../slot08-ignition/assets/real55/oak.webp'),stuff={card:new THREE.MeshStandardMaterial({map:carta,roughness:.92,color:'#b9b0a0',emissiveMap:carta,emissive:'#ffe2b0',emissiveIntensity:.34}),wood:new THREE.MeshStandardMaterial({map:oak,vertexColors:true,roughness:.72,color:new THREE.Color(3.6,3.6,3.6)}),clay:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86,side:THREE.DoubleSide})},band=glow('#fff4e0',1.4);
  for(const kind of ['solid','crate'])for(const look of new Set(Object.values(VESTE[kind]))){const f=FORME[look](),where=id=>VESTE[kind][id]===look;make(kind,f.geo,f.card?stuff.card:f.wood?stuff.wood:stuff.clay,{where});if(f.band){const [a,b,h,y]=f.band,g=new THREE.CylinderGeometry(a,b,h,26,1,true);g.translate(0,y,0);make(kind,g,band,{where});}}
  const arch=new THREE.TorusGeometry(.34,.022,16,56,Math.PI);arch.rotateY(Math.PI/2);this.fast=make('fast',arch,glow('#4fd6ff',4),{});
  const ball=new THREE.SphereGeometry(.27,44,28);this.movers=make('mover',ball,palla(),{lift:.27});for(const t of this.movers.userData.list)t.tinta=new THREE.Color(VESTE.mover[this.road.place(t.s).id]);if(this.movers.userData.list.length)this.movers.setColorAt(0,WHITE);this.solids=[...Object.values(stuff),this.movers.material];this.vicino={value:3};for(const k of [...Object.values(stuff),band,this.movers.material])svanisce(k,this.vicino);
  // Missing pieces of road: a dark mouth with bright broken edges.
  const holes=this.course.closed,hg=new THREE.PlaneGeometry(1,.52);hg.rotateX(-Math.PI/2);this.holes=new THREE.InstancedMesh(hg,new THREE.MeshBasicMaterial({color:'#000'}),holes.length);const eg=new THREE.BoxGeometry(.05,.03,.52);this.lips=new THREE.InstancedMesh(eg,glow('#ff4a1c',4),holes.length*2);const f={};holes.forEach((h,i)=>{const mid=(h.from+h.to)/2;this.road.frame(mid,laneSide(h.lane),.02,f);M4.makeBasis(V(f.t),V(f.u),V(f.r)).setPosition(...f.p).scale(S.set(h.to-h.from,1,1));this.holes.setMatrixAt(i,M4);for(const k of [0,1]){this.road.frame(k?h.to:h.from,laneSide(h.lane),.03,f);M4.makeBasis(V(f.t),V(f.u),V(f.r)).setPosition(...f.p);this.lips.setMatrixAt(i*2+k,M4);}});for(const m of [this.holes,this.lips]){m.frustumCulled=false;this.scene.add(m);}
  this.segni=new Segni(this.scene);this.nuvole=new Nuvole(this.scene);this.schizzi=new Schizzi(this.scene);this.partenza();
  // Three kinds of pieces, each made of its own stuff. Close to the eye they melt, so they never cover the road.
  const presso={value:1.6};this.pieces={};for(const [k,n] of [['lembo',90],['assicella',70],['arancia',24]]){const mat=svanisce((k==='lembo'?stuff.card:stuff.wood).clone(),presso);mat.side=THREE.DoubleSide;const mesh=new THREE.InstancedMesh(SCHEGGE[k](),mat,n);mesh.frustumCulled=false;this.solids.push(mat);this.scene.add(mesh);this.pieces[k]={mesh,next:0,list:Array.from({length:n},()=>({life:0}))};}
  // Turbo: two short hot tongues.
  const prof=[[.026,0],[.036,.05],[.040,.12],[.034,.24],[.022,.40],[.010,.55],[.001,.66]].map(p=>new THREE.Vector2(...p)),flame=new THREE.LatheGeometry(prof,28);flame.rotateZ(Math.PI/2);
  this.fuoco=new THREE.ShaderMaterial({name:'fiamma',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ora:{value:0}},vertexShader:'varying vec3 vN,vV;varying float vT;void main(){vT=uv.y;vec4 q=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
   fragmentShader:'uniform float ora;varying vec3 vN,vV;varying float vT;void main(){float k=pow(abs(dot(normalize(vN),normalize(vV))),1.6),onda=.82+.18*sin(vT*46.-ora*95.);vec3 c=mix(vec3(5.5,7.5,10.),vec3(.35,1.5,8.),smoothstep(0.,.38,vT));c=mix(c,vec3(3.2,.7,1.5),smoothstep(.45,1.,vT));gl_FragColor=vec4(c*k*onda*pow(1.-vT,1.15),1.);}'});
  this.flames=[-1,1].map(()=>{const m=new THREE.Mesh(flame,this.fuoco);m.visible=false;m.renderOrder=5;this.scene.add(m);return m;});
 }
 spark(p,v,n=6,spread=1.6){for(let i=0;i<n;i++)this.schizzi.lancia(p,X.copy(v).multiplyScalar(.35+Math.random()*.7).add(P.set((Math.random()-.5)*spread,Math.random()*spread,(Math.random()-.5)*spread)),{fuoco:true,vita:.42,largo:.0011+Math.random()*.0012});}
 /** Three lights over the grid: catch the last one with the gas. */
 partenza(){
  const s=20.5,g=new THREE.Group(),f=this.road.frame(s,0,0,{}),m=new THREE.MeshStandardMaterial({color:'#17191d',roughness:.42,metalness:.55}),o=new THREE.MeshStandardMaterial({color:'#c79a45',roughness:.25,metalness:1}),larga=LANES*GAP/2+.62,add=(geo,mat,x,y,z)=>{const q=new THREE.Mesh(geo,mat);q.position.set(x,y,z);g.add(q);return q;};
  for(const k of [-1,1]){add(new THREE.CylinderGeometry(.055,.07,2.5,28),m,0,1.1,k*larga);add(new THREE.CylinderGeometry(.16,.19,.09,36),o,0,-.1,k*larga);}
  const trave=new THREE.CylinderGeometry(.05,.05,larga*2,24);trave.rotateX(Math.PI/2);add(trave,m,0,2.32,0);const cassa=new THREE.CapsuleGeometry(.24,1.1,10,36);cassa.rotateX(Math.PI/2);cassa.scale(.5,1,1);add(cassa,m,0,2.02,0);
  this.luci=[-1,0,1].map(k=>{const anello=new THREE.TorusGeometry(.165,.022,14,44);anello.rotateY(Math.PI/2);add(anello,o,-.115,2.02,k*.46);const d=new THREE.SphereGeometry(.15,32,20);d.scale(.45,1,1);return add(d,new THREE.MeshBasicMaterial({color:'#160404',toneMapped:false}),-.10,2.02,k*.46);});
  M4.makeBasis(V(f.t),V(f.u),V(f.r)).setPosition(...f.p);g.matrixAutoUpdate=false;g.matrix.copy(M4);this.arco=g;this.arcoS=s;this.solidi=[m,o];this.scene.add(g);
 }
 burst(p,v,n=18,size=.12){const flat=this.road.frame(this.at??0,0,0).u[1]>.8,mix=ROTTURA[VESTE.crate[this.road.place(this.at??0).id]];for(const [kind,parts] of mix){const pool=this.pieces[kind],round=kind==='arancia';for(let i=0;i<Math.max(1,Math.round(n*parts/10));i++){const k=pool.list[pool.next=(pool.next+1)%pool.list.length],q=Math.random();k.life=k.full=.9+Math.random()*.7;k.size=round?.17:size*(.45+2.1*q*q);k.wide=.6+Math.random()*.7;k.floor=flat?p.y-.05:-1e9;k.drag=round?.25:1.1+Math.random()*1.5;k.p=p.clone().add(P.set((Math.random()-.5)*.35,Math.random()*.35,(Math.random()-.5)*.35));k.v=v.clone().multiplyScalar(.45+Math.random()*.75).add(P.set((Math.random()-.5)*6,1.2+Math.random()*4.2,(Math.random()-.5)*6));k.r=new THREE.Euler(Math.random()*6,Math.random()*6,0);k.w=(round?5:7)+Math.random()*15;}}}
 event(e,run){
  const m=run.me,f=this.road.frame(m.s,run.side(m),.12),p=V(f.p),v=V(f.t).multiplyScalar(Math.max(3,m.v)),hide=id=>{const q=this.course.things.find(t=>t.id===id);if(q)q.via=true;};
  if(e.type==='spin'){this.shake=.5;}else if(e.type==='codata'){this.shake=.5;const r=run.rivals[e.id],g=this.road.frame(r.s-.2,laneSide((r.lane+m.lane)/2),.12);this.spark(V(g.p),v,30,3.4);}else if(e.type==='land'){this.shake=Math.min(.7,.2+e.botta*.22);this.spark(p,v,10+Math.round(e.botta*8),2);}
  if(e.type==='energy'){hide(e.id);this.spark(p,v,5,2);}else if(e.type==='smash'||e.type==='hit'){hide(e.id);this.burst(p,v,34,.16);this.shake=.5;}
  else if(e.type==='crash'){this.shake=1;this.spark(p,v,40,5);this.burst(p,v,10,.08);const c=this.cars[0];if(c)c.spin={p,v:v.multiplyScalar(.8).add(new THREE.Vector3(0,3.2,0)),a:0,x:Math.random()-.5};}
  else if(e.type==='back'){if(this.cars[0])this.cars[0].spin=null;}
  else if(e.type==='knock'){this.shake=.55;const r=this.cars[e.id+1];if(r){const g=this.road.frame(run.rivals[e.id].s,laneSide(run.rivals[e.id].lane),.1),q=V(g.p);this.spark(q,v,34,4);r.spin={p:q,v:v.clone().multiplyScalar(.7).add(V(g.r).multiplyScalar((e.dir||(Math.random()<.5?-1:1))*4)).add(new THREE.Vector3(0,3.6,0)),a:0,x:1};}}
  else if(e.type==='rammed'||e.type==='bump'||e.type==='push'){this.shake=Math.max(this.shake,.3);this.spark(p,v,12,2.5);}else if(e.type==='turbo'||e.type==='kick'||e.type==='fast')this.kick=1;else if(e.type==='via')this.kick=.6;
 }
 reset(){for(const t of this.course.things)t.via=false;for(const c of this.cars){c.spin=null;c.ultimi=[null,null];c.roll=c.nose=0;}this.eye=null;this.segni.pulisci();this.nuvole.pulisci();this.schizzi.pulisci();}
 car(c,a,s,side,lift,o,dt){
  if(c.spin){const q=c.spin;q.v.y-=11*dt;q.p.addScaledVector(q.v,dt);q.a+=dt*9;E.set(q.a*(.6+q.x),q.a*.8,q.a*.5);c.box.matrix.makeRotationFromEuler(E).setPosition(q.p);c.shade.visible=false;}
  else{c.shade.visible=true;const f=this.road.frame(s,side,0,c.f??={});X.set(...f.t);Y.set(...f.u);Z.set(...f.r);c.box.matrix.makeBasis(X,Y,Z).setPosition(...f.p);posa(c,a,dt,{lift,...o});}
  c.box.matrixWorldNeedsUpdate=true;this.light(s,c.want??=new THREE.Color());c.light.lerp(c.want,Math.min(1,dt*9));const env=this.places.get(this.road.place(s).id)?.env;if(env&&c.env!==env){c.env=env;for(const m of c.mats)m.envMap=env;}const l=Math.max(.45,Math.min(3,.58+(c.light.r+c.light.g+c.light.b)*.62));for(const m of c.mats)m.envMapIntensity=l;
 }
 /** The headlamps look where the nose looks; brakes, turbo and sparks throw their own colour on the road behind. */
 lampade(m,side,mood){
  const f=this.road.frame(m.s,side,0,{}),v=this.camera.matrixWorldInverse;this.camera.updateMatrixWorld();v.copy(this.camera.matrixWorld).invert();const vivo=m.out>0||this.vetrina?0:1,buio=mood.fari??1,h=m.h??0,c=this.cars[0],freno=c?.freno??0,caldo=this.schizzi.caldo;
  VIVE.faroP.value.set(...f.p).addScaledVector(P.set(...f.t),.42).addScaledVector(S.set(...f.u),.20+h).applyMatrix4(v);VIVE.faroD.value.copy(P).addScaledVector(S,-.075).normalize().transformDirection(v);VIVE.faroC.value.setRGB(1,.93,.80).multiplyScalar(5.2*buio*vivo);
  VIVE.codaP.value.set(...f.p).addScaledVector(P.set(...f.t),-.42).addScaledVector(S.set(...f.u),.16+h).applyMatrix4(v);const t=m.turbo>0?1:0;VIVE.codaC.value.setRGB(.05+freno*.55+t*.10+caldo*1.3,.004+freno*.02+t*.75+caldo*.55,.003+freno*.01+t*.95+caldo*.12).multiplyScalar(vivo*(.35+.65*buio)*.55);
 }
 /** Marks, smoke, dust, spray and sparks: how much the tyre slides, and on what. */
 gomme(c,a,run,dt,time,vicino){
  if(c.spin||a.out>0||(a.h??0)>.02){c.ultimi=[null,null];return;}
  const f=run.fondo(a.s),side=run.side(a),fermo=run.attesa>0,sciv=fermo?0:(a.scivola??0),patt=fermo?(a===run.me?a.w:0):Math.max(0,(a.pattina??0)-1.6),q=Math.min(1,Math.max(0,(sciv-.75)/3.4)+Math.min(.75,patt*.16)+(a.giro>0?.7:0)),v=a.v,lum=c.light,tinta=this.tn??=new THREE.Color();
  // Real light on smoke and dust: a cloud in the dark is dark.
  const luce=Math.max(.05,(lum.r+lum.g+lum.b)/3);
  for(const [i,lato] of [[0,-1],[1,1]]){
   const [av,la]=ruotaDietro(c,a.beta??0,lato),s=Math.max(0,a.s+av),l=side+la,prima=c.ultimi[i];
   if(q>.05){const pa=this.road.frame(s,l-c.larga*.5,.013,{}).p,pb=this.road.frame(s,l+c.larga*.5,.013,{}).p,ora=[pa,pb];if(prima){const d=Math.hypot(pa[0]-prima.p[0][0],pa[1]-prima.p[0][1],pa[2]-prima.p[0][2]);if(d>.11){if(d<1.5)this.segni.pezzo(prima.p,ora,prima.q,Math.min(1,.25+q),f.segno,time);c.ultimi[i]={p:ora,q:Math.min(1,.25+q)};}}else c.ultimi[i]={p:ora,q:0};}else c.ultimi[i]=null;
   const quanto=(f.fumo==='gomma'?q*q*52:f.fumo==='terra'?q*30+Math.max(0,v-4)*.9:q*20+Math.max(0,v-5)*1.0)*(vicino?1:.42);
   c.debito=(c.debito??0)+quanto*dt;
   while(c.debito>=1){c.debito--;const g=this.road.frame(s,l,.05,{}),pos=V(g.p),t=V(g.t),r=V(g.r),u=V(g.u),via=t.clone().multiplyScalar(v*(.10+Math.random()*.22)).addScaledVector(r,(Math.random()-.5)*.7-Math.sign(a.beta||0)*q*.9).addScaledVector(u,.15+Math.random()*.35);
    if(f.fumo==='gomma')this.nuvole.sbuffa(pos,via,tinta.setRGB(.70,.71,.74).multiplyScalar(.10+luce*.55),v<2.5?{da:.05,a:.24+q*.2,vita:.42,forza:.16,sale:.12}:{da:.08,a:.46+q*.62,vita:.95+q*.7,forza:.22+.48*q,sale:.6});
    else if(f.fumo==='terra'){this.nuvole.sbuffa(pos,via,tinta.setRGB(.46,.33,.21).multiplyScalar(.10+luce*.60),{da:.08,a:.36+q*.5,vita:.75+q*.5,forza:.14+.40*q,sale:.25});if(Math.random()<.3+q)this.schizzi.lancia(pos,via.multiplyScalar(.9).addScaledVector(u,1.2+Math.random()*1.8),{colore:tinta.setRGB(.10,.06,.035).multiplyScalar(.25+luce),largo:.006+Math.random()*.011,vita:.6,peso:9});}
    else{this.nuvole.sbuffa(pos,via,tinta.setRGB(.60,.70,.80).multiplyScalar(.10+luce*.50),{da:.06,a:.26+q*.36,vita:.45+q*.3,forza:.07+.20*q,sale:.2});for(let k=0;k<2;k++)this.schizzi.lancia(pos,via.clone().multiplyScalar(.8+Math.random()).addScaledVector(u,.8+Math.random()*2.2).addScaledVector(r,(Math.random()-.5)*2.4),{colore:tinta.setRGB(.75,.85,.95).multiplyScalar(.25+luce*1.3),largo:.0022+Math.random()*.003,vita:.42,peso:9});}}
   if(f.segno==='graffio'&&q>.15&&Math.random()<q*dt*70){const g=this.road.frame(s,l,.03,{});this.spark(V(g.p),V(g.t).multiplyScalar(v*.6),2,1.8);}
  }
  // The brush under the nose burns when it works hard: long bursts in turbo and in the wide slides.
  if(vicino&&v>6&&Math.random()<dt*((a.turbo>0?46:0)+q*26+Math.max(0,v-9)*3)){const g=this.road.frame(a.s+PERNO,side,.025,{});this.spark(V(g.p),V(g.t).multiplyScalar(v*.45),a.turbo>0?3:2,1.3);}
 }
 frame(run,dt,time){
  const m=run.me,road=this.road,mood=MOOD[road.place(m.s).id],hopLift=h=>h>0?Math.sin(Math.PI*(1-h/.21))*.16:0,vivi=this.vivi;vivi.length=0;
  const me=this.cars[0],side=run.side(m),bruto=s=>run.fondo(s).roll>.4?1:.25,tutte=[[me,m,0],...run.rivals.map((r,i)=>[this.cars[i+1],r,i+1])];
  for(const [c,a,i] of tutte){
   if(!c)continue;if(i&&c.spin&&a.out<=0)c.spin=null;const d=a.s-m.s;if(this.vetrina&&!i)c.spin=null;c.box.visible=this.vetrina?!i:i?!!c.spin||(a.out<=0&&d<64&&d>-9):m.shield<=0||m.out>0||a.giro>0||Math.floor(time*16)%3>0;if(!c.box.visible)continue;if(i)dettaglio(c,Math.abs(d));else dettaglio(c,0);
   const mv=a.hop>0?a.lane-a.from:0,fremito=a.aim>0?Math.sin(time*60)*.03:0,vibra=(Math.sin(time*47+i*2)+Math.sin(time*71+i))*.0022*bruto(a.s)*Math.min(1,a.v/7)+(run.attesa>0?Math.sin(time*88+i)*.0016:0);
   this.car(c,a,a.s,run.side(a)+fremito,hopLift(a.hop),{k:road.value('kr',Math.min(road.length-1,a.s)),lean:-mv*.24,vibra},dt);
   const frena=run.attesa<=0&&!a.gas&&a.v>1;c.freno=(c.freno??0)+((frena?1:0)-(c.freno??0))*Math.min(1,dt*22);for(const k of c.code)k.emissiveIntensity=2.6+c.freno*11;
   if(dt>0)this.gomme(c,a,run,dt,time,!i);
   // Glass and lacquer catch the light for an instant as the car turns: the brightest point of the picture, and it moves.
   if(d<9&&!c.spin&&c.f){const b=a.beta??0,sole=SKY[road.place(a.s).id].sun;X.set(...c.f.t).multiplyScalar(Math.cos(b)).addScaledVector(Z.set(...c.f.r),Math.sin(b));Y.set(...c.f.u);const su=.21+(a.h??0)+hopLift(a.hop);P.set(...c.f.p).addScaledVector(X,-.12).addScaledVector(Y,su);V0.copy(this.camera.position).sub(P).normalize().add(S.copy(sole).normalize()).normalize();
    for(const [avanti,alto,lato] of [[-.62,.78,0],[-.25,.80,.55],[-.25,.80,-.55]]){const l=Math.max(0,V0.dot(S.copy(Y).multiplyScalar(alto).addScaledVector(X,avanti).addScaledVector(Z.set(...c.f.r),lato).normalize()))**90;if(l>.12){vivi.push([SKY[road.place(a.s).id].disc?'ambra':'bianca',P.toArray(),.05+l*.05,l*.75]);break;}}}
   // Lamps that move are lamps too: on an HDR screen the tail lights and the turbo are brighter than white.
   if(this.vetrina){for(const k of [-1,1]){const g=road.frame(a.s+.40,run.side(a)+k*.13,.14,{});vivi.push(['bianca',g.p,.05,.30]);}}else if(d<17&&!c.spin){const [av]=ruotaDietro(c,0,0),b=a.beta??0;for(const k of [-1,1]){const g=road.frame(Math.max(0,a.s+PERNO-Math.cos(b)*(PERNO-av+.09)-Math.sin(b)*k*.13),run.side(a)-Math.sin(b)*(PERNO-av+.09)+Math.cos(b)*k*.13,.17+(a.h??0)+hopLift(a.hop),{});vivi.push(['rossa',g.p,.055+c.freno*.05,.16+c.freno*.5]);}if(a.turbo>0){const g=road.frame(Math.max(0,a.s-.5),run.side(a),.11,{});vivi.push(['ciano',g.p,.16,.8]);}}
  }
  if(this.schizzi.caldo>.06&&m.out<=0){const g=road.frame(m.s+PERNO,side,.05,{});vivi.push(['ambra',g.p,.10,Math.min(.8,this.schizzi.caldo)]);}
  // Three lights, then green.
  if(this.luci){const vicino=this.arcoS-m.s>-6&&m.s<this.arcoS+8;this.arco.visible=vicino;if(vicino)this.luci.forEach((l,i)=>{const n=run.luci??0,verde=n>=4,si=verde||i<n;l.material.color.setRGB(...(verde?[.4,7,1.4]:si?[9,.35,.12]:[.05,.012,.012]));if(si)vivi.push([verde?'verde':'rossa',[0,0,0].map((_,k)=>l.getWorldPosition(P).getComponent(k)),.17,.95]);});}
  // Crossing things, energy that turns.
  for(const t of this.movers.userData.list){if(Math.abs(t.s-m.s)>90)continue;const l=laneSide(moverLane(t,run.time)),f=road.frame(t.s,l,.27);t.posti.get(this.movers).makeRotationX(-l*3.7).setPosition(...f.p);}
  vicini(this.file,m.s,this.movers);
  this.light(m.s+6,this.tint??=new THREE.Color());const lum=Math.max(.05,(this.tint.r+this.tint.g+this.tint.b)/3);this.key.color.copy(this.tint).multiplyScalar(1/lum).lerp(WHITE,.5);this.key.intensity=Math.min(2.3,.5+lum*2.2);const env=this.places.get(road.place(m.s+6).id)?.env;if(env)for(const k of this.solidi)if(k.envMap!==env){k.envMap=env;k.needsUpdate=true;}if(env)for(const k of this.solids){k.envMapIntensity=k.emissiveMap?.7:1.9;if(k.envMap!==env){k.envMap=env;k.needsUpdate=true;}}
  this.lampade(m,side,mood);
  this.segni.frame(time,me?.light??WHITE);this.nuvole.frame(dt,this.camera);this.schizzi.frame(dt);
  this.at=m.s;for(const {mesh,list} of Object.values(this.pieces)){list.forEach((k,i)=>{if(!(k.life>0)){mesh.setMatrixAt(i,HIDE);return;}k.life-=dt;k.v.y-=11*dt;k.v.multiplyScalar(Math.max(0,1-k.drag*dt));k.p.addScaledVector(k.v,dt);if(k.p.y<k.floor&&k.v.y<0){k.p.y=k.floor;k.v.y*=-.42;k.w*=.7;}k.r.x+=k.w*dt;k.r.y+=k.w*.6*dt;const z=k.size*Math.min(1,k.life/.22);M4.makeRotationFromEuler(k.r).setPosition(k.p).scale(S.set(z,z*(mesh===this.pieces.arancia.mesh?1:k.wide),z));mesh.setMatrixAt(i,M4);});mesh.instanceMatrix.needsUpdate=true;}
  this.fuoco.uniforms.ora.value=time%60;this.flames.forEach((q,i)=>{q.visible=m.turbo>0&&m.out<=0&&!!me;if(!q.visible)return;const w=.85+Math.random()*.3,c=Math.cos(m.beta||0),n=Math.sin(m.beta||0),x=-.62,z=i?.075:-.075;V0.set(PERNO+c*x-n*z,.115+(m.h||0)+hopLift(m.hop),n*x+c*z);M4.makeRotationY(-(m.beta||0)).scale(S.set(w*(.75+Math.min(1,m.turbo*2)*.45),w,w)).setPosition(V0);q.matrixAutoUpdate=false;q.matrix.multiplyMatrices(me.box.matrix,M4);});
  // The light follows the bends: every slice of it lies on the road.
  const ba=this.beam.geometry.attributes.position,br=this.beamRest,bf={};for(let i=0;i<ba.count;i++){const x=br[i*3]+2.3,z=br[i*3+2];road.frame(Math.min(road.length-1,m.s+.28+x),side*(1-x*.05)+z,.018,bf);ba.setXYZ(i,bf.p[0],bf.p[1],bf.p[2]);}ba.needsUpdate=true;const dark=1-Math.min(1,(this.tint.r+this.tint.g+this.tint.b)/2.4);this.beam.visible=m.out<=0;this.beam.material.color.setScalar(.22+1.5*dark*dark);
  // The collapse is heard and seen before it arrives.
  const gap=m.s-run.wave;if(run.status==='run'&&gap<13&&m.out<=0){const k=1-gap/13;this.shake=Math.max(this.shake,.18+k*.34);if(Math.random()<dt*(6+k*30)){const c=road.frame(Math.max(0,m.s-2.2),(Math.random()-.5)*3.8,.2);this.burst(V(c.p),V(c.t).multiplyScalar(m.v*1.25),2,.10+k*.16);}}
  this.look(run,dt,time,mood);this.sky.frame(road.place(m.s).id,dt,time,this.camera);
  const here=road.place(m.s),wet=here.id==='grondaia'&&m.s<here.to-12?1:0;this.rain.frame(wet,dt,time,this.camera,road,m.s,m.v);if(wet&&(this.bolt-=dt)<0){this.bolt=2.2+Math.random()*4;this.sky.bolt(1.5+Math.random()*2);this.thunder?.();}
  // Only what can be seen is drawn: this place, the next, the last; the far view belongs to one place at a time.
  this.keep(m.s,run.status!=='run');const names=this.course.places.map(p=>typeof p==='string'?p:p.id),i=names.indexOf(road.place(m.s).id);names.forEach((n,j)=>{const p=this.places.get(n);if(!p?.root)return;p.root.visible=j===i||(j===i+1&&here.to-m.s<48)||(j===i-1&&m.s-here.from<5);for(const o of p.far??[])o.visible=i===j;});
 }
 /** Low, close, a little late: the camera has weight. */
 look(run,dt,time,mood){
  // The showroom: one car, a slow walk around its nose, low, the way it is filmed.
  if(this.vetrina){const m=run.me,f=this.road.frame(m.s,run.side(m),0),a=.62+Math.sin(time*.22)*.34,t=V(f.t),r=V(f.r),u=V(f.u),c=V(f.p).addScaledVector(t,.05).addScaledVector(u,.10),largo=this.camera.aspect;this.eye=null;this.up.copy(u);
   this.camera.position.copy(c).addScaledVector(t,Math.cos(a)*1.55).addScaledVector(r,Math.sin(a)*1.55).addScaledVector(u,.24);this.camera.up.copy(u);this.camera.lookAt(c);this.camera.translateX(largo>1.5?-.05:0);this.fov=36;this.camera.fov=36;this.camera.updateProjectionMatrix();this.subject=c;this.vicino.value=0;this.key.target.position.copy(c);const sun=SKY[this.road.place(m.s).id].sun;this.key.position.copy(c).addScaledVector(P.copy(sun).setY(Math.max(.25,sun.y)),9);this.scene.fog.color.set(mood.fog);this.scene.fog.near=mood.near;this.scene.fog.far=mood.far;return;}
  this.arrivo=Math.max(0,this.arrivo-dt/1.5);const ar=this.arrivo**2*(3-2*this.arrivo);
  const m=run.me;this.deriva+=((m.giro>0?0:Math.max(-1.1,Math.min(1.1,m.beta)))-this.deriva)*Math.min(1,dt*6);const de=Math.sin(this.deriva);
  const road=this.road,side=run.side(m)-de*.20,fast=Math.max(0,Math.min(1.1,(m.v-6)/10)),f=road.frame(m.s,side*.72,0),b=1.72+fast*.42+this.kick*.22+ar*2.1,g=road.frame(Math.min(road.length-1,m.s+Math.min(3.4+fast*2.2,this.far(m.s))),side*.5,.26);
  this.kick=Math.max(0,this.kick-dt*1.6);this.shake=Math.max(0,this.shake-dt*2.2);
  const back=road.frame(Math.max(0,m.s-b*.5),side*.72,0),want=V(f.p).addScaledVector(V(f.t),-b*.72).addScaledVector(V(back.t),-b*.28).addScaledVector(V(f.u),mood.high-fast*.12+ar*.75).addScaledVector(V(f.r),-de*.42);
  const u=V(f.u);this.up.lerp(u,this.eye?1-Math.exp(-dt*11):1).normalize();
  if(!this.eye){this.eye=want.clone();this.target=V(g.p);}else{const c=Math.exp(-dt*22);want.addScaledVector(V(f.t),0);this.eye.lerp(want,1-c);this.target.lerp(V(g.p),1-Math.exp(-dt*16));}
  this.camera.position.copy(this.eye);if(this.shake>0){const k=this.shake*this.shake*.12;this.camera.position.x+=Math.sin(time*71)*k;this.camera.position.y+=Math.sin(time*83)*k;this.camera.position.z+=Math.sin(time*67)*k;}
  this.camera.up.copy(this.up);this.camera.lookAt(this.target);const lean=-road.value('bend',m.s)*m.v*.045-de*.05;this.camera.rotateZ(lean);
  this.fov+=(mood.fov+fast*9+this.kick*7+(m.turbo>0?7:0)+Math.abs(de)*5-this.fov)*Math.min(1,dt*6);this.camera.fov=this.fov;this.camera.updateProjectionMatrix();this.subject=V(f.p);this.vicino.value=this.camera.position.distanceTo(this.subject);
  const sun=SKY[road.place(m.s).id].sun;this.key.position.copy(this.subject).addScaledVector(P.copy(sun).setY(Math.max(.25,sun.y)),9);this.key.target.position.copy(this.subject);this.scene.fog.color.lerp(new THREE.Color(mood.fog),Math.min(1,dt*2));this.scene.fog.near+=(mood.near-this.scene.fog.near)*Math.min(1,dt*2);this.scene.fog.far+=(mood.far-this.scene.fog.far)*Math.min(1,dt*2);
 }
}
