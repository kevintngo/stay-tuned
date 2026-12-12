import {character,names} from './characters.js';
import {chapters,dist,clamp,tile} from './maze.js';
export function hunts(map,world,opt,audio){
 const {level,point,index,clear,field,r}=map,c=chapters[level],pick=a=>a[Math.floor(r()*a.length)];
 const actors=c.actors.map((kind,j)=>{
  const model=character(kind,opt);world.scene.add(model.root);
  const wait=level===0?5:2+j*5,eligible=map.floor.filter(i=>map.d[i]>=5&&map.d[i]<11&&map.toTV[i]>3);
  let site=level===0?map.start-5*map.n:pick(eligible)??map.tv.i;
  const a={kind,model,site,p:point(site),wait,step:0,hunt:0,last:site,path:map.field(site),roam:0,beat:0,freeze:0,immune:0,lit:0,seen:false};
  a.model.root.visible=false;return a
 });
 let reprieve=0,terror=0,sting=0,hunter=null,teleport=0,disturbance=0;
 function update(dt,p,t,tuned,beaming,noisy,signal,notice,guided=false){
  if(tuned&&reprieve===0)reprieve=3.8;
  if(reprieve>0)reprieve=reprieve-dt<=0?-1:reprieve-dt;
  const i=index(p.x,p.z);
  let heat=0;
  sting-=dt;teleport-=dt;disturbance=Math.max(0,disturbance-dt);
  const path=field(i);
  for(let a of actors){
   const {model,kind}=a;
   let j=index(a.p.x,a.p.z),d=dist(p,a.p);
   if(a.wait>0){
    a.wait-=dt;
    if(a.wait>0)continue;
    if(d<9){
     let k=pick(map.floor.filter(x=>path[x]>=4&&path[x]<7&&!clear(p,point(x))));
     if(k!=null)a.p=point(k);else{a.wait=1;continue}
     j=k;d=dist(p,a.p)
    }
    model.root.visible=true;
    if(level===0){disturbance=.19;audio.hit('metal',.4,.43,1.75)}
   }
   let LOS=d<22&&clear(a.p,p),dx=(a.p.x-p.x)/d,dz=(a.p.z-p.z)/d;
   const forward=dx*(-Math.sin(p.yaw))+dz*(-Math.cos(p.yaw)),side=dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw);
   const view=LOS&&forward>Math.cos(Math.atan(opt.camera.aspect*.68))&&Math.abs(p.pitch)<.875;
   const beam=view&&beaming&&forward>.87&&Math.abs(p.pitch)<.57&&d<13;
   const hears=(noisy&&path[j]<5)||(signal&&path[j]<9);
   let alert=LOS&&(d<(level===0?12:14)||beaming||tuned)||hears||d<2.25;
   if(alert){
    if(a.hunt<=0&&sting<=0&&d<14){sting=8;audio.event('hunt');disturbance=.11}
    a.hunt=LOS?4.8:2.7;a.last=i
   }else a.hunt-=dt;
   if(tuned&&a.hunt<=0&&a.roam<=0){a.last=i;a.hunt=2.5}
   if(view&&!a.seen){
    a.seen=true;
    if(level!==4)notice(['Don’t let him hear you.','Keep it in the frame.','[F] Shine the light in his eyes.'][kind],2.5)
   }
   a.freeze-=dt;a.immune-=dt;
   if(kind===2){
    a.lit=beam&&a.immune<=0?a.lit+dt:0;
    if(a.lit>.17){a.freeze=3.6;a.immune=7.5;a.lit=0;audio.hit('metal',.67,1.42,1.1);notice('Dazzled. Run.',1.5)}
   }
   let pinned=(kind===1&&view)||a.freeze>0||reprieve>0;
   if(a.hunt<=0){
    a.roam-=dt;
    if(a.roam<0||a.site===j){
     let options=map.floor.filter(k=>path[k]>1&&path[k]<=5&&k!==j&&k!==map.tv.i&&k!==map.exit.i);
     a.site=pick(options)??map.start;a.path=field(a.site);a.roam=6+r()*7
    }
    if(path[j]>11&&teleport<=0&&!LOS){
     const spots=map.floor.filter(x=>path[x]>=4&&path[x]<7&&!clear(p,point(x))&&map.toTV[x]>1&&map.toDoor[x]>1);
     if(spots.length){a.p=point(pick(spots));a.roam=0;teleport=7;continue}
    }
   }
   let hunt=a.hunt>0,nav=hunt?(a.last===i?path:field(a.last)):a.path;
   let speed=hunt?[2.49,3.19,3.07][kind]+(tuned?.25:0):1.12;
   if(level===4)speed*=.85;
   if(pinned||guided&&d<3.7)speed=0;
   if(a.hunt>0&&!alert&&j===a.last)a.hunt=0;
   let next=map.next(j,nav),aim=point(next);
   if(hunt&&LOS&&clear(a.p,p,.19))aim=p;
   else if(!clear(a.p,aim,.19))aim=point(j);
   let travel=dist(a.p,aim),step=Math.min(travel,speed*dt);
   if(travel>.001){a.p.x+=(aim.x-a.p.x)*step/travel;a.p.z+=(aim.z-a.p.z)*step/travel}
   a.step+=step*3.62;a.beat-=dt;
   if(d<17&&a.beat<=0&&speed>.01){
    a.beat=hunt?.43:.81;
    audio.hit('drum',clamp(1-d/17)*.82,kind===0?1.25:.93,.65,side,LOS?750:330)
    audio.hit('hiss',clamp(1-d/17)*.17,.38,.41,side,1300)
   }
   const danger=clamp((16-d)/13)*(LOS?1:.41)*(hunt?1:.57)*(pinned?.55:1);
   heat=Math.max(heat,danger);
   model.root.position.set(a.p.x,0,a.p.z);model.root.rotation.y=Math.atan2(p.x-a.p.x,p.z-a.p.z);
   model.pose(t,a.step,Math.min(1,speed*.43),danger,pinned&&kind===2?1:0);
   if(d<.77&&LOS&&!pinned&&!guided){hunter=a;break}
  }
  terror+=(heat-terror)*clamp(dt*4);
  return {terror,hunter,disturbance}
 }
 function jump(p,t){
  let {model}=hunter;
  const a=clamp(t/.35),z=2.8-1.528*(1-(1-a)**3);
  model.root.position.set(p.x-Math.sin(p.yaw)*z,-.26,p.z-Math.cos(p.yaw)*z);
  model.root.rotation.y=p.yaw;
  model.pose(t,0,.42,1,0,a);
 }
 function dispose(){for(let a of actors)a.model.dispose()}
 return {actors,update,jump,dispose}
}
