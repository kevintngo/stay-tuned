import {generate,dist} from './src/maze.js'
import assert from 'node:assert/strict'
for(let l=0;l<5;l++){
 let min=999,max=0,total=0;
 for(let seed=1;seed<=500;seed++){
  let m=generate(l,seed*37331);
  assert.equal(m.floor.length,m.cells.reduce((x,y)=>x+y,0));
  assert.notEqual(m.tv.i,m.exit.i);
  let d=m.toTV[m.start]+m.toDoor[m.tv.i];
  assert(m.toTV[m.start]>0&&m.toDoor[m.tv.i]>0);
  min=Math.min(min,d);max=Math.max(max,d);total+=d;
  let p=m.point(m.start);
  for(let active of [false,true]){
   const target=active?m.exit:m.tv;
   for(let a=0;a<1600;a++){
    if(dist(p,target)<2.4&&m.clear(p,target))break;
    let {aim}=m.guide(p,active),step=Math.min(1,.17/dist(p,aim));
    m.move(p,(aim.x-p.x)*step,(aim.z-p.z)*step);
    if(a===1599)throw Error(JSON.stringify({l,seed,active,target,aim,p}));
   }
  }
 }
 console.log('area',l+1,'500 seeds validated. Route length in cells',min,total/500,max);
}
