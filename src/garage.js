/** The cars of SLOT08, each with a way of its own. spinta: how it pulls; tenuta: grip; peso: who moves whom;
 * casa: floors where its tyres feel at home. Nobody is better everywhere: what one gains here it pays there. */
export const GARAGE=Object.freeze([
 {id:0,nome:'Lama 08',tipo:'Supercar',vernice:'#e9a400',forte:1.00,presa:1.00,peso:1.00,casa:['legno']},
 {id:8,nome:'Ombra Nera',tipo:'Hypercar',vernice:'#23262b',forte:1.05,presa:.987,peso:.95,casa:['asfalto']},
 {id:2,nome:'Falco Prototipo',tipo:'Prototipo da endurance',vernice:'#d8dade',forte:.975,presa:1.028,peso:.88,casa:['marmo']},
 {id:4,nome:'Marchesa GT',tipo:'Gran turismo',vernice:'#a5121d',forte:1.035,presa:.985,peso:1.08,casa:['asfalto']},
 {id:3,nome:'Tornante Rally',tipo:'Rally estrema',vernice:'#1554a8',forte:1.01,presa:.985,peso:.96,casa:['terra','lamiera']},
 {id:5,nome:'Duna',tipo:'Buggy da deserto',vernice:'#c4480e',forte:1.02,presa:.975,peso:.82,casa:['terra','ferro']},
 {id:1,nome:'Quadra 8',tipo:'Fuoristrada di lusso',vernice:'#66784b',forte:.975,presa:.985,peso:1.28,casa:['terra','ferro']},
 {id:6,nome:'Cala Aperta',tipo:'Fuoristrada scoperto',vernice:'#12807a',forte:1.00,presa:.995,peso:1.02,casa:['lamiera','onice']},
 {id:7,nome:'Colosso',tipo:'Pick-up di lusso',vernice:'#8d6242',forte:1.03,presa:.973,peso:1.40,casa:['ferro','lamiera']}
]);
/** The tenth car on the grid: a second Lama in ice white. */
export const DECIMA={...GARAGE[0],nome:'Lama Ghiaccio',vernice:'#aebfc8'};
export const mia=k=>{const a=GARAGE[k]??GARAGE[0];return{forte:a.forte,presa:a.presa,peso:a.peso,casa:a.casa};};
/** Three bars, from 0 to 1, for the eye. */
export const barre=a=>({spinta:(a.forte-.95)/.12,tenuta:(a.presa-.94)/.12,peso:(a.peso-.7)/.8});
