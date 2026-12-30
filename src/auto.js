import * as THREE from 'three';
/** A car for the race: wheels that roll and steer by themselves, a body that leans on them. */
export const CAR=2.55,PERNO=.24;
const RUOTE=/^GT_(tyre|alloy|wheel_spoke|brake)/;
/** Tyres, rims, nuts, discs and calipers become one mesh: colour, roughness and metal live in the points. */
function ruote(list){
 let n=0,m=0;for(const o of list){n+=o.geometry.attributes.position.count;m+=o.geometry.index.count;}
 const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),K=new Float32Array(n*4),I=n>65535?new Uint32Array(m):new Uint16Array(m),v=new THREE.Vector3();let a=0,b=0;
 const box=[new THREE.Box3(),new THREE.Box3()];let zc=0;
 for(const o of list)if(/tyre/.test(o.name)){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrix);box[+(v.x>0)].expandByPoint(v);}}
 for(const o of list){const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,k=o.material,turn=/brake/.test(o.name)?0:1;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrix);P.set([v.x,v.y,v.z],(a+i)*3);K.set([k.roughness,k.metalness,turn,v.x>0?1:0],(a+i)*4);v.fromBufferAttribute(q,i).transformDirection(o.matrix);N.set([v.x,v.y,v.z],(a+i)*3);C.set([k.color.r,k.color.g,k.color.b],(a+i)*3);}
  for(let i=0;i<g.index.count;i++)I[b+i]=g.index.getX(i)+a;a+=p.count;b+=g.index.count;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('ruota',new THREE.BufferAttribute(K,4));g.setIndex(new THREE.BufferAttribute(I,1));
 const [r,f]=box,mid=x=>[(x.min.x+x.max.x)/2,(x.min.y+x.max.y)/2];zc=(r.max.z*.5+r.max.z*.5)*.82;
 return{geometry:g,assi:new THREE.Vector4(...mid(r),...mid(f)),mezza:zc,raggio:(r.max.y-r.min.y)/2,larga:Math.min(.05,r.max.z*.3)};
}
const gomme=(assi,mezza)=>{
 const m=new THREE.MeshStandardMaterial({name:'ruote',vertexColors:true,roughness:1,metalness:1}),u={assi:{value:assi},mezza:{value:mezza},giro:{value:new THREE.Vector3()}};m.userData.u=u;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader='attribute vec4 ruota;uniform vec4 assi;uniform float mezza;uniform vec3 giro;varying vec2 rm63;\nmat2 rot63(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}\n'+s.vertexShader
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    rm63=ruota.xy;float av=ruota.w;mat2 gz=rot63(-(av>.5?giro.y:giro.x)*ruota.z),gy=rot63(giro.z*av);objectNormal.xy=gz*objectNormal.xy;objectNormal.xz=gy*objectNormal.xz;`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vec2 pv=av>.5?assi.zw:assi.xy;transformed.xy=pv+gz*(transformed.xy-pv);vec2 pz=vec2(pv.x,sign(position.z)*mezza);transformed.xz=pz+gy*(transformed.xz-pz);`);
  s.fragmentShader='varying vec2 rm63;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=rm63.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=rm63.y;');};
 m.customProgramCacheKey=()=>'ruote-fuga';return m;};
