import {chromium} from 'playwright-core';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']});
const problems=[];
try{
 for(let touch of [false,true]){
  const page=await browser.newPage({viewport:touch?{width:393,height:852}:{width:1280,height:720},hasTouch:touch,isMobile:touch});
  page.on('pageerror',e=>problems.push(e.message));
  page.on('console',x=>{if(x.type()==='error')problems.push(x.text())});
  page.on('request',r=>{if(/^https?:/.test(r.url()))problems.push('Unexpected external request')});
  page.setDefaultTimeout(12000);
  await page.goto(new URL('index.html',import.meta.url).href);
  assert(await page.evaluate(()=>typeof window.qa==='undefined'));
  await page.addScriptTag({content:readFileSync('node_modules/axe-core/axe.min.js','utf8')});
  const audit=async id=>{
   const issues=await page.evaluate(async()=>{
    let audit=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
    return {violations:audit.violations.map(v=>v.id),manual:audit.incomplete.map(v=>v.id)}
   });
   problems.push(...issues.violations);console.log(id,issues)
  };
  const go=async s=>touch?page.tap(s):page.click(s);
  await audit('Title');
  for(let id of ['controls','options']){
   await go('[data-open="'+id+'"]');await audit(id);await go('#'+id+' .back')
  }
  await go('#start');await page.waitForSelector('#hud',{timeout:19000});
  await audit('Live');
  if(touch){
   await page.setViewportSize({width:852,height:393});
   await go('[data-key=KeyQ]');await page.waitForSelector('#tracker');await go('[data-key=Escape]')
  }else{await page.keyboard.press('p')}
  await page.waitForSelector('#paused');await audit('Pause');
  await go('#quit');assert.equal(await page.textContent('#start span'),'Continue');
  await page.close()
 }
}finally{await browser.close()}
assert.deepEqual(problems,[]);
console.log('Production build passed. Review image and canvas contrast manually.');
