import * as T from 'three';
import {chapters,tile,dirs} from './maze.js';
import {bake,palettes} from './optics.js';

const white=0xffffff,black=0x171415;
const colors=new Map();
function rgb(v){
 if(!colors.has(v))colors.set(v,[(v>>16)/255,(v>>8&255)/255,(v&255)/255]);return colors.get(v)
}
// All static props share one geometry and one draw call, including the lamps.
function batch(seed){
 let vertices=[],normals=[],uv=[],colors=[],indices=[],base=0,at=[0,0],cs=1,sn=0;
 function place(x,z,angle=0){at=[x,z];cs=Math.cos(angle);sn=Math.sin(angle)}
 function quad(a,b,c,d,color=white,mat=-1,u=1,v=1,flag=0){
  let e=b.map((k,i)=>k-a[i]),f=d.map((k,i)=>k-a[i]),X=e[1]*f[2]-e[2]*f[1],Y=e[2]*f[0]-e[0]*f[2],Z=e[0]*f[1]-e[1]*f[0],l=Math.hypot(X,Y,Z)||1;
  let val=rgb(color);
  // Vary individual runs without disturbing the grid of grout and ceiling seams.
  let hash=Math.abs(Math.sin(at[0]*173.17+at[1]*53.31+cs*3.912+sn*7.19+seed)*31861.41)%1;
  let du=0,dv=0;
  if(mat===0||mat===5){du=Math.floor(hash*4)*.25;if(hash<.48)u=-u}
  if(mat===3){du=Math.floor(hash*8)/8;dv=Math.floor(hash*24)/8}
  if(mat===6||mat===2){if(hash>.5)u=-u;if(hash*4%1>.5)v=-v}
  if(mat===2){du=Math.floor(hash*6)*.5;dv=Math.floor(hash*24)*.25}
  if(mat===4||mat===1){if(hash>.5)u=-u;if(hash*4%1>.5)v=-v;du=Math.floor(hash*16)/6;dv=Math.floor(hash*9)/6}
  if(mat===0||mat===2||mat===6||mat===3||mat===5)val=val.map((v,i)=>v*(.951+hash*.069+(hash-.5)*.022*i));
  for(let p of [a,b,c,d]){
   vertices.push(at[0]+cs*p[0]+sn*p[2],p[1],at[1]-sn*p[0]+cs*p[2]);normals.push((cs*X+sn*Z)/l,Y/l,(cs*Z-sn*X)/l);
   colors.push(...val)
  }
  uv.push(du,dv,mat,flag,u+du,dv,mat,flag,u+du,v+dv,mat,flag,du,v+dv,mat,flag);indices.push(base,base+1,base+2,base,base+2,base+3);base+=4
 }
 function panel(x,y,z,w,h,color,mat=-1,u=1,v=1,flag=0){
  let a=x-w/2,b=x+w/2,j=y-h/2,k=y+h/2;
  quad([a,j,z],[b,j,z],[b,k,z],[a,k,z],color,mat,u,v,flag)
 }
 function flat(x,y,z,w,d,color,mat=-1,u=1,v=1,flag=0,down=false){
  let a=x-w/2,b=x+w/2,j=z-d/2,k=z+d/2;if(down)[k,j]=[j,k];
  quad([a,y,k],[b,y,k],[b,y,j],[a,y,j],color,mat,u,v,flag)
 }
 function box(x,y,z,w,h,d,color,mat=-1,flag=0){
  let a=x-w/2,b=x+w/2,j=y-h/2,k=y+h/2,l=z-d/2,o=z+d/2;
  panel(x,y,o,w,h,color,mat,1,1,flag);
  quad([b,j,o],[b,j,l],[b,k,l],[b,k,o],color,mat,1,1,flag);
  quad([a,j,l],[a,j,o],[a,k,o],[a,k,l],color,mat,1,1,flag);
  quad([b,j,l],[a,j,l],[a,k,l],[b,k,l],color,mat,1,1,flag);
  flat(x,k,z,w,d,color,mat,1,1,flag);flat(x,j,z,w,d,color,mat,1,1,flag,true)
 }
 function mesh(shape,x,y,z,color,mat=-1,flag=0){
  const attr=shape.attributes,idx=shape.index?.array,offset=base;
  for(let i=0;i<attr.position.count;i++){
   const px=x+attr.position.getX(i),pz=z+attr.position.getZ(i);
   vertices.push(at[0]+cs*px+sn*pz,y+attr.position.getY(i),at[1]-sn*px+cs*pz);
   const nx=attr.normal.getX(i),nz=attr.normal.getZ(i);
   normals.push(cs*nx+sn*nz,attr.normal.getY(i),cs*nz-sn*nx);
   colors.push(...rgb(color));uv.push(attr.uv.getX(i),attr.uv.getY(i),mat,flag);
   if(!idx)indices.push(base);base++
  }
  if(idx)for(let i of idx)indices.push(i+offset);
  shape.dispose()
 }
 function finish(){
  const g=new T.BufferGeometry();
  for(let [name,items,sz] of [['position',vertices,3],['normal',normals,3],['tint',colors,3],['info',uv,4]])g.setAttribute(name,new T.Float32BufferAttribute(items,sz));
  g.setIndex(indices);return g
 }
 return {place,quad,panel,flat,box,mesh,finish}
}

