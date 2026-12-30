import * as THREE from 'three';
/** One sky for the whole trip: it changes with the place, never with a cut. Colours are light, not paint. */
const C=(...v)=>new THREE.Vector3(...v);
export const SKY={
 cameretta:{top:C(.03,.05,.12),mid:C(.10,.12,.26),low:C(.55,.30,.22),sun:C(.62,.20,-.76),glow:C(2.2,.9,.4),disc:0,stars:.3,cloud:.35},
 davanzale:{top:C(.07,.09,.26),mid:C(.42,.26,.42),low:C(1.9,.72,.26),sun:C(.62,.20,-.76),glow:C(6,2.3,.7),disc:26,stars:.12,cloud:.75},
 grondaia:{top:C(.035,.05,.08),mid:C(.07,.10,.15),low:C(.16,.21,.28),sun:C(-.5,.45,-.8),glow:C(.10,.14,.2),disc:0,stars:0,cloud:1.3},
 giardino:{top:C(.012,.025,.07),mid:C(.035,.07,.15),low:C(.10,.18,.27),sun:C(.45,.55,-.70),glow:C(.5,.7,1),disc:5,stars:1,cloud:.35},
 serra:{top:C(.012,.03,.07),mid:C(.03,.08,.13),low:C(.09,.20,.22),sun:C(.45,.55,-.70),glow:C(.4,.6,.8),disc:5,stars:1,cloud:.3},
 garage:{top:C(.01,.01,.015),mid:C(.02,.02,.025),low:C(.05,.035,.02),sun:C(0,1,0),glow:C(0,0,0),disc:0,stars:0,cloud:.4},
 citta:{top:C(.02,.012,.05),mid:C(.12,.035,.20),low:C(.75,.16,.50),sun:C(.5,.12,.85),glow:C(1.3,.3,.9),disc:0,stars:.25,cloud:.9}
};
export class Cielo{
 constructor(){
  const v={};for(const [k,x] of Object.entries(SKY.cameretta))v[k]={value:x.clone?.()??x};v.time={value:0};v.flash={value:0};this.v=v;
  this.mesh=new THREE.Mesh(new THREE.SphereGeometry(300,48,32),new THREE.ShaderMaterial({uniforms:v,side:THREE.BackSide,depthWrite:false,depthTest:true,toneMapped:false,fog:false,
   vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
   fragmentShader:`varying vec3 d;uniform vec3 top,mid,low,sun,glow;uniform float disc,stars,cloud,time,flash;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
    void main(){vec3 r=normalize(d),s=normalize(sun);float e=max(r.y,0.),k=max(dot(r,s),0.);
     vec3 c=mix(low,mid,smoothstep(0.,.22,e));c=mix(c,top,smoothstep(.16,.75,e));
     c+=glow*(pow(k,9.)*.10+pow(k,60.)*.35);
     vec2 g=r.xz/(e+.16);float q=fbm(g*1.15+time*.012),w=smoothstep(.44,.80,q)*min(cloud,1.)*smoothstep(.0,.10,r.y);
     vec3 lit=mix(mid*.55,low*.85+glow*pow(k,5.)*.42,1.-smoothstep(.45,.85,fbm(g*1.15+s.xz*.22+time*.012)));c=mix(c,lit+flash*vec3(.8,.9,1.2)*q,w*.82);
     vec2 q2=r.xz/(1.+r.y)*95.,a=floor(q2);float st=h(a+7.1);vec2 o=fract(q2)-.5-(vec2(h(a+3.),h(a+9.))-.5)*.6;c+=stars*(1.-w)*smoothstep(.93,1.,st)*(1.-smoothstep(.0,.055+.05*st,length(o)))*vec3(.9,.95,1.1)*(1.6+sin(time*3.+st*900.)*.7)*smoothstep(.03,.25,r.y);
     c+=disc*glow/max(glow.r,.01)*smoothstep(.99955,.9998,dot(r,s))*(1.-w*.7);c+=flash*vec3(.25,.32,.5);
     c*=smoothstep(-.35,.02,r.y)*.8+.2;gl_FragColor=vec4(c,1.);}`}));
  this.mesh.frustumCulled=false;this.mesh.renderOrder=-10;}
 frame(place,dt,time,camera){const t=SKY[place],k=1-Math.exp(-dt*1.6);for(const [n,x] of Object.entries(t)){const u=this.v[n];if(x.clone)u.value.lerp(x,k);else u.value+=(x-u.value)*k;}this.v.time.value=time;this.v.flash.value*=Math.exp(-dt*9);this.mesh.position.copy(camera.position);}
 bolt(k=1){this.v.flash.value=k;}
}
