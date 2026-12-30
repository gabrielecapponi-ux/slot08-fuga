import * as THREE from 'three';
import {smokePixels} from '../../slot08-ignition/src/render/smoke-profile.js';
/** What the tyres leave behind. Three pools, three draw calls; every floor speaks its own way. */
const STRISCE=900,NUVOLE=130,SCHIZZI=320,V=new THREE.Vector3(),TIPI={gomma:0,acqua:1,solco:2,graffio:3};
export class Segni{
 constructor(scene){
  const g=new THREE.BufferGeometry();this.p=new THREE.BufferAttribute(new Float32Array(STRISCE*12),3).setUsage(THREE.DynamicDrawUsage);this.d=new THREE.BufferAttribute(new Float32Array(STRISCE*16),4).setUsage(THREE.DynamicDrawUsage);
  const ix=new Uint16Array(STRISCE*6);for(let i=0;i<STRISCE;i++)ix.set([0,1,2,2,1,3].map(k=>i*4+k),i*6);g.setAttribute('position',this.p);g.setAttribute('dato',this.d);g.setIndex(new THREE.BufferAttribute(ix,1));
  this.u={ora:{value:0},luce:{value:new THREE.Color(1,1,1)}};
  this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'segni',transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:this.u,
   vertexShader:'attribute vec4 dato;varying vec4 vD;varying vec3 vP;void main(){vD=dato;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float ora;uniform vec3 luce;varying vec4 vD;varying vec3 vP;
    float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
    void main(){float x=vD.x,f=vD.y,eta=ora-vD.w;int t=int(vD.z+.5);float bordo=smoothstep(1.,.72,abs(x));
     float riga=.72+.28*h(vec2(floor(x*9.),7.)),grana=.8+.2*h(floor(vP.xz*70.));vec3 c;float a;
     if(t==0){c=vec3(.012,.011,.012);a=.78*f*riga*grana*bordo;}
     else if(t==1){c=luce*vec3(.10,.12,.14);a=.5*f*bordo*(1.-smoothstep(.6,2.6,eta));}
     else if(t==2){c=luce*vec3(.035,.02,.012);a=.85*f*bordo*grana;}
     else{float g=step(.62,h(vec2(floor(x*13.),3.)));c=luce*mix(vec3(.05),vec3(.62,.60,.56),g);a=(.25+.55*g)*f*bordo;}
     a*=1.-smoothstep(9.,14.,eta);if(a<.01)discard;gl_FragColor=vec4(c,a);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`}));this.mesh.frustumCulled=false;this.mesh.renderOrder=1;scene.add(this.mesh);this.n=0;this.da=-1;
 }
 /** a and b: [left point, right point] at the start and at the end of the piece. */
 pezzo(a,b,forza0,forza1,tipo,ora){const i=this.n=(this.n+1)%STRISCE,p=this.p.array,d=this.d.array,t=TIPI[tipo]??0;[a[0],a[1],b[0],b[1]].forEach((q,k)=>p.set(q,i*12+k*3));for(let k=0;k<4;k++)d.set([k%2?1:-1,k<2?forza0:forza1,t,ora],i*16+k*4);(this.nuovi??=[]).push(i);}
 frame(ora,luce){this.u.ora.value=ora;this.u.luce.value.copy(luce);if(!this.nuovi?.length)return;for(const [a,k] of [[this.p,12],[this.d,16]]){a.clearUpdateRanges();for(const i of this.nuovi)a.addUpdateRange(i*k,k);a.needsUpdate=true;}this.nuovi.length=0;}
 pulisci(){this.d.array.fill(0);this.d.clearUpdateRanges();this.d.needsUpdate=true;if(this.nuovi)this.nuovi.length=0;}
}
/** Smoke, dust and mist: soft slices that swell, slow down and thin out. */
export class Nuvole{
 constructor(scene){
  const t=new THREE.DataTexture(smokePixels(128),128,128);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
  this.a=new THREE.InstancedBufferAttribute(new Float32Array(NUVOLE*4),4).setUsage(THREE.DynamicDrawUsage);this.c=new THREE.InstancedBufferAttribute(new Float32Array(NUVOLE*4),4).setUsage(THREE.DynamicDrawUsage);this.r=new THREE.InstancedBufferAttribute(new Float32Array(NUVOLE),1).setUsage(THREE.DynamicDrawUsage);g.setAttribute('at',this.a);g.setAttribute('col',this.c);g.setAttribute('giro',this.r);g.instanceCount=0;
  this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'nuvole',transparent:true,depthWrite:false,uniforms:{map:{value:t}},
   vertexShader:'attribute vec4 at;attribute vec4 col;attribute float giro;varying vec2 vU;varying vec4 vC;varying float vZ;void main(){vU=position.xy*.5+.5;vC=col;float c=cos(giro),s=sin(giro);vec4 q=modelViewMatrix*vec4(at.xyz,1.);vZ=-q.z;vec4 n=projectionMatrix*(q+vec4(0.,0.,min(at.w*1.1,-q.z*.6),0.));q.xy+=mat2(c,s,-s,c)*position.xy*at.w;gl_Position=projectionMatrix*q;gl_Position.z=n.z/n.w*gl_Position.w;}',
   fragmentShader:`uniform sampler2D map;varying vec2 vU;varying vec4 vC;varying float vZ;void main(){vec4 t=texture2D(map,vU);float a=t.a*vC.a*smoothstep(.35,1.1,vZ);if(a<.004)discard;gl_FragColor=vec4(vC.rgb*(.55+.6*t.r),a);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`}));this.mesh.frustumCulled=false;this.mesh.renderOrder=3;scene.add(this.mesh);this.l=Array.from({length:NUVOLE},()=>({t:9,v:1,p:new THREE.Vector3(),m:new THREE.Vector3(),c:new THREE.Color()}));this.n=0;
 }
 sbuffa(p,m,c,{da=.1,a=.6,vita=1,forza=.4,sale=.5}={}){const q=this.l[this.n=(this.n+1)%NUVOLE];q.t=0;q.vita=vita*(.75+Math.random()*.5);q.p.copy(p);q.m.copy(m);q.c.copy(c);q.da=da;q.a=a*(.75+Math.random()*.5);q.k=forza;q.sale=sale;q.g=Math.random()*6.28;q.w=(Math.random()-.5)*1.6;}
 frame(dt,camera){
  let n=0;const A=this.a.array,C=this.c.array,R=this.r.array,vivi=[];
  for(const q of this.l){if(!(q.t<q.vita))continue;q.t+=dt;if(q.t>=q.vita)continue;q.m.multiplyScalar(Math.exp(-2.4*dt));q.m.y+=q.sale*dt;q.p.addScaledVector(q.m,dt);q.g+=q.w*dt;q.z=q.p.distanceToSquared(camera.position);vivi.push(q);}
  vivi.sort((a,b)=>b.z-a.z);for(const q of vivi){const k=q.t/q.vita,e=1-(1-k)**2;A.set([q.p.x,q.p.y,q.p.z,q.da+(q.a-q.da)*e],n*4);C.set([q.c.r,q.c.g,q.c.b,q.k*Math.min(1,k*9)*(1-k)**1.5],n*4);R[n]=q.g;n++;}
  this.mesh.geometry.instanceCount=n;this.mesh.visible=n>0;if(n)for(const [a,k] of [[this.a,4],[this.c,4],[this.r,1]]){a.clearUpdateRanges();a.addUpdateRange(0,n*k);a.needsUpdate=true;}
 }
 pulisci(){for(const q of this.l)q.t=99;}
}
/** Things thrown: sparks that burn, drops that shine, clods that fall. One shape, stretched by its own speed. */
export class Schizzi{
 constructor(scene){
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,-1,0,1,-1,0,1,1,0,0,1,0]),3));g.setIndex([0,1,2,0,2,3]);
  const mk=k=>new THREE.InstancedBufferAttribute(new Float32Array(SCHIZZI*k),k).setUsage(THREE.DynamicDrawUsage);this.a=mk(4);this.b=mk(4);this.c=mk(4);g.setAttribute('at',this.a);g.setAttribute('go',this.b);g.setAttribute('col',this.c);g.instanceCount=0;
  this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({name:'schizzi',transparent:true,depthWrite:false,premultipliedAlpha:true,side:THREE.DoubleSide,uniforms:{luce:{value:new THREE.Color(1,1,1)}},
   vertexShader:`attribute vec4 at;attribute vec4 go;attribute vec4 col;varying vec2 along;varying vec4 vC;varying float vita;
    void main(){vec4 head=modelViewMatrix*vec4(at.xyz,1.),tail=modelViewMatrix*vec4(at.xyz-go.xyz*(col.a>.5?.022:.010),1.);if(head.z>-.08||tail.z>-.08){gl_Position=vec4(2.,2.,2.,1.);return;}
     vec4 a=projectionMatrix*head,b=projectionMatrix*tail;float asp=projectionMatrix[1][1]/projectionMatrix[0][0];vec2 d=(a.xy/a.w-b.xy/b.w)*vec2(asp,1.);float l=length(d);d=l>1e-5?d/l:vec2(1.,0.);
     vec4 p=mix(b,a,position.x);float w=max(.0011,go.w*projectionMatrix[1][1]/p.w);p.xy+=(vec2(-d.y,d.x)*position.y+d*(position.x*2.-1.)*.7)*w/vec2(asp,1.)*p.w;along=position.xy;vC=col;vita=at.w;gl_Position=p;}`,
   fragmentShader:`varying vec2 along;varying vec4 vC;varying float vita;
    void main(){float k=(1.-along.y*along.y);if(vC.a>.5){vec3 c=mix(vec3(1.,.13,.015),mix(vec3(1.,.48,.10),vec3(1.,.88,.62),smoothstep(.55,1.,vita)),smoothstep(.05,.6,vita));gl_FragColor=vec4(c*k*mix(.15,1.,along.x*along.x)*smoothstep(0.,.25,vita)*9.,0.);}
     else{float a=k*smoothstep(0.,.3,vita)*.85;gl_FragColor=vec4(vC.rgb*a,a);}
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`}));this.mesh.material.blending=THREE.CustomBlending;this.mesh.material.blendSrc=THREE.OneFactor;this.mesh.material.blendDst=THREE.OneMinusSrcAlphaFactor;this.mesh.frustumCulled=false;this.mesh.renderOrder=4;scene.add(this.mesh);this.l=Array.from({length:SCHIZZI},()=>({t:0,p:new THREE.Vector3(),v:new THREE.Vector3(),c:new THREE.Color()}));this.n=0;this.caldo=0;
 }
 lancia(p,v,{fuoco=false,colore,largo=.0016,vita=.45,peso=7,suolo=-1e9}={}){const q=this.l[this.n=(this.n+1)%SCHIZZI];q.p.copy(p);q.v.copy(v);q.t=q.max=vita*(.5+Math.random()*.7);q.f=fuoco?1:0;q.l=largo;q.g=peso;q.y=suolo;if(colore)q.c.copy(colore);if(fuoco)this.caldo=Math.min(1,this.caldo+.05);}
 frame(dt){
  let n=0;const A=this.a.array,B=this.b.array,C=this.c.array;this.caldo*=Math.exp(-7*dt);
  for(const q of this.l){if(!(q.t>0))continue;q.t-=dt;if(q.t<=0)continue;q.v.y-=q.g*dt;q.v.multiplyScalar(Math.exp(-1.4*dt));q.p.addScaledVector(q.v,dt);if(q.p.y<q.y&&q.v.y<0){q.p.y=q.y;q.v.y*=-.4;q.v.multiplyScalar(.7);}A.set([q.p.x,q.p.y,q.p.z,q.t/q.max],n*4);B.set([q.v.x,q.v.y,q.v.z,q.l],n*4);C.set([q.c.r,q.c.g,q.c.b,q.f],n*4);n++;}
  this.mesh.geometry.instanceCount=n;this.mesh.visible=n>0;if(n)for(const a of [this.a,this.b,this.c]){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true;}
 }
 pulisci(){for(const q of this.l)q.t=0;}
}
