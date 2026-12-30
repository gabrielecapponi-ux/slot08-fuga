/** Repeated things, one draw call for each kind: only what the lens can meet is sent
 * to the card, a little behind and a hundred units ahead. A thing may be made of
 * several pieces (body and band): `t.via` hides them all together.
 * `file` = instanced meshes with userData.list; `vivi` = the one that moves every frame. */
export function vicini(file,s,vivi=null,dietro=14,avanti=100){
 for(const m of file){let n=0,firma='';
  for(const t of m.userData.list){if(t.via||t.s<s-dietro||t.s>s+avanti)continue;m.setMatrixAt(n,t.posti.get(m));if(t.tinta)m.setColorAt(n,t.tinta);firma+=t.id+',';n++;}
  m.count=n;if(m===vivi||firma!==m.userData.firma){m.userData.firma=firma;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}}
}
