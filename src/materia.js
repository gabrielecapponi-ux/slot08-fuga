import * as THREE from 'three';
/** Surfaces that carry their own light. Blender worked out every bounce once;
 * here it is only read back, so a phone spends nothing on it. */
export const RANGE=9;
/** Two lights that move, shared by everything lit by Blender: the headlamps, and the glow behind the car. In the eye of the camera. */
export const VIVE={faroP:{value:new THREE.Vector3()},faroD:{value:new THREE.Vector3(0,0,-1)},faroC:{value:new THREE.Color(0,0,0)},codaP:{value:new THREE.Vector3()},codaC:{value:new THREE.Color(0,0,0)}};
const at=p=>new URL('../'+p,import.meta.url).href;
/** Pictures belong to the places that use them and leave with the last one: a phone has
 * no room for the whole journey. The same file seen at two scales is one picture. */
const bitmaps=new THREE.ImageBitmapLoader().setOptions({colorSpaceConversion:'none',premultiplyAlpha:'none'}),cache=new Map();let owner=null;
export const owned=id=>{owner=id;};
export function picture(path,{data=false,repeat=true,aniso=8,scale=1,channel=0}={}){
 const key=path+data;let e=cache.get(key);
 if(!e){e={users:new Set(),views:new Map(),bytes:0,img:null,forever:false};cache.set(key,e);
  e.ready=bitmaps.loadAsync(at(path)).then(img=>{if(e.dead){img.close?.();return;}e.img=img;e.bytes=img.width*img.height*4*1.334;for(const t of e.views.values()){t.image=img;t.needsUpdate=true;}}).catch(x=>console.warn('immagine',path,String(x)));}
 if(owner)e.users.add(owner);else e.forever=true;
 let t=e.views.get(scale);if(!t){const base=e.views.values().next().value;t=base?base.clone():new THREE.Texture();t.colorSpace=data?THREE.NoColorSpace:THREE.SRGBColorSpace;t.wrapS=t.wrapT=repeat?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.anisotropy=aniso;t.repeat.setScalar(scale);t.flipY=false;t.channel=channel;if(e.img)t.needsUpdate=true;e.views.set(scale,t);}
 return t;
}
const of=id=>[...cache.values()].filter(e=>e.users.has(id));
/** Resolves when every picture of a place has been read; gives the ones to send to the screen. */
export const loaded=async id=>{await Promise.all(of(id).map(e=>e.ready));return of(id).flatMap(e=>[...e.views.values()]);};
/** Forgets the pictures only `id` was using. `poi` receives the actual freeing, one piece at a time. */
export function release(id,poi){const gone=new Set();for(const [k,e] of cache){if(!e.users.delete(id)||e.users.size||e.forever)continue;e.dead=true;const viste=[...e.views.values()];for(const t of viste)gone.add(t);poi.push(()=>{for(const t of viste)t.dispose();e.img?.close?.();});cache.delete(k);}return gone;}
/** Megabytes of pictures held right now. */
export const weight=()=>Math.round([...cache.values()].reduce((a,e)=>a+e.bytes,0)/1e6);
/** Adds the baked light to a standard material and takes the ambient guess away. */
export function baked(m,light,{polish=0,power=1}={}){
 // Round, dense shapes keep the light in their points: no seams to see.
 const dots=light==='punti';if(dots)m.vertexColors=true;else m.lightMap=light;m.lightMapIntensity=power;const u={polish63:{value:polish},...VIVE};m.userData.bake=u.polish63;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.fragmentShader='uniform float polish63;uniform vec3 faroP,faroD,faroC,codaP,codaC;\n'+s.fragmentShader
  .replace('#include <color_fragment>','').replace('#include <lights_fragment_maps>',`vec3 lit=vec3(1.);
   #ifdef USE_LIGHTMAP
    lit=texture2D(lightMap,vLightMapUv).rgb;lit*=lit*${RANGE.toFixed(1)}*lightMapIntensity;irradiance+=lit*PI;
   #elif defined(USE_COLOR_ALPHA)||defined(USE_COLOR)
    lit=vColor.rgb*vColor.rgb*${RANGE.toFixed(1)};irradiance+=lit*PI;
   #endif
   {vec3 q=faroP+vViewPosition;float d=dot(q,q);vec3 L=q*inversesqrt(d);float c=dot(-L,faroD);irradiance+=faroC*(smoothstep(.80,.985,c)+.10*smoothstep(.2,.8,c))*max(0.,dot(normal,L)*.85+.15)/(.35+d*.16);
    q=codaP+vViewPosition;d=dot(q,q);irradiance+=codaC*max(0.,dot(normal,q*inversesqrt(d))*.8+.2)/(.02+d);}
   #if defined(USE_ENVMAP)&&defined(STANDARD)
    // A mirror in the dark has little to show: reflections follow the light that is there.
    float bright=dot(lit,vec3(.2126,.7152,.0722));radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*mix(mix(.22,.62,metalnessFactor),1.,smoothstep(.0,.55,bright));
   #endif`)
  // What the lens reads as polish: nearly flat, nearly horizontal, wet or varnished.
  .replace('#include <opaque_fragment>',`#include <opaque_fragment>
   if(polish63>.01)gl_FragColor.a=1.-polish63*smoothstep(.55,.95,normal.y*viewMatrix[1].y+normal.x*viewMatrix[1].x+normal.z*viewMatrix[1].z)*(1.-.35*roughnessFactor);`);};
 m.customProgramCacheKey=()=>'fuga-'+(polish>.01)+(dots?'punti':'carta');return m;
}
/** The list written by Blender is the only list: what was lit there is what is seen here. */
export function surface(name,light,looks={}){
 const key=name.replace(/\.\d+$/,''),file=(p,o)=>picture(p.startsWith('comune/')?'luoghi/'+p:'../slot08-ignition/assets/'+p,o);
 if(key.startsWith('atlante_')){const k='luoghi/comune/'+key.slice(8),m=new THREE.MeshStandardMaterial({name:key,map:picture(k+'.webp'),roughness:.62,metalness:0});if(!key.includes('paddock'))m.normalMap=picture(k+'-normal.webp',{data:true});return baked(m,light);}
 const l=looks[key]??{color:[.5,.5,.5],rough:.6};
 if(l.glow)return new THREE.MeshBasicMaterial({name:key,map:l.map?file(l.map):null,color:new THREE.Color(...l.glow).multiplyScalar(l.power??4),toneMapped:false});
 const m=new THREE.MeshStandardMaterial({name:key,roughness:l.rough??0,metalness:l.metal??0}),scale=l.scale??1;m.color.setRGB(...(l.map?l.tint??[1,1,1]:l.color));
 if(l.map)m.map=file(l.map,{scale});if(l.relief){m.normalMap=file(l.relief,{data:true,scale});m.normalScale.setScalar(l.force??1);}
 if(l.coat)m.roughness*=1-.35*l.coat;if(l.glass){m.transparent=true;m.opacity=.34;m.depthWrite=false;m.roughness=Math.min(m.roughness,.08);}
 if(l.both)m.side=THREE.DoubleSide;return baked(m,light,{polish:l.polish??0});
}
/** Pictures of the light around a place, written as square roots: small files, real range. */
let officina=null;
export async function around(renderer,path){
 const img=await new THREE.ImageBitmapLoader().setOptions({colorSpaceConversion:'none',premultiplyAlpha:'none'}).loadAsync(at(path)),c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);
 const p=x.getImageData(0,0,c.width,c.height).data,d=new Float32Array(p.length);for(let i=0;i<p.length;i+=4){for(let k=0;k<3;k++){const v=p[i+k]/255;d[i+k]=v*v*24;}d[i+3]=1;}
 const t=new THREE.DataTexture(d,c.width,c.height,THREE.RGBAFormat,THREE.FloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.flipY=true;t.needsUpdate=true;
 // One workshop for the whole journey: built and thrown away at each door, its programs cost a jolt every time.
 const r=(officina??=new THREE.PMREMGenerator(renderer)).fromEquirectangular(t);t.dispose();r.texture.userData.target=r;return r.texture;
}
