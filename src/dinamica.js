/** The car of a slot track, as it really is: a pin holds the nose in the slot, the tail is free.
 * Weight, slope, bends and grip come from the road itself, so loops, crests and banked
 * corners need no special rule. Plain numbers, no screen: it can be proved. */
export const G=9;
// Under every rail there is a magnet: weak where one drives, strong where one hangs (see `mag` in road.js).
/** W: pin to rear axle. L: pin to centre of mass. RHO: how hard the body is to turn. J: weight of the wheels.
 * raschia: what a car lying across the road loses. A light slide is nearly free, a wide one is dear. */
export const AUTO=Object.freeze({W:.50,L:.31,RHO:.45,J:.13,motor:13,top:12.4,brake:4.3,turbo:25,turboTop:18,drag:.0105,damp:.055,raschia:.6});
/** What lies under the tyres. mu: grip; kin: what is left once it slides; peak: slip where it lets go
 * (small = sudden, large = gentle); tira: how much the tail magnet calls the car
 * back (low = wide slides); roll: what the ground eats; the rest is what one sees and hears. */
export const FONDI=Object.freeze({
 legno:{mu:.63,kin:.84,peak:.16,tira:0.85,roll:.15,segno:'gomma',fumo:'gomma'},
 marmo:{mu:.57,kin:.78,peak:.12,tira:0.72,roll:.05,segno:'gomma',fumo:'gomma'},
 lamiera:{mu:.43,kin:.82,peak:.20,tira:0.58,roll:.05,segno:'acqua',fumo:'acqua'},
 terra:{mu:.47,kin:.93,peak:.34,tira:0.55,roll:.55,segno:'solco',fumo:'terra'},
 onice:{mu:.65,kin:.80,peak:.13,tira:0.92,roll:.05,segno:'gomma',fumo:'gomma'},
 ferro:{mu:.46,kin:.83,peak:.18,tira:0.62,roll:.10,segno:'graffio',fumo:'acqua'},
 asfalto:{mu:.56,kin:.85,peak:.18,tira:0.7,roll:.12,segno:'gomma',fumo:'acqua'}
});
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
/** Share of the grip in use for a given slip: rises, peaks, then lets go. */
export const presa=(slip,f)=>slip<f.peak?Math.sin(Math.PI/2*slip/f.peak):f.kin+(1-f.kin)*Math.exp(-(slip-f.peak)/.22);
/** Past a point the tail magnet no longer reaches the rail: from there it goes all the way round. */
const perde=a=>{const t=clamp((a-.88)/.42,0,1);return 1-t*t*(3-2*t);};
export const auto=(v=0)=>({v,w:v,beta:0,om:0,carico:1,h:0,vh:0,thr:0,n:G,lat:0,acc:0,slip:0,air:0});
/** What the road asks at s, on a rail at this side: slopes and bends, felt by the car. */
export function chiede(road,s,side,v,out={}){
 const kr=road.value('kr',s),q=kr/(1-clamp(kr*side,-.8,.8));
 out.k=q;out.d=v*v*q+G*road.value('ry',s);out.n=v*v*road.value('ku',s)+G*road.value('uy',s);out.g=-G*road.value('ty',s);out.m=G*road.value('mag',s);return out;
}
/** Fastest speed at which the tail still follows. */
export function limite(road,s,side,f){
 const kr=road.value('kr',s);if(Math.abs(kr)<.012)return Infinity;const k=kr/(1-clamp(kr*side,-.8,.8)),z=Math.sign(k),m=f.mu*AUTO.W/AUTO.L;
 const den=Math.abs(k)-m*road.value('ku',s),num=m*G*(road.value('uy',s)+road.value('mag',s))-z*G*road.value('ry',s);return den<=1e-4?Infinity:num<=0?1.5:Math.sqrt(num/den);
}
const Z={};
/** One step. gas: 0-1; turbo: is it burning. Returns the speed of the impact when it lands. */
export function passo(c,road,s,side,f,{gas=0,turbo=false,grip=1,forte=1}={},dt){
 const A=AUTO,z=chiede(road,s,side,c.v,Z);let botta=0;c.thr+=clamp((gas?1:0)-c.thr,-dt/.05,dt/.09);
 const spinta=turbo?A.turbo:A.motor*forte,top=turbo?A.turboTop:A.top;
 const motore=c.thr>.02?c.thr*spinta*Math.max(-.4,1-c.w/top):-A.brake*clamp(c.w/1.2,0,1);
 // Pressed down by weight, bend of the road and magnet; when nothing presses, it flies.
 const nudo=z.n,N=c.h>.004?0:Math.max(0,nudo+z.m);
 if(c.h>0||nudo+z.m<=0){c.vh-=nudo*dt;c.h+=c.vh*dt;c.air+=dt;if(c.h<=0){botta=Math.max(0,-c.vh);c.h=0;c.vh=0;c.air=0;}}else{c.vh=0;c.air=0;}
 const cb=Math.cos(c.beta),sb=Math.sin(c.beta),yaw=c.om+c.v*z.k,sl=-(c.v*sb+A.W*yaw),sf=c.w-c.v*cb,ref=Math.max(2,Math.abs(c.v*cb)),slip=Math.hypot(sl,sf)/ref;
 // Weight moves: under power it sits on the tail, on lifting it runs to the nose and the tail goes light.
 c.carico+=(clamp(1+.062*(c.acc+(c.rasc??0)),.60,1.12)-c.carico)*Math.min(1,dt/.055);
 const raschia=f.mu*N*A.raschia*sb*sb*sb*sb;
 const F=f.mu*grip*c.carico*N*presa(slip,f),fl=slip>1e-6?-F*sl/(slip*ref):0,ff=slip>1e-6?F*sf/(slip*ref):0;
 c.w=Math.max(0,c.w+(motore-ff)/A.J*dt);
 c.acc=ff*cb-fl*sb+z.g-A.drag*c.v*c.v-(c.v>.1?f.roll*(N/G)+raschia:0);
 // The body swings around the pin: pushed out by the bend and by its own mass, held by the tyres.
 const om=(z.d*A.L*cb*(N>0?1:0)+(z.g-c.acc)*A.L*sb-A.W*fl-A.W*f.mu*N*f.tira*sb*perde(Math.abs(c.beta))-A.damp*c.om*G)/(A.L*A.L*(1+A.RHO));
 c.om+=om*dt;c.beta+=c.om*dt;
 // Almost still and lying across: the pull of the pin straightens it, or it would stay there for ever.
 if(c.v<2.4){const k=(1-c.v/2.4)*dt;c.beta*=Math.exp(-6*k);c.om*=Math.exp(-6*k);}
 c.v=Math.max(0,c.v+c.acc*dt);c.n=N;c.lat=z.d;c.slip=slip;c.scivola=Math.abs(sl);c.rasc=raschia;c.pattina=sf;return botta;
}
