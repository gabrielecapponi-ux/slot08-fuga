/** Which places stay in memory: where you are and the next one. The one behind lasts
 * until the car is well inside, because the camera still sees it. */
export function servono(i,n,inside,over=false){
 if(over)return i===0?[0,1]:[i,0];
 // First let go, then take: never three at once, that is where memory peaked.
 if(i>0&&inside<7)return[i,i-1];return i<n-1?[i,i+1]:[i];
}
