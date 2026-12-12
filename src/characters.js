import * as T from 'three';
import shapes from '../assets/cast.json';
import {surface,texture} from './prints.js';
import {random} from './maze.js';
export const names=['Flick','Marrow','Sunny'];
function portrait(kind){
 const c=surface(768);c.scale(1.5,1.5);
 let ink='#100e15',cream=kind===0?'#f1d39b':kind===1?'#d2ebe0':'#ffe1a0',red='#b13228';
 let fill=(d,col)=>{c.fillStyle=col;c.fill(new Path2D(d))},
 circle=(x,y,w,h,col,ang=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,ang,0,7);c.fill()};
 c.fillStyle=ink;c.fillRect(0,0,512,512);
 if(kind===0){
  fill('M256 104 C169 -42 30 95 85 236 C-4 159 7 408 183 466 Q255 510 332 461 C509 375 502 161 427 236 C482 86 344 -40 256 104Z',cream)
 }else if(kind===1){
  circle(256,317,215,160,cream);
  for(let i of [-1,1])circle(256+i*93,202,108,132,cream,-i*.24)
 }else{
  circle(256,256,241,242,'#d65328');circle(256,256,219,223,cream);
  for(let i of [-1,1])circle(256+i*155,271,42,36,red)
 }
 for(let s of [-1,1]){
  c.save();c.translate(256,0);c.scale(s,1);
  if(kind===0){
   fill('M15 125Q80 -29 150 114Q81 2 15 125 M42 263Q80 285 142 239Q122 274 42 263 M133 248L164 230 125 259 M133 255L169 246 124 264',ink);
   circle(81,186,44,92,ink,.047);
   circle(74,207,4.2,4.4,'#fff8d4');
  }else if(kind===1){
   fill('M13 102 Q146 147 179 61 Q145 177 13 102 M35 110 L16 57 57 118',ink);
   circle(93,207,74,65,ink);circle(93,205,41,46,'#f8d377');circle(92,205,9,49,ink);circle(108,186,6,5,'#ffeeb5')
   fill('M81 250 L85 309 90 255 103 289 106 263',ink);
  }else{
   circle(84,187,53,82,ink,.15);
   fill('M84 180L141 142 142 201Z',cream);
   circle(81,193,8,9,'#ff5130');
   fill('M17 120Q71 25 143 105Q85 57 17 120',ink)
  }
  fill('M141 274Q217 206 201 315 Q193 234 141 274',ink);
  c.restore()
 }
 circle(256,273,kind===2?45:39,kind===2?45:21,ink,-.02);
 if(kind===2)circle(256,273,41,41,red);
 circle(244,266,10,4,'#ffefcc',-.29);
 const top=u=>kind===2?341-69*u*u:313-46*u*u;
 const bot=u=>kind===1?462-195*u*u:452-185*u*u;
 const X=u=>256+188*u;
 c.beginPath();for(let u=-1;u<1;u+=.02)c.lineTo(X(u),top(u));
 for(let u=1;u>=-1.01;u-=.02)c.lineTo(X(u),bot(u));
 c.closePath();c.fillStyle=ink;c.fill();c.lineWidth=5;c.strokeStyle=ink;c.stroke();
 let count=kind===1?15:17;
 for(let k=0;k<count;k++){
  let u=-.957+k*1.914/count,v=u+1.83/count,m=(v+u)*.5,w=(X(v)-X(u))*.47;
  c.save();c.translate(X(m),top(m)+3);c.rotate(-.46*m);
  let gap=bot(m)-top(m)-5,h=gap*(kind===1?.74:kind===2?.36:.47);
  c.fillStyle=k%3===0?'#e9bf85':'#f7dbac';
  if(kind===0){c.beginPath();c.roundRect(-w,0,w*2,h,[w*.55,w*.55,w,w]);c.fill()}
  else fill('M-'+w+' 0L0 '+h+' '+w+' 0Z','#fff0c9');
  c.restore();
  c.save();c.translate(X(m),bot(m)-5);c.rotate(-.91*m);
  if(kind===0){
   c.beginPath();c.roundRect(-w*.86,-h*.85,w*1.72,h*.85,w*.71);c.fillStyle='#d0a969';c.fill()
  }else fill('M-'+w+' 0L0 -'+gap*.31+' '+w+' 0Z','#f5d993');
  c.restore()
 }
 let r=random(4521);
 for(let i=0;i<10500;i++){
  c.fillStyle=r()<.22?'#fff1cc1f':'#160e1244';c.fillRect(r()*512,r()*512,.33+r()*1.6,.54+r()*2)
 }
 return texture(c)
}
const vs=`varying vec3 n,f,p;
void main(){n=normalMatrix*normal;p=position;vec4 v=modelViewMatrix*vec4(position,1.);f=-v.xyz;gl_Position=projectionMatrix*v;}`;
const fs=`varying vec3 n,f,p;
uniform vec3 ink;
uniform bool mask;
uniform sampler2D portrait;
uniform float heat;
void main(){
 vec3 norm=normalize(n),view=normalize(f);
 float diff=dot(norm,normalize(vec3(-.54,.77,.41)));
 vec3 c=ink;
 if(mask && p.z>0.){
  vec2 uv=vec2(.5+p.x/1.106,.5+p.y/1.048);
  c=texture2D(portrait,uv).rgb;
 }
 float plane=dot(norm,view);
 float light=diff>.38?1.0:(diff>-.25?.77:.46);
 c*=light;
 c=mix(c,vec3(.045,.029,.036),1.-smoothstep(.135,.21,plane));
 float depth=length(f);
 c*=.72+.34*heat;
 c+=vec3(.088,.054,.019)*step(.66,diff)*smoothstep(.44,.18,plane);
 if(mask&&p.z>0.&&c.r>.62)c+=.1;
 gl_FragColor=vec4(mix(c,vec3(.08,.053,.07),smoothstep(11.,26.,depth)),1.);
}`;
export function character(kind,opt){
 const root=new T.Group(),parts={},art=portrait(kind),materials={},geos=[],heat={value:0};
 for(let [name,bone] of Object.entries(shapes.cast[names[kind]])){
  const g=parts[name]=new T.Group();g.position.fromArray(bone.pivot);root.add(g);
  for(let [mat,obj] of Object.entries(bone.data)){
   let geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(obj.v.map(x=>x*.0001),3));geo.setAttribute('normal',new T.Float32BufferAttribute(obj.n.map(x=>x/127),3));geo.setIndex(obj.i);geos.push(geo);
   if(!materials[mat]){
    const color=new T.Color('#'+shapes.colors[mat]).convertLinearToSRGB();
    materials[mat]=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:{ink:{value:color},portrait:{value:art},heat,mask:{value:mat==='face'}}})
   }
   g.add(new T.Mesh(geo,materials[mat]))
  }
 }
 if(kind===0)for(let s of [-1,1]){
  const ear=parts['ear'+s];ear.position.y-=parts.head.position.y;parts.head.add(ear)
 }
 const shade=new T.Mesh(new T.PlaneGeometry(2.57,2.2),new T.MeshBasicMaterial({transparent:true,map:opt.glowMap,color:0x000000,opacity:.97,depthWrite:false}));
 shade.position.y=.025;shade.rotation.x=-Math.PI/2;root.add(shade);
 function pose(t,step,moving,threat,stun=0,lunge=0){
  let run=Math.sin(step)*moving,bob=Math.abs(run)*.09,tilt=Math.sin(1.7*t+kind)*.13;
  const shudder=Math.sin(Math.floor(t*7.5)*3.8)*.021;
  heat.value=threat;
  parts.head.rotation.set(.09+Math.sin(t*2)*.045+stun*.45,shudder,tilt+shudder+(kind===1?-.27:.22)+lunge*.23);
  parts.head.position.y=2.105+bob+.032*Math.sin(t*2.8)-.21*lunge;
  parts.head.position.z=.13*threat+.23*lunge;
  parts.trunk.position.y=1+bob;parts.trunk.rotation.x=.11*threat;
  for(let s of [-1,1]){
   const arm=parts['arm'+s],leg=parts['leg'+s];
   arm.position.y=1.587+bob;
   arm.rotation.x=run*s*.91-1.21*threat-lunge*.43+stun*.8;
   arm.rotation.z=s*(.058+Math.sin(t*2)*.06+stun*.49-lunge*.21);
   leg.rotation.x=-run*s*.775;
   leg.position.y=.93+Math.max(0,-run*s)*.14;
   if(kind===0)parts['ear'+s].rotation.z=s*(run*.27-.062+Math.sin(t*1.96)*.058)
  }
 }
 function dispose(){for(let o of geos)o.dispose();for(let m of Object.values(materials))m.dispose();art.dispose();shade.material.dispose();shade.geometry.dispose()}
 return {root,pose,dispose}
}
