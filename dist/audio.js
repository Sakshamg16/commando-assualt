export function battleMusic(game){
 const player=game.player;
 if(game.entities.some(e=>e.hp>0 && e.duel))return 'samurai';
 const underFire=game.entities.some(e=>e.hp>0 && e.team<0 && e.lane===player.lane &&
  (e.type==='turret'||e.type==='base'||e.type==='boss') && Math.abs(e.x-player.x)<=e.range+player.w*.4);
 return underFire?'siege':'march';
}

// Original procedural score and effects. No sampled commercial game audio.
export class AudioEngine {
 constructor(){this.musicVolume=.35;this.sfxVolume=.65;this.muted=false;this.playing=false;this.mission=0;this.step=0;this.lastEnemyShot=0;this.lastDeath=-1;this.lastRicochet=-1;this.lastFortSound={};this.lastWarning=-10;
  this.scene='march';this.arrivalUntil=0;this.duckUntil=0;this.siegeMix=0;this.bossMix=0;}
 async unlock(){
  if(!this.ctx){const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;this.ctx=new Context();this.master=this.ctx.createGain();this.master.gain.value=.7;this.compressor=this.ctx.createDynamicsCompressor();this.compressor.threshold.value=-18;this.compressor.ratio.value=5;this.master.connect(this.compressor);this.compressor.connect(this.ctx.destination);this.musicBus=this.ctx.createGain();this.fxBus=this.ctx.createGain();this.musicBus.connect(this.master);this.fxBus.connect(this.master);this.noise=this.ctx.createBuffer(1,this.ctx.sampleRate*2,this.ctx.sampleRate);const d=this.noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.setVolumes();}
  if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{});
 }
 setVolumes(){if(!this.ctx)return;const gain=this.musicBus.gain,now=this.ctx.currentTime,level=this.muted?0:this.musicVolume*.33;
  gain.cancelScheduledValues(now);gain.setTargetAtTime(now<this.duckUntil?level*.24:level,now,.025);
  if(now<this.duckUntil)gain.setTargetAtTime(level,this.duckUntil,.18);
  this.fxBus.gain.setTargetAtTime(this.muted?0:this.sfxVolume*.4,this.ctx.currentTime,.03);}
 tone(freq,duration,type='square',gain=.2,time=this.ctx?.currentTime||0,bus=this.fxBus,endFreq=null){if(!this.ctx)return;const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,time);if(endFreq)o.frequency.exponentialRampToValueAtTime(Math.max(10,endFreq),time+duration);g.gain.setValueAtTime(Math.max(.001,gain),time);g.gain.exponentialRampToValueAtTime(.001,time+duration);o.connect(g);g.connect(bus);o.start(time);o.stop(time+duration+.01);o.onended=()=>{o.disconnect();g.disconnect();};}
 hiss(duration,gain=.3,cutoff=2200,time=this.ctx?.currentTime||0,bus=this.fxBus,type='lowpass'){if(!this.ctx)return;const s=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();s.buffer=this.noise;f.type=type;f.frequency.value=cutoff;g.gain.setValueAtTime(gain,time);g.gain.exponentialRampToValueAtTime(.001,time+duration);s.connect(f);f.connect(g);g.connect(bus);s.start(time);s.stop(time+duration);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};}
 start(mission=0,scene='march'){
  if(!this.ctx)return;
  this.stop();this.mission=mission;this.scene=scene;this.step=0;
  this.arrivalUntil=this.duckUntil=0;this.siegeHoldUntil=0;
  this.siegeMix=scene==='siege'?1:0;this.bossMix=scene==='samurai'?1:0;
  this.nextNote=this.ctx.currentTime+.1;this.playing=true;
  this.timer=setInterval(()=>this.schedule(),30);this.schedule();
 }
 setScene(scene){
  if(!this.ctx)return;
  const now=this.ctx.currentTime;
  if(scene==='siege')this.siegeHoldUntil=now+1.75;
  if(scene==='march'&&this.scene==='siege'&&now<this.siegeHoldUntil)return;
  this.scene=scene;
 }
 duckMusic(seconds){
  if(!this.musicBus||!this.ctx)return;
  const now=this.ctx.currentTime;
  this.duckUntil=Math.max(this.duckUntil,now+seconds);
  this.setVolumes();
 }
 stop(){this.playing=false;if(this.timer)clearInterval(this.timer);this.timer=null;}
 schedule(){if(!this.playing||!this.ctx)return;const tempo=[112,106,120,126,132][this.mission];const stepDuration=60/tempo/4;while(this.nextNote<this.ctx.currentTime+.15){this.musicStep(this.step++,this.nextNote,stepDuration);this.nextNote+=stepDuration;}}
 musicStep(step,t,d){
  const s=step%64,beat=s%16,bar=Math.floor(s/16),root=[40,36,38,35][bar]+[0,2,-2,0,3][this.mission],freq=n=>440*2**((n-69)/12),bus=this.musicBus;
  // Keep one clock across arrangements. Layers enter over a beat or two.
  const boss=this.scene==='samurai'&&t>=this.arrivalUntil;
  this.bossMix=boss?Math.min(1,this.bossMix+.14):Math.max(0,this.bossMix-.14);
  const drums=this.scene==='siege'||boss;
  this.siegeMix=drums?Math.min(1,this.siegeMix+.12):Math.max(0,this.siegeMix-.12);
  const mix=this.siegeMix, ordinary=1-this.bossMix;
  if(ordinary>.01){
   // Muted low strings and a sparse two-note horn call carry the march.
   if(beat%4===0)this.tone(freq(root+[0,7,0,5][beat/4]),d*2.6,'triangle',.19*ordinary,t,bus);
   if(beat===0||beat===10)this.tone(freq(root+12+(beat===10?7:0)),d*3,'sine',.12*ordinary,t,bus);
  }
  if(mix>.01){
   if(beat%8===0||beat===11)this.tone(120,.16,'sine',.58*mix,t,bus,38);
   if(beat===4||beat===12){this.hiss(.12,.42*mix,3800,t,bus,'highpass');this.tone(180,.07,'triangle',.16*mix,t,bus,115);}
   if(beat%2===0)this.hiss(.035,(beat%4===0?.11:.06)*mix,6500,t,bus,'highpass');
   if(beat%2===0 && ordinary>.01)this.tone(freq(root+[0,0,12,0,7,0,10,7][beat/2]),d*1.7,'sawtooth',.16*mix*ordinary,t,bus);
  }
  if(this.bossMix>.01){
   // Alternating low drum strokes and a descending minor-second brass call.
   const pedal=[38,38,34,37][bar], power=this.bossMix;
   if([0,3,6,10,14].includes(beat))this.tone(beat===0?100:76,d*1.8,'sine',.5*power,t,bus,34);
   if(beat===0||beat===6||beat===10){
    const pitch=freq(pedal+(beat===0?19:beat===6?18:12));
    this.tone(pitch,(beat===10?5:3)*d,'sawtooth',.20*power,t,bus);
    this.tone(pitch/2,d*3,'triangle',.31*power,t,bus);
   }
  }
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
  else if(e.type==='fortHit'){
   if(t-(this.lastFortSound[e.feedback]??-1)<.1)return;
   this.lastFortSound[e.feedback]=t;
   if(e.feedback==='deflect'){this.tone(1890,.06,'triangle',.22,t,this.fxBus,980);this.tone(2650,.035,'sine',.09,t,this.fxBus,1540);}
   else{this.hiss(.12,.30,1050,t);this.tone(140,.16,'triangle',.32,t,this.fxBus,47);}
  }
  else if(e.type==='launcherJam'){this.hiss(.11,.22,1800,t);this.tone(560,.14,'triangle',.24,t,this.fxBus,110);}
  else if(e.type==='repairDispatch'){this.tone(495,.08,'sine',.2,t);this.tone(660,.12,'sine',.18,t+.12);}
  else if(e.type==='samuraiShift'){this.hiss(.3,.34,1600,t);this.tone(115,.36,'sawtooth',.21,t,this.fxBus,44);}
  else if(e.type==='outriderRev'){this.tone(64,.52,'sawtooth',.16,t,this.fxBus,145);}
  else if(e.type==='outriderCharge'){this.tone(150,.3,'sawtooth',.13,t,this.fxBus,85);}
  else if(e.type==='outriderSkid'){this.hiss(.22,.19,1800,t);}
  else if(e.type==='bossWindup'){
   if(e.kind==='sling'){this.tone(580,.48,'sine',.19,t,this.fxBus,1090);this.hiss(.18,.12,2200,t+.23);}
   if(e.kind==='doom'){this.tone(92,.24,'triangle',.32,t,this.fxBus,47);this.tone(92,.24,'triangle',.32,t+.31,this.fxBus,47);}
   if(e.kind==='hell'){this.hiss(.48,.23,670,t);this.tone(70,.53,'sawtooth',.14,t,this.fxBus,175);}
  }
  else if(e.type==='frostPrime'){this.tone(640,.5,'sine',.19,t,this.fxBus,1090);}
  else if(e.type==='frostSpray'){this.hiss(.68,.25,2400,t);}
  else if(e.type==='frostBreak'){this.hiss(.21,.24,3500,t);this.tone(1320,.12,'triangle',.15,t,this.fxBus,450);}
  else if(e.type==='shieldUp'||e.type==='shieldDown'){const up=e.type==='shieldUp';this.tone(up?180:510,.24,'triangle',.24,t,this.fxBus,up?510:130);}
  else if(e.type==='slagLoad'){this.tone(83,.37,'triangle',.21,t,this.fxBus,146);}
  else if(e.type==='slagLaunch'){this.hiss(.23,.25,670,t);this.tone(160,.27,'sawtooth',.16,t,this.fxBus,44);}
  else if(e.type==='slagCrack'){this.hiss(.13,.25,1700,t);this.tone(220,.16,'triangle',.17,t,this.fxBus,80);}
  else if(e.type==='doorGrenade'){
   this.tone(145,.18,'triangle',.43,t,this.fxBus,38);
   this.hiss(.09,.33,1350,t);this.tone(520,.045,'square',.1,t+.06,this.fxBus,170);
  }
  else if(e.type==='mortarLock'){
   this.tone(770,.07,'square',.13,t,this.fxBus,510);
   this.tone(365,.13,'triangle',.29,t+.085,this.fxBus,245);
  }
  else if(e.type==='missileWarning'){
   if(t-this.lastWarning<1.3)return;
   this.lastWarning=t;this.duckMusic(.42);
   this.tone(940,.08,'triangle',.35,t);this.tone(1240,.10,'triangle',.35,t+.14);
  }
  else if(e.type==='ricochet'){if(t-this.lastRicochet<.1)return;this.lastRicochet=t;this.tone(1600,.09,'triangle',.11,t,this.fxBus,430);}
  else if(e.type==='mineTrigger'){this.tone(1150,.06,'square',.12);this.tone(1450,.05,'square',.1,t+.15);}
  else if(e.type==='jetBoost'){this.hiss(.38,.23,1450);this.tone(80,.28,'sawtooth',.06,t,this.fxBus,170);}
  else if(e.type==='deploy'){this.hiss(.1,.16,2000);this.tone(680,.07,'square',.2);this.tone(920,.13,'square',.2,t+.1);}
  else if(e.type==='warning'){for(let i=0;i<3;i++)this.tone(420,.19,'sawtooth',.17,t+i*.32,this.fxBus,670);}
  else if(e.type==='bossArrival'){
   this.arrivalUntil=t+1.55;this.duckMusic(1.55);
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
