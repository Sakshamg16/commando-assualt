// Original procedural score and effects. No sampled commercial game audio.
export class AudioEngine {
 constructor(){this.musicVolume=.35;this.sfxVolume=.65;this.muted=false;this.playing=false;this.mission=0;this.step=0;this.lastEnemyShot=0;this.lastDeath=-1;this.lastRicochet=-1;}
 async unlock(){
  if(!this.ctx){const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;this.ctx=new Context();this.master=this.ctx.createGain();this.master.gain.value=.7;this.compressor=this.ctx.createDynamicsCompressor();this.compressor.threshold.value=-18;this.compressor.ratio.value=5;this.master.connect(this.compressor);this.compressor.connect(this.ctx.destination);this.musicBus=this.ctx.createGain();this.fxBus=this.ctx.createGain();this.musicBus.connect(this.master);this.fxBus.connect(this.master);this.noise=this.ctx.createBuffer(1,this.ctx.sampleRate*2,this.ctx.sampleRate);const d=this.noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.setVolumes();}
  if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{});
 }
 setVolumes(){if(!this.ctx)return;this.musicBus.gain.setTargetAtTime(this.muted?0:this.musicVolume*.33,this.ctx.currentTime,.04);this.fxBus.gain.setTargetAtTime(this.muted?0:this.sfxVolume*.4,this.ctx.currentTime,.03);}
 tone(freq,duration,type='square',gain=.2,time=this.ctx?.currentTime||0,bus=this.fxBus,endFreq=null){if(!this.ctx)return;const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,time);if(endFreq)o.frequency.exponentialRampToValueAtTime(Math.max(10,endFreq),time+duration);g.gain.setValueAtTime(Math.max(.001,gain),time);g.gain.exponentialRampToValueAtTime(.001,time+duration);o.connect(g);g.connect(bus);o.start(time);o.stop(time+duration+.01);o.onended=()=>{o.disconnect();g.disconnect();};}
 hiss(duration,gain=.3,cutoff=2200,time=this.ctx?.currentTime||0,bus=this.fxBus,type='lowpass'){if(!this.ctx)return;const s=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();s.buffer=this.noise;f.type=type;f.frequency.value=cutoff;g.gain.setValueAtTime(gain,time);g.gain.exponentialRampToValueAtTime(.001,time+duration);s.connect(f);f.connect(g);g.connect(bus);s.start(time);s.stop(time+duration);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};}
 start(mission=0){if(!this.ctx)return;this.stop();this.mission=mission;this.step=0;this.nextNote=this.ctx.currentTime+.1;this.playing=true;this.timer=setInterval(()=>this.schedule(),30);this.schedule();}
 stop(){this.playing=false;if(this.timer)clearInterval(this.timer);this.timer=null;}
 schedule(){if(!this.playing||!this.ctx)return;const tempo=[112,106,120,126,132][this.mission];const stepDuration=60/tempo/4;while(this.nextNote<this.ctx.currentTime+.15){this.musicStep(this.step++,this.nextNote,stepDuration);this.nextNote+=stepDuration;}}
 musicStep(step,t,d){
  const s=step%64,beat=s%16,bar=Math.floor(s/16),root=[40,36,38,35][bar]+[0,2,-2,0,3][this.mission],freq=n=>440*2**((n-69)/12),bus=this.musicBus;
  // Tight kick, marching snare, closed hats; accents change across the five fronts.
  if(beat%8===0||beat===11)this.tone(120,.16,'sine',.68,t,bus,38);
  if(beat===4||beat===12){this.hiss(.12,.45,3800,t,bus,'highpass');this.tone(180,.07,'triangle',.15,t,bus,115);}
  if(beat===15&&this.mission>1)this.hiss(.065,.18,4500,t,bus,'highpass');
  if(beat%2===0)this.hiss(.035,beat%4===0?.12:.07,8000,t,bus,'highpass');
  const bassPattern=[0,0,12,0,7,0,10,7];if(beat%2===0)this.tone(freq(root+bassPattern[beat/2]),d*1.7,'sawtooth',.17,t,bus);
  if(beat===0){for(const interval of [0,3,7])this.tone(freq(root+12+interval),d*13,'triangle',.06,t,bus);}
  const motif=[12,null,15,19,17,null,15,12,10,null,12,15,7,null,10,7];const n=motif[beat];if(n!==null&&(Math.floor(step/64)%2===1||this.mission>=2)){this.tone(freq(root+n+12),d*1.3,'square',.085,t,bus);this.tone(freq(root+n+12),d*1.6,'triangle',.03,t+d*2.2,bus);}
 }
 grunt(variant=0){
  if(!this.ctx)return;const t=this.ctx.currentTime,d=.22+variant*.055,voice=this.ctx.createOscillator(),gain=this.ctx.createGain();
  voice.type='sawtooth';voice.frequency.setValueAtTime(170+variant*28,t);voice.frequency.exponentialRampToValueAtTime(57+variant*9,t+d);
  gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.3,t+.022);gain.gain.exponentialRampToValueAtTime(.001,t+d);
  const filters=[420,1050].map(f=>{const b=this.ctx.createBiquadFilter();b.type='bandpass';b.Q.value=3;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f*.65,t+d);voice.connect(b);b.connect(gain);return b;});
  gain.connect(this.fxBus);voice.start(t);voice.stop(t+d);voice.onended=()=>{voice.disconnect();gain.disconnect();filters.forEach(f=>f.disconnect());};
  this.hiss(.11,.13,660,t);this.tone(73,.13,'triangle',.17,t+.16,this.fxBus,30);
 }
 event(e){if(!this.ctx||this.muted)return;const t=this.ctx.currentTime;
  if(e.type==='shot'){
   if(!e.player&&t-this.lastEnemyShot<.1)return;if(!e.player)this.lastEnemyShot=t;const g=e.player?1:.35;
   if(['rocket','cannon','grenade','shell','bomb'].includes(e.kind)){this.hiss(.18,.65*g,900);this.tone(115,.17,'sawtooth',.35*g,t,this.fxBus,35);}
   else if(['electric','plasma','orb'].includes(e.kind)){this.tone(160,.22,'sawtooth',.2*g,t,this.fxBus,1400);this.hiss(.12,.14*g,6000);}
   else if(e.kind==='sniper'){this.hiss(.13,.75*g,4600);this.tone(125,.18,'triangle',.3*g,t,this.fxBus,35);this.hiss(.1,.16*g,2500,t+.075);}
   else if(e.kind==='heavy-bullet'){this.hiss(.08,.45*g,2100);this.tone(130,.06,'square',.19*g,t,this.fxBus,42);}
   else if(e.kind==='flame'){this.hiss(.07,.25*g,1200);}
   else if(e.kind==='shotgun'||e.kind==='spread'){this.hiss(.16,.55*g,3600);this.tone(135,.1,'triangle',.2*g,t,this.fxBus,42);}
   else{this.hiss(.048,.38*g,3300);this.tone(190,.038,'square',.13*g,t,this.fxBus,60);}
  }else if(e.type==='explosion'){this.hiss(e.large?.7:.24,e.large?.9:.42,1100);this.tone(85,e.large?.6:.2,'sine',.6,t,this.fxBus,24);}
  else if(e.type==='enemyDeath'){if(t-this.lastDeath<.15)return;this.lastDeath=t;this.grunt(e.variant);}
  else if(e.type==='death'){this.grunt(2);this.tone(92,.45,'sine',.3,t,this.fxBus,27);}
  else if(e.type==='bodyImpact'){if(t-(this.lastImpact||0)<.07)return;this.lastImpact=t;this.hiss(e.heavy?.22:.1,e.heavy?.32:.17,e.heavy?1100:680);this.tone(e.heavy?85:110,e.heavy?.2:.12,'sine',e.heavy?.25:.18,t,this.fxBus,35);}
  else if(e.type==='vehicleDeath'){this.hiss(e.large?.9:.45,.65,950);this.tone(130,.4,'sawtooth',.22,t,this.fxBus,25);for(let i=0;i<3;i++)this.tone(430+i*193,.10,'triangle',.12,t+.07+i*.11,this.fxBus,95);}
  else if(e.type==='heartbeat'){this.tone(57,.13,'sine',.32);this.tone(49,.17,'sine',.24,t+.19);}
  else if(e.type==='ricochet'){if(t-this.lastRicochet<.1)return;this.lastRicochet=t;this.tone(1600,.09,'triangle',.11,t,this.fxBus,430);}
  else if(e.type==='mineTrigger'){this.tone(1150,.06,'square',.12);this.tone(1450,.05,'square',.1,t+.15);}
  else if(e.type==='jetBoost'){this.hiss(.38,.23,1450);this.tone(80,.28,'sawtooth',.06,t,this.fxBus,170);}
  else if(e.type==='deploy'){this.hiss(.1,.16,2000);this.tone(680,.07,'square',.2);this.tone(920,.13,'square',.2,t+.1);}
  else if(e.type==='warning'){for(let i=0;i<3;i++)this.tone(420,.19,'sawtooth',.17,t+i*.32,this.fxBus,670);}
  else if(e.type==='bossArrival'){
   // A distinct two-tone alarm cuts through battle noise, even off-screen.
   for(let i=0;i<3;i++){this.tone(360,.24,'sawtooth',.23,t+i*.52,this.fxBus,720);this.tone(720,.23,'sawtooth',.18,t+i*.52+.25,this.fxBus,360);}
   this.hiss(.8,.18,700,t);this.tone(56,1.5,'sine',.28,t,this.fxBus,30);
  }
  else if(e.type==='pickup'){[660,880,1320].forEach((f,i)=>this.tone(f,.12,'triangle',.27,t+i*.06));}
  else if(e.type==='hurt'){this.hiss(.075,.24,550);this.tone(85,.08,'triangle',.2);}
  else if(e.type==='switch'){this.hiss(.03,.12,5800);}
  else if(e.type==='empty'||e.type==='deny')this.tone(190,.04,'square',.1);
  else if(e.type==='jump')this.hiss(.07,.07,1200);
  else if(e.type==='drill')this.tone(57,.08,'sawtooth',.15);
  else if(e.type==='melee')this.hiss(.12,.2,2600);
  else if(e.type==='victory'){[329,392,493,659].forEach((f,i)=>this.tone(f,.55,'triangle',.35,t+i*.15));this.stop();}
  else if(e.type==='defeat'){[220,174,146,110].forEach((f,i)=>this.tone(f,.6,'triangle',.3,t+i*.2));this.stop();}
 }
}
