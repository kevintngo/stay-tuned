import {chapters,generate,clamp,dist} from './maze.js';
import {optics} from './optics.js';
import {buildWorld} from './places.js';
import {hunts} from './hunt.js';
import {names} from './characters.js';
import {Soundtrack} from './score.js';
import {title,$} from './menu.js';

title();
const load=k=>{try{return JSON.parse(localStorage.getItem('stay-tuned.'+k))}catch{return null}};
function save(k,v){try{if(v==null)localStorage.removeItem('stay-tuned.'+k);else localStorage.setItem('stay-tuned.'+k,JSON.stringify(v))}catch{}}
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
const prefs={volume:72,score:74,sense:45,brightness:50,motion:!calm,vhs:!calm,guided:false,captions:true,...load('prefs')};
const audio=new Soundtrack(prefs),pad=n=>String(n).padStart(2,'0'),timecode=t=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].map(pad).join(':');
let savepoint=load('take'),state='home',tab='home',opt,map,world,ai,player,session,keys={},joy=[0,0],lookId,moveId,lookPos,mouseHeld=false,modeTime=0,last=0,menuTime=0,runTime=0,episode=0,bob=0,step=0,feedback=0,enemy=null,caption=0,panic=0,glitch=0,needsE=false,tuned=false,beam=false,hint=0,nextNoise=0,fatigue=false,still=0,scanPulse=0,previous=0;
const display=$('#video'),coarse=matchMedia('(pointer:coarse)').matches;
const say=msg=>{$('#announce').textContent=msg};
const guide=$('#guide');
let follow=false,ready=false,turnTime=0,walkTap=0,stepDir=[0,0],lookStart=null,lockFailed=false;
if(coarse){
 $('#controls dl').innerHTML='<dt>Move</dt><dd>Stick or tap arrows</dd><dt>Look</dt><dd>Drag or tap edges</dd><dt>Sprint</dt><dd>Run</dd><dt>Interact</dt><dd>Use</dd><dt>Track route</dt><dd>Track</dd><dt>Flashlight</dt><dd>Light</dd><dt>Pause</dt><dd>Ⅱ</dd>';
 $('#touchtext').textContent='Tap Run, Track or Light to toggle. They can hear you when you track. Guided play is available in Settings.'
}
function guideAction(){
 if(state!=='play'||!prefs.guided)return;
 if(ready){needsE=true;follow=false}else follow=!follow;
 say(ready?'Interacting':follow?'Following the signal':'Stopped')
}
guide.onclick=guideAction;
function apply(){
 document.body.classList.toggle('clean',!prefs.vhs);document.body.classList.toggle('steady',!prefs.motion);
 $('#hud').classList.toggle('assist',prefs.guided);
 guide.hidden=!prefs.guided;
 if(!prefs.guided)follow=false;
 audio.apply()
}
for(let name of Object.keys(prefs)){
 let el=$('#'+name);if(!el)continue;
 if(el.type==='checkbox')el.checked=prefs[name];else {el.value=prefs[name];el.previousElementSibling.value=el.value+'%'}
 el.oninput=()=>{
  prefs[name]=el.type==='checkbox'?el.checked:+el.value;
  if(el.type==='range')el.previousElementSibling.value=el.value+'%';
  save('prefs',prefs);apply()
 }
}
apply();
$('#full').parentElement.hidden=!document.fullscreenEnabled;
$('#full').onchange=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}$('#full').checked=!!document.fullscreenElement};
document.addEventListener('fullscreenchange',()=>$('#full').checked=!!document.fullscreenElement);
function unkey(){keys={};walkTap=0;follow=false;lookStart=null;for(const b of document.querySelectorAll('[data-key][aria-pressed]'))b.setAttribute('aria-pressed','false');joy=[0,0];moveId=lookId=null;mouseHeld=false;needsE=false;$('#stick i').style.transform='none'}
function show(id){
 const old=tab;
 document.body.classList.toggle('playing',state==='play');
 tab=id;$('#menu').hidden=!id;
 for(let el of $('#menu').children)el.hidden=el.id!==id;
 document.body.classList.toggle('dim',!!id&&id!=='home');
 $('#osd').hidden=id==='error'||state==='intro';$('#recommend').hidden=id!=='home';$('#hud').hidden=state!=='play';display.setAttribute('aria-hidden',String(state!=='play'));
 $('#intertitle').hidden=state!=='intro';
 $('#cover').hidden=!(state==='home'||state==='end'||id==='error');
 $('#stamp').innerHTML=state==='home'||state==='end'?'11:48 PM<br>OCT 31 1997':(session?'TAPE '+pad(session.level+1)+' / 05<br>OCT 31 1997':'');
 if(id){
  $('#menu').scrollTop=0;
  if(id!=='home'){
   let h=$('#'+id+' h2');h.tabIndex=-1;h.focus({preventScroll:true})
  }else if(old!=='home')$('#start').focus({preventScroll:true})
 }else if(state==='play'){
  display.focus({preventScroll:true});
  if(prefs.guided)guide.focus({preventScroll:true})
 }
 if(state==='home'){
  savepoint=load('take');
  $('#start span').textContent=savepoint?'Continue':'Play tape';$('#rewind').hidden=!savepoint
 }
}
function change(next,id){
 if(state!==next)unkey();
 state=next;modeTime=0;show(id);
 if(id){if(document.pointerLockElement)document.exitPointerLock?.();audio.stop()}
}
for(let button of document.querySelectorAll('[data-open]'))button.onclick=()=>show(button.dataset.open);
for(let button of document.querySelectorAll('.back'))button.onclick=back;
function back(){
 if(tab==='controls'||tab==='options')show(state==='paused'?'paused':'home');
 else if(state==='fail'||state==='end')change('home','home')
}
function lock(){
 if(coarse||prefs.guided||document.pointerLockElement||!display.requestPointerLock)return;
 try{display.requestPointerLock()?.catch(()=>{lockFailed=true})}catch{lockFailed=true}
}
function failure(e){
 console.error(e);$('#errortext').textContent='This tape needs a WebGL 2 browser. Try Chrome with hardware acceleration enabled. '+e.message;
 change('error','error')
}
function checkpoint(){save('take',session)}
function play(fresh){
 audio.start();
 session=fresh||!savepoint?{seed:crypto.getRandomValues(new Uint32Array(1))[0],level:0,elapsed:0,losses:0}:savepoint;
 startArea()
}
function startArea(){
 change('intro',null);lock();audio.start();
 try{
  $('#intertitle span').textContent='Tape '+pad(session.level+1)+' / 05';
  $('#intertitle strong').textContent=chapters[session.level].name;
  $('#intertitle em').textContent=chapters[session.level].intro;
  say(chapters[session.level].name+'. '+chapters[session.level].intro);
  turnTime=0;ready=false;guide.textContent='Follow signal';$('#warning').textContent='';
  if(!opt)opt=optics(display);
  if(world){ai.dispose();world.release()}
  map=generate(session.level,session.seed);world=buildWorld(map,opt);ai=hunts(map,world,opt,audio);
  player={...map.point(map.start),yaw:0,pitch:0,energy:1};
  runTime=session.elapsed;episode=step=bob=panic=still=feedback=glitch=scanPulse=caption=0;nextNoise=7+map.r()*6;enemy=null;
  hint=8;beam=false;fatigue=false;tuned=false;$('#subtitle').textContent='';$('#target').textContent='';
  $('#chapter').textContent=pad(map.level+1)+' / '+chapters[map.level].name;
  $('#goal').textContent='Tune the television';
  audio.chapter(session.level);checkpoint();
  camera(0);world.update(0,1,false,false);opt.draw(world.scene,0,prefs,0,0);
  last=performance.now()
 }catch(e){failure(e)}
}
function reveal(){
 if(!coarse&&!document.pointerLockElement)lockFailed=true;
 change('play',null);
 glitch=.19;
 if(prefs.guided)notice(coarse?'Tap Follow signal to navigate.':'Press G or select Follow signal to navigate.',4.6);
 else if(map.level===0)notice(coarse?'Left stick to move. Drag to look. Tap Track for directions.':lockFailed?'Click to capture mouse   /   W A S D to move   /   Shift to sprint':'W A S D   Move     /     Mouse   Look     /     Shift   Sprint',4.7);
 else notice(chapters[map.level].intro,3.7)
}
function notice(msg,time=2.7){if(coarse)msg=msg.replace('[F] Shine','Tap Light and shine');caption=time;$('#subtitle').textContent=msg;say(msg)}
function pause(){
 if(state!=='play'&&state!=='intro')return;
 $('#reminder').textContent=chapters[map.level].name+'  /  '+(tuned?'Get to the red exit.':'Find the television and press E to tune it.')+(coarse?' Tap Track to find the route.':' Hold Q to track the route.');
 if(coarse)$('#reminder').textContent=$('#reminder').textContent.replace('press E','tap Use');
 change('paused','paused')
}
function resume(){
 audio.start();change('play',null);lock();last=performance.now()
}
$('#start').onclick=()=>play(false);$('#rewind').onclick=()=>play(true);
$('#quit').onclick=()=>change('home','home');$('#retry').onclick=startArea;$('#resume').onclick=resume;
function handle(code,on){
 if(document.getElementById('theater')?.open)return;
 if(on&&(code==='Escape'||code==='KeyP')){
  if(tab==='controls'||tab==='options')back();
  else if(state==='play'||state==='intro')pause();
  else if(state==='paused')resume();
  return
 }
 if(on&&state==='intro'&&modeTime>.35&&['Space','Enter','KeyE'].includes(code)){reveal();return}
 if(state!=='play')return;
 if(code==='KeyG'&&on)guideAction();
 if(on&&['KeyW','KeyA','KeyS','KeyD'].includes(code))follow=false;
 keys[code]=on;
 if(on&&code==='KeyF'){beam=!beam;audio.event('click');say(beam?'Light on':'Light off')}
 if(on&&code==='KeyE')needsE=true
}
addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.code==='Space'&&e.target.tagName==='BUTTON')return;
 if(state==='play'&&e.code==='Tab'&&!coarse&&!prefs.guided){pause();return}
 if(state==='play'&&['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 handle(e.code,true)
});
addEventListener('keyup',e=>handle(e.code,false));
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement){
  lockFailed=false;
  if(state==='play'&&$('#subtitle').textContent.startsWith('Click to capture'))notice('Hold Q to track the television.',2.45)
 }
 if(!document.pointerLockElement&&(state==='play'||state==='intro'))pause()
});
addEventListener('blur',()=>{unkey();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function rotate(dx,dy,touch=false){
 if(state!=='play')return;
 const s=(.00045+.000036*prefs.sense)*(touch?3.24:1);
 player.yaw-=clamp(dx,-350,350)*s;player.pitch=clamp(player.pitch-dy*s,-1.33,1.33)
}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===display||mouseHeld)rotate(e.movementX,e.movementY)});
display.onpointerdown=e=>{
 if(state!=='play')return;
 if(e.pointerType==='mouse'){mouseHeld=true;lock()}
 else{lookStart=[e.clientX,e.clientY];lookId=e.pointerId;lookPos=[e.clientX,e.clientY];display.setPointerCapture(lookId)}
};
$('#intertitle').onclick=()=>{if(modeTime>.34&&state==='intro'){reveal();lock()}};
const stick=$('#stick');
let stickTime=0;
function movement(e){
 let rect=stick.getBoundingClientRect(),x=(e.clientX-rect.x)/rect.width*2-1,y=(e.clientY-rect.y)/rect.height*2-1;
 let L=Math.hypot(x,y),gain=clamp((L-.115)*1.48)/(L||1);
 joy=[x*gain,-y*gain];$('#stick i').style.transform='translate('+joy[0]*72+'%,'+-joy[1]*72+'%)'
}
stick.onpointerdown=e=>{moveId=e.pointerId;stick.setPointerCapture(moveId);walkTap=0;follow=false;stickTime=performance.now();movement(e)};
for(let b of stick.querySelectorAll('button'))b.onclick=e=>{if(e.detail===0){walkTap=.29;stepDir=b.dataset.step.split(' ').map(Number)}};

