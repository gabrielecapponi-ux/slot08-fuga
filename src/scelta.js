/** Which lamps wear their HDR halo. Lamps lined up at the end of a street would pile into one
 * white ball: only the strongest of a cluster keeps it, and none may cover the road ahead.
 * Lamps are [tint, x, y, width, strength]; the road is a list of circles [x, y, radius]. */
export function scegli(lamps,road,most){
 const out=[];
 for(const l of [...lamps].sort((a,b)=>b[3]*b[4]-a[3]*a[4])){
  if(out.length>=most)break;const [t,x,y,w]=l;let k=l[4];
  for(const [rx,ry,r] of road)k*=Math.min(1,Math.max(0,(Math.hypot(x-rx,y-ry)-r*.5)/(r*.5+w*.35)));
  for(const o of out)k*=Math.min(1,Math.max(0,(Math.hypot(x-o[1],y-o[2])/Math.max(o[3],w)-.16)/.34));
  if(k>.05)out.push([t,x,y,w,k]);
 }
 return out;
}
