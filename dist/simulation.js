import {WEAPON_MAP, UNITS, BOSSES, MISSIONS, DIFFICULTY, WORLD_WIDTH, ENEMIES} from './data.js';
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function segmentHit(x0,y0,x1,y1,left,top,right,bottom){
 let lo=0,hi=1;const dx=x1-x0,dy=y1-y0;
 for(const [p,q] of [[-dx,x0-left],[dx,right-x0],[-dy,y0-top],[dy,bottom-y0]]){
  if(Math.abs(p)<1e-9){if(q<0)return false;}else{const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return false;}
 }return lo;
}
export class Game {
 constructor(seed=19){this.seed=seed;this.phase='menu';this.events=[];this.mission=MISSIONS[0];this.entities=[];this.bullets=[];this.particles=[];this.pickups=[];this.texts=[];this.time=0;this.camera={x:0,y:240};this.stats={kills:0,deployments:0,earned:0};this.nextId=1;this.selectedUnit=-1;}
 random(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296;}
 ground(x,lane=0){const y=800-lane*225;if(this.mission.id===0)return y-48*Math.sin(clamp((x-600)/2000,0,1)*Math.PI*2)-28*Math.sin(x/450);if(this.mission.id===4)return y-22*Math.sin(x/420);return y;}
 start(index=0,difficulty='regular',character=0){
  this.mission=MISSIONS[clamp(index,0,4)];this.difficulty=DIFFICULTY[difficulty]||DIFFICULTY.regular;this.character=character;this.phase='playing';this.time=0;this.nextId=1;this.entities=[];this.bullets=[];this.particles=[];this.pickups=[];this.texts=[];this.events=[];this.money=this.mission.money;this.score=0;this.lives=3;this.selectedUnit=-1;this.deployCooldown=0;this.enemyTimer=3;this.bossTimer=36;this.bossCursor=0;this.bossCount=0;this.specialTimer=40;this.samuraiSpawned=false;this.respawnTimer=0;this.screenShake=0;this.banner={text:'MISSION START',detail:this.mission.setting,t:3};this.stats={kills:0,deployments:0,earned:0,damage:0};
  this.loadout=['knife',...this.mission.loadout];this.ammo=Object.fromEntries(this.loadout.map(id=>[id,WEAPON_MAP[id].ammo]));this.weaponSlot=2;
  this.player={id:0,team:1,type:'player',x:235,y:this.ground(235),vx:0,vy:0,w:34,h:64,hp:440+this.mission.id*80,maxHp:440+this.mission.id*80,facing:1,lane:0,grounded:true,drop:0,invulnerable:2,cooldown:0,frame:0,flash:0,crouch:false,alive:true};
  this.camera={x:0,y:this.player.y-465};
  for(let lane=0;lane<this.mission.lanes;lane++)for(const team of [1,-1]){
   const health=(5200+this.mission.id*1000)*(team<0?this.difficulty.enemy:1);
   this.entities.push({id:this.nextId++,type:'base',name:team>0?'Allied HQ':'Enemy HQ',team,x:team>0?96:WORLD_WIDTH-96,y:this.ground(team>0?96:WORLD_WIDTH-96,lane),lane,w:176,h:174,hp:health,maxHp:health,cooldown:0,range:460,damage:35+this.mission.id*7,rate:.43,facing:team,speed:0,flash:0});
   for(let j=0;j<4;j++){const x=team>0?380+j*125:WORLD_WIDTH-380-j*125;const hp=(1350+this.mission.id*310)*(team<0?this.difficulty.enemy:1);this.entities.push({id:this.nextId++,type:'turret',name:'Barbette',team,x,y:this.ground(x,lane),lane,w:57,h:120,hp,maxHp:hp,cooldown:j*.23,range:430,damage:20+this.mission.id*6,rate:.58,facing:team,speed:0,flash:0});}
  }
  // Initial supplies make the opening push readable and let the player replenish before the front.
  this.pickups.push({x:470,y:this.ground(470)-18,type:'ammo',life:120});
  for(let i=0;i<this.mission.lanes;i++)this.spawnUnit(0,-1,i,WORLD_WIDTH-930-i*80);
  this.emit('mission');return this;
 }
 emit(type,data={}){this.events.push({type,...data});}
 toast(text,x=this.player?.x||0,y=this.player?.y-75||0,color='#f5d475'){this.texts.push({text,x,y,life:1.7,color});}
 bestUnit(){let best=-1;UNITS.forEach((u,i)=>{if(this.money>=u.cost)best=i;});return best;}
 dispatch(index=this.selectedUnit>=0?this.selectedUnit:this.bestUnit()){
  if(this.phase!=='playing'||this.deployCooldown>0)return false;
  const u=UNITS[index];if(!u||this.money<u.cost){this.toast('INSUFFICIENT FUNDS');this.emit('deny');return false;}
  const lanes=[];for(let l=0;l<this.mission.lanes;l++)if(this.entities.some(e=>e.type==='base'&&e.team===1&&e.lane===l&&e.hp>0))lanes.push(l);
  if(!lanes.length)return false;
  this.money-=u.cost;this.deployCooldown=1.5;this.stats.deployments++;
  for(let i=0;i<u.count;i++){const lane=lanes[(i+this.stats.deployments-1)%lanes.length];this.spawnUnit(index,1,lane,210-i*44);}
  this.toast(`${u.name.toUpperCase()} DEPLOYED`);this.emit('deploy');return true;
 }
 spawnUnit(index,team,lane=0,x=team>0?190:WORLD_WIDTH-180,overrides={}){
  const u=UNITS[clamp(index,0,10)],scale=team<0?this.difficulty.enemy:1;
  const e={...u,id:this.nextId++,type:'unit',unitIndex:index,team,x,y:this.ground(x,lane)-(u.air?135:0),lane,maxHp:u.hp*scale,hp:u.hp*scale,cooldown:this.random()*.5,facing:team,frame:this.random()*6,flash:0,vx:0,...overrides};
  this.entities.push(e);return e;
 }
 spawnEnemyVariant(index,lane=0,x=WORLD_WIDTH-200){const u=ENEMIES[index];const e={...u,id:this.nextId++,type:'unit',sprite:-2,team:-1,x,y:this.ground(x,lane),lane,hp:u.hp*this.difficulty.enemy,maxHp:u.hp*this.difficulty.enemy,cooldown:.5,facing:-1,frame:0,flash:0,vx:0};this.entities.push(e);return e;}
 spawnBoss(index,lane=0){const b=BOSSES[index],hp=b.hp*this.difficulty.enemy;const e={...b,id:this.nextId++,type:'boss',team:-1,x:WORLD_WIDTH-360,y:this.ground(WORLD_WIDTH-360,lane)-(b.air?170:0),lane,hp,maxHp:hp,cooldown:1.8,facing:-1,frame:0,flash:0,vx:0,unitIndex:-1};this.entities.push(e);this.bossCount++;if(index===6)this.samuraiSpawned=true;this.banner={text:b.name.toUpperCase(),detail:'ENEMY REINFORCEMENT INBOUND',t:4};this.emit('warning');return e;}
 switchWeapon(delta){this.weaponSlot=(this.weaponSlot+delta+this.loadout.length)%this.loadout.length;this.emit('switch');}
 selectWeapon(slot){if(slot>=0&&slot<this.loadout.length){this.weaponSlot=slot;this.emit('switch');}}
 get weapon(){return WEAPON_MAP[this.loadout?.[this.weaponSlot]||'barreti'];}
 dropDown(){if(this.player.grounded&&this.player.lane>0){this.player.drop=.38;this.player.grounded=false;this.player.y+=5;this.player.vy=90;}}
 setPause(paused=true){if(this.phase==='playing'&&paused){this.phase='paused';this.emit('pause');}else if(this.phase==='paused'&&!paused)this.phase='playing';}
 update(dt,input={}){
  if(this.phase!=='playing')return;dt=Math.min(dt,1/30);this.time+=dt;this.money+=dt*65*this.difficulty.income;this.deployCooldown=Math.max(0,this.deployCooldown-dt);this.screenShake=Math.max(0,this.screenShake-dt*18);this.events=this.events.slice(-100);
  if(this.banner){this.banner.t-=dt;if(this.banner.t<=0)this.banner=null;}
  this.updatePlayer(dt,input);this.updateSpawns(dt);
  const targets=this.entities.filter(e=>e.hp>0);if(this.player.alive)targets.push(this.player);
  for(const e of this.entities){if(e.hp<e.maxHp*.3&&(e.type==='base'||e.type==='turret'||e.sprite>=2)&&this.random()<dt*4){const life=1+this.random();this.particles.push({x:e.x,y:e.y-e.h*.8,vx:(this.random()-.5)*15,vy:-38,life,max:life,r:10+this.random()*14,color:'#272c2acc'});}if(e.hp<=0)continue;e.cooldown-=dt;e.flash=Math.max(0,e.flash-dt);e.frame+=dt*9;e.vx=0;
   const stationary=e.type==='turret'||e.type==='base';let target=null,best=Infinity;
   for(const t of targets){if(t===e||t.team===e.team||t.hp<=0)continue;const dy=(t.y-t.h*.5)-(e.y-e.h*.45);const dx=t.x-e.x;const range=e.range+(t.w||30)*.35;if(Math.abs(dx)>range||Math.abs(dy)>(e.air||stationary?390:95))continue;if(!e.air&&!stationary&&t.air&&e.unitIndex!==2&&e.unitIndex!==8)continue;
    const d=dx*dx+dy*dy*1.6;if(d<best){best=d;target=t;}
   }
   if(target){e.facing=target.x>=e.x?1:-1;if(e.cooldown<=0){this.fireEntity(e,target);e.cooldown=e.rate;}}
   else if(!stationary){e.vx=e.speed*e.team;e.x+=e.vx*dt;}
   if(!stationary){const goal=this.ground(e.x,e.lane)-(e.air?150+Math.sin(this.time*1.3+e.id)*18:0);e.y+=clamp(goal-e.y,-200*dt,200*dt);if(e.x<-140||e.x>WORLD_WIDTH+140)e.hp=0;}
  }
  this.updateBullets(dt);this.updatePickups(dt);this.updateEffects(dt);
  if(this.phase!=='playing')return;
  const enemyBases=this.entities.filter(e=>e.type==='base'&&e.team<0&&e.hp>0);
  if(this.mission.id===4&&!this.samuraiSpawned&&(this.time>55||enemyBases.some(e=>e.hp<e.maxHp*.7)||!enemyBases.length))this.spawnBoss(6);
  const finalAlive=this.entities.some(e=>e.type==='boss'&&e.name==='Warlord Samurai'&&e.hp>0);
  if(!enemyBases.length&&(this.mission.id!==4||(this.samuraiSpawned&&!finalAlive))){this.phase='victory';this.emit('victory');}
  if(!this.entities.some(e=>e.type==='base'&&e.team>0&&e.hp>0)){this.phase='defeat';this.reason='Your headquarters have fallen.';this.emit('defeat');}
  // Keep wrecks briefly, with a hard cap for long battles.
  this.entities=this.entities.filter(e=>e.hp>0||this.time-(e.deadAt??0)<6).slice(-220);
  const camX=clamp(this.player.x-400,0,WORLD_WIDTH-1024),camY=clamp(this.player.y-468,-20,360);
  this.camera.x+=(camX-this.camera.x)*Math.min(1,dt*7);this.camera.y+=(camY-this.camera.y)*Math.min(1,dt*6);
 }
 updatePlayer(dt,input){
  const p=this.player;p.cooldown-=dt;p.invulnerable=Math.max(0,p.invulnerable-dt);p.flash=Math.max(0,p.flash-dt);p.drop=Math.max(0,p.drop-dt);
  if(!p.alive){this.respawnTimer-=dt;if(this.respawnTimer<=0){if(this.lives<=0){this.phase='defeat';this.reason='Your commando is out of lives.';this.emit('defeat');}else{const base=this.entities.find(e=>e.type==='base'&&e.team>0&&e.hp>0);p.x=base?base.x+125:200;p.lane=base?.lane||0;p.y=this.ground(p.x,p.lane);p.hp=p.maxHp;p.alive=true;p.grounded=true;p.invulnerable=3;p.vx=p.vy=0;for(const id of this.loadout)this.ammo[id]=WEAPON_MAP[id].ammo;this.emit('respawn');}}return;}
  p.crouch=!!input.down&&p.grounded;const dir=(input.right?1:0)-(input.left?1:0);const speed=p.crouch?75:230;
  p.vx+=(dir*speed-p.vx)*Math.min(1,dt*(dir?13:18));const oldX=p.x;p.x=clamp(p.x+p.vx*dt,145,WORLD_WIDTH-115);
  if(input.jump&&p.grounded){p.vy=-790;p.grounded=false;this.emit('jump');}
  const prevY=p.y;
  if(p.grounded&&p.drop<=0)p.y=this.ground(p.x,p.lane);else{p.vy+=1200*dt;p.y+=p.vy*dt;
   if(p.vy>=0&&p.drop<=0){for(let lane=this.mission.lanes-1;lane>=0;lane--){const y=this.ground(p.x,lane);if(prevY<=y+3&&p.y>=y){p.y=y;p.vy=0;p.grounded=true;p.lane=lane;break;}}}
  }
  if(p.y>1000){p.y=this.ground(p.x);p.lane=0;p.grounded=true;p.vy=0;}
  if(input.aimX!==undefined){p.facing=input.aimX>=p.x?1:-1;p.aim=Math.atan2(input.aimY-(p.y-(p.crouch?27:43)),input.aimX-p.x);}else p.aim=p.facing>0?0:Math.PI;
  if(Math.abs(p.x-oldX)>.05)p.frame+=dt*12;else p.frame=0;
  if(input.fire&&p.cooldown<=0)this.firePlayer();
 }
 updateSpawns(dt){
  this.enemyTimer-=dt;this.bossTimer-=dt;this.specialTimer-=dt;
  const bases=this.entities.filter(e=>e.type==='base'&&e.team<0&&e.hp>0);
  if(this.enemyTimer<=0&&bases.length&&this.entities.filter(e=>e.type==='unit'&&e.team<0&&e.hp>0).length<65){
   const ramp=Math.min(1,this.time/200),cap=Math.min(10,2+this.mission.id*2+Math.floor(this.time/65));
   for(let lane=0;lane<this.mission.lanes;lane++){if(!bases.some(b=>b.lane===lane))continue;const pick=clamp(Math.floor(this.random()*(cap+1)*(ramp*.5+.5)),0,cap);this.spawnUnit(pick,-1,lane);if(this.mission.id>0&&this.random()<.45)this.spawnEnemyVariant(Math.floor(this.random()*ENEMIES.length),lane,WORLD_WIDTH-240);}
   this.enemyTimer=Math.max(3.7,7.7-this.mission.id*.65-this.time*.002)/this.difficulty.enemy;
  }
  if(this.bossTimer<=0&&bases.length&&this.bossCursor<this.mission.bosses.length){const index=this.mission.bosses[this.bossCursor++];if(index!==6||!this.samuraiSpawned)this.spawnBoss(index,this.bossCursor%this.mission.lanes);this.bossTimer=this.mission.id<2?70:49;}
  if(this.specialTimer<=0){const all=['lester','precision','driller','terminator'];const id=all[Math.min(3,Math.max(0,this.mission.id-1)+Math.floor(this.time/160))];const x=clamp(this.player.x+360,500,WORLD_WIDTH-650);this.pickups.push({x,y:this.ground(x,this.player.lane)-20,type:'weapon',weapon:id,life:75});this.banner={text:'SPECIAL WEAPON DROP',detail:WEAPON_MAP[id].name.toUpperCase(),t:2.3};this.specialTimer=75;}
 }
 firePlayer(){
  const p=this.player,w=this.weapon;if(this.ammo[w.id]<=0){p.cooldown=.25;this.emit('empty');return;}
  p.cooldown=w.rate;if(Number.isFinite(this.ammo[w.id]))this.ammo[w.id]--;
  const x=p.x+Math.cos(p.aim)*31,y=p.y-(p.crouch?27:43)+Math.sin(p.aim)*31;p.flash=.065;
  if(w.kind==='melee'||w.kind==='drill'){
   for(const e of this.entities)if(e.hp>0&&e.team<0&&Math.abs(e.x-p.x)<w.range+e.w*.35&&Math.abs((e.y-e.h*.4)-(p.y-30))<100&&(e.x-p.x)*p.facing>-15){this.damage(e,w.damage,1);this.spark(e.x,e.y-e.h*.45,'#f1d875',7);}
   if(w.kind==='drill'&&!p.grounded)p.vy-=135;this.emit(w.kind);return;
  }
  for(let i=0;i<w.pellets;i++){const off=w.pellets>1?(i/(w.pellets-1)-.5)*w.spread:this.random()*w.spread-w.spread*.5;const a=p.aim+off;this.bullets.push({x,y,px:x,py:y,vx:Math.cos(a)*w.speed,vy:Math.sin(a)*w.speed,team:1,damage:w.damage,kind:w.kind,splash:w.splash||0,gravity:w.gravity||0,life:(w.range||1100)/w.speed,pierce:w.pierce||0,homing:w.homing||false,hitIds:[],r:w.kind==='flame'?7:3});}
  if(w.kind==='hybrid'&&this.ammo[w.id]%9===0)this.bullets.push({x,y,px:x,py:y,vx:Math.cos(p.aim)*640,vy:Math.sin(p.aim)*640,team:1,damage:230,kind:'rocket',splash:105,life:2,hitIds:[],r:5});
  this.emit('shot',{kind:w.kind,player:true});
 }
 fireEntity(e,target){
  if(e.melee){e.flash=.16;this.damage(target,e.damage*this.difficulty.damage,e.team);this.spark(target.x,target.y-target.h*.55,'#f0d8b0',5);if(Math.abs(e.x-this.player.x)<500)this.emit('melee');return;}
  const x=e.x+e.facing*e.w*.3,y=e.y-e.h*(e.type==='turret'?.82:e.air?.55:.57),tx=target.x,ty=target.y-target.h*.48;
  const a=Math.atan2(ty-y,tx-x)+(this.random()-.5)*.045;const speed=e.splash?460:e.type==='base'?560:620;
  const kind=e.splash?'rocket':e.name==='Hell Bearer'?'flame':'bullet';e.flash=.09;
  this.bullets.push({x,y,px:x,py:y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,team:e.team,damage:e.damage*(e.team<0?this.difficulty.damage:1),kind,splash:e.splash||0,life:2.1,hitIds:[],r:e.splash?5:3});
  if(e.radial&&Math.floor(this.time)%3===0)for(let i=0;i<10;i++){const angle=i*Math.PI/5;this.bullets.push({x,y,px:x,py:y,vx:Math.cos(angle)*205,vy:Math.sin(angle)*205,team:-1,damage:65,kind:'orb',splash:0,life:4,hitIds:[],r:7});}
  if(Math.abs(e.x-this.player.x)<700)this.emit('shot',{kind:e.splash?'cannon':'rifle',player:false});
 }
 updateBullets(dt){
  const targets=this.entities.filter(e=>e.hp>0);if(this.player.alive)targets.push(this.player);
  for(const b of this.bullets){if(b.life<=0)continue;b.life-=dt;b.px=b.x;b.py=b.y;if(b.homing){const target=targets.filter(e=>e.team!==b.team&&e.hp>0&&(e.x-b.x)*b.vx>0&&Math.hypot(e.x-b.x,e.y-e.h*.5-b.y)<650).sort((a,c)=>Math.hypot(a.x-b.x,a.y-a.h*.5-b.y)-Math.hypot(c.x-b.x,c.y-c.h*.5-b.y))[0];if(target){const speed=Math.hypot(b.vx,b.vy),angle=Math.atan2(target.y-target.h*.5-b.y,target.x-b.x);b.vx+=(Math.cos(angle)*speed-b.vx)*dt*3;b.vy+=(Math.sin(angle)*speed-b.vy)*dt*3;}}b.vy+=(b.gravity||0)*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
   if(b.kind==='rocket'||b.kind==='shell'||b.kind==='flame')this.particles.push({x:b.x,y:b.y,vx:(this.random()-.5)*25,vy:-12,life:.3,max:.3,r:b.kind==='rocket'?4:10,color:b.kind==='rocket'?'#97998c':'#ee7b21'});
   const hits=[];for(const e of targets){if(e.team===b.team||e.hp<=0||b.hitIds.includes(e.id))continue;const h=e.type==='player'&&e.crouch?36:e.h;const t=segmentHit(b.px,b.py,b.x,b.y,e.x-e.w*.42,e.y-h,e.x+e.w*.42,e.y);if(t!==false)hits.push({e,t});}
   hits.sort((a,c)=>a.t-c.t);
   for(const {e,t} of hits){const x=b.px+(b.x-b.px)*t,y=b.py+(b.y-b.py)*t;if(b.splash){this.explode(x,y,b.splash,b.damage,b.team,b.kind==='flame');b.hitIds.push(e.id);if(!b.pierce||b.hitIds.length>=b.pierce){b.life=0;break;}continue;}this.damage(e,b.damage,b.team);b.hitIds.push(e.id);this.spark(x,y,b.team>0?'#ffd866':'#e59053',3);if(!b.pierce||b.hitIds.length>=b.pierce){b.life=0;break;}}
   if(b.kind==='grenade'&&b.y>=this.ground(b.x,0)){this.explode(b.x,this.ground(b.x,0)-7,b.splash,b.damage,b.team);b.life=0;}
   if(b.x<-100||b.x>WORLD_WIDTH+100||b.y>1100||b.y<-400)b.life=0;
  }
  this.bullets=this.bullets.filter(b=>b.life>0).slice(-700);
 }
 damage(e,amount,team){
  if(e.hp<=0||e.team===team)return 0;
  if(e.type==='player'&&(!e.alive||e.invulnerable>0))return 0;
  const dealt=Math.min(e.hp,amount);e.hp-=dealt;e.flash=.09;
  if(e.type==='player'){e.invulnerable=this.difficulty.hitGrace;this.emit('hurt');this.screenShake=Math.max(this.screenShake,1.8);}
  if(team>0){const earned=dealt*2.3*this.difficulty.income;this.money+=earned;this.stats.earned+=earned;this.stats.damage+=dealt;this.score+=Math.floor(dealt*2);}
  if(e.hp<=0){e.deadAt=this.time;this.spark(e.x,e.y-e.h*.45,e.type==='unit'&&e.sprite<0?'#e4b087':'#f8c15a',18);this.emit(e.type==='player'?'death':'explosion',{large:e.type==='boss'||e.type==='base'});
   if(e.type==='player'){e.alive=false;this.lives--;this.respawnTimer=2;this.toast('COMMANDO DOWN',e.x,e.y-110,'#ffb391');return dealt;}
   this.screenShake=Math.max(this.screenShake,e.type==='base'||e.type==='boss'?8:2);
   if(team>0){this.stats.kills++;const bounty=e.type==='boss'?12000:e.type==='base'?8500:e.type==='turret'?1800:Math.round(e.maxHp*1.5);this.money+=bounty;this.score+=bounty;this.stats.earned+=bounty;this.toast('+'+bounty,e.x,e.y-e.h);if(this.random()<.3||e.type==='turret')this.pickups.push({x:e.x,y:e.y-19,type:this.random()<.38?'health':'ammo',life:55});if(e.type==='boss')this.pickups.push({x:e.x,y:this.ground(e.x,e.lane)-20,type:'weapon',weapon:['lester','precision','driller','terminator'][Math.min(3,this.mission.id)],life:65});}
   if(e.type==='base')this.banner={text:e.team<0?'ENEMY HQ DESTROYED':'ALLIED HQ LOST',detail:`FRONT ${e.lane+1}`,t:2.5};
  }return dealt;
 }
 explode(x,y,r,damage,team,small=false){
  for(const e of [...this.entities,this.player]){if(e.hp<=0||e.team===team)continue;const dx=Math.max(0,Math.abs(e.x-x)-e.w*.4),dy=Math.max(e.y-e.h-y,0,y-e.y);const d=Math.hypot(dx,dy);if(d<r)this.damage(e,damage*(.35+.65*(1-d/r)),team);}
  this.particles.push({x,y,vx:0,vy:0,life:small?.15:.42,max:small?.15:.42,r:r*.68,color:small?'#ff9f32':'#ffd57e',blast:true});if(!small){this.spark(x,y,'#f29b3e',10);if(Math.abs(x-this.player.x)<750){this.screenShake=Math.max(this.screenShake,2.5);this.emit('explosion',{large:false});}}
 }
 spark(x,y,color,count){for(let i=0;i<count;i++){const life=.2+this.random()*.5;this.particles.push({x,y,vx:(this.random()-.5)*180,vy:-this.random()*140,life,max:life,r:2+this.random()*4,color});}}
 updatePickups(dt){for(const item of this.pickups){item.life-=dt;if(!this.player.alive)continue;const p=this.player;if(Math.hypot(p.x-item.x,p.y-24-item.y)>57)continue;
   if(item.type==='health'){p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.4);this.toast('HEALTH +40%',p.x,p.y-75,'#afea9b');}
   else if(item.type==='ammo'){let id=this.weapon.id;if(!Number.isFinite(WEAPON_MAP[id].ammo)||this.ammo[id]>=WEAPON_MAP[id].ammo)id=this.loadout.find(w=>Number.isFinite(WEAPON_MAP[w].ammo)&&this.ammo[w]<WEAPON_MAP[w].ammo)||this.weapon.id;this.ammo[id]=WEAPON_MAP[id].ammo;this.toast('AMMO REPLENISHED');}
   else{const id=item.weapon;if(!this.loadout.includes(id)){const slot=this.weaponSlot===0||!Number.isFinite(this.weapon.ammo)?5:this.weaponSlot;this.loadout[slot]=id;this.weaponSlot=slot;}else this.weaponSlot=this.loadout.indexOf(id);this.ammo[id]=WEAPON_MAP[id].ammo;this.toast(WEAPON_MAP[id].name.toUpperCase());}
   item.life=0;this.emit('pickup');
  }this.pickups=this.pickups.filter(i=>i.life>0);}
 updateEffects(dt){for(const p of this.particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(!p.blast)p.vy+=100*dt;}this.particles=this.particles.filter(p=>p.life>0).slice(-500);for(const t of this.texts){t.life-=dt;t.y-=22*dt;}this.texts=this.texts.filter(t=>t.life>0);}
 snapshot(){return {phase:this.phase,mission:this.mission.id,time:Math.round(this.time*10)/10,money:Math.floor(this.money||0),player:{x:Math.round(this.player?.x||0),y:Math.round(this.player?.y||0),hp:Math.round(this.player?.hp||0),lane:this.player?.lane,weapon:this.weapon?.name},alliedHQ:this.entities.filter(e=>e.type==='base'&&e.team>0&&e.hp>0).length,enemyHQ:this.entities.filter(e=>e.type==='base'&&e.team<0&&e.hp>0).length,allies:this.entities.filter(e=>e.type==='unit'&&e.team>0&&e.hp>0).length,enemies:this.entities.filter(e=>e.team<0&&e.hp>0).length,...this.stats};}
}
