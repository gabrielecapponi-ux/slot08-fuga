/** One road from A to B. Heading, pitch and bank are absolute angles, so loops
 * and corkscrews close exactly and the camera never inherits a crooked frame. */
export const STEP=.25,LANES=5,GAP=.62;
const D=Math.PI/180,smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
/** Eased plateau: enters and leaves a bend over a fifth of its length. Area .8. */
export const plateau=u=>Math.min(1,smooth(u/.4),smooth((1-u)/.4));
const AREA=(()=>{let a=0;for(let i=0;i<2000;i++)a+=plateau((i+.5)/2000)/2000;return a;})();

/** part: {len, turn°, rise, bank°, loop, roll, shift, place, grip, name} */
export function buildRoad(parts){
 const total=parts.reduce((a,p)=>a+p.len,0),n=Math.round(total/STEP)+1;
 const a={x:new Float64Array(n),y:new Float64Array(n),z:new Float64Array(n),head:new Float64Array(n),pitch:new Float64Array(n),bank:new Float64Array(n),bend:new Float64Array(n),grip:new Float32Array(n),part:new Uint16Array(n)};
 const starts=[];let s0=0;for(const p of parts){starts.push(s0);s0+=p.len;}
 const climb=parts.map(p=>{if(!p.rise)return 0;let lo=0,hi=1.35;for(let k=0;k<40;k++){const m=(lo+hi)/2;let y=0;for(let i=0;i<200;i++)y+=Math.sin(m*plateau((i+.5)/200))*p.len/200;if(y<Math.abs(p.rise))lo=m;else hi=m;}return Math.sign(p.rise)*(lo+hi)/2;});
 let x=0,y=0,z=0,head=0,k=0;
 for(let i=0;i<n;i++){
  const s=i*STEP;while(k<parts.length-1&&s>=starts[k]+parts[k].len-1e-9)k++;
  const p=parts[k],u=Math.min(1,(s-starts[k])/p.len),e=plateau(u),bend=(p.turn??0)*D*e/(p.len*AREA);
  const pitch=p.loop?2*Math.PI*u:climb[k]*e,bank=p.roll?2*Math.PI*smooth(u)*Math.sign(p.roll):(p.bank??0)*D*e*Math.sign(p.turn||1);
  a.x[i]=x;a.y[i]=y;a.z[i]=z;a.head[i]=head;a.pitch[i]=pitch;a.bank[i]=bank;a.bend[i]=bend;a.grip[i]=p.grip??1;a.part[i]=k;
  // A loop leaves beside where it came in: it drifts sideways while it climbs.
  const drift=(p.shift??0)*6*u*(1-u)/p.len*STEP;
  x+=Math.cos(pitch)*Math.cos(head)*STEP-Math.sin(head)*drift;y+=Math.sin(pitch)*STEP;z+=Math.cos(pitch)*Math.sin(head)*STEP+Math.cos(head)*drift;head+=bend*STEP;
 }
 const r=new Road(parts,starts,total,a,n);r.feel();return r;
}
export class Road{
 constructor(parts,starts,length,data,n){Object.assign(this,{parts,starts,length,data,n});
  this.places=[];parts.forEach((p,i)=>{const l=this.places.at(-1);if(!l||l.id!==p.place)this.places.push({id:p.place,from:starts[i],to:starts[i]+p.len});else l.to=starts[i]+p.len;});}
 /** What a body on the road feels: how it bends sideways and upwards, and where down is. */
 feel(){
  const n=this.n,d=this.data,raw={kr:new Float64Array(n),ku:new Float64Array(n),ty:new Float64Array(n),ry:new Float64Array(n),uy:new Float64Array(n),mag:new Float64Array(n)},A={},B={},C={};
  for(let i=0;i<n;i++){const s=i*STEP;this.frame(s,0,0,C);this.frame(Math.max(0,s-STEP),0,0,A);this.frame(Math.min(this.length,s+STEP),0,0,B);const w=Math.min(this.length,s+STEP)-Math.max(0,s-STEP)||STEP,k=[0,1,2].map(j=>(B.t[j]-A.t[j])/w);raw.kr[i]=k[0]*C.r[0]+k[1]*C.r[1]+k[2]*C.r[2];raw.ku[i]=k[0]*C.u[0]+k[1]*C.u[1]+k[2]*C.u[2];raw.ty[i]=C.t[1];raw.ry[i]=C.r[1];raw.uy[i]=C.u[1];const p=this.part(s);raw.mag[i]=p.mag??(p.loop?.8:p.roll?1.3:.14);}
  // A car is as long as it is: it never feels an edge all at once.
  for(const k in raw){const v=raw[k],o=d[k]=new Float64Array(n);for(let i=0;i<n;i++){let a=0,c=0;for(let j=-3;j<=3;j++){const w=4-Math.abs(j);a+=v[Math.max(0,Math.min(n-1,i+j))]*w;c+=w;}o[i]=a/c;}}
 }
 at(s){const f=Math.max(0,Math.min(this.n-1.001,s/STEP)),i=Math.floor(f);return[i,f-i];}
 value(name,s){const[i,t]=this.at(s),v=this.data[name];return v[i]+(v[i+1]-v[i])*t;}
 grip(s){return this.data.grip[this.at(s)[0]];}
 part(s){return this.parts[this.data.part[this.at(s)[0]]];}
 place(s){return this.places.find(p=>s<p.to)??this.places.at(-1);}
 /** Position and axes. t forward, r to the right of travel, u out of the road. */
 frame(s,side=0,lift=0,out={}){
  const[i,t]=this.at(s),d=this.data,mix=v=>v[i]+(v[i+1]-v[i])*t;
  // A finished loop restarts from zero: never blend across the seam.
  const near=v=>Math.abs(v[i+1]-v[i])>3?v[i]:mix(v);
  const h=mix(d.head),p=near(d.pitch),b=near(d.bank),ch=Math.cos(h),sh=Math.sin(h),cp=Math.cos(p),sp=Math.sin(p),cb=Math.cos(b),sb=Math.sin(b);
  const tx=cp*ch,ty=sp,tz=cp*sh,ux=-sp*ch,uy=cp,uz=-sp*sh,rx=-sh,rz=ch;
  const Rx=rx*cb-ux*sb,Ry=-uy*sb,Rz=rz*cb-uz*sb,Ux=ux*cb+rx*sb,Uy=uy*cb,Uz=uz*cb+rz*sb;
  out.t=[tx,ty,tz];out.r=[Rx,Ry,Rz];out.u=[Ux,Uy,Uz];
  out.p=[mix(d.x)+Rx*side+Ux*lift,mix(d.y)+Ry*side+Uy*lift,mix(d.z)+Rz*side+Uz*lift];return out;
 }
}
export const laneSide=lane=>(lane-(LANES-1)/2)*GAP;
