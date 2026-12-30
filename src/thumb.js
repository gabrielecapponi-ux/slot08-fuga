/** One thumb. Down is gas; a quick slide changes rail, a quick push up fires the
 * turbo, all without leaving the glass. Slow drift of the finger means nothing. */
export const THUMB=Object.freeze({side:22,up:30,memory:.16,rest:.11});
export class Thumb{
 constructor(scale=1){this.scale=scale;this.id=null;this.gas=false;this.trail=[];this.queue=[];this.quiet=0;}
 down(id,x,y,t){if(this.id!==null)return;this.id=id;this.gas=true;this.trail=[{x,y,t}];this.quiet=0;}
 move(id,x,y,t){
  if(id!==this.id)return;const T=THUMB,l=this.trail,z=l.at(-1);
  // The glass says nothing while a finger is still: until a moment ago it was where we left it.
  if(z&&t-z.t>.034)l.push({x:z.x,y:z.y,t:t-.016});l.push({x,y,t});while(l.length>1&&t-l[0].t>T.memory)l.shift();
  if(t<this.quiet)return;
  const dx=(x-l[0].x)/this.scale,dy=(l[0].y-y)/this.scale;
  if(Math.abs(dx)>=T.side&&Math.abs(dx)>Math.abs(dy)*1.15)this.fire(dx>0?'right':'left',x,y,t);
  else if(dy>=T.up&&dy>Math.abs(dx)*1.15)this.fire('boost',x,y,t);
 }
 fire(what,x,y,t){this.queue.push(what);this.trail=[{x,y,t}];this.quiet=t+THUMB.rest;}
 up(id){if(id!==this.id)return;this.id=null;this.gas=false;this.trail=[];}
 /** What happened since the last frame. */
 read(){const q=this.queue;this.queue=[];return{gas:this.gas,left:q.filter(v=>v==='left').length,right:q.filter(v=>v==='right').length,boost:q.includes('boost')};}
}