export function buildWorld(map,opt){
 const {place,quad,panel,flat,box,mesh,finish}=batch(map.seed);
 const {level:l,r,tv,exit}=map,c=chapters[l],H=c.ceiling,pal=palettes[l],u=opt.uni;
 let lastRing=-100,posterNum=0;
 const wet=l===1||l===3,scene=new T.Scene(),lights=[],halos=[];
 const pcol=[0xe84a36,0xfcb641,0x48a598,0xbe5791,0x7464ab],pick=arr=>arr[Math.floor(r()*arr.length)];
 const src=(p,color,intensity,falloff=.205)=>lights.push({...p,color,intensity,falloff});
 const halo=(x,y,z,color,s,a,mode)=>{
  const m=new T.SpriteMaterial({map:opt.glowMap,transparent:true,opacity:a,color,blending:T.AdditiveBlending,depthWrite:false});
  const ob=new T.Sprite(m);ob.position.set(x,y,z);ob.scale.set(s,s,1);scene.add(ob);halos.push({ob,a,mode})
 };
 function arch(y0,depth){
  for(let i=0;i<16;i++){
   const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
   const va=t=>[1.66*Math.cos(t),y0+1.66*Math.sin(t)];
   let [x,y]=va(a),[X,Y]=va(b),k=depth*.5;
   quad([X,Y,k],[x,y,k],[x,H,k],[X,H,k],0xfcfffb,3,.41,1.5);
   quad([x,y,-k],[X,Y,-k],[X,H,-k],[x,H,-k],0xfcfffb,3,.41,1.5);
   quad([X,Y,-k],[x,y,-k],[x,y,k],[X,Y,k],0xb8cfd1,3,.32,.4);
  }
  for(let side of [-1,1])box(side*1.73,H*.5,0,.14,H,depth,0xe7f1f1,3)
 }
 function monitor(x,y,z,s,on){
  box(x,y,z,.94*s,.76*s,.62*s,0x252225);
  box(x,y,z+.26*s,.9*s,.72*s,.14*s,0x544842);
  panel(x-.069*s,y,z+.331*s,.724*s,.63*s,0x08090a);
  panel(x-.069*s,y,z+.338*s,.661*s,.569*s,on?white:0x263434,on?7:-1,1,1,on?2:0);
  panel(x+.36*s,y-.112*s,z+.337*s,.11*s,.324*s,0x958373,15);
  for(let a=0;a<2;a++)mesh(new T.CylinderGeometry(.049*s,.054*s,.043*s,10).rotateX(1.57),x+.358*s,y+(.105+.12*a)*s,z+.354*s,black)
  panel(x+.33*s,y-.3*s,z+.342*s,.029*s,.018*s,0xf1351b,-1,1,1,4)
 }
 function fixture(b,isTv){
  place(b.x,b.z,b.angle);
  if(isTv){
   // A wheeled AV cart, tape deck, bent antennae and a test pattern.
   for(let x of [-.54,.54])for(let z of [-.31,.31]){
    box(x,.52,z,.058,.9,.056,0x665a45);box(x,.07,z,.095,.14,.105,black)
   }
   for(let y of [.19,.67,.91])box(0,y,0,1.16,.062,.8,0x342927)
   box(0,.792,0,.94,.19,.688,0x151618);panel(-.142,.79,.346,.485,.09,0x656258);panel(-.14,.79,.347,.46,.058,0x110c0d);
   panel(.3,.78,.348,.13,.044,0xff3b1d,-1,1,1,4);
   monitor(0,1.397,0,1.21,true);
   for(let i of [-1,1])quad([0,1.83,0],[.02,1.83,0],[.45*i+.02,2.24,0],[.45*i,2.24,0],0xadaba4);
   src(b,[.59,.85,1.2],1.35);halo(b.x+Math.sin(b.angle)*.56,1.43,b.z+Math.cos(b.angle)*.56,0x7edbff,2.9,.36,1)
  }else{
   for(let i of [-1,1])box(i*.684,1.165,-.315,.1,2.33,.16,0x3f2a27)
   box(0,2.34,-.315,1.46,.1,.16,0x3f2a27);
   panel(0,1.15,-.321,1.30,2.3,white,9);
   box(0,2.59,-.28,.87,.34,.165,black);
   panel(0,2.59,-.19,.81,.29,white,8,1,1,3);
   src(b,[1.1,.16,.11],.85,.75);
   halo(b.x,2.57,b.z,0xff3923,3,.55,2)
  }
 }
 function cabinet(x,s){
  box(x,.698*s,.254,.715*s,1.4*s,.5,0x817760);
  for(let i=0;i<4;i++){
   let y=(.2+i*.338)*s;
   box(x,y,.511,.679*s,.316*s,.041,0xa79e85);
   panel(x,y+.042,.535,.179,.062,0xe4d8ae);
   box(x,y-.047,.56,.234,.035,.055,0x4b463b)
  }
 }
 function wall(i,k){
  const p=map.point(i),[dx,dz]=dirs[k];
  place(p.x+dx*1.8,p.z+dz*1.8,Math.atan2(-dx,-dz));
  const high=l===3?H*(.61+r()*1.55):H;
  panel(0,high/2,0,3.602,high+.004,white,[0,3,5,6,6][l],[2,3,2,1,2][l],[1.8,5,2,2,2][l]);
  if(l===3){
   if(r()<.38)box(0,high-.121,.06,3.6,.038,.09,0xffd489,-1,4);
   return
  }
  box(0,.065,.031,3.6,.133,.062,[0xa8936d,0x255b61,0x332434,0x736357,0x392f32][l])
  if(l===0||l===4)box(0,H-.032,.027,3.6,.052,.06,l===0?0xc4b794:0x3c3b39);
  if(l===1){
   panel(0,.38,.006,3.6,.18,0x237389,3,3,.15);
   panel(0,.55,.006,3.6,.06,0x1991a1,3,3,.05)
  }
  if(l===2){
   panel(0,.52,.009,3.6,1.04,0x326266,6,3,1);
   box(0,1.048,.06,3.6,.081,.11,0xf4bf76)
  }
  if(i===tv.i||i===exit.i||i===map.start)return;
  let a=r();
  if(l===0){
   if(a<.065){
    cabinet(-.412,1);cabinet(.32,1);
    for(let j=0;j<6;j++)flat(.32+r()*.48,.008+j*.002,.67+r()*.57,.23,.3,0xd0c6aa)
   }else if(a<.13)panel(.6,2.55,.01,.652,.32,0xdfdbca,10);
   else if(a<.158)panel(-.55,1.64,.01,.67,.89,white,11+(posterNum++%2));
   else if(a<.48){
    box(-.92,.324,.032,.112,.159,.044,0xcebc93);
    for(let j=0;j<2;j++)panel(-.92,.294+.073*j,.057,.049,.014,0x29211a)
   }
  }else if(l===1){
   if(a<.088&&Math.abs(lastRing-i)>4){
    lastRing=i;
    mesh(new T.TorusGeometry(.33,.091,9,32),0,1.56,.11,0xe84418);
    for(let j of [-1,1]){box(0,1.56+j*.33,.11,.118,.192,.189,white);box(.33*j,1.56,.11,.192,.118,.189,white)}
   }else if(a<.146){
    for(let j of [-.3,.3])box(j,1.6,.16,.041,3.2,.04,0x999789);
    for(let j=0;j<10;j++)box(0,.224+j*.31,.16,.62,.038,.05,0xcfcfc2)
   }else if(a<.4){
    box(0,3.05,.056,2.45,3.13,.11,0x628683);
    panel(0,3.05,.118,2.26,2.95,0xc9fcff,-1,1,1,4);
    for(let j of [-.73,0,.73])box(j,3.05,.13,.042,2.98,.051,0x79aeae)
    box(0,3.05,.13,2.32,.05,.05,0x79aeae);src(p,[.35,.76,1.],.42,.135);
   }
  }else if(l===2){
   if(a<.13)panel((i%3-1)*.54,1.98,.014,1.04,1.28,white,11+(posterNum++%2));
   else if(a<.35){
    for(let j=-1;j<2;j++){
     const x=j*.289,h=1.55+r()*.95;
     mesh(new T.SphereGeometry(.199,14,10).scale(1,1.25,1),x,h,.351,pick(pcol));
     box(x,h/2,.351,.009,h,.009,0xdad2ae)
    }
   }else if(a<.48){
    box(0,.75,.353,2.26,.1,.6,white);
    for(let j of [-1,1])box(j,.354,.41,.057,.71,.045,0x423031);
    for(let j=0;j<6;j++)mesh(new T.CylinderGeometry(.059,.041,.137,10),-.92+j*.33,.87,.34,pick(pcol))
   }
  }else{
   if(a<.29){
    for(let j=0;j<3;j++)for(let h=0;h<3;h++)monitor((j-1)*.955,h*.785+.39,.333,1,r()<.13)
   }else if(a<.52){
    for(let j of [-.91,0,.91]){
     box(j,1.47,.16,.887,2.94,.32,0x1b1b1f);
     for(let k=0;k<8;k++){
      panel(j,.19+k*.354,.326,.76,.28,0x818387,10);
      panel(j+.334,.303+k*.354,.33,.035,.018,r()<.5?0xcb1613:0xa99956,-1,1,1,4)
     }
    }
   }else if(a<.8){
    for(let h=0;h<4;h++)box(0,2.448+h*.168,.101,3.6,.089,.09,0x655451);
    box(0,2.68,.174,.08,.72,.034,0x232022)
   }
  }
 }
 function fixtureLight(i,p){
  const fall=l===1?.112:.21;
  let strength=l===0?1.09:l===4?.94:1;
  let col=pal.light,lamp=0xfff5c9,bright=0xffdf8c;
  if(l===2){
   const idx=Math.floor(r()*3);col=[[1.5,.6,.37],[.34,1.13,1.53],[1.43,.75,1.2]][idx];lamp=[0xffc382,0xa0f8ff,0xffa6cb][idx];bright=lamp
  }
  if(l===4){
   const pale=r()<.27;col=pale?[.58,.83,1.19]:[1.43,.196,.11];lamp=pale?0xc8edff:0xff2516;bright=lamp;
  }
  if(l===1){
   flat(0,H-.02,0,3.38,3.38,0xecffff,-1,1,1,4,true);
   for(let j of [-.54,.54])box(j,H-.077,0,.043,.11,3.38,0xb0caca);
   lamp=bright=0x9dfcff;strength=.86
  }else if(l===2){
   box(0,H-.316,0,.025,.63,.025,black);
   mesh(new T.CylinderGeometry(.112,.323,.256,20),0,H-.716,0,0x783940);
   mesh(new T.SphereGeometry(.193,12,8),0,H-.848,0,lamp,-1,1)
  }else{
   let w=l===4?.206:.695;
   box(0,H-.045,0,w+.102,.098,1.54,0x554e40);
   flat(0,H-.104,0,w,1.44,lamp,13,1,1,1,true);
   for(let j of [-.32,0,.32])box(j*w,H-.112,0,.086,.023,1.4,lamp,-1,1)
  }
  src(p,col,strength,fall);halo(p.x,H-(l===2?.991:.181),p.z,bright,l===1?6.4:3.44,l===1?.135:.193,0)
 }
 for(let i of map.floor){
  let p=map.point(i);
  place(p.x,p.z);
  if(!wet)flat(0,0,0,tile+.001,tile+.001,l===4?0x716868:white,l===0?1:l===2?4:6,1,1);
  if(l!==3)flat(0,H,0,tile+.002,tile+.002,l===4?0x6e6262:white,l===0?2:l===1?3:6,l===1?3:1,l===1?3:1,0,true);
  if(l===3){
   if(r()<.35)src(p,[1,.65,.44],.24);
   if(map.cells[i-map.n]&&r()<.31){
    for(let j of [-1,1])mesh(new T.CylinderGeometry(.18,.254,6.6,12),1.55*j,3.3,-1.8,0xffe9df,6);
    box(0,6.58,-1.8,3.6,.34,.52,0xfff2ea,6)
   }
   if(r()<.12)mesh(new T.TorusGeometry(1.13,.026,8,50),0,2.41,-1.4,0xffe5a9,-1,4)
  }else{
   if(((map.d[i]%2===1||r()<.068)&&r()<(l===0?.74:l===4?.56:.61))||i===map.start-map.n||i===map.start-3*map.n)fixtureLight(i,p);
   if(l===0&&r()<.16)flat(.97,H-.008,.9,.72,.58,0xbdb8ac,10,1,1,0,true);
   if(l===4)for(let z of [-.568,.568])box(0,H-.11,z,3.6,.1,.14,0x332e2c)
   if(l===2&&r()<.43){
    for(let j=0;j<11;j++){
     let x=-1.8+j*.329,y=H-.35-.46*Math.sin((j+.45)/11*Math.PI);
     quad([x,y,-.74],[x+.159,y-.413,-.74],[x+.16,y-.413,-.74],[x+.316,y,-.74],pick(pcol))
    }
   }
   if(l===1)for(let k of [0,1])if(map.cells[i+map.offsets[k]]&&r()<.43){
    place(p.x+dirs[k][0]*1.8,p.z+dirs[k][1]*1.8,k*Math.PI/2);arch(2.039,.49)
   }
  }
  for(let k of map.edges(i))wall(i,k)
 }
 if(l===3){
  place(0,0);
  for(let i=0;i<55;i++){
   let x=r()*94-20,z=r()*94-20,y=10+r()*19;
   if(i%3===0)for(let j=0;j<21;j++)box(x+j*.5,y+j*.31,z,.52,.342,2,0xf6d9cf,6);
   else mesh(new T.SphereGeometry(.4+r()*1.86,16,12),x,y,z,0xffe2ce)
  }
 }
 fixture(tv,true);fixture(exit,false);
 u.level.value=l;u.span.value=map.n*tile;u.fogColor.value.fromArray(pal.haze);u.density.value=pal.density;u.ceilHeight.value=H;
 u.lightMap.value=bake(map,lights);
 scene.background=new T.Color().setRGB(...pal.haze);
 let geo=finish();scene.add(new T.Mesh(geo,opt.building));
 if(wet)scene.add(opt.pool,opt.sky);
 // Suspended dust catches the light at the edge of sight.
 const particles=new T.BufferGeometry(),positions=[];
 for(let i=0;i<(opt.mobile?620:1750);i++)positions.push(r()*map.n*tile,r()*H,r()*map.n*tile);
 particles.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 const motes=new T.Points(particles,new T.PointsMaterial({color:0xffecd0,opacity:l===3?.53:.27,transparent:true,size:l===3?.054:.018,map:opt.glowMap,blending:T.AdditiveBlending,depthWrite:false}));
 scene.add(motes);
 function update(time,power,tuned,beam){
  u.power.value=power;u.alarm.value=tuned?1:0;u.beam.value=beam?1:0;
  motes.position.y=Math.sin(time*.27)*.23;motes.position.x=Math.sin(time*.221)*.44;
  for(let {ob,a,mode} of halos)ob.material.opacity=mode===1?a*(.92+.05*Math.sin(time*6)):mode===2?a*(tuned?.83+.17*Math.sin(time*5):.08):a*power
 }
 function release(){
  geo.dispose();particles.dispose();motes.material.dispose();u.lightMap.value.dispose();
  for(let {ob} of halos)ob.material.dispose()
 }
 return {scene,update,release}
}
