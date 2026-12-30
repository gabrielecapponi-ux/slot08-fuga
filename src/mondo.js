import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {surface,baked,around,picture,owned,loaded,release} from './materia.js';import {servono} from './tappe.js';import {sguardi} from './occhio.js';import {VESTE,FORME,SCHEGGE,ROTTURA,palla,svanisce} from './arredi.js';
import {laneSide,GAP} from './road.js';
import {moverLane} from './course.js';
import {Cielo,SKY} from './cielo.js';
import {Pioggia} from './pioggia.js';
const at=p=>new URL('../'+p,import.meta.url).href,CAR=2.55,V=(a)=>new THREE.Vector3(...a);
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),HIDE=new THREE.Matrix4().makeScale(0,0,0),WHITE=new THREE.Color(1,1,1);
const unzip=async url=>{const r=await fetch(url);if(!r.ok)throw new Error(r.status+' '+url);return new GLTFLoader().parseAsync(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),'');};
export const PAINT=['#f2b705','#c8372d','#1f6feb','#e8e6df','#1e8f63','#7a3ff2'];
/** What each place feels like: haze, colour of the film, strength of the light on the cars. */
export const MOOD={
 cameretta:{fog:'#2a3240',near:30,far:120,grade:[1.02,1,.98],fov:47,high:.80},davanzale:{fog:'#6b7f9c',near:24,far:140,grade:[.97,1,1.05],fov:50,high:.76},grondaia:{fog:'#33465e',near:16,far:90,grade:[.93,1,1.08],fov:54,high:.80},
 giardino:{fog:'#1b2f2a',near:14,far:80,grade:[.96,1.03,.98],fov:50,high:.84},serra:{fog:'#3a6b60',near:16,far:80,grade:[.96,1.04,1],fov:52,high:.76},garage:{fog:'#2b1d12',near:14,far:80,grade:[1.05,1,.93],fov:50,high:.80},citta:{fog:'#1a1030',near:18,far:130,grade:[1.02,.97,1.06],fov:56,high:.72}
};
export class Mondo{
 constructor(renderer,course){
  this.renderer=renderer;this.course=course;this.road=course.road;this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(47,2,.05,320);this.places=new Map();this.probe=new Map();this.warm=[];this.far=sguardi(this.road,s=>MOOD[this.road.place(s).id]);this.cars=[];this.scene.fog=new THREE.Fog('#000',30,120);this.scene.background=new THREE.Color('#05070c');
  this.key=new THREE.DirectionalLight('#fff',1);this.scene.add(this.key,this.key.target);this.shake=0;this.kick=0;this.eye=null;this.up=new THREE.Vector3(0,1,0);this.fov=47;this.sky=new Cielo();this.scene.add(this.sky.mesh);this.rain=new Pioggia();this.scene.add(this.rain.mesh,this.rain.rings);this.bolt=4;this.thunder=null;this.build();
 }
 async place(id){
  if(this.places.has(id))return this.places.get(id);const slot={id,root:null};this.places.set(id,slot);const dir='luoghi/'+id+'/';
  try{
   const [glb,env,probe,looks]=await Promise.all([unzip(at(dir+'scena.glb.gz')),around(this.renderer,dir+'intorno.webp'),fetch(at(dir+'sonda.json')).then(r=>r.json()),fetch(at(dir+'materie.json')).then(r=>r.json())]);
   const lights={arredi:'punti'},light=g=>lights[g]??=picture(dir+'luce-'+g+'.webp',{data:true,repeat:false,aniso:4,channel:1});if(slot.gone)return slot;owned(id);
   const mats=new Map();glb.scene.traverse(o=>{if(!o.isMesh)return;let g=o;while(g&&!/^(strada|vicino|lontano|arredi|fondo)/.test(g.name))g=g.parent;const group=(g?.name.match(/^(strada|vicino|lontano|arredi|fondo)/)??['vicino'])[0],key=group+o.material.name;
    if(!mats.has(key)){const m=surface(o.material.name,light(group),looks);if(m.isMeshStandardMaterial)m.envMap=env;mats.set(key,m);}
    o.material=mats.get(key);if(group==='fondo')(slot.far??=[]).push(o);o.matrixAutoUpdate=false;o.updateMatrix();});owned(null);slot.mats=[...mats.values()];const images=await loaded(id);if(slot.gone)return slot;
   slot.env=env;slot.probe=probe;await this.renderer.compileAsync(glb.scene,this.camera,this.scene).catch(()=>{});if(slot.gone)return slot;
   // One picture a frame goes to the screen, long before the place is seen: no jolt at the door.
   glb.scene.visible=false;this.scene.add(glb.scene);slot.root=glb.scene;this.warm.push(...images);
  }catch(e){owned(null);slot.error=String(e);slot.when=performance.now();console.warn('luogo',id,e);}
  return slot;
 }
 leave(id){
  const p=this.places.get(id);if(!p)return;p.gone=true;this.places.delete(id);const next=this.places.values().next().value?.env;
  for(const c of this.cars)if(c.env&&c.env===p.env){c.env=next;for(const m of c.mats)m.envMap=next??null;}
  if(p.root){this.scene.remove(p.root);p.root.traverse(o=>o.geometry?.dispose());}for(const m of p.mats??[])m.dispose();const gone=release(id);this.warm=this.warm.filter(t=>!gone.has(t));p.env?.userData.target?.dispose();
 }
 /** Keeps in memory only what the road needs now; one place is prepared at a time. */
 keep(s,over){
  const names=this.course.places.map(p=>p.id??p),here=this.road.place(s),want=servono(names.indexOf(here.id),names.length,s-here.from,over).map(i=>names[i]);
  // A place that did not arrive is asked for again after a moment.
  for(const [id,p] of [...this.places])if(!want.includes(id)||(p.error&&performance.now()-p.when>2500))this.leave(id);
  if(!this.busy)for(const id of want)if(!this.places.has(id)){this.busy=this.place(id).finally(()=>{this.busy=null;});break;}
  if(this.warm.length)this.renderer.initTexture(this.warm.shift());
 }
 ready(s){const p=this.places.get(this.road.place(Math.min(s,this.road.length-1)).id);return !!p?.root;}
 /** The light that falls on the road at s, so a car is never brighter than its place. */
 light(s,out){const id=this.road.place(s).id,p=this.places.get(id)?.probe;if(!p)return out.setRGB(.5,.5,.55);const i=Math.max(0,Math.min(p.luce.length-1.001,s-p.da)),k=Math.floor(i),t=i-k,a=p.luce[k],b=p.luce[k+1]??a;return out.setRGB(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t);}
 async garage(ids){
  for(const [i,id] of ids.entries()){const g=await unzip(at(`../slot08-ignition/assets/mobile-fleet/fleet-${id}.glb.gz`)),root=g.scene.getObjectByName('CAR_GT');root.removeFromParent();const mats=new Map();
   root.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;if(!mats.has(n)){const m=o.material.clone();if(n.startsWith('MAT_lime_enamel')){m.color.set(PAINT[i]);m.roughness=.33;m.metalness=.45;m.clearcoat=.35;m.clearcoatRoughness=.2;}if(/tail/.test(n)){m.emissive=new THREE.Color('#ff1405');m.emissiveIntensity=5;}if(/optical/.test(n)){m.emissive=new THREE.Color('#dfeaff');m.emissiveIntensity=4;}mats.set(n,m);}o.material=mats.get(n);});
   const box=new THREE.Group();box.add(root);root.scale.setScalar(CAR);box.matrixAutoUpdate=false;const shade=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.72),this.shadeMat);shade.rotation.x=-Math.PI/2;shade.position.y=.012;box.add(shade);this.scene.add(box);this.cars.push({box,root,shade,mats:[...mats.values()],yaw:0,roll:0,nose:0,spin:null,light:new THREE.Color(.5,.5,.5),env:null});}
 }
 build(){
  const c=document.createElement('canvas');c.width=128;c.height=80;const x=c.getContext('2d'),g=x.createRadialGradient(64,40,6,64,40,62);g.addColorStop(0,'rgba(0,0,0,.92)');g.addColorStop(.55,'rgba(0,0,0,.72)');g.addColorStop(1,'rgba(0,0,0,0)');x.setTransform(1,0,0,.62,0,15);x.fillStyle=g;x.fillRect(0,-20,128,130);
  this.shadeMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false,blending:THREE.NormalBlending,polygonOffset:true,polygonOffsetFactor:-2});
  // Headlights: warm light thrown on the road ahead, stronger where it is dark.
  const bc=document.createElement('canvas');bc.width=256;bc.height=128;const bx=bc.getContext('2d'),im=bx.createImageData(256,128);for(let j=0;j<128;j++)for(let i=0;i<256;i++){const u=i/255,v=(j/127-.5)*2,w=.16+.62*u;let a=0;for(const o of [-.17,.17]){const d=(v-o*(1+u*.5))/w;a+=Math.exp(-d*d*2.6);}a*=Math.pow(1-u,1.5)*Math.min(1,u*9)*.62;im.data.set([255,226,180,255*Math.min(1,a)],(j*256+i)*4);}bx.putImageData(im,0,0);
  const bt=new THREE.CanvasTexture(bc);bt.colorSpace=THREE.SRGBColorSpace;const bg=new THREE.PlaneGeometry(4.6,1.9,30,8);bg.rotateX(-Math.PI/2);this.beam=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({map:bt,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3}));this.beam.frustumCulled=false;this.beamRest=bg.attributes.position.array.slice();this.scene.add(this.beam);
  // Things on the road, one draw call for each kind.
  const things=this.course.things,make=(kind,geo,mat,place)=>{const list=things.filter(t=>t.kind===kind&&(!place.where||place.where(this.road.place(t.s).id)));const m=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length));m.frustumCulled=false;m.userData.list=list;const f={};list.forEach((t,i)=>{this.road.frame(t.s,laneSide(t.lane),place.lift??0,f);M4.makeBasis(V(f.t),V(f.u),V(f.r)).setPosition(...f.p);if(place.scale)M4.scale(S.set(...place.scale));m.setMatrixAt(i,M4);t.at=[m,i,M4.clone()];});this.scene.add(m);return m;};
  const glow=(hex,k)=>new THREE.MeshBasicMaterial({color:new THREE.Color(hex).multiplyScalar(k),toneMapped:false});
  const pill=new THREE.CapsuleGeometry(.075,.16,6,16);pill.rotateZ(Math.PI/2);this.energy=make('energy',pill,glow('#39ffb0',3.2),{lift:.24});
  const chev=new THREE.Shape();for(const k of [0,1,2]){const a=k*.36;chev.moveTo(a,-.24);chev.lineTo(a+.2,0);chev.lineTo(a,.24);chev.lineTo(a+.13,.24);chev.lineTo(a+.33,0);chev.lineTo(a+.13,-.24);}const cg=new THREE.ShapeGeometry(chev);cg.rotateX(-Math.PI/2);cg.translate(-.5,.016,0);this.kickMesh=make('kick',cg,glow('#ffb020',3),{});
  // The same rule everywhere, a different object in every place.
  const carta=picture('../slot08-ignition/assets/real56/cardboard.webp'),oak=picture('../slot08-ignition/assets/real55/oak.webp'),stuff={card:new THREE.MeshStandardMaterial({map:carta,roughness:.92,color:'#b9b0a0',emissiveMap:carta,emissive:'#ffe2b0',emissiveIntensity:.34}),wood:new THREE.MeshStandardMaterial({map:oak,vertexColors:true,roughness:.72,color:new THREE.Color(3.6,3.6,3.6)}),clay:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86,side:THREE.DoubleSide})},band=glow('#fff4e0',1.4);
  for(const kind of ['solid','crate'])for(const look of new Set(Object.values(VESTE[kind]))){const f=FORME[look](),where=id=>VESTE[kind][id]===look;make(kind,f.geo,f.card?stuff.card:f.wood?stuff.wood:stuff.clay,{where});if(f.band){const [a,b,h,y]=f.band,g=new THREE.CylinderGeometry(a,b,h,26,1,true);g.translate(0,y,0);make(kind,g,band,{where});}}
  const arch=new THREE.TorusGeometry(.34,.022,8,28,Math.PI);arch.rotateY(Math.PI/2);this.fast=make('fast',arch,glow('#4fd6ff',4),{});
  const ball=new THREE.SphereGeometry(.27,28,18);this.movers=make('mover',ball,palla(),{lift:.27});this.movers.userData.list.forEach((t,i)=>this.movers.setColorAt(i,new THREE.Color(VESTE.mover[this.road.place(t.s).id])));this.solids=[...Object.values(stuff),this.movers.material];this.vicino={value:3};for(const k of [...Object.values(stuff),band,this.movers.material])svanisce(k,this.vicino);
  // Missing pieces of road: a dark mouth with bright broken edges.
  const holes=this.course.closed,hg=new THREE.PlaneGeometry(1,.52);hg.rotateX(-Math.PI/2);this.holes=new THREE.InstancedMesh(hg,new THREE.MeshBasicMaterial({color:'#000'}),holes.length);const eg=new THREE.BoxGeometry(.05,.03,.52);this.lips=new THREE.InstancedMesh(eg,glow('#ff4a1c',4),holes.length*2);const f={};holes.forEach((h,i)=>{const mid=(h.from+h.to)/2;this.road.frame(mid,laneSide(h.lane),.02,f);M4.makeBasis(V(f.t),V(f.u),V(f.r)).setPosition(...f.p).scale(S.set(h.to-h.from,1,1));this.holes.setMatrixAt(i,M4);for(const k of [0,1]){this.road.frame(k?h.to:h.from,laneSide(h.lane),.03,f);M4.makeBasis(V(f.t),V(f.u),V(f.r)).setPosition(...f.p);this.lips.setMatrixAt(i*2+k,M4);}});for(const m of [this.holes,this.lips]){m.frustumCulled=false;this.scene.add(m);}
  // Sparks and splinters.
  const sg=new THREE.PlaneGeometry(1,.012);this.sparks=new THREE.InstancedMesh(sg,new THREE.MeshBasicMaterial({color:new THREE.Color(5,2.3,.7),toneMapped:false,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),180);this.sparkle=Array.from({length:180},()=>({life:0}));this.sparks.frustumCulled=false;this.scene.add(this.sparks);
  // Three kinds of pieces, each made of its own stuff. Close to the eye they melt, so they never cover the road.
  const presso={value:1.6};this.pieces={};for(const [k,n] of [['lembo',90],['assicella',70],['arancia',24]]){const mat=svanisce((k==='lembo'?stuff.card:stuff.wood).clone(),presso);mat.side=THREE.DoubleSide;const mesh=new THREE.InstancedMesh(SCHEGGE[k](),mat,n);mesh.frustumCulled=false;this.solids.push(mat);this.scene.add(mesh);this.pieces[k]={mesh,next:0,list:Array.from({length:n},()=>({life:0}))};}
  this.nextSpark=0;
  // Turbo: two short hot tongues.
  const flame=new THREE.ConeGeometry(.05,.5,12,1,true);flame.rotateZ(Math.PI/2);flame.translate(-.25,0,0);this.flames=[-1,1].map(()=>{const m=new THREE.Mesh(flame,new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,3.6,7),toneMapped:false,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.visible=false;this.scene.add(m);return m;});
 }
 spark(p,v,n=6,spread=1.6){for(let i=0;i<n;i++){const k=this.sparkle[this.nextSpark=(this.nextSpark+1)%this.sparkle.length];k.life=k.max=.16+Math.random()*.3;k.p=p.clone();k.v=v.clone().add(P.set((Math.random()-.5)*spread,Math.random()*spread,(Math.random()-.5)*spread));}}
 burst(p,v,n=18,size=.12){const flat=this.road.frame(this.at??0,0,0).u[1]>.8,mix=ROTTURA[VESTE.crate[this.road.place(this.at??0).id]];for(const [kind,parts] of mix){const pool=this.pieces[kind],round=kind==='arancia';for(let i=0;i<Math.max(1,Math.round(n*parts/10));i++){const k=pool.list[pool.next=(pool.next+1)%pool.list.length],q=Math.random();k.life=k.full=.9+Math.random()*.7;k.size=round?.17:size*(.45+2.1*q*q);k.wide=.6+Math.random()*.7;k.floor=flat?p.y-.05:-1e9;k.drag=round?.25:1.1+Math.random()*1.5;k.p=p.clone().add(P.set((Math.random()-.5)*.35,Math.random()*.35,(Math.random()-.5)*.35));k.v=v.clone().multiplyScalar(.45+Math.random()*.75).add(P.set((Math.random()-.5)*6,1.2+Math.random()*4.2,(Math.random()-.5)*6));k.r=new THREE.Euler(Math.random()*6,Math.random()*6,0);k.w=(round?5:7)+Math.random()*15;}}}
 event(e,run){
  const m=run.me,f=this.road.frame(m.s,run.side(m),.12),p=V(f.p),v=V(f.t).multiplyScalar(Math.max(3,m.v)),hide=id=>{const t=this.course.things[id]??0,q=this.course.things.find(t=>t.id===id);if(q?.at){q.at[0].setMatrixAt(q.at[1],HIDE);q.at[0].instanceMatrix.needsUpdate=true;}};
  if(e.type==='energy'){hide(e.id);this.spark(p,v,5,2);}else if(e.type==='smash'||e.type==='hit'){hide(e.id);this.burst(p,v,34,.16);this.shake=.5;}
  else if(e.type==='crash'){this.shake=1;this.spark(p,v,40,5);this.burst(p,v,10,.08);const c=this.cars[0];if(c)c.spin={p,v:v.multiplyScalar(.8).add(new THREE.Vector3(0,3.2,0)),a:0,x:Math.random()-.5};}
  else if(e.type==='back'){if(this.cars[0])this.cars[0].spin=null;}
  else if(e.type==='knock'){this.shake=.55;const r=this.cars[e.id+1];if(r){const g=this.road.frame(run.rivals[e.id].s,laneSide(run.rivals[e.id].lane),.1),q=V(g.p);this.spark(q,v,34,4);r.spin={p:q,v:v.clone().multiplyScalar(.7).add(V(g.r).multiplyScalar((e.dir||(Math.random()<.5?-1:1))*4)).add(new THREE.Vector3(0,3.6,0)),a:0,x:1};}}
  else if(e.type==='rammed'||e.type==='bump'||e.type==='push'){this.shake=Math.max(this.shake,.3);this.spark(p,v,12,2.5);}else if(e.type==='turbo'||e.type==='kick'||e.type==='fast')this.kick=1;
 }
 reset(){for(const t of this.course.things)if(t.at){t.at[0].setMatrixAt(t.at[1],t.at[2]);t.at[0].instanceMatrix.needsUpdate=true;}for(const c of this.cars)c.spin=null;this.eye=null;}
 car(c,s,side,lift,{yaw=0,roll=0,nose=0},dt,time){
  if(c.spin){const q=c.spin;q.v.y-=11*dt;q.p.addScaledVector(q.v,dt);q.a+=dt*9;E.set(q.a*(.6+q.x),q.a*.8,q.a*.5);c.box.matrix.makeRotationFromEuler(E).setPosition(q.p);c.shade.visible=false;}
  else{c.shade.visible=true;const k=Math.min(1,dt*13);c.yaw+=(yaw-c.yaw)*k;c.roll+=(roll-c.roll)*k;c.nose+=(nose-c.nose)*k;const f=this.road.frame(s,side,0,c.f??={});X.set(...f.t);Y.set(...f.u);Z.set(...f.r);c.box.matrix.makeBasis(X,Y,Z).setPosition(...f.p);c.root.position.y=lift;E.set(c.roll,-c.yaw,c.nose,'YXZ');c.root.quaternion.setFromEuler(E);c.shade.scale.setScalar(1+lift*1.4);c.shade.material.opacity=1;}
  c.box.matrixWorldNeedsUpdate=true;this.light(s,c.want??=new THREE.Color());c.light.lerp(c.want,Math.min(1,dt*9));const env=this.places.get(this.road.place(s).id)?.env;if(env&&c.env!==env){c.env=env;for(const m of c.mats)m.envMap=env;}const l=Math.max(.16,Math.min(2.2,.35+(c.light.r+c.light.g+c.light.b)*.42));for(const m of c.mats)m.envMapIntensity=l;
 }
 frame(run,dt,time){
  const m=run.me,road=this.road,mood=MOOD[road.place(m.s).id],hopLift=h=>h>0?Math.sin(Math.PI*(1-h/.19))*.16:0;
  const me=this.cars[0],side=run.side(m),bend=road.value('bend',m.s),sl=m.slide>0?Math.min(1,.35+m.slide*2):0,moving=m.hop>0?(m.lane-m.from):0;
  if(me){me.box.visible=m.shield<=0||Math.floor(time*16)%3>0;this.car(me,m.s,side,hopLift(m.hop),{yaw:Math.sign(bend)*sl*.42+moving*.30,roll:-moving*.28-bend*m.v*.05,nose:m.turbo>0?.05:m.gas?.018:-.03},dt,time);}
  run.rivals.forEach((r,i)=>{const c=this.cars[i+1];if(!c)return;if(c.spin&&r.out<=0)c.spin=null;c.box.visible=!!c.spin||(r.out<=0&&Math.abs(r.s-m.s)<70);if(!c.box.visible)return;const mv=r.hop>0?r.lane-r.from:0,shiver=r.aim>0?Math.sin(time*60)*.03:0;this.car(c,r.s,run.side(r)+shiver,hopLift(r.hop),{yaw:mv*.3,roll:-mv*.25-road.value('bend',r.s)*r.v*.05,nose:0},dt,time);});
  // Crossing things, energy that turns.
  for(const [i,t] of this.movers.userData.list.entries()){if(run.used.has(t.id)||Math.abs(t.s-m.s)>60)continue;const f=road.frame(t.s,(moverLane(t,run.time)-1)*GAP,.27);M4.makeRotationX(-(moverLane(t,run.time)-1)*2.3).setPosition(...f.p);this.movers.setMatrixAt(i,M4);}this.movers.instanceMatrix.needsUpdate=true;
  this.light(m.s+6,this.tint??=new THREE.Color());const lum=Math.max(.05,(this.tint.r+this.tint.g+this.tint.b)/3);this.key.color.copy(this.tint).multiplyScalar(1/lum).lerp(WHITE,.5);this.key.intensity=Math.min(2.3,.5+lum*2.2);const env=this.places.get(road.place(m.s+6).id)?.env;if(env)for(const k of this.solids){k.envMapIntensity=k.emissiveMap?.7:1.9;if(k.envMap!==env){k.envMap=env;k.needsUpdate=true;}}
  // Sparks from the brush while sliding, always from the rear.
  const f=road.frame(m.s-.25,side,.03),back=V(f.t).multiplyScalar(m.v*.35);if(m.out<=0&&(m.slide>0||m.load>.35)&&Math.random()<.9)this.spark(V(f.p),back,m.slide>0?4:2,1.5);if(m.out<=0&&m.v>13&&Math.random()<.4)this.spark(V(f.p),back,1,1);
  this.sparkle.forEach((k,i)=>{if(!(k.life>0)){this.sparks.setMatrixAt(i,HIDE);return;}k.life-=dt;k.v.y-=7*dt;k.p.addScaledVector(k.v,dt);X.copy(k.v).normalize();Z.copy(this.camera.position).sub(k.p).cross(X).normalize();Y.crossVectors(Z,X);M4.makeBasis(X,Z,Y).setPosition(k.p).scale(S.set(Math.min(.5,k.v.length()*.035)*(k.life/k.max),k.life/k.max,1));this.sparks.setMatrixAt(i,M4);});this.sparks.instanceMatrix.needsUpdate=true;
  this.at=m.s;for(const {mesh,list} of Object.values(this.pieces)){list.forEach((k,i)=>{if(!(k.life>0)){mesh.setMatrixAt(i,HIDE);return;}k.life-=dt;k.v.y-=11*dt;k.v.multiplyScalar(Math.max(0,1-k.drag*dt));k.p.addScaledVector(k.v,dt);if(k.p.y<k.floor&&k.v.y<0){k.p.y=k.floor;k.v.y*=-.42;k.w*=.7;}k.r.x+=k.w*dt;k.r.y+=k.w*.6*dt;const z=k.size*Math.min(1,k.life/.22);M4.makeRotationFromEuler(k.r).setPosition(k.p).scale(S.set(z,z*(mesh===this.pieces.arancia.mesh?1:k.wide),z));mesh.setMatrixAt(i,M4);});mesh.instanceMatrix.needsUpdate=true;}
  this.flames.forEach((q,i)=>{q.visible=m.turbo>0&&m.out<=0;if(!q.visible)return;const g=road.frame(m.s-.33,side+(i?.075:-.075),.1);M4.makeBasis(V(g.t),V(g.u),V(g.r)).setPosition(...g.p);const w=.8+Math.random()*.5;M4.scale(S.set(w*1.3,w,w));q.matrixAutoUpdate=false;q.matrix.copy(M4);});
  // The light follows the bends: every slice of it lies on the road.
  const ba=this.beam.geometry.attributes.position,br=this.beamRest,bf={};for(let i=0;i<ba.count;i++){const x=br[i*3]+2.3,z=br[i*3+2];road.frame(Math.min(road.length-1,m.s+.28+x),side*(1-x*.05)+z,.018,bf);ba.setXYZ(i,bf.p[0],bf.p[1],bf.p[2]);}ba.needsUpdate=true;const dark=1-Math.min(1,(this.tint.r+this.tint.g+this.tint.b)/2.4);this.beam.visible=m.out<=0;this.beam.material.color.setScalar(.22+1.5*dark*dark);
  // The collapse is heard and seen before it arrives.
  const gap=m.s-run.wave;if(run.status==='run'&&gap<13&&m.out<=0){const k=1-gap/13;this.shake=Math.max(this.shake,.18+k*.34);if(Math.random()<dt*(6+k*30)){const c=road.frame(Math.max(0,m.s-2.2),(Math.random()-.5)*2.6,.2);this.burst(V(c.p),V(c.t).multiplyScalar(m.v*1.25),2,.10+k*.16);}}
  this.look(run,dt,time,mood);this.sky.frame(road.place(m.s).id,dt,time,this.camera);
  const here=road.place(m.s),wet=here.id==='grondaia'&&m.s<here.to-12?1:0;this.rain.frame(wet,dt,time,this.camera,road,m.s,m.v);if(wet&&(this.bolt-=dt)<0){this.bolt=2.2+Math.random()*4;this.sky.bolt(1.5+Math.random()*2);this.thunder?.();}
  // Only what can be seen is drawn: this place, the next, the last; the far view belongs to one place at a time.
  this.keep(m.s,run.status!=='run');const names=this.course.places.map(p=>typeof p==='string'?p:p.id),i=names.indexOf(road.place(m.s).id);names.forEach((n,j)=>{const p=this.places.get(n);if(!p?.root)return;p.root.visible=j===i||(j===i+1&&here.to-m.s<48)||(j===i-1&&m.s-here.from<5);for(const o of p.far??[])o.visible=i===j;});
 }
 /** Low, close, a little late: the camera has weight. */
 look(run,dt,time,mood){
  const m=run.me,road=this.road,side=run.side(m),fast=Math.max(0,(m.v-6)/10),f=road.frame(m.s,side*.72,0),b=1.72+fast*.42+this.kick*.22,g=road.frame(Math.min(road.length-1,m.s+Math.min(3.4+fast*2.2,this.far(m.s))),side*.5,.26);
  this.kick=Math.max(0,this.kick-dt*1.6);this.shake=Math.max(0,this.shake-dt*2.2);
  const back=road.frame(Math.max(0,m.s-b*.5),side*.72,0),want=V(f.p).addScaledVector(V(f.t),-b*.72).addScaledVector(V(back.t),-b*.28).addScaledVector(V(f.u),mood.high-fast*.12);
  const u=V(f.u);this.up.lerp(u,this.eye?1-Math.exp(-dt*11):1).normalize();
  if(!this.eye){this.eye=want.clone();this.target=V(g.p);}else{const c=Math.exp(-dt*22);want.addScaledVector(V(f.t),0);this.eye.lerp(want,1-c);this.target.lerp(V(g.p),1-Math.exp(-dt*16));}
  this.camera.position.copy(this.eye);if(this.shake>0){const k=this.shake*this.shake*.12;this.camera.position.x+=Math.sin(time*71)*k;this.camera.position.y+=Math.sin(time*83)*k;this.camera.position.z+=Math.sin(time*67)*k;}
  this.camera.up.copy(this.up);this.camera.lookAt(this.target);const lean=-road.value('bend',m.s)*m.v*.045;this.camera.rotateZ(lean);
  this.fov+=(mood.fov+fast*9+this.kick*7+(m.turbo>0?7:0)-this.fov)*Math.min(1,dt*6);this.camera.fov=this.fov;this.camera.updateProjectionMatrix();this.subject=V(f.p);this.vicino.value=this.camera.position.distanceTo(this.subject);
  const sun=SKY[road.place(m.s).id].sun;this.key.position.copy(this.subject).addScaledVector(P.copy(sun).setY(Math.max(.25,sun.y)),9);this.key.target.position.copy(this.subject);this.scene.fog.color.lerp(new THREE.Color(mood.fog),Math.min(1,dt*2));this.scene.fog.near+=(mood.near-this.scene.fog.near)*Math.min(1,dt*2);this.scene.fog.far+=(mood.far-this.scene.fog.far)*Math.min(1,dt*2);
 }
}
