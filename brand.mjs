import {chromium} from 'playwright-core';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'});
 await page.goto(new URL('docs/index.html',import.meta.url).href);
 await page.evaluate(()=>document.fonts.ready);
 await page.addStyleTag({content:`
 #home nav,#recommend,#stamp{display:none!important}
 #menu{padding-left:108px;overflow:hidden}
 #home{top:-2px!important}
 body:has(#watch) #home h1{width:377px;margin-bottom:24px}
 #home:after{content:"A BACKROOMS HORROR GAME";display:block;color:#fff5da;letter-spacing:4px;font:700 17px Plex;text-shadow:0 2px 6px #000;}
 #counter{display:none}
 #osd{font-size:19px}
 #shade{background:linear-gradient(90deg,#0603029c,transparent 52%)}
 #glass{box-shadow:inset 0 0 64px #000a}
 .tl b{animation:none}
 `});
 await page.screenshot({path:'docs/opengraph.jpg',quality:94,animations:'disabled'});
 let icon=read('docs/favicon.svg').toString('base64');
 let pngs=[];
 for(let n of [16,32,48,180]){
  const data=await page.evaluate(async([base,n])=>{
    let img=new Image();img.src='data:image/svg+xml;base64,'+base;await img.decode();
    let c=document.createElement('canvas');c.width=c.height=n;c.getContext('2d').drawImage(img,0,0,n,n);return c.toDataURL().split(',')[1]
  },[icon,n]);
  const bytes=Buffer.from(data,'base64');
  if(n===32||n===180)write(n===32?'docs/favicon-32.png':'docs/apple-touch-icon.png',bytes);
  if(n!==180)pngs.push({n,bytes})
 }
 let offset=6+pngs.length*16;
 const header=Buffer.alloc(offset);header.writeUInt16LE(1,2);header.writeUInt16LE(pngs.length,4);
 for(let [i,{n,bytes}] of pngs.entries()){
  const b=6+i*16;header[b]=header[b+1]=n;header.writeUInt16LE(1,b+4);header.writeUInt16LE(32,b+6);
  header.writeUInt32LE(bytes.length,b+8);header.writeUInt32LE(offset,b+12);offset+=bytes.length
 }
 write('docs/favicon.ico',Buffer.concat([header,...pngs.map(e=>e.bytes)]));
}finally{await browser.close()}
