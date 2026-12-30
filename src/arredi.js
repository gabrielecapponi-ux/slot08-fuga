import * as THREE from 'three';
/** What stands on the road, dressed for its place. One rule never changes, so a glance is enough:
 * a bright band means it does not give way; wood or cardboard breaks under the turbo. */
export const VESTE={solid:{cameretta:'cono',davanzale:'vaso',grondaia:'comignolo',giardino:'ceppo',serra:'vaso',garage:'cono',citta:'cono'},
 crate:{cameretta:'cartone',davanzale:'cassetta',grondaia:'cassetta',giardino:'cassetta',serra:'cassetta',garage:'cartone',citta:'cartone'},
 mover:{cameretta:'#ffc21a',davanzale:'#ff7a1c',grondaia:'#cfe63a',giardino:'#e6432e',serra:'#ff9a1f',garage:'#d9dee6',citta:'#ff3fa4'}};
const paint=(g,hex)=>{const c=new THREE.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;};
const join=list=>{const o=new THREE.BufferGeometry(),q=list.map(g=>g.index?g.toNonIndexed():g);for(const [k,n] of [['position',3],['normal',3],['uv',2],['color',3]]){const a=new Float32Array(q.reduce((s,g)=>s+g.attributes[k].array.length,0));let at=0;for(const g of q){a.set(g.attributes[k].array,at);at+=g.attributes[k].array.length;}o.setAttribute(k,new THREE.BufferAttribute(a,n));}return o;};
/** Turned pieces: each stretch of the profile has its own colour and its own clean edge. */
const turned=(parts,seg=56)=>join(parts.map(([hex,...p])=>paint(new THREE.LatheGeometry(p.map(([r,y])=>new THREE.Vector2(r,y)),seg),hex)));
const box=(w,h,d,x,y,z,hex)=>{const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);return paint(g,hex);};
export const FORME={
 cono:()=>({geo:turned([['#d8342a',[.30,0],[.30,.035]],['#d8342a',[.30,.035],[.25,.04]],['#d8342a',[.25,.04],[.17,.60]],['#a82018',[.17,.60],[.15,.62],[0,.62]]]),band:[.198,.214,.12,.37]}),
 vaso:()=>({geo:turned([['#b9532e',[.165,0],[.228,.38]],['#c8623a',[.228,.38],[.270,.385]],['#c8623a',[.270,.385],[.282,.50]],['#a84826',[.282,.50],[.245,.50]],['#2a1a12',[.245,.47],[.12,.485],[0,.49]]]),band:[.212,.196,.10,.20]}),
 comignolo:()=>({geo:turned([['#8f3f2b',[.21,0],[.21,.34]],['#c9c2b4',[.21,.34],[.265,.35]],['#c9c2b4',[.265,.35],[.265,.42]],['#c9c2b4',[.265,.42],[.17,.43]],['#7c3322',[.17,.43],[.155,.62]],['#15110f',[.155,.62],[.12,.62],[.11,.5],[0,.5]]]),band:[.214,.214,.10,.18]}),
 ceppo:()=>({geo:turned([['#a5774a',[.30,0],[.245,.09]],['#b98a58',[.245,.09],[.225,.26]],['#a5774a',[.225,.26],[.232,.47]],['#f6d9a4',[.232,.47],[.12,.476]],['#e2b67a',[.12,.476],[0,.48]]]),wood:true,band:[.232,.234,.10,.30]}),
 cartone:()=>({geo:paint(new THREE.BoxGeometry(.44,.46,.5).translate(0,.23,0),'#ffffff'),card:true}),
 cassetta:()=>{const l=[box(.44,.02,.50,0,.02,0,'#c99b62')];for(const x of [-.21,.21])for(const z of [-.24,.24])l.push(box(.045,.36,.045,x,.18,z,'#b07f48'));
  for(const [k,y] of [.07,.18,.29].entries()){const c=['#e0b478','#d3a466','#dcae70'][k];for(const z of [-.255,.255])l.push(box(.47,.085,.016,0,y,z,c));for(const x of [-.225,.225])l.push(box(.016,.085,.50,x,y,0,c));}
  for(const [x,z,y] of [[-.11,-.14,.31],[.11,-.13,.32],[0,0,.36],[-.12,.13,.32],[.11,.14,.31]]){const g=new THREE.SphereGeometry(.105,26,18);g.translate(x,y,z);g.attributes.uv.array.fill(.5);l.push(paint(g,'#ff8a14'));}
  return{geo:join(l),wood:true};}
};
/** A ball with a pale band: seen spinning, it tells which way it goes. */
export function palla(){const m=new THREE.MeshStandardMaterial({roughness:.3});m.onBeforeCompile=s=>{s.vertexShader='varying vec2 vF;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=uv;');s.fragmentShader='varying vec2 vF;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat b=step(abs(fract(vF.x*2.)-.5),.10);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.90,.84),b);');};return m;}

/** Once passed, a thing stands between the eye and the car: it melts away in fine grain, so the car is never hidden. */
export function svanisce(mat,vicino){const prima=mat.onBeforeCompile;mat.onBeforeCompile=(sh,r)=>{prima?.call(mat,sh,r);sh.uniforms.vicino=vicino;
  sh.fragmentShader='uniform float vicino;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat resta=smoothstep(vicino-.62,vicino-.22,1./gl_FragCoord.w);if(resta<.99&&resta<=fract(52.9829189*fract(dot(gl_FragCoord.xy+floor(vicino*997.)*5.588,vec2(.06711056,.00583715)))))discard;');};
 const nome=mat.uuid;mat.customProgramCacheKey=()=>'svanisce'+nome;return mat;}
/** What flies off when a thing breaks. A flap is a torn sheet with a fold; a slat is a split board. */
const strappo=[[-.5,-.31],[-.22,-.36],[-.05,-.27],[.18,-.37],[.5,-.24],[.43,.02],[.52,.22],[.24,.36],[.06,.27],[-.16,.38],[-.47,.25],[-.41,.04]];
const foglio=(punti,spesso,piega)=>{const q=new THREE.Shape(punti.map(([x,y])=>new THREE.Vector2(x,y))),g=new THREE.ExtrudeGeometry(q,{depth:spesso,bevelEnabled:false,steps:1}),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);u.setXY(i,x+.5,y+.5);p.setZ(i,p.getZ(i)-spesso/2+Math.abs(x)*piega);}g.computeVertexNormals();return g;};
export const SCHEGGE={
 lembo:()=>paint(foglio(strappo,.045,.42),'#ffffff'),
 assicella:()=>paint(foglio([[-.5,-.09],[.31,-.10],[.5,-.03],[.36,.02],[.47,.09],[-.38,.10],[-.52,.04],[-.43,-.02]],.05,0),'#e0b478'),
 arancia:()=>{const g=new THREE.SphereGeometry(.5,24,16);g.attributes.uv.array.fill(.5);return paint(g,'#ff8a14');}
};
/** Which pieces, and how many out of ten. */
export const ROTTURA={cartone:[['lembo',10]],cassetta:[['assicella',7],['arancia',3]]};