/** Read once from the file; every car on the grid is a copy that shares the shapes. */
export function stampo(scene){
 const root=scene.getObjectByName('CAR_GT');root.removeFromParent();root.position.set(0,0,0);root.updateMatrixWorld(true);const giu=[],su=[];
 root.traverse(o=>{if(!o.isMesh)return;o.updateMatrix();o.matrix.copy(o.matrixWorld);(RUOTE.test(o.name)?giu:su).push(o);});return{su,...ruote(giu)};
}
export function nuova(st,vernice,ombra,lieve){
 const box=new THREE.Group(),gira=new THREE.Group(),corpo=new THREE.Group(),mats=[],code=[],fari=[];box.matrixAutoUpdate=false;gira.scale.setScalar(1);
 const by=new Map();for(const o of st.su){const n=o.material.name;if(!by.has(n)){const m=o.material.clone();by.set(n,m);mats.push(m);
   if(n.startsWith('MAT_lime_enamel')){m.color.set(vernice);m.roughness=.34;m.metalness=.42;m.clearcoat=.4;m.clearcoatRoughness=.2;}
   if(/tail/.test(n)){m.emissive=new THREE.Color('#ff1405');m.emissiveIntensity=2.4;code.push(m);}if(/optical/.test(n)){m.emissive=new THREE.Color('#dfeaff');m.emissiveIntensity=5;fari.push(m);}}
  const q=new THREE.Mesh(o.geometry,by.get(n));q.matrixAutoUpdate=false;q.matrix.copy(o.matrix);corpo.add(q);}
 const r=gomme(st.assi,st.mezza);mats.push(r);const w=new THREE.Mesh(st.geometry,r),telaio=new THREE.Group(),vicino=[...corpo.children,w],lontano=[];telaio.scale.setScalar(CAR);telaio.add(corpo,w);
 // Far away the same car wears a fifth of the points.
 if(lieve){for(const o of lieve.su){const m=by.get(o.material.name);if(!m)continue;const q=new THREE.Mesh(o.geometry,m);q.matrixAutoUpdate=false;q.matrix.copy(o.matrix);q.visible=false;corpo.add(q);lontano.push(q);}const q=new THREE.Mesh(lieve.geometry,r);q.visible=false;telaio.add(q);lontano.push(q);}
 const shade=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.72),ombra);shade.rotation.x=-Math.PI/2;shade.position.y=.012;gira.add(telaio,shade);box.add(gira);
 return{pieno:true,vicino,lontano,box,gira,telaio,corpo,shade,mats,code,fari,ruote:r.userData.u.giro.value,raggio:st.raggio*CAR,mezza:st.mezza*CAR,dietro:st.assi.x*CAR,larga:st.larga*CAR,light:new THREE.Color(.5,.5,.5),env:null,spin:null,roll:0,nose:0,su:0,molla:0,ultimi:[null,null]};
}
/** Swaps the full car for the light one; the two distances differ, so it never flickers. */
export function dettaglio(c,d){const p=!c.lontano.length||(c.pieno?d<5.6:d<4.6);if(p===c.pieno)return;c.pieno=p;for(const m of c.vicino)m.visible=p;for(const m of c.lontano)m.visible=!p;}
const M=(a,l)=>Math.max(-l,Math.min(l,a));
/** Puts the car on the road: the pin stays in the slot, the tail goes where physics sent it. */
export function posa(c,a,dt,{lift=0,k=0,lean=0,vibra=0}={}){
 const b=a.beta??0;c.gira.rotation.y=-b;c.gira.position.set(PERNO-Math.cos(b)*PERNO,0,-Math.sin(b)*PERNO);
 const q=1-Math.exp(-dt*12),aria=(a.h??0)>.01;c.roll+=(M(-(a.lat??0)*.0062,.085)+lean-c.roll)*q;c.nose+=((aria?M((a.vh??0)*.05,.16):M((a.acc??0)*.0062,.06))-c.nose)*q;
 const su=lift+(a.h??0);c.molla+=((c.su-su)*2.2-c.molla)*Math.min(1,dt*14);c.su=su;c.telaio.position.y=su;c.telaio.rotation.x=lift?lean*.7:0;
 c.corpo.rotation.set(c.roll+vibra*.6,0,c.nose+vibra);c.corpo.position.y=Math.max(-.004,Math.min(.006,c.molla*.012))+Math.abs(vibra)*.08;
 c.ruote.x=(c.ruote.x+(a.w??a.v)*dt/c.raggio)%6.28318;c.ruote.y=(c.ruote.y+(a.v??0)*dt/c.raggio)%6.28318;c.ruote.z=M(-b+k*.5,.62);
 c.shade.scale.setScalar(1+su*1.4);
}
/** Where a rear wheel touches: how far along the road and how far aside, from the centre of the car. */
export function ruotaDietro(c,b,lato){const x=c.dietro-PERNO,z=lato*c.mezza,co=Math.cos(b),si=Math.sin(b);return[PERNO+co*x-si*z,si*x+co*z];}
