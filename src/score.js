// The musical voices are sampled. Noise is reserved for diegetic effects.
export class Soundtrack {
 constructor(settings){this.settings=settings;this.notes={};this.danger=0;this.enabled=false}
 start(){
  if(!window.AudioContext)return;
  if(this.ctx){this.ctx.resume();this.enabled=true;this.apply();return}
  const ac=this.ctx=new AudioContext();
  this.enabled=true;
  const gain=(to,value=1)=>{const g=ac.createGain();g.gain.value=value;g.connect(to);return g};
  let limiter=ac.createDynamicsCompressor();limiter.threshold.value=-13;limiter.knee.value=12;limiter.ratio.value=5;limiter.attack.value=.006;limiter.release.value=.29;limiter.connect(ac.destination);
  this.main=gain(limiter);this.music=gain(this.main);this.room=gain(this.main);
  this.verb=ac.createConvolver();this.verb.connect(gain(this.main,.29));
  let ir=ac.createBuffer(2,ac.sampleRate*3.5,ac.sampleRate);
  for(let j=0;j<2;j++){let v=ir.getChannelData(j);for(let i=0;i<v.length;i++)v[i]=(Math.random()*2-1)*(1-i/v.length)**3}
  this.verb.buffer=ir;this.music.connect(this.verb);this.room.connect(this.verb);
  let noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
  const arr=noise.getChannelData(0);for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1;
  this.notes.hiss=noise;this.wind=gain(this.room,.02);
  let filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=320;filter.connect(this.wind);
  let tape=ac.createBufferSource();tape.buffer=noise;tape.loop=true;tape.connect(filter);tape.start();
  let load=[];
  for(let [name,bytes] of Object.entries(RECORDINGS)){
   let binary=atob(bytes),data=new Uint8Array(binary.length);
   for(let i=0;i<binary.length;i++)data[i]=binary.charCodeAt(i);
   load.push(ac.decodeAudioData(data.buffer).then(b=>this.notes[name]=b))
  }
  Promise.all(load).then(()=>{this.ready=true;this.next=ac.currentTime+.07;this.beat=0});
  this.apply()
 }
 apply(){
  if(!this.ctx)return;
  const t=this.ctx.currentTime;
  this.main.gain.setTargetAtTime(this.enabled?this.settings.volume/100:0,t,.04);
  this.music.gain.setTargetAtTime(this.settings.score/100,t,.08)
 }
 stop(){this.enabled=false;this.apply()}
 chapter(i){this.zone=i;this.beat=0;this.next=(this.ctx?.currentTime??0)+.15;this.danger=0;this.hit('hiss',.2,1,.22,0,2100)}
 voice(name,rate,amp,duration,attack,pan,hz,music,delay=0){
  const ac=this.ctx,b=this.notes[name];if(!ac||!b||!this.enabled||amp<=0)return;
  let source=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner(),f=ac.createBiquadFilter();
  const t=ac.currentTime+delay,d=Math.min(b.duration/rate,duration);
  source.buffer=b;source.playbackRate.value=rate;p.pan.value=Math.max(-1,Math.min(1,pan||0));
  f.type='lowpass';f.frequency.value=hz;f.Q.value=.23;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+Math.min(d*.44,attack));
  g.gain.exponentialRampToValueAtTime(.0001,t+d);
  source.connect(f);f.connect(g);g.connect(p);p.connect(music?this.music:this.room);
  source.start(t);source.stop(t+d+.04)
 }
 hit(name,amp=1,speed=1,len=2,side=0,hz=4800,delay=0){this.voice(name,speed,amp,len,.009,side,hz,false,delay)}
 foot(wet,run){
  this.hit('hiss',wet?.135:.19,.69+Math.random()*.3,wet?.38:.22,0,wet?2200:690);
  this.hit('drum',run?.38:.22,1.95+Math.random()*.18,.226,0,195);
  if(wet)this.hit('hiss',.079,1.11,.34,.12,4300,.083)
 }
 event(id){
  if(id==='hunt'){
   this.hit('metal',.57,.23,2.4,0,2900);this.hit('bow',.71,.47,2.3)
  }else if(id==='tune'){
   this.hit('hiss',.37,.87,.83);this.hit('metal',.46,1,1.5);this.hit('drum',1.24,.58,4);this.hit('bell',.75,.49,4,0,4300,.26)
  }else if(id==='cut'){
   this.hit('hiss',.43,.77,.59);this.hit('drum',.93,.85,3)
  }else if(id==='caught'){
   this.hit('bow',1.42,.834,2);this.hit('fiddle',.7,.49,1.64);this.hit('metal',.9,.51,1.4);this.hit('drum',1.46,.67,3);this.hit('hiss',.25,1.1,.56)
  }else if(id==='click'){this.hit('hiss',.22,1,.087);this.hit('pluck',.29,.71,.132)}
 }
 tick(danger,tuned,scan){
  if(!this.enabled||!this.ready)return;
  let ac=this.ctx,t=ac.currentTime,i=this.zone;
  this.danger+=(danger-this.danger)*.069;
  const f=this.danger;
  this.wind.gain.setTargetAtTime(.025+f*.079+(scan?.04:0),t,.22);
  if(this.next<t-.14)this.next=t;
  // Schedule one short pulse ahead. Exploration uses slow, slightly detuned
  // two-note cells. Approaching hunters fill the gaps in the same pulse.
  while(this.next<t+.13){
   let delay=Math.max(0,this.next-t),b=this.beat++,j=b%32,k=Math.floor(b/8)%4;
   const root=[0,-5,2,5,-2][i]+[0,-1,-5,-1][k],note=(id,pitch,amp,d,a=.011,pan=0,hz=4300)=>this.voice(id,2**(pitch/12),amp,d,a,pan,hz,true,delay);
   const r=Math.random()-.5;
   if(j%8===0){
    note('cello',root-12,.235+f*.06,7.8,1.55,r,770);
    note('bow',root-24.11,.36+f*.31,8,1.91,-r,1100);
    if(j===16||i===3)note('fiddle',root-25,.122,5.4,1.4,.32,1500)
   }
   if([0,7,10,19,25,29].includes(j)){
    let v=[2,1,-5,8,7,-10][[0,7,10,19,25,29].indexOf(j)]+[0,-5,0,5,-12][i];
    note(i===2?'bell':'piano',v-(i===2?12:0)+.08*r,.37-f*.16,6,.024,r);
    if(i===1||i===3||j===19)note('bell',v-24.13,.269,6,.071,-r,2800)
   }
   if(j===13)note('metal',-14+r*9,.18,5,1.3,r*1.55,2600);
   if(f>.095||tuned){
    if(j%2===0||f>.55)note('pluck',root-12+(j%3===0?1:0),.144+f*.53,1.5,.014,r,1400);
    if(j%4===0||f>.66&&j%2===0)note('drum',-4,.34+f*.94,2.3,.009,0,530);
    if(j%4===2)note('bow',root+.14,.16+f*.62,2,.32,-r,2100);
    if(f>.46&&j%6===1)note('fiddle',root-13,f*.23,1.6,.19,r,2300)
   }
   this.next+=.445-[0,.022,.04,-.045,.06][i]-f*.18-(tuned?.035:0)
  }
 }
}
