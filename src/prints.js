import * as T from 'three';
import {random} from './maze.js';

export function surface(w=512,h=w){let el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d')}
export function texture(ctx){
 const tex=new T.CanvasTexture(ctx.canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex
}
export function atlas(){
 const size=512,A=surface(size*4),r=random(567);
 for(let id=0;id<16;id++){
  const c=surface(),box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)},bg=col=>box(0,0,512,512,col);
  const line=(d,col,l,fill)=>{let p=new Path2D(d);c.lineWidth=l;if(fill){c.fillStyle=col;c.fill(p)}else{c.strokeStyle=col;c.stroke(p)}};
  function text(t,s,y,col){c.fillStyle=col;c.font=s+'px Anton,Impact,sans-serif';c.textAlign='center';c.fillText(t,256,y,469)}
  if(id===0){
   bg('#dcc48c');
   for(let i=0;i<512;i+=2)box(i,0,1,512,r()<.5?'#61440c22':'#fefed049')
   for(let j=0;j<4;j++)for(let i=-1;i<5;i++){
    c.save();c.translate(64+128*i,j*170.6667);
    for(let side of [-1,1]){
     c.save();c.scale(side,.89);
     line('M0 3 C11 53 64 51 64 96 S15 132 0 189','#8c692077',3)
     line('M0 15 C13 63 52 57 53 94 Q54 121 18 143 C67 80 10 109 0 166Z','#88622246',1,true)
     line('M0 36 Q5 50 21 67 Q5 61 0 88 M0 130 Q5 97 26 96 Q10 104 0 130 M1 97 Q12 54 38 94 Q8 80 1 112','#9d763f81',1,true)
     c.restore()
    }
    c.restore()
   }
   box(0,0,1.5,512,'#432f1650')
  }
  if(id===1||id===4){
   bg(id===1?'#958260':'#37314c')
   for(let i=0;i<22000;i++)box(r()*512,r()*512,1+r()*3,1+r()*3,r()>.46?'#20181644':'#f4dfad23');
   if(id===4)for(let y=0;y<6;y++)for(let x=0;x<6;x++){
    c.save();c.translate(x*85+40,y*85+40);c.rotate(r()*6.28);let col=['#db7257','#48afbb','#efb555','#b56898'][Math.floor(r()*4)];
    line(['M-29 -7L-10 18 2 -6 17 20 28 0','M-19 -4H-7L0 -24 7 -4H25L8 5 13 23 0 11 -16 22 -8 6Z','M-18 0A20 20 1 0 0 22 0A20 20 1 0 0 -18 0Z'][Math.floor(r()*3)],col,5);
    box(29,22,8,7,'#efd295');c.restore()
   }
  }
  if(id===2){
   bg('#928575')
   for(let j=0;j<512;j+=128)for(let i=0;i<512;i+=256){
    box(i+1,j+2,254,125,'#d7d2bc');box(i+4,j+5,249,120,r()<.8?'#aca798':'#9a937f');
    for(let k=0;k<1521;k++)box(i+5+r()*244,j+6+r()*116,r()*3+.4,r()*2,'#251d0e59')
   }
   for(let i=0;i<3;i++){
    let x=r()*500,y=r()*500,z=12+r()*83;
    const g=c.createRadialGradient(x,y,0,x,y,z);g.addColorStop(0,'#57361422');g.addColorStop(.65,'#70461225');g.addColorStop(.76,'#472c081c');g.addColorStop(1,'#35200000');bg(g)
   }
  }
  if(id===3){
   bg('#606259')
   for(let i=0;i<512;i+=64)for(let j=0;j<512;j+=64){
    box(i+2,j+2,60,60,'#fffceb');box(i+4,j+4,58,58,['#e6e1d4','#d1d8d3','#d9dace','#e6ded0'][Math.floor(r()*4)]);box(i+62,j+3,1,59,'#343730bb')
   }
  }
  if(id===5){
   bg('#edb484');for(let j=0;j<512;j+=64)box(j,0,28,512,'#aa5a54');
   for(let j=0;j<14;j++){
    c.save();c.translate(24+r()*460,30+r()*450);c.rotate(r()*Math.PI);
    line('M0 -21Q2 -2 12 0Q2 1 0 21Q-2 1 -12 0Q-2 -2 0 -21','#fff8b2',1,true);c.restore()
   }
  }
  if(id===6){
   bg('#a29e92')
   for(let j=0;j<600;j++)box(r()*512,r()*512,1+r()*5,10+r()*150,r()<.5?'#1e130815':'#fffce811')
   box(0,0,2,512,'#35282088');box(0,0,512,2,'#35282088')
   for(let x of [36,476])for(let y of [36,476]){
    c.beginPath();c.arc(x,y,6,0,7);c.fillStyle='#4f4e46';c.fill()
   }
  }
  if(id===7){
   bg('#d8ebde');['#fff6df','#eaca36','#5acdc2','#529963','#bd4a92','#d7453b','#222656'].forEach((col,i)=>box(i*73.2,0,74,339,col));box(0,339,512,173,'#19181b');text('STAND BY',114,472,'#faf9e9');
   for(let j=0;j<512;j+=3)box(0,j,512,1,'#08080747')
  }
  if(id===8){
   bg('#ff291c');box(8,10,496,492,'#ffedda');box(18,24,476,464,'#df160e');c.scale(1,1.62);text('E X I T',218,250,'#fff8ce')
  }
  if(id===9){
   bg('#9b2820');for(let i=0;i<200;i++)box(r()*512,r()*512,r()*7,r()*340,'#19070b0d')
   box(174,65,164,116,'#171617');box(181,70,150,106,'#53504c');
   for(let i=0;i<150;i+=15)box(181+i,70,2,106,'#201619')
   for(let i=0;i<106;i+=9)box(181,70+i,150,1,'#201619')
   box(26,315,460,23,'#241f20');box(26,315,460,14,'#a39c89');box(26,315,460,3,'#e5dcc5')
  }
  if(id===10){bg('#121316');for(let j=0;j<512;j+=32){box(0,j,512,21,'#8a8477');box(0,j,512,4,'#cebb9d')}}
  if(id===11){
   bg('#ead9ae');box(9,9,494,494,'#8d2d16');box(16,16,480,480,'#f7d888');text('KEEP SMILING',87,106,'#3f2820')
   const circ=(x,y,a,b,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,0,0,7);c.fill()}
   circ(256,265,137,137,'#b83722');circ(256,265,125,125,'#ffbc45')
   for(let i of [208,304])circ(i,232,15,39,'#261d26')
   line('M161 283 Q256 444 351 283 Q256 320 161 283','#201c27',1,true)
   text('YOU ARE ON CAMERA',57,474,'#8d2d16')
  }
  if(id===12){
   bg('#efe4ca');box(12,12,488,488,'#184c46');box(23,25,466,461,'#efdbab');box(23,25,466,110,'#184c46');
   text('QUIET PLEASE',84,115,'#efdbab');
   for(let j=0;j<38;j++){let a=(.33+.67*Math.cos(j/5)**2)*r()*95;box(66+10*j,256-a,6,2*a,'#184c46')}
   c.beginPath();c.arc(256,256,107,0,7);c.strokeStyle='#bb3827';c.lineWidth=20;c.stroke();
   line('M180 175L332 337','#bb3827',19);
   text('RECORDING IN PROGRESS',49,452,'#184c46')
  }
  if(id===13){bg('#fffceb');for(let j=0;j<512;j+=128)box(0,j,512,22,'#c3c1b6');for(let i=0;i<512;i+=32)box(i,0,4,512,'#b9b0a7')}
  if(id===14)bg('#808080')
  if(id===15){bg('#534945');for(let j=0;j<512;j+=21)for(let i=0;i<512;i+=21)box(i,j,15,15,'#111014')}
  // Multiscale, periodic paper fibers, damp and mottling.
  let data=c.getImageData(0,0,512,512),pix=data.data;
  let a=new Float32Array(size*size);
  if(id!==13)for(let k=2;k<=512;k*=2){
   let field=Float32Array.from({length:k*k},()=>r()-.5),freq=k/size;
   for(let y=0;y<size;y++){
    let v=y*freq,j=Math.floor(v)*k,jj=(j+k)%(k*k),ty=v%1;
    for(let x=0;x<size;x++){
     let u=x*freq,i=Math.floor(u),ii=(i+1)%k,tx=u%1;
     a[y*size+x]+=((field[j+i]*(1-tx)+field[j+ii]*tx)*(1-ty)+(field[jj+i]*(1-tx)+field[jj+ii]*tx)*ty)*(id===14?95/Math.pow(k/2,.34):k<32?17:k===512?42:14)
    }
   }
  }
  for(let i=0;i<a.length;i++){
   let v=a[i]*(id===1?1.45:id===3?.4:1);for(let ch=0;ch<3;ch++)pix[i*4+ch]+=v
  }
  c.putImageData(data,0,0);A.drawImage(c.canvas,id%4*512,(3-Math.floor(id/4))*512)
 }
 return texture(A)
}
export function glow(){
 const c=surface(128),g=c.createRadialGradient(64,64,0,64,64,64);
 for(let [v,n] of [[0,1],[.12,.65],[.4,.23],[.68,.069],[1,0]])g.addColorStop(v,'rgba(255,255,255,'+n+')');
 c.fillStyle=g;c.fillRect(0,0,128,128);return texture(c)
}