document.addEventListener('pointermove',e=>{
 if(e.pointerId===moveId)movement(e);
 else if(e.pointerId===lookId){rotate(e.clientX-lookPos[0],e.clientY-lookPos[1],true);lookPos=[e.clientX,e.clientY]}
});
for(let event of ['pointerup','pointercancel'])document.addEventListener(event,e=>{
 if(e.pointerId===moveId){
  if(event==='pointerup'&&performance.now()-stickTime<155){stepDir=joy;walkTap=.22}
  joy=[0,0];moveId=null;$('#stick i').style.transform='none'}
 if(e.pointerId===lookId){
  if(event==='pointerup'&&lookStart&&Math.hypot(e.clientX-lookStart[0],e.clientY-lookStart[1])<9&&state==='play'){
   let x=e.clientX/innerWidth,y=e.clientY/innerHeight;
   if(x<.35||x>.65)player.yaw+=x<.35?.50:-.50;
   else if(y<.34||y>.66)player.pitch=clamp(player.pitch+(y<.34?.23:-.23),-1.33,1.33);
   else player.pitch=0
  }
  lookId=null;lookStart=null
 }
 if(e.pointerType==='mouse')mouseHeld=false
});
for(let el of document.querySelectorAll('[data-key]')){
 el.onclick=()=>{
  const code=el.dataset.key;
  if(['KeyQ','ShiftLeft'].includes(code)){
   handle(code,!keys[code]);el.setAttribute('aria-pressed',String(!!keys[code]))
  }else{handle(code,true);handle(code,false)}
 }
}
function labels(){
 if(!coarse)return;
 $('[data-key="KeyF"]').setAttribute('aria-pressed',String(beam));
 $('[data-key="KeyE"]').classList.toggle('lit',ready)
}
function assist(dt,p){
 const {aim}=map.guide(p,tuned),dx=aim.x-p.x,dz=aim.z-p.z;
 const angle=Math.atan2(-dx,-dz),delta=Math.atan2(Math.sin(angle-p.yaw),Math.cos(angle-p.yaw));
 p.yaw+=clamp(delta,-dt*2.55,dt*2.55);p.pitch*=Math.exp(-6*dt);
 return Math.abs(delta)<.08?Math.min(1,Math.hypot(dx,dz)/(dt*3.06)):0
}
function directionCaptions(dt){
 turnTime-=dt;if(turnTime>0)return;
 turnTime=.27;
 let closest=13,msg='';
 if(prefs.captions)for(let a of ai.actors){
  let d=dist(a.p,player);if(d>=closest||!a.model.root.visible||a.wait>0)continue;
  const x=a.p.x-player.x,z=a.p.z-player.z;
  let a1=Math.atan2(x,-z)+player.yaw;
  let angle=Math.atan2(Math.sin(a1),Math.cos(a1));
  let dir=Math.abs(angle)>2.36?'behind':Math.abs(angle)<.78?'ahead':angle<0?'left':'right';
  closest=d;msg=names[a.kind]+' · '+dir+' · '+(d<4?'close':Math.round(d)+' m')
 }
 if(msg!==$('#warning').textContent)$('#warning').textContent=msg
}
function camera(movement,scare=0){
 const p=player,c=opt.camera,m=prefs.motion?1:0;
 let jitter=m*(.0015+panic*.006+scare*.021);
 c.position.set(p.x,1.625+m*(.043*Math.sin(bob*2)*movement+.009*Math.cos(runTime*1.7)),p.z);
 c.rotation.set(p.pitch+Math.cos(runTime*2.03)*jitter+.003*m*Math.sin(bob),p.yaw+Math.sin(runTime*3.48)*jitter,m*(Math.cos(bob)*movement*.013+Math.sin(runTime*1.22)*.006+scare*Math.sin(modeTime*25)*.077),'YXZ');
 const f=Math.max(69,Math.min(86,90-15*c.aspect))+m*(movement*3.1+panic*3.3);
 if(Math.abs(c.fov-f)>.1){c.fov=f;c.updateProjectionMatrix()}
}
function interaction(dt,scan){
 const goal=tuned?map.exit:map.tv,near=dist(player,goal)<2.48&&map.clear(player,goal);
 const dx=goal.x-player.x,dz=goal.z-player.z;
 let facing=near&&(-dx*Math.sin(player.yaw)-dz*Math.cos(player.yaw)>-.1||Math.hypot(dx,dz)<1);
 if(near&&facing&&!ready)say(tuned?'Exit in reach. Leave now.':'Television in reach. Tune it now.');
 ready=near&&facing;
 if(ready)follow=false;
 if(prefs.guided){
  const label=ready?(tuned?'Leave area':'Tune TV'):follow?'Stop walking':'Follow signal';
  if(guide.textContent!==label)guide.textContent=label
 }
 labels();
 $('#target').textContent=near?(facing?(tuned?'[E]  Leave':'[E]  Tune television'):'Turn around'):'';
 if(coarse&&near&&facing)$('#target').textContent=tuned?'Tap Use to leave':'Tap Use to tune TV';
 if(needsE){
  needsE=false;
  if(facing&&tuned){
   change('cut',null);audio.event('cut');return
  }
  if(facing){
   ready=false;tuned=true;glitch=.33;audio.event('tune');
   $('#goal').textContent='Reach the red exit';hint=5;
   notice(map.level===3?'A door opens somewhere below.':'They froze. Get to the red exit.',2.4)
  }else if(!near){notice(coarse?'Tap Track to trace the signal.':'Hold Q to trace the signal.',1.4)}
 }
 const tracker=$('#tracker');tracker.hidden=!scan||near;
 if(scan&&!near){
  let {aim,range}=map.guide(player,tuned);
  let a=Math.atan2(aim.x-player.x,player.z-aim.z)+player.yaw;
  $('#tracker svg').style.transform='rotate('+a+'rad)';
  let dir=['Ahead','Right','Behind','Left'][(Math.round(a/(Math.PI/2))%4+4)%4];
  $('#tracker span').textContent=dir+' · '+Math.round(range)+' m';
  scanPulse-=dt;
  if(scanPulse<=0){audio.hit('bell',.13,tuned?.69:.49,.32,Math.sin(a),1900);scanPulse=.42+clamp(range/120)*.4}
 }
 hint-=dt;
 $('#trackhint').textContent=scan?'TRACKING  •  SIGNAL EXPOSED':hint>0?'Hold Q to track  /  E to use  /  F for light':'[Q] Track   [F] Light';
}
function frame(dt){
 let p=player,t=episode+=dt;runTime+=dt;caption-=dt;glitch=Math.max(0,glitch-dt);
 if(caption<=0)$('#subtitle').textContent='';
 let axis=(k,q)=>(+!!keys[k])-(+!!keys[q]);
 p.yaw+=axis('ArrowLeft','ArrowRight')*dt*2.13;
 p.pitch=clamp(p.pitch+axis('ArrowUp','ArrowDown')*dt*1.42,-1.32,1.32);
 let x=axis('KeyD','KeyA')+joy[0],z=axis('KeyW','KeyS')+joy[1],m=Math.hypot(x,z);
 if(follow){x=0;z=assist(dt,p);m=z}
 else if(walkTap>0){walkTap-=dt;[x,z]=stepDir;m=Math.hypot(x,z)}
 if(m>1){x/=m;z/=m}
 const run=!follow&&(keys.ShiftLeft||keys.ShiftRight)&&!fatigue&&m>.1,scan=!!(keys.KeyQ||keys.Space);
 p.energy=clamp(p.energy+dt*(run?-.152:.131));
 if(p.energy===0)fatigue=true;if(p.energy>.3)fatigue=false;
 $('#stamina').hidden=p.energy>=.996;$('#stamina div').style.transform='scaleX('+p.energy+')';
 $('#stamina div').style.background=fatigue?'#ff613f':'';
 const speed=run?5.57:3.06,dx=dt*speed*(x*Math.cos(p.yaw)-z*Math.sin(p.yaw)),dz=dt*speed*(-x*Math.sin(p.yaw)-z*Math.cos(p.yaw));
 const ox=p.x,oz=p.z;map.move(p,dx,dz);
 // Only the AV cart extends far enough from the wall to block movement.
 if(dist(p,map.tv)<.92&&dist(p,map.tv)<dist({x:ox,z:oz},map.tv)){
  let a=Math.atan2(p.x-map.tv.x,p.z-map.tv.z);
  p.x=map.tv.x+.92*Math.sin(a);p.z=map.tv.z+.92*Math.cos(a)
 }
 let walked=Math.hypot(p.x-ox,p.z-oz);bob+=walked*2.66;step-=walked;
 if(walked>.002&&step<=0){audio.foot(map.level===1||map.level===3,run);step=run?1.71:1.28}
 still+=(Math.min(1,walked/Math.max(.0001,dt*4))-still)*clamp(dt*9);
 interaction(dt,scan);
 if(state==='cut')return;
 opt.adapt(dt);
 const {terror,hunter,disturbance}=ai.update(dt,p,t,tuned,beam,run,scan,notice,prefs.guided);
 directionCaptions(dt);panic=terror;glitch=Math.max(glitch,disturbance);
 nextNoise-=dt;
 if(nextNoise<0&&panic<.39){
  nextNoise=8+map.r()*15;
  let side=map.r()<.5?-1:1;
  if(map.level!==3){
   audio.hit('metal',.29,.148+map.r()*.37,3,side,2200);
   if(map.r()>.28){feedback=.35;audio.hit('hiss',.21,.59,.22,.27,1100)}
  }else audio.hit('bell',.27,.28,6,side,2200)
 }
 feedback=Math.max(0,feedback-dt);
 let power=(map.level===2?.87:1)+Math.sin(t*4.7)*.01;
 if(feedback>0||disturbance>.06)power=prefs.vhs?.61:.89;
 if(map.level===2&&t%21>16)power*=.39+.61*Math.abs(Math.cos((t%21-16)*Math.PI/5));
 if(map.level===4)power*=.875+.125*Math.sin(t*3.3);
 audio.tick(panic,tuned,scan);camera(still);
 world.update(t,power,tuned,beam);
 opt.draw(world.scene,runTime,prefs,panic,clamp(glitch*2));
 if(hunter){
  enemy=hunter;audio.event('caught');change('scare',null)
 }
}
function tick(now){
 let dt=clamp((now-last)/1000,.0001,.07);last=now;modeTime+=dt;
 if(state==='home')menuTime+=dt;
 const s=state==='home'?menuTime:runTime;
 if(previous!==Math.floor(s)){previous=Math.floor(s);$('#counter').textContent=timecode(s)}
 try{
  if(state==='intro'&&modeTime>3.25)reveal();
  else if(state==='play')frame(dt);
  else if(state==='scare'){
   const n=modeTime;
   player.pitch=.016;ai.jump(player,prefs.motion?n:.085);
   if(n>.072)for(const item of world.scene.children)if(item!==enemy.model.root&&item!==opt.sky&&item!==opt.pool)item.visible=false;camera(0,1);world.update(episode+n,.53,tuned,true);
   opt.draw(world.scene,runTime+n,prefs,1,n<.083?.18:clamp((n-.88)*4));
   if(n>1.12){
    session.losses++;session.elapsed=runTime;checkpoint();
    $('#casualty').textContent='Tape '+pad(session.level+1)+' / '+names[enemy.kind];
    $('#tip').textContent=chapters[enemy.kind].hint;
    change('fail','fail')
   }
  }else if(state==='cut'){
   opt.draw(world.scene,runTime+modeTime,prefs,0,clamp(modeTime*4));
   if(modeTime>.51){
    session.elapsed=runTime;
    if(session.level<chapters.length-1){session.level++;startArea()}
    else{
     save('take',null);$('#stats').textContent='Escaped in '+timecode(runTime)+'  /  '+session.losses+' rewinds';
     change('end','end')
    }
   }
  }
 }catch(e){failure(e)}
 requestAnimationFrame(tick)
}
show('home');requestAnimationFrame(tick);
if(__TEST__)window.qa={get all(){return {map,player,state,world,ai,opt,prefs,session,episode,tuned,beam,audio,runTime}},level(n,seed=68095){session={seed,level:n,elapsed:0,losses:0};startArea();reveal()},key:handle,frame,reveal,pose(p){Object.assign(player,p)},pause,resume};
