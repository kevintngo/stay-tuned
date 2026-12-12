import * as T from 'three';
import {tile,clamp} from './maze.js';
import {atlas,glow} from './prints.js';
export const palettes=[
 {haze:[.13,.084,.044],light:[1.31,1.13,.68],density:.034},
 {haze:[.26,.60,.68],light:[.85,1.25,1.44],density:.047},
 {haze:[.114,.056,.121],light:[1.38,.95,.85],density:.042},
 {haze:[.91,.66,.61],light:[1.45,1.16,1.10],density:.041},
 {haze:[.115,.021,.024],light:[1.38,.55,.46],density:.05}
];
// Irradiance and wall distance are stored together. Each lamp is occluded by
// the actual generated walls, so light falls through cross passages.
export function bake(map,lights){
 const level=map.level,R=13,W=map.n*R,bytes=new Uint8Array(W*W*4),wall=tile/2;
 const ambience=[.21,.32,.235,.68,.18][level];
 for(let i of map.floor){
  const a=map.point(i),neighbors=lights.filter(b=>Math.hypot(b.x-a.x,b.z-a.z)<10.6);
  let walls=[];for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)if(!map.cells[i+x+z*map.n])walls.push({x:x*tile+a.x,z:z*tile+a.z})
  for(let y=0;y<R;y++)for(let x=0;x<R;x++){
   let p={x:a.x+((x+.5)/R-.5)*tile,z:a.z+((y+.5)/R-.5)*tile};
   let offset=((Math.floor(i/map.n)*R+y)*W+(i%map.n)*R+x)*4,ao=1.8;
   for(let b of walls)ao=Math.min(ao,Math.hypot(Math.max(0,Math.abs(p.x-b.x)-wall),Math.max(0,Math.abs(p.z-b.z)-wall)));
   let L=[ambience,ambience,ambience];
   for(let b of neighbors){
    let d=(p.x-b.x)**2+(p.z-b.z)**2;
    if(d>73||!map.clear(p,b))continue;
    let power=b.intensity*(1-d/74)**2/(1+d*b.falloff);
    for(let j=0;j<3;j++)L[j]+=b.color[j]*power
   }
   for(let j=0;j<3;j++)bytes[offset+j]=clamp(L[j]*119,0,255);
   bytes[offset+3]=ao/1.8*255
  }
 }
 const tex=new T.DataTexture(bytes,W,W,T.RGBAFormat);tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;return tex
}

