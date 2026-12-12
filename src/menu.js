import {surface} from './prints.js';
import {random} from './maze.js';
export const $=s=>document.querySelector(s);
export function title(){
 const r=random(1988),c=surface(256),data=c.createImageData(256,256);
 for(let i=0;i<data.data.length;i+=4){data.data[i]=data.data[i+1]=data.data[i+2]=Math.floor(r()*141);data.data[i+3]=r()<.64?40:135}
 c.putImageData(data,0,0);$('#snow').style.backgroundImage='url('+c.canvas.toDataURL()+')';
 document.fonts.load('400 450px Anton').then(()=>{
  const ctx=$('#logo').getContext('2d'),print=surface(1040,1030);
  print.font='400 450px Anton,Impact,sans-serif';print.textBaseline='alphabetic';
  for(let [word,y] of [['STAY',486],['TUNED',990]]){
   const m=print.measureText(word);
   print.save();print.translate(18,y);print.scale(1000/print.measureText('TUNED').width,457/m.actualBoundingBoxAscent);
   print.fillStyle='#f7eed5';print.fillText(word,0,0);print.restore()
  }
  print.globalCompositeOperation='destination-out';
  for(let i=0;i<62000;i++){
   print.fillStyle='rgba(0,0,0,'+(r()*.8)+')';let w=1+r()**5*8;
   print.fillRect(r()*1040,r()*1030,w,w*r()*.81+.45)
  }
  for(let i=0;i<145;i++){
   print.fillStyle='rgba(0,0,0,'+(.13+r()*.53)+')';print.fillRect(r()*1040,r()*1030,r()**2*210,1+r()*3)
  }
  ctx.shadowColor='#e63924bf';ctx.shadowOffsetX=-4;ctx.shadowBlur=1;
  for(let j=0;j<1030;){
   let h=Math.min(1030-j,Math.floor(2+r()*22)),off=r()<.068?(r()-.5)*19:0;
   ctx.drawImage(print.canvas,0,j,1040,h,off,j,1040,h);j+=h
  }
 })
}
