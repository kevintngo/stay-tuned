export const chapters=[
 {name:'The Annex',intro:'Find the television. Tune it. Leave through the red door.',hint:'Flick follows sound. Break his line of sight and walk quietly.',actors:[0],size:13,open:.19,ceiling:3.12},
 {name:'The Baths',intro:'The thing in the water stops when you look at it.',hint:'Keep Marrow in frame to hold it still. Back away before turning.',actors:[1],size:15,open:.26,ceiling:5.85},
 {name:'Party Rental',intro:'When the lights go out, the sun comes looking for you.',hint:'Shine your flashlight at Sunny to dazzle him, then run.',actors:[2],size:15,open:.15,ceiling:3.95},
 {name:'The Interval',intro:'For six hours, the sky did not move.',hint:'Follow the signal.',actors:[],size:15,open:.34,ceiling:5.6},
 {name:'Master Control',intro:'The last broadcast. All three are on the air.',hint:'Flick hears you. Watch Marrow. Dazzle Sunny with your flashlight.',actors:[0,1,2],size:17,open:.22,ceiling:3.6}
];
export const tile=3.6,dirs=[[0,-1],[1,0],[0,1],[-1,0]];
export function random(seed){
 return ()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
export function generate(level,seed){
 const c=chapters[level],r=random(seed+level*7979),n=c.size,m=n*n;
 const offsets=[-n,1,n,-1], cells=new Uint8Array(m);
 const start=(n-2)*n+((n>>1)|1),pick=arr=>arr[Math.floor(r()*arr.length)];
 const point=i=>({x:(i%n)*tile,z:Math.floor(i/n)*tile}),index=(x,z)=>Math.round(x/tile)+Math.round(z/tile)*n;
 const neighbors=i=>offsets.map(k=>k+i).filter(j=>cells[j]);
 const inside=i=>(i%n)>0&&(i%n)<n-1&&i>n&&i<n*(n-1);
 // Carve a spanning tree, then punch sight lines through it and merge rooms.
 const stack=[start];cells[start]=1;
 while(stack.length){
  const i=stack[stack.length-1], opts=offsets.filter(k=>inside(i+k)&&inside(i+2*k)&&!cells[i+2*k]);
  if(opts.length===0){stack.pop();continue}
  const k=pick(opts);cells[i+k]=cells[i+2*k]=1;stack.push(i+2*k)
 }
 for(let i=0;i<m;i++)if(inside(i)&&!cells[i]&&r()<c.open*1.55)cells[i]=1;
 for(let a=0;a<(level===3?6:3);a++){
  const x=2+Math.floor(r()*(n-5)),z=2+Math.floor(r()*(n-5));
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)cells[(z+u)*n+x+v]=1
 }
 for(let k=0;k<6;k++)cells[start-n*k]=1;
 cells[start-1]=0;cells[start+1]=0;
 // Preserve connectivity if closing the entrance cut off an entire branch.
 function field(goal){
  const d=new Int16Array(m).fill(-1),queue=[goal];d[goal]=0;
  for(let a=0;a<queue.length;a++){const i=queue[a];for(const k of offsets)if(cells[i+k]&&d[i+k]===-1){queue.push(i+k);d[i+k]=d[i]+1}}
  return d
 }
 let d=field(start);
 for(let i=0;i<m;i++)if(cells[i]&&d[i]<0){cells[start-1]=cells[start+1]=1;break}
 d=field(start);
 for(let i=0;i<m;i++)if(d[i]===-1)cells[i]=0;
 const floor=Array.from(cells.keys()).filter(i=>cells[i]&&d[i]>=0);
 const edges=i=>[0,1,2,3].filter(k=>!cells[i+offsets[k]]);
 function far(score){
  return floor.filter(i=>edges(i).length).map(i=>[i,score(i)+r()*3.5]).sort((a,b)=>b[1]-a[1])[0][0]
 }
 function fixture(i){
  const dir=pick(edges(i)), [dx,dz]=dirs[dir],p=point(i);
  return {i,dir,angle:Math.atan2(-dx,-dz),x:p.x+dx*(tile/2-.4),z:p.z+dz*(tile/2-.4)}
 }
 const tv=fixture(far(i=>d[i])),toTV=field(tv.i);
 const exit=fixture(far(i=>toTV[i]+.46*d[i]-Math.max(0,6-d[i])*2)),toDoor=field(exit.i);
 function clear(a,b,radius=0){
  const dx=b.x-a.x,dz=b.z-a.z,steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.38);
  for(let j=1;j<=steps;j++){
   let x=a.x+dx*j/steps,z=a.z+dz*j/steps;
   if(!cells[index(x,z)])return false;
   if(radius&&(!cells[index(x+radius,z+radius)]||!cells[index(x-radius,z-radius)]||!cells[index(x-radius,z+radius)]||!cells[index(x+radius,z-radius)]))return false
  }return true
 }
 function move(p,dx,dz,rad=.32){
  const ok=(x,z)=>cells[index(x-rad,z-rad)]&&cells[index(x+rad,z-rad)]&&cells[index(x-rad,z+rad)]&&cells[index(x+rad,z+rad)];
  if(ok(p.x+dx,p.z))p.x+=dx;
  if(ok(p.x,p.z+dz))p.z+=dz
 }
 function next(i,f){return neighbors(i).find(j=>f[j]<f[i])??i}
 function guide(p,tuned){
  const goal=tuned?exit:tv,f=tuned?toDoor:toTV,i=index(p.x,p.z);
  let j=i;
  for(let k=0;k<5;k++){let l=next(j,f);if(l===j||!clear(p,point(l),.44))break;j=l}
  const aim=j===goal.i?goal:point(j);
  return {aim,range:dist(p,aim)+f[j]*tile}
 }
 return {n,r,cells,floor,edges,offsets,neighbors,level,seed,point,index,field,guide,move,next,clear,start,tv,exit,toTV,toDoor,d}
}