const worldVS=`
attribute vec4 info;
attribute vec3 tint;
varying vec3 N,P,C;
varying vec4 V;
void main(){N=normal;P=position;V=info;C=tint;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}
`;
const worldFS=`
uniform sampler2D atlas,lightMap;
uniform float span,clock,beam,level,ceilHeight,power,alarm,density;
uniform vec3 fogColor,cam,look;
varying vec3 N,P,C;
varying vec4 V;
vec3 paper(vec2 uv,float tag) {
 vec2 q=(vec2(mod(tag,4.),floor(tag*.25))+.008+.984*fract(uv))*.25;
 return textureGrad(atlas,q,dFdx(uv)*.25,dFdy(uv)*.25).rgb;
}
void main(){
 vec3 w=P-cam;float D=length(w);vec3 dir=w/D;
 vec3 rgb=C;float tag=floor(V.z+.1);float flag=V.w;
 if(tag>=0.)rgb*=paper(V.xy,tag);
 vec3 noise=paper(P.xz*.082+P.y*vec2(.017,.11),14.);
 float dirt=noise.g;
 // Continuous, off-axis variations break up the printed atlas between rooms.
 vec2 grain=vec2(P.x+P.z*.71+P.y*.16,P.z-P.x*.81+P.y*1.9);
 float worn=paper(grain*.047,14.).g;
 float detail=paper(grain*.37+noise.xy*.048,14.).r;
 if(tag>=0.&&flag<.5){
  float weather=clamp((worn-.45)*.37+(detail-.46)*.27,-.115,.21);
  rgb*=vec3(.97,.95,.92)-weather*vec3(.74,1.,1.12);
  rgb*=1.-.19*smoothstep(.64,.76,worn)*smoothstep(.37,.7,detail);
 }
 float y=P.y;
 vec4 ir=texture2D(lightMap,(P.xz+1.8+N.xz*.15)/span);
 vec3 light=ir.rgb*2.14;
 float h=clamp(y/ceilHeight,0.,1.);
 float ao=ir.a;
 float intensity=dot(light,vec3(.33));
 float wall=1.-abs(N.y);
 vec3 fog=fogColor;
 float lum=clamp(.3+intensity,.3,1.3);
 if(flag<.5){
   float occlusion=mix(.51+.49*smoothstep(0.,.58,ao),.61+.39*smoothstep(0.,.78,min(y,ceilHeight-y)*1.6),wall);
   float vertical=mix(1.,.76+.3*h+.23*h*h,wall);
   if(N.y<-.9)vertical=mix(.48,1.24,smoothstep(.45,1.4,intensity));
   if(level==3.){vertical=.72+.15*N.x+.22*N.y-.16*N.z+.28*h;occlusion=mix(occlusion,1.,.44);}
   if(tag==0.||tag==6.||tag==2.){
    float damp=smoothstep(.46,.78,dirt)*smoothstep(.43,.81,paper(vec2(P.z+P.x,y*.29)*.25,14.).r);
    rgb*=1.-.36*damp;
    rgb*=1.-.55*smoothstep(.45,.68,dirt)*(1.-smoothstep(0.,.57,y));
   }
   if(level==1.)light=mix(light,light/(.65+light*.62),.88);
   if(tag==3.){
    vec2 v=vec2(P.x+P.z,y);
    vec3 wave=paper(v*.218+clock*.03,14.);
    float caustic=pow(max(0.,1.-abs(wave.g-dirt)*4.),7.);
    light+=vec3(.13,.26,.23)*caustic*(1.-smoothstep(.1,2.8,y));
    rgb*=.77+.22*h;
   }
   if(level==4.)light*=vec3(1.,.86,.90);
   if(level==0.)light*=vec3(1.,.955,.77);
   rgb*=.92+.16*dirt;
   float flute=dot(dir,look);float rad=sqrt(max(0.,(1.-flute)*2.));
   float torch=beam*(.61*(1.-smoothstep(.16,.42,rad))+.37*(1.-smoothstep(.14,.75,rad))+.1*(1.-smoothstep(.0,.023,abs(rad-.31))))*min(1.,11./(1.+D*D*.39))*(.32+.68*abs(dot(dir,N)));
   vec3 lit=light*occlusion*vertical*power;
   if(tag==1.||tag==4.||tag==3.){
    float wetPatch=smoothstep(.48,.64,dirt)*smoothstep(.46,.75,paper(.77*P.xz,14.).r);
    lit+=pow(max(0.,1.-abs(dir.y)),2.)*light*light*(.167+.48*wetPatch)*power;
   }
   rgb=rgb*(lit+torch*vec3(1.13,1.07,1.0));
   if(level==3.)rgb=mix(rgb,vec3(.39,.29,.48)+rgb*.38,.23);
   if(tag==9.)rgb+=alarm*vec3(.31,.02,.015);
 }else{
   if(flag<1.5)rgb*=.07+.865*power;
   else if(flag<2.5){
    rgb+=.18*sin(280.*V.y-clock*5.);rgb*=1.14+noise.g*.31;
    if(alarm>.5)rgb=vec3(.95,.125,.06)*(.38+noise.g);
   }else if(flag<3.5)rgb*=.32+alarm*.95;
   else if(flag<4.5)rgb*=1.;
 }
 // A shoulder on highlights preserves wallpaper detail in light pools.
 if(flag<.5){
   float peak=max(max(rgb.r,rgb.g),rgb.b);
   if(peak>.57)rgb*=(.57+.30*(1.-exp(-3.18*(peak-.57))))/peak;
 }else rgb=min(rgb,vec3(.938));
 float mist=1.-exp(-density*density*D*D*.94);
 if(level==3.)mist=1.-exp(-.039*D);
 rgb=mix(rgb,fog,mist);
 gl_FragColor=vec4(rgb,1.);
}`;
const skyVS=`varying vec3 v;
void main(){v=position;gl_Position=(projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.)).xyww;}`;
const skyFS=`varying vec3 v;
uniform sampler2D atlas;
uniform float clock,level;
float cloud(vec2 uv){return texture2D(atlas,(vec2(2.,3.)+fract(uv)*.98+.01)*.25).x;}
void main(){
 vec3 d=normalize(v);
 float high=smoothstep(-.04,.55,d.y);
 vec3 c=mix(vec3(1.,.736,.657),vec3(.32,.265,.53),high);
 vec2 uv=d.xz/(abs(d.y)+.15)*.11+clock*.0014;
 float a=cloud(uv)*.78+.22*cloud(uv*3.1);
 c=mix(c,vec3(1.,.78,.72),smoothstep(.45,.68,a)*(.6*high+.3));
 vec3 s=normalize(vec3(.19,.195,-1.));float dst=length(d-s);
 c+=.22*vec3(1.,.65,.38)*exp(-dst*4.);
 c=mix(c,vec3(1.,.982,.84),(1.-smoothstep(.117,.119,dst))*(1.-.38*smoothstep(.48,.68,a)));
 if(level!=3.)c=vec3(.72,.94,1.)+.12*a;
 gl_FragColor=vec4(c,1.);
}`;
const waterFS=`
uniform sampler2D mirrored,atlas;
uniform vec3 cam;
uniform float clock,level;
uniform vec2 resolution;
varying vec3 p;
float wave(vec2 q){return texture2D(atlas,(vec2(2.,3.)+.015+fract(q)*.97)*.25).r;}
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 vec3 D=normalize(p-cam);float d=length(p-cam);
 vec2 q=p.xz*vec2(.17,.28);
 float t=clock*.026;
 vec2 ripples=vec2(wave(q+vec2(t,-t)),wave(q.yx*1.65-t))-.48;
 float ring=sin(length(q*6.)*11.-clock*2.+ripples.x*4.);
 vec2 distort=(ripples+.04*ring)*vec2(.039,.068)*min(1.,5./d);
 vec3 c=texture2D(mirrored,clamp(vec2(uv.x,1.-uv.y)+distort,.001,.999)).rgb;
 float F=pow(1.-abs(D.y),2.);
 vec2 u=fract((p.xz+distort*6.)*2.);
 float grout=smoothstep(.01,.05,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));
 float l=(.7+grout*.3+.24*ring*ripples.x+ripples.y*.23);
 vec3 a=vec3(.039,.46,.50)*l;
 if(level==3.)a=vec3(.54,.395,.62)*l;
 c=mix(a,c,level==3.?.55+.39*F:.31+.61*F);
 c+=vec3(.22,.4,.4)*pow(max(0.,1.-abs(ripples.x+ripples.y)*4.),17.)*max(.0,D.y*-.7);
 gl_FragColor=vec4(c,1.);
}`;
const postVS='varying vec2 a;void main(){a=uv;gl_Position=vec4(position.xy,0.,1.);}';
const postFS=`
uniform sampler2D raw;
uniform float clock,vhs,terror,cut,brightness;
uniform vec2 resolution;
varying vec2 a;
float noise(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){
 vec2 f=a-.5;
 float rr=dot(f,f);
 float tick=floor(clock*25.);
 float line=floor(a.y*530.);
 float rnd=noise(vec2(tick,line));
 float err=terror*.7+cut;
 float roll=1.-smoothstep(.001,.036,abs(fract(a.y+.046*clock)-.51));
 vec2 uv=.5+f*(.968+.115*rr);
 uv.x+=vhs*((rnd-.5)*(.0011+.008*err)+roll*.0012+step(.979,rnd)*err*.026);
 vec2 px=1./resolution;
 vec2 delta=(.00065+rr*.005+.004*err)*vec2(1.,.08)*vhs;
 vec3 c=texture2D(raw,uv).rgb;
 c.r=mix(c.r,texture2D(raw,uv+delta).r,.69);
 c.b=mix(c.b,texture2D(raw,uv-delta).b,.73);
 vec3 bloom=vec3(0.);
 for(int i=0;i<8;i++){
  float angle=float(i)*2.39996;
  vec2 o=vec2(cos(angle),sin(angle))*px*(2.+float(i)*2.15);
  bloom+=max(texture2D(raw,uv+o).rgb-.68,0.);
 }
 c+=bloom*.047;
 c=(c-.27)*1.062+.277;
 float n=noise(a*resolution+tick);
 c*=1.-rr*(.92+terror*.74);
 c+=vec3(.115,.008,.0)*terror*rr*3.;
 c=pow(max(c,0.),vec3(brightness));
 c+=(n-.48)*(.062+err*.17)*vhs;
 c+=((rnd-.5)*.023+roll*.018)*vhs;
 c=mix(c,vec3(n*.65*vhs),cut*.88);
 gl_FragColor=vec4(c,1.);
}`;

