import * as THREE from 'three';import {scegli} from './scelta.js';
/** True HDR on the phone: every real lamp in view wears a small picture brighter than white.
 * Blender has already worked out from which points of the road each lamp can be seen. */
const TINTS={bianca:[1,1,1],ambra:[1,.55,.18],rossa:[1,.06,.03],rosa:[1,.08,.6],ciano:[.1,.8,1],verde:[.15,1,.35]},POOL=26,V=new THREE.Vector3();
const near=c=>{let b='bianca',d=9;const m=Math.max(...c);for(const [k,t] of Object.entries(TINTS)){const e=Math.hypot(...t.map((v,i)=>v-c[i]/m));if(e<d){d=e;b=k;}}return b;};
export const hdrScreen=()=>!!matchMedia('(dynamic-range: high)').matches&&!!CSS.supports('dynamic-range-limit','no-limit');
export class Bagliori{
 constructor(canvas){this.on=false;this.tick=0;this.canvas=canvas;}
 async start(){
  if(this.on||this.busy)return;this.busy=true;const url=n=>new URL('../../slot08-ignition/assets/hdr63/'+n+'.png',import.meta.url).href;
  try{await Promise.all(Object.keys(TINTS).map(n=>{const i=new Image();i.src=url(n);return i.decode();}));}catch{return;}
  const box=document.createElement('div');box.id='bagliori';box.setAttribute('aria-hidden','true');this.list=Array.from({length:POOL},()=>{const i=new Image(64,64);i.alt='';i.draggable=false;i.style.visibility='hidden';box.append(i);return{i,n:''};});this.canvas.after(box);this.url=url;this.on=true;
 }
 frame(camera,places,s,sun,power,hide,ahead=[],vivi=[]){
  if(!this.on||this.tick++%2)return;const w=innerWidth,h=innerHeight,f=h/(2*Math.tan(camera.fov*Math.PI/360)),out=[];
  if(!hide){for(const p of places)for(const l of p?.probe?.lumi??[]){let ok=false;for(const [a,b] of l.v)if(s>=a-1&&s<=b+1){ok=true;break;}if(!ok)continue;V.fromArray(l.p);const d=V.distanceTo(camera.position);if(d>44)continue;V.project(camera);if(V.z>1||Math.abs(V.x)>1.15||Math.abs(V.y)>1.15)continue;l.t??=near(l.c);out.push([l.t,(V.x+1)*w/2,(1-V.y)*h/2,Math.min(h*.42,Math.max(10,l.r/d*f*5.2)),Math.min(1,.35+l.k/14)*Math.min(1,(46-d)/14)]);}
   if(sun&&power>0){V.copy(sun).normalize().multiplyScalar(200).add(camera.position).project(camera);if(V.z<1&&Math.abs(V.x)<1.2&&Math.abs(V.y)<1.2)out.push(['ambra',(V.x+1)*w/2,(1-V.y)*h/2,h*.62,power]);}}
  const road=ahead.map(p=>{V.fromArray(p);const d=V.distanceTo(camera.position);V.project(camera);return[(V.x+1)*w/2,(1-V.y)*h/2,1.3/d*f];}),mobili=[];for(const [t,p,r,k] of vivi){V.fromArray(p);const d=V.distanceTo(camera.position);if(d>24||mobili.length>9)continue;V.project(camera);if(V.z<1&&Math.abs(V.x)<1.1&&Math.abs(V.y)<1.1)mobili.push([t,(V.x+1)*w/2,(1-V.y)*h/2,Math.min(h*.34,Math.max(7,r/d*f*5.2)),k]);}
  const seen=scegli(out,road,POOL-mobili.length);this.list.forEach((e,i)=>{const o=mobili[POOL-1-i]??seen[i];if(!o){if(e.n){e.i.style.visibility='hidden';e.n='';}return;}if(e.n!==o[0]){e.i.src=this.url(o[0]);e.i.style.visibility='visible';e.n=o[0];}const k=o[3]/64;e.i.style.transform=`translate3d(${(o[1]-32).toFixed(1)}px,${(o[2]-32).toFixed(1)}px,0) scale(${k.toFixed(3)})`;e.i.style.opacity=o[4].toFixed(2);});
 }
}
