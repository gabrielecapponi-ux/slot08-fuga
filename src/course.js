import {buildRoad,LANES} from './road.js';
import {FONDI,limite} from './dinamica.js';
/** Rows are written as they are seen, left to right, one every five units.
 * . free  o energy  = kick strip  x breakable (turbo goes through)  # solid
 * _ broken rail  m something that crosses  > fast rail: only for who arrives quick.
 * The bends belong to the drift: nothing hard ever stands in one. */
export const ROW=5;
const P=[
 {id:'cameretta',fondo:'legno',parts:[{len:26},{len:16,turn:42},{len:27,loop:true,turn:8,shift:4.2,name:'giro della morte'},{len:12},{len:14,turn:-88,bank:8},{len:12},{len:18,rise:4.5}],
  rows:'..... ..... ..... ..... ..... ..o.. ...o. ....o ..... ..... ..... ..... ..... ..o.. ..... .x.x. ..... .o... o.... ..... ..=.. ..... ..... .o.o. .....'},
 {id:'davanzale',fondo:'marmo',parts:[{len:18},{len:15,turn:78,bank:6},{len:20},{len:15,turn:-70},{len:20,rise:-1.5},{len:17,turn:-95,bank:8}],
  rows:'..... ...o. ..... ..... ...o. ....o ..... ....> ....> ....> ..... .o... o.... ..... x...x ..... ..m.. ..... .o... o.... .....'},
 {id:'grondaia',fondo:'lamiera',parts:[{len:14,rise:-2},{len:18,turn:62,bank:14},{len:16,turn:-62,bank:14},{len:24,roll:360},{len:18},{len:15,turn:70,bank:10},{len:16}],
  rows:'..... ..... ..... ...o. ....o ..... .o... o.... ..... ..... ..o.. ..o.. ..... ..o.. ..... x.x.x ..... ..... ...o. ....o ..... ..=.. ..... .....'},
 {id:'giardino',fondo:'terra',parts:[{len:24,rise:-7},{len:16,turn:-82},{len:10},{len:19,turn:168,bank:12},{len:16},{len:14,turn:-55},{len:14,turn:55},{len:12,rise:1.2}],
  rows:'..... ..... ..... ..... ..... .o... o.... ..... ..... ..#.. ..... ...o. ....o ..... ..... .x.x. ..... .o... ..o.. ..... ...o. ....o ..... ..=.. .....'},
 {id:'serra',fondo:'onice',parts:[{len:16,rise:2.5},{len:18,turn:-84,bank:14},{len:26,loop:true,turn:-8,shift:-4.2},{len:14},{len:15,turn:84},{len:22}],
  rows:'..... ..... ..... .o... o.... ..... ..... ..o.. ..... ..... ..... ..... ..... #...# ..... ...o. ....o ..... ....> ....> ....> .....'},
 {id:'garage',fondo:'ferro',parts:[{len:20,rise:-3},{len:19,turn:-86,bank:10},{len:9,rise:1.3},{len:9,rise:-1.3},{len:20,turn:150,bank:14},{len:14},{len:15,turn:-60},{len:16,rise:1.5}],
  rows:'..... ..... ..... ..... .o... o.... ..... ..... ..=.. ..... ..o.. ..... ...o. ....o ..... ..... ...__ ...__ .o... o.... ..... ..... x.x.x .....'},
 {id:'citta',fondo:'asfalto',parts:[{len:26},{len:16,turn:85,bank:8},{len:10,rise:1.5},{len:10,rise:-1.5},{len:24,roll:-360},{len:16,turn:-90,bank:8},{len:14,turn:45},{len:14,turn:-45},{len:34}],
  rows:'..... ..... ..m.. ..... ..... ...o. ....o ..... ..=.. ..... ..... x.x.x ..... ..o.. ..o.. ..... ..... .o... o.... ..... ...o. ..... .o... ..... ..... ..... =.=.= ..... .x.x. ..... ..... .....'}
];
export function buildCourse(){
 const parts=[],things=[],closed=[];let s0=0,id=0;
 for(const p of P){
  const len=p.parts.reduce((a,q)=>a+q.len,0);for(const q of p.parts)parts.push({...q,place:p.id,fondo:p.fondo});
  const rows=p.rows.trim().split(/\s+/);if(rows.length*ROW>len+ROW)throw new Error(`${p.id}: ${rows.length} righe in ${len} unita`);
  rows.forEach((row,i)=>{if(row.length!==LANES)throw new Error(p.id+' riga '+row);
   const s=s0+i*ROW;[...row].forEach((c,lane)=>{if(c==='.')return;if(c==='_')closed.push({from:s-ROW/2,to:s+ROW/2,lane});else if(c==='m'){if(rows[i-1]?.[lane]!=='m')things.push({id:id++,kind:'mover',s:s+ROW/2,lane,phase:i*1.7});}
    else things.push({id:id++,kind:{o:'energy','=':'kick',x:'crate','#':'solid','>':'fast'}[c],s,lane});});});
  s0+=len;
 }
 const road=buildRoad(parts);things.sort((a,b)=>a.s-b.s);
 return {road,things,closed,places:P.map(p=>p.id),ritmo:ritmo(road)};
}
export const fondoDi=part=>FONDI[part.fondo]??FONDI.legno;
/** The pace of who knows the road: as fast as each rail allows, braking in time for the next bend. */
export const PASSO=.5;
function ritmo(road){
 const n=Math.ceil(road.length/PASSO)+1;return Array.from({length:LANES},(_,lane)=>{const o=new Float32Array(n),side=(lane-(LANES-1)/2)*.62;for(let i=n-1;i>=0;i--){const s=Math.min(i*PASSO,road.length-1),v=Math.min(30,limite(road,s,side,fondoDi(road.part(s))));o[i]=i<n-1?Math.min(v,Math.sqrt(o[i+1]**2+2*3.6*PASSO)):v;}return o;});
}
export const pace=(course,s,lane)=>{const r=course.ritmo[lane],f=Math.max(0,Math.min(r.length-1.001,s/PASSO)),i=Math.floor(f);return r[i]+(r[i+1]-r[i])*(f-i);};
/** Where a crossing thing is, in lanes: from edge to edge, slowly enough to be read. */
export const moverLane=(m,t)=>(LANES-1)/2+1.9*Math.sin(t*1.45+m.phase);
