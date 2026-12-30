import {buildRoad,LANES} from './road.js';
/** Rows are written as they are seen, left to right, one every five units.
 * . free  o energy  = kick strip  x breakable (turbo goes through)  # solid
 * _ broken rail  m something that crosses  > fast rail: only for who arrives quick */
export const ROW=5;
const P=[
 {id:'cameretta',grip:1,parts:[{len:26},{len:16,turn:42},{len:27,loop:true,turn:8,shift:2.9,name:'giro della morte'},{len:12},{len:14,turn:-88,bank:8},{len:12},{len:18,rise:4.5}],
  rows:'... ... .o. .o. ..o x.. x.. ... ... ... ... ... o.. o.# ..# ... #.. #.o ..o .=. .=. ... .x. ox. ...'},
 {id:'davanzale',grip:.94,parts:[{len:18},{len:15,turn:78,bank:6},{len:20},{len:15,turn:-70},{len:20,rise:-1.5},{len:17,turn:-95,bank:8}],
  rows:'... #.. #.o ..o ... ._. ._. o.. o.m ..m ... >.. >.. >.. ... #.# .o. .x. o.. x.o ..x'},
 {id:'grondaia',grip:.76,parts:[{len:14,rise:-2},{len:18,turn:62,bank:14},{len:16,turn:-62,bank:14},{len:24,roll:360},{len:18},{len:15,turn:70,bank:10},{len:16}],
  rows:'... ..o .=. ... #.. #o. .o# ..# ... o.. .o. ..o x.. ... .m. .mo ..o ... _.. _.x ..x .=. .=. ...'},
 {id:'giardino',grip:.9,parts:[{len:24,rise:-7},{len:16,turn:-82},{len:10},{len:19,turn:168,bank:12},{len:16},{len:14,turn:-55},{len:14,turn:55},{len:12,rise:1.2}],
  rows:'=.. =.. ... .o. .#. .#. o.. o.. ... ... ... #.m ..m ... x.x x.x ..o #.. #.. ..# .o# ... .x. .xx ...'},
 {id:'serra',grip:1.04,parts:[{len:16,rise:2.5},{len:18,turn:-84,bank:14},{len:26,loop:true,turn:-8,shift:-2.9},{len:14},{len:15,turn:84},{len:22}],
  rows:'... __. __o ..o ... x.. ... o.. ... ..o ... ... .m. om. o.. #.# .#. ... ... >.. >.. >..'},
 {id:'garage',grip:.7,parts:[{len:20,rise:-3},{len:19,turn:-86,bank:10},{len:18},{len:20,turn:150,bank:14},{len:14},{len:15,turn:-60},{len:16,rise:1.5}],
  rows:'... .=. .=. ..x #.. #.. ..o ._o ._. o.# o.# ... x.o .xo ... .mx .mx ..o .o. #.. #.# ..# ... ... ...'},
 {id:'citta',grip:.92,parts:[{len:26},{len:16,turn:85,bank:8},{len:20},{len:24,roll:-360},{len:16,turn:-90,bank:8},{len:14,turn:45},{len:14,turn:-45},{len:34}],
  rows:'... =.. =.o ..o #x# #x# ... ... o.. o.m ..m x#x ... ... o.. .o. ..o ... #.. #.o ..o .## .## ... ==. .=. .=. ... o.x x.o ... .x. ...'}
];
export function buildCourse(){
 const parts=[],things=[],closed=[];let s0=0,id=0;
 for(const p of P){
  const len=p.parts.reduce((a,q)=>a+q.len,0);for(const q of p.parts)parts.push({...q,place:p.id,grip:p.grip});
  const rows=p.rows.trim().split(/\s+/);if(rows.length*ROW>len+ROW)throw new Error(`${p.id}: ${rows.length} righe in ${len} unita`);
  rows.forEach((row,i)=>{if(row.length!==LANES)throw new Error(p.id+' riga '+row);
   const s=s0+i*ROW;[...row].forEach((c,lane)=>{if(c==='.')return;if(c==='_')closed.push({from:s-ROW/2,to:s+ROW/2,lane});else if(c==='m'){if(rows[i-1]?.[lane]!=='m')things.push({id:id++,kind:'mover',s:s+ROW/2,lane,phase:i*1.7});}
    else things.push({id:id++,kind:{o:'energy','=':'kick',x:'crate','#':'solid','>':'fast'}[c],s,lane});});});
  s0+=len;
 }
 const road=buildRoad(parts);things.sort((a,b)=>a.s-b.s);
 return {road,things,closed,places:P.map(p=>p.id)};
}
/** Where a crossing thing is, in lanes. */
export const moverLane=(m,t)=>1+1.25*Math.sin(t*1.9+m.phase);