export function optics(canvas){
 const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1;
 const ren=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:mobile?'default':'high-performance'});
 const make=()=>new T.WebGLRenderTarget(32,32,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 let quality=1,slow=0,fast=0,frames=0;
 const raw=make(),ref=make(),screen=new T.Scene(),view=new T.Camera(),camera=new T.PerspectiveCamera(71,1,.04,170);
 const alt=camera.clone(),timing={value:0},uni={clock:timing,atlas:{value:atlas()},power:{value:1},beam:{value:0},alarm:{value:0},cam:{value:camera.position},look:{value:new T.Vector3()},resolution:{value:new T.Vector2()},level:{value:0},span:{value:0},lightMap:{value:null},fogColor:{value:new T.Vector3()},density:{value:.04},ceilHeight:{value:0},mirrored:{value:ref.texture},raw:{value:raw.texture},brightness:{value:1},vhs:{value:1},terror:{value:0},cut:{value:0}};
 const shader=(vs,fs,opts={})=>new T.ShaderMaterial({uniforms:uni,vertexShader:vs,fragmentShader:fs,...opts});
 const building=shader(worldVS,worldFS,{side:T.DoubleSide});
 const sky=new T.Mesh(new T.SphereGeometry(80,28,16),shader(skyVS,skyFS,{side:T.BackSide,depthWrite:false}));
 sky.frustumCulled=false;sky.renderOrder=3;
 const pool=new T.Mesh(new T.PlaneGeometry(165,165),shader('varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',waterFS));
 pool.rotation.x=-Math.PI/2;pool.position.set(21,.007,21);
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader(postVS,mobile?postFS.replace("i<8","i<4").replace("bloom*.047","bloom*.08"):postFS,{depthTest:false,depthWrite:false})));
 let glowMap=glow();
 function resize(){
  const sc=quality*Math.min(devicePixelRatio,mobile?1.65:1.5,Math.sqrt((mobile?651000:1830000)/(innerWidth*innerHeight)));
  const w=Math.round(innerWidth*sc),h=Math.round(innerHeight*sc);
  ren.setSize(w,h,false);raw.setSize(w,h);const factor=mobile?.433:.57;ref.setSize(Math.ceil(w*factor),Math.ceil(h*factor));frames=0;uni.resolution.value.set(w,h);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize);
 function adapt(dt){
  if(!mobile)return;
  if(dt>1/33){slow++;fast=0}else if(dt<1/52){fast++;slow=Math.max(0,slow-1)}
  if(slow>=23&&quality>.66){quality=Math.max(.65,quality-.1);resize();slow=fast=0}
  if(fast>=185&&quality<.99){quality=Math.min(1,quality+.1);resize();slow=fast=0}
 }
 function draw(scene,time,settings,terror,cut){
  timing.value=time;uni.brightness.value=1.26-.0052*settings.brightness;uni.vhs.value=settings.vhs?1:0;uni.terror.value=terror;uni.cut.value=cut;
  camera.getWorldDirection(uni.look.value);
  if(pool.parent===scene&&(!mobile||quality>.81||frames++%2===0)){
   pool.visible=false;alt.copy(camera);alt.position.y=.014-camera.position.y;
   alt.up.set(0,-1,0).applyQuaternion(camera.quaternion);alt.up.y*=-1;
   const f=uni.look.value;
   alt.lookAt(alt.position.x+f.x,alt.position.y-f.y,alt.position.z+f.z);
   ren.setRenderTarget(ref);ren.render(scene,alt);pool.visible=true
  }
  ren.setRenderTarget(raw);ren.render(scene,camera);ren.setRenderTarget(null);ren.render(screen,view)
 }
 return {mobile,adapt,ren,camera,uni,sky,pool,building,glowMap,draw}
}
