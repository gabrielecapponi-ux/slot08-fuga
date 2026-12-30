/** Where the eye stands and what it looks at, for every metre of road. Plain numbers, so it can be proved. */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
/** Position on the glass of a point: 0,0 is the centre, ±1 the edges, vertically. */
export function vetro(eye,target,up,p,fov){const z=unit(sub(target,eye)),x=unit(cross(z,up)),y=cross(x,z),v=sub(p,eye),d=dot(v,z),k=Math.tan(fov*Math.PI/360);return{x:dot(v,x)/(d*k),y:dot(v,y)/(d*k),d};}
export const BASSO=-.58;
const LONTANO=fast=>3.4+fast*2.2;
export function inquadra(road,s,side,{fast=0,high=.8,kick=0,far=9}={}){
 const b=1.72+fast*.42+kick*.22,f=road.frame(s,side*.72,0,{}),back=road.frame(Math.max(0,s-b*.5),side*.72,0,{}),h=high-fast*.12;
 const eye=[0,1,2].map(i=>f.p[i]-f.t[i]*b*.72-back.t[i]*b*.28+f.u[i]*h);far=Math.min(far,LONTANO(fast));
 return{eye,target:road.frame(Math.min(road.length-1,s+far),side*.5,.26,{}).p,up:f.u,car:f.p,far};
}
/** How far ahead one may look at every metre. Inside a loop the road climbs away and would push
 * the car off the glass, so the look comes nearer, well before and gently, never with a jump. */
export function sguardi(road,mood,STEP=.5){
 const n=Math.ceil(road.length/STEP)+1,raw=new Float32Array(n);
 for(let k=0;k<n;k++){
  const s=Math.min(k*STEP,road.length-1),m=mood(s);let best=LONTANO(1);
  for(const side of [-1.24,0,1.24])for(const fast of [0,1]){
   const fov=m.fov+fast*9,c=inquadra(road,s,side,{fast,high:m.high}),low=d=>vetro(c.eye,road.frame(Math.min(road.length-1,s+d),side*.5,.26,{}).p,c.up,c.car,fov).y;
   // The nearest distance at which the car would slip down is the limit, whatever happens beyond it.
   let d=.2;while(d<best&&low(d)>=BASSO)d+=.15;best=Math.min(best,Math.max(.2,d-.15));
  }
  raw[k]=best;
 }
 const w=Math.round(3/STEP),near=raw.map((_,k)=>{let v=99;for(let j=Math.max(0,k-w);j<=Math.min(n-1,k+w);j++)v=Math.min(v,raw[j]);return v;}),soft=near.map((_,k)=>{let a=0,c=0;for(let j=k-w;j<=k+w;j++){const q=w+1-Math.abs(j-k);a+=near[Math.max(0,Math.min(n-1,j))]*q;c+=q;}return a/c;});
 return s=>{const f=Math.max(0,Math.min(n-1.001,s/STEP)),i=Math.floor(f);return soft[i]+(soft[i+1]-soft[i])*(f-i);};
}
