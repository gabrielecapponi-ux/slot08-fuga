import * as THREE from 'three';
const M=new THREE.Matrix4(),S=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),NONE=new THREE.Matrix4().makeScale(0,0,0);
/** Rain that belongs to the air around the lens: real streaks, bent by speed, and rings where it lands. */
export class Pioggia{
 constructor(n=700,rings=90){
  const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.attributes.position=q.attributes.position;g.instanceCount=n;const seed=new Float32Array(n*4);for(let i=0;i<seed.length;i++)seed[i]=Math.random();g.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4));
  this.u={eye:{value:new THREE.Vector3()},drift:{value:new THREE.Vector3()},time:{value:0},power:{value:0},tint:{value:new THREE.Color(.75,.88,1.1)}};
  this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
   vertexShader:`attribute vec4 seed;uniform vec3 eye,drift;uniform float time;varying vec2 k;varying float a;void main(){vec3 box=vec3(15.,11.,15.),v=vec3(.8,-21.-seed.w*7.,.5);vec3 p=seed.xyz*box+v*time;p=mod(p-eye,box)-box*.5+eye;vec3 rel=(v-drift)*.017,dir=normalize(rel),side=normalize(cross(dir,p-eye));k=position.xy+.5;p+=rel*(position.y)*(.7+seed.w*.6)+side*position.x*(.007+.008*seed.w);float d=length(p-eye);a=smoothstep(.35,1.2,d)*(1.-smoothstep(4.,8.,d));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:'uniform float power;uniform vec3 tint;varying vec2 k;varying float a;void main(){float s=(1.-abs(k.x*2.-1.))*smoothstep(0.,.5,k.y)*(1.-smoothstep(.8,1.,k.y));gl_FragColor=vec4(tint*s*a*power*1.15,1.);}'}));this.mesh.frustumCulled=false;this.mesh.renderOrder=20;
  const r=new THREE.RingGeometry(.90,1,22);r.rotateX(-Math.PI/2);this.rings=new THREE.InstancedMesh(r,new THREE.MeshBasicMaterial({color:new THREE.Color(.55,.66,.8),transparent:true,opacity:.32,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),rings);this.rings.frustumCulled=false;this.list=Array.from({length:rings},()=>({t:Math.random()*.4}));this.on=0;
 }
 frame(want,dt,time,camera,road,s,v){
  this.on+=(want-this.on)*Math.min(1,dt*3);this.mesh.visible=this.rings.visible=this.on>.02;if(!this.mesh.visible)return;const u=this.u;u.time.value=time%600;u.power.value=this.on;if(dt>0)u.drift.value.lerp(X.copy(camera.position).sub(u.eye.value).divideScalar(dt).clampLength(0,20),.2);u.eye.value.copy(camera.position);
  this.list.forEach((d,i)=>{d.t+=dt;if(d.t>.26){d.t=-Math.random()*.12;d.s=Math.min(road.length-1,Math.max(0,s-1.5+Math.random()*9));d.l=(Math.random()-.5)*2.2;const f=road.frame(d.s,d.l,.02);d.p=f.p.slice();d.b=[f.t.slice(),f.u.slice(),f.r.slice()];d.up=f.u[1]>.6;}
   if(!d.p||d.t<0||!d.up||Math.random()>this.on+.2){this.rings.setMatrixAt(i,NONE);return;}const k=d.t/.26,r=.012+.055*k;M.makeBasis(X.fromArray(d.b[0]),Y.fromArray(d.b[1]),Z.fromArray(d.b[2])).setPosition(...d.p).scale(S.set(r,1,r));this.rings.setMatrixAt(i,M);});this.rings.instanceMatrix.needsUpdate=true;
 }
}
