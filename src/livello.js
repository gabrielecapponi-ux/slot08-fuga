/** The others drive as well as you do: the game watches how the last runs went and moves by itself.
 * Nobody picks a difficulty; a first run is gentle, and it never jumps. */
export const INIZIO=.12;
export function prossimo(livello,{vinta,posto,cadute=0,testacoda=0}){
 if(!vinta)return Math.max(0,livello-.16);
 const d=posto===1?.13:posto<=3?.07:posto<=5?.02:posto<=7?-.05:-.10;
 return Math.max(0,Math.min(1,livello+d-(posto>3?Math.min(.04,(cadute+testacoda)*.008):0)));
}
export function leggi(m=globalThis.localStorage){try{const v=parseFloat(m?.getItem('fuga-livello'));return Number.isFinite(v)?Math.max(0,Math.min(1,v)):INIZIO;}catch{return INIZIO;}}
export function scrivi(v,m=globalThis.localStorage){try{m?.setItem('fuga-livello',v.toFixed(3));}catch{}}
