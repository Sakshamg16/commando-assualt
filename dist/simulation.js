import {WEAPON_MAP, UNITS, BOSSES, MISSIONS, DIFFICULTY, WORLD_WIDTH, ENEMIES, LANE_HEIGHT, GRAVITY, INVENTORY_SIZE, ENEMY_FORMATIONS} from './data.js';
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
 ground(x,lane=0){const y=800-lane*LANE_HEIGHT;if(this.mission.id===0)return y-48*Math.sin(clamp((x-600)/2000,0,1)*Math.PI*2)-28*Math.sin(x/450);if(this.mission.id===4)return y-22*Math.sin(x/420);return y;}
 start(index=0,difficulty='regular',character=0){
  this.mission=MISSIONS[clamp(index,0,4)];this.difficulty=DIFFICULTY[difficulty]||DIFFICULTY.regular;this.character=character;this.phase='playing';this.time=0;this.nextId=1;this.entities=[];this.bullets=[];this.particles=[];this.pickups=[];this.texts=[];this.events=[];this.money=this.mission.money;this.score=0;this.lives=3;this.selectedUnit=-1;this.deployCooldown=0;this.enemyTimer=3;this.bossTimer=65;this.bossCursor=0;this.bossCount=0;this.wave=0;this.rewardKills=0;this.weaponDrops=0;this.samuraiSpawned=false;this.respawnTimer=0;this.screenShake=0;this.banner={text:'MISSION START',detail:this.mission.setting,t:3};this.stats={kills:0,deployments:0,unitsDeployed:0,earned:0,damage:0,playerDamage:0,armyDamage:0,defenseDamage:0,weaponsCollected:0};
  this.loadout=['knife',...this.mission.loadout.slice(0,2),null,null,null];this.ammo=Object.fromEntries(this.loadout.filter(Boolean).map(id=>[id,WEAPON_MAP[id].ammo]));this.weaponSlot=2;
  this.player={id:0,team:1,type:'player',x:235,y:this.ground(235),vx:0,vy:0,w:34,h:64,hp:440+this.mission.id*80,maxHp:440+this.mission.id*80,facing:1,lane:0,grounded:true,drop:0,invulnerable:2,cooldown:0,frame:0,flash:0,crouch:false,alive:true};
  this.camera={x:0,y:this.player.y-450};
  for(let lane=0;lane<this.mission.lanes;lane++)for(const team of [1,-1]){
   const health=(21000+this.mission.id*6000)*(team<0?this.difficulty.enemy:1);
   this.entities.push({id:this.nextId++,type:'base',name:team>0?'Allied HQ':'Enemy HQ',team,x:team>0?96:WORLD_WIDTH-96,y:this.ground(team>0?96:WORLD_WIDTH-96,lane),lane,w:176,h:174,hp:health,maxHp:health,cooldown:0,range:650,damage:42+this.mission.id*8,rate:2.25,attackKind:'cannon',burstCount:4,burstGap:.18,windupTime:.55,facing:team,speed:0,flash:0});
   for(let j=0;j<4;j++){const x=team>0?320+j*220:WORLD_WIDTH-320-j*220;const hp=(6200+this.mission.id*1450)*(team<0?this.difficulty.enemy:1);this.entities.push({id:this.nextId++,type:'turret',name:'Barbette',team,x,y:this.ground(x,lane),lane,w:57,h:120,hp,maxHp:hp,cooldown:j*.23,range:610,damage:24+this.mission.id*5,rate:1.9,attackKind:'cannon',burstCount:3,burstGap:.15,windupTime:.42,facing:team,speed:0,flash:0});}
  }
  // Initial supplies make the opening push readable and let the player replenish before the front.
  this.pickups.push({x:470,y:this.ground(470)-18,type:'ammo',life:120});
  for(let i=0;i<this.mission.lanes;i++){this.spawnUnit(0,-1,i,WORLD_WIDTH-1120-i*35);this.spawnUnit(this.mission.id>1?6:4,-1,i,WORLD_WIDTH-750);}
  this.emit('mission');return this;
 }
 emit(type,data={}){this.events.push({type,...data});}
 toast(text,x=this.player?.x||0,y=this.player?.y-75||0,color='#f5d475'){this.texts.push({text,x,y,life:1.7,color});}
 bestUnit(){let best=-1;UNITS.forEach((u,i)=>{if(this.money>=u.cost)best=i;});return best;}
 deploymentPreview(index=this.selectedUnit>=0?this.selectedUnit:this.bestUnit()){
  const u=UNITS[index];if(!u)return {tier:-1,cost:0,types:0,units:0,affordable:false};
  return {tier:index,cost:u.cost,types:index+1,units:UNITS.slice(0,index+1).reduce((n,type)=>n+type.count,0),affordable:this.money>=u.cost};
 }
 dispatch(index=this.selectedUnit>=0?this.selectedUnit:this.bestUnit()){
  if(this.phase!=='playing'||this.deployCooldown>0)return false;
  const u=UNITS[index];if(!u||this.money<u.cost){this.toast('INSUFFICIENT FUNDS');this.emit('deny');return false;}
  const lanes=[];for(let l=0;l<this.mission.lanes;l++)if(this.entities.some(e=>e.type==='base'&&e.team===1&&e.lane===l&&e.hp>0))lanes.push(l);
  if(!lanes.length)return false;
  // The displayed tier price buys the entire highlighted wave through that tier.
  this.money-=u.cost;this.deployCooldown=1.5;this.stats.deployments++;let total=0;
  for(let type=0;type<=index;type++)for(let i=0;i<UNITS[type].count;i++){
   const lane=lanes[(total+this.stats.deployments-1)%lanes.length];this.spawnUnit(type,1,lane,210-i*40-(type%3)*18);total++;
  }
  this.stats.unitsDeployed=(this.stats.unitsDeployed||0)+total;
  this.toast(`${total} UNITS DEPLOYED`);this.emit('deploy');return true;
 }
 spawnUnit(index,team,lane=0,x=team>0?190:WORLD_WIDTH-180,overrides={}){
  const u=UNITS[clamp(index,0,10)],scale=team<0?this.difficulty.enemy:1;
  const e={...u,id:this.nextId++,type:'unit',unitIndex:index,team,x,y:this.ground(x,lane)-(u.air?135:0),lane,maxHp:u.hp*scale,hp:u.hp*scale,cooldown:this.random()*.5,facing:team,frame:this.random()*6,flash:0,vx:0,...overrides};
  this.entities.push(e);return e;
 }
 spawnEnemyVariant(index,lane=0,x=WORLD_WIDTH-200){const u=ENEMIES[index];const e={...u,id:this.nextId++,type:'unit',sprite:-2,team:-1,x,y:this.ground(x,lane),lane,hp:u.hp*this.difficulty.enemy,maxHp:u.hp*this.difficulty.enemy,cooldown:.5,facing:-1,frame:0,flash:0,vx:0};this.entities.push(e);return e;}
 spawnBoss(index,lane=0){const b=BOSSES[index],hp=b.hp*this.difficulty.enemy;const e={...b,id:this.nextId++,type:'boss',team:-1,x:WORLD_WIDTH-360,y:this.ground(WORLD_WIDTH-360,lane)-(b.air?170:0),lane,hp,maxHp:hp,cooldown:1.8,facing:-1,frame:0,flash:0,vx:0,unitIndex:-1};this.entities.push(e);this.bossCount++;if(index===6)this.samuraiSpawned=true;this.banner={text:b.name.toUpperCase(),detail:'ENEMY REINFORCEMENT INBOUND',t:4};this.emit('warning');return e;}
 switchWeapon(delta){for(let n=0;n<INVENTORY_SIZE;n++){this.weaponSlot=(this.weaponSlot+delta+INVENTORY_SIZE)%INVENTORY_SIZE;if(this.loadout[this.weaponSlot])break;}this.emit('switch');}
 selectWeapon(slot){if(slot>=0&&slot<this.loadout.length&&this.loadout[slot]){this.weaponSlot=slot;this.emit('switch');}}
 get weapon(){return WEAPON_MAP[this.loadout?.[this.weaponSlot]||'barreti'];}
 dropDown(){if(this.player.grounded&&this.player.lane>0){this.player.drop=.38;this.player.grounded=false;this.player.y+=5;this.player.vy=90;}}
 setPause(paused=true){if(this.phase==='playing'&&paused){this.phase='paused';this.emit('pause');}else if(this.phase==='paused'&&!paused)this.phase='playing';}
 update(dt,input={}){
  if(this.phase!=='playing')return;dt=Math.min(dt,1/30);this.time+=dt;this.money+=dt*35*this.difficulty.income;this.deployCooldown=Math.max(0,this.deployCooldown-dt);this.screenShake=Math.max(0,this.screenShake-dt*18);this.events=this.events.slice(-100);
  if(this.banner){this.banner.t-=dt;if(this.banner.t<=0)this.banner=null;}
  this.updatePlayer(dt,input);this.updateSpawns(dt);
  const targets=this.entities.filter(e=>e.hp>0);if(this.player.alive)targets.push(this.player);
  for(const e of this.entities){
   if(e.hp<=0)continue;
   if(e.hp<e.maxHp*.3&&(e.type==='base'||e.type==='turret'||e.sprite>=2)&&this.random()<dt*4){const life=1+this.random();this.particles.push({x:e.x,y:e.y-e.h*.8,vx:(this.random()-.5)*15,vy:-38,life,max:life,r:10+this.random()*14,color:'#272c2acc'});}
   this.updateEntity(e,targets,dt);
  }
  this.updateBullets(dt);this.updatePickups(dt);this.updateEffects(dt);
  if(this.phase!=='playing')return;
  const enemyBases=this.entities.filter(e=>e.type==='base'&&e.team<0&&e.hp>0);
  if(this.mission.id===4&&!this.samuraiSpawned&&(this.time>55||enemyBases.some(e=>e.hp<e.maxHp*.7)||!enemyBases.length))this.spawnBoss(6);
  const finalAlive=this.entities.some(e=>e.type==='boss'&&e.name==='Warlord Samurai'&&e.hp>0);
  if(!enemyBases.length&&(this.mission.id!==4||(this.samuraiSpawned&&!finalAlive))){this.phase='victory';this.emit('victory');}
  if(!this.entities.some(e=>e.type==='base'&&e.team>0&&e.hp>0)){this.phase='defeat';this.reason='Your headquarters have fallen.';this.emit('defeat');}
  // Bound debris only. A large army must never evict a live headquarters.
  const wrecks=this.entities.filter(e=>e.hp<=0&&this.time-(e.deadAt??0)<6).slice(-60);
  this.entities=this.entities.filter(e=>e.hp>0).concat(wrecks);
  this.updateCamera(dt);
 }
 updateCamera(dt){
  const p=this.player;
  const camX=clamp(p.x-400,0,WORLD_WIDTH-1024);
  // Track the occupied front, never the jump arc. The launch surface remains visible.
  const anchor=this.ground(p.x,p.lane)-450;
  this.camera.x+=(camX-this.camera.x)*Math.min(1,dt*7);
  this.camera.y+=(anchor-this.camera.y)*Math.min(1,dt*5);
  this.camera.y=clamp(this.camera.y,p.y-525,p.y-p.h-24);
 }
 canEngage(e,t){
  if(!t||t.hp<=0||t.team===e.team)return false;
  const dx=Math.max(0,Math.abs(t.x-e.x)-t.w*.4),dy=(t.y-t.h*.5)-(e.y-e.h*.5);
  const stationary=e.type==='base'||e.type==='turret';
  if(!e.air&&t.lane!==e.lane&&!t.air)return false;
  if(t.air&&!e.air&&!stationary&&![2,8].includes(e.unitIndex))return false;
  if(e.melee&&Math.abs(dy)>70)return false;
  return Math.hypot(dx,dy)<=e.range;
 }
 updateEntity(e,targets,dt){
  e.cooldown-=dt;e.flash=Math.max(0,e.flash-dt);e.frame+=dt*9;e.vx=0;
  const stationary=e.type==='turret'||e.type==='base';
  let target=null,best=Infinity;
  for(const t of targets){if(!this.canEngage(e,t))continue;const d=Math.hypot(t.x-e.x,(t.y-t.h*.5)-(e.y-e.h*.5));if(d<best){best=d;target=t;}}
  if(e.attack){
   e.attack.timer-=dt;
   if(e.attack.timer<=0){
    // A burst is aimed once. Moving after the wind-up lets the player dodge it.
    this.fireEntity(e,e.attack.target,e.attack.angle,e.attack.shot);
    e.attack.shot++;e.attack.remaining--;
    if(e.attack.remaining<=0){e.attack=null;e.cooldown=e.rate;}else e.attack.timer=e.burstGap||.13;
   }
  }else if(target){
   e.facing=target.x>=e.x?1:-1;
   if(e.cooldown<=0){
    if(e.melee){this.fireEntity(e,target);e.cooldown=e.rate;}
    else{const m=this.muzzle(e);const angle=Math.atan2(target.y-target.h*.62-m.y,target.x-m.x);
     e.attack={angle,target:{x:target.x,y:target.y,w:target.w,h:target.h},remaining:e.burstCount||(e.type==='boss'?5:e.splash?1:3),shot:0,timer:e.windupTime||(e.type==='boss'?.65:.24)};
     e.aim=angle;
    }
   }
  }else if(!stationary){e.vx=e.speed*e.team;e.x+=e.vx*dt;}
  if(!stationary){
   // Aircraft move through firing passes instead of permanently sitting over the commando.
   if(e.air&&target){e.vx=Math.sin(this.time*.9+e.id)*e.speed*.65;e.x+=e.vx*dt;}
   const goal=this.ground(e.x,e.lane)-(e.air?180+Math.sin(this.time*1.25+e.id)*20:0);
   e.y+=clamp(goal-e.y,-220*dt,220*dt);
   if(e.x<-140||e.x>WORLD_WIDTH+140)e.hp=0;
  }
 }
 muzzle(e){return {x:e.x+e.facing*e.w*.34,y:e.y-e.h*(e.type==='turret'?.82:e.air?.55:.57)};}

 updatePlayer(dt,input){
  const p=this.player;p.cooldown-=dt;p.invulnerable=Math.max(0,p.invulnerable-dt);p.flash=Math.max(0,p.flash-dt);p.drop=Math.max(0,p.drop-dt);
  if(!p.alive){this.respawnTimer-=dt;if(this.respawnTimer<=0){if(this.lives<=0){this.phase='defeat';this.reason='Your commando is out of lives.';this.emit('defeat');}else{const base=this.entities.find(e=>e.type==='base'&&e.team>0&&e.hp>0);p.x=base?base.x+125:200;p.lane=base?.lane||0;p.y=this.ground(p.x,p.lane);p.hp=p.maxHp;p.alive=true;p.grounded=true;p.invulnerable=3;p.vx=p.vy=0;for(const id of this.loadout.filter(Boolean))this.ammo[id]=Number.isFinite(WEAPON_MAP[id].ammo)?Math.max(this.ammo[id]||0,Math.ceil(WEAPON_MAP[id].ammo*.35)):Infinity;this.emit('respawn');}}return;}
  p.crouch=!!input.down&&p.grounded;const dir=(input.right?1:0)-(input.left?1:0);const speed=p.crouch?75:230;
  p.vx+=(dir*speed-p.vx)*Math.min(1,dt*(dir?13:18));const oldX=p.x;p.x=clamp(p.x+p.vx*dt,145,WORLD_WIDTH-115);
  if(input.jump&&p.grounded){p.vy=p.lane<this.mission.lanes-1?-825:-670;p.jumpStartY=p.y;p.airTime=0;p.drillBoosts=0;p.grounded=false;this.emit('jump');}
  const prevY=p.y;
  if(p.grounded&&p.drop<=0)p.y=this.ground(p.x,p.lane);else{p.airTime=(p.airTime||0)+dt;p.vy+=GRAVITY*dt;p.y+=p.vy*dt;
   if(p.vy>=0&&p.drop<=0){for(let lane=this.mission.lanes-1;lane>=0;lane--){const y=this.ground(p.x,lane);if(prevY<=y+3&&p.y>=y){p.y=y;p.vy=0;p.grounded=true;p.lane=lane;break;}}}
  }
  if(p.y>1000){p.y=this.ground(p.x);p.lane=0;p.grounded=true;p.vy=0;}
  if(input.aimX!==undefined){p.facing=input.aimX>=p.x?1:-1;p.aim=Math.atan2(input.aimY-(p.y-(p.crouch?27:43)),input.aimX-p.x);}else p.aim=p.facing>0?0:Math.PI;
  if(Math.abs(p.x-oldX)>.05)p.frame+=dt*12;else p.frame=0;
  if(input.fire&&p.cooldown<=0)this.firePlayer();
 }
 updateSpawns(dt){
  this.enemyTimer-=dt;this.bossTimer-=dt;
  const bases=this.entities.filter(e=>e.type==='base'&&e.team<0&&e.hp>0);
  if(this.enemyTimer<=0&&bases.length){
   const formations=ENEMY_FORMATIONS[this.mission.id],formation=formations[this.wave%formations.length];
   const escalation=1+Math.min(.65,Math.floor(this.wave/8)*.12);
   // Enemy waves use the same cumulative tiers, shared across surviving fronts.
   const tier=Math.max(...formation);let ordinal=0;
   for(let index=tier;index>=0;index--)for(let i=0;i<UNITS[index].count;i++){
    const base=bases[(this.wave+ordinal++)%bases.length];
    if(this.entities.filter(e=>e.type==='unit'&&e.team<0&&e.lane===base.lane&&e.hp>0).length>=36)continue;
    const e=this.spawnUnit(index,-1,base.lane,WORLD_WIDTH-225+i*36+(index%3)*18);e.hp*=escalation;e.maxHp=e.hp;
   }
   if(this.mission.id>0&&this.wave%2===1){const base=bases[this.wave%bases.length];this.spawnEnemyVariant((this.wave+base.lane)%ENEMIES.length,base.lane,WORLD_WIDTH-330);}
   this.wave++;
   this.enemyTimer=Math.max(22,30-this.mission.id*.75-Math.floor(this.wave/8))*this.difficulty.wave;
   if(this.wave%8===0){this.banner={text:'ENEMY ARMY REINFORCED',detail:'ARMORED FORMATIONS INBOUND',t:2.5};this.emit('warning');}
  }
  if(this.bossTimer<=0&&bases.length&&this.bossCursor<this.mission.bosses.length){const index=this.mission.bosses[this.bossCursor++];if(index!==6||!this.samuraiSpawned)this.spawnBoss(index,bases[(this.bossCursor-1)%bases.length].lane);this.bossTimer=this.mission.id<2?95:80;}
 }
 nextWeaponReward(){
  const rare=['lester','precision','driller','terminator'].slice(0,Math.min(4,this.mission.id+1));
  const pool=[...this.mission.loadout.slice(2),...rare];
  return pool.find(id=>!this.loadout.includes(id)&&!this.pickups.some(p=>p.type==='weapon'&&p.weapon===id))||pool[this.weaponDrops%pool.length];
 }
 dropWeaponReward(e,special=false){
  const weapon=special?['lester','precision','driller','terminator'][Math.min(3,this.mission.id)]:this.nextWeaponReward();
  this.weaponDrops++;
  this.pickups.push({x:e.x,y:this.ground(e.x,e.lane)-22,type:'weapon',weapon,life:90,delay:.35});
  this.toast('WEAPON DROP',e.x,e.y-e.h-35,'#ffe790');
 }
 collectWeapon(id){
  if(!WEAPON_MAP[id])return;
  let slot=this.loadout.indexOf(id);
  if(slot<0){slot=this.loadout.findIndex((value,i)=>i>=2&&!value);if(slot<0)slot=this.weaponSlot>=2?this.weaponSlot:5;this.loadout[slot]=id;}
  this.weaponSlot=slot;this.ammo[id]=WEAPON_MAP[id].ammo;this.stats.weaponsCollected++;
  this.toast(WEAPON_MAP[id].name.toUpperCase());this.emit('switch');
 }
 firePlayer(){
  const p=this.player,w=this.weapon;if(this.ammo[w.id]<=0){p.cooldown=.25;this.emit('empty');return;}
  p.cooldown=w.rate;if(Number.isFinite(this.ammo[w.id]))this.ammo[w.id]--;
  const x=p.x+Math.cos(p.aim)*31,y=p.y-(p.crouch?27:43)+Math.sin(p.aim)*31;p.flash=.065;
  if(w.kind==='melee'||w.kind==='drill'){
   for(const e of this.entities)if(e.hp>0&&e.team<0&&Math.abs(e.x-p.x)<w.range+e.w*.35&&Math.abs((e.y-e.h*.4)-(p.y-30))<100&&(e.x-p.x)*p.facing>-15){this.hit(e,w.damage,{team:1,kind:w.kind,structure:w.structure,shooter:'player'});this.spark(e.x,e.y-e.h*.45,'#f1d875',7);}
   if(w.kind==='drill'&&!p.grounded&&(p.drillBoosts||0)<2){p.vy-=100;p.drillBoosts=(p.drillBoosts||0)+1;}this.emit(w.kind);return;
  }
  for(let i=0;i<w.pellets;i++){const off=w.pellets>1?(i/(w.pellets-1)-.5)*w.spread:this.random()*w.spread-w.spread*.5;const a=p.aim+off;this.addBullet({x,y,angle:a,speed:w.speed,team:1,damage:w.damage,kind:w.kind,weapon:w.id,splash:w.splash||0,gravity:w.gravity||0,range:w.range,pierce:w.pierce||0,homing:w.homing||false,structure:w.structure,shooter:'player'});}
  if(w.kind==='hybrid'&&this.ammo[w.id]%9===0)this.addBullet({x,y,angle:p.aim,speed:640,team:1,damage:170,kind:'rocket',splash:85,range:540,structure:1,shooter:'player'});
  this.emit('shot',{kind:w.kind,player:true});
 }
 addBullet({x,y,angle,speed,range=500,...properties}){
  const b={x,y,px:x,py:y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,range,travel:0,life:Math.max(.1,range/speed+1),age:0,hitIds:[],damagedIds:[],trail:[],r:3,...properties};
  this.bullets.push(b);return b;
 }
 fireEntity(e,target,lockedAngle=null,shot=0){
  if(e.melee){if(this.canEngage(e,target)){e.flash=.16;this.hit(target,e.damage*this.difficulty.damage,{team:e.team,kind:'melee',shooter:e.type});this.spark(target.x,target.y-target.h*.55,'#f0d8b0',5);if(Math.abs(e.x-this.player.x)<500)this.emit('melee');}return;}
  const {x,y}=this.muzzle(e);
  let a=lockedAngle??Math.atan2(target.y-target.h*.62-y,target.x-x);
  let kind=e.attackKind||(e.name==='Hell Bearer'?'flame':e.splash?'rocket':e.type==='boss'?'orb':e.sprite>=2?'heavy-bullet':WEAPON_MAP[e.weapon]?.kind||'rifle');
  let speed=kind==='cannon'?440:kind==='rocket'?360:kind==='orb'?245:kind==='flame'?340:570;
  let splash=e.splash||0;
  if(e.name==='Armored Helicopter'){kind='heavy-bullet';a+=(shot-2)*.11;speed=370;}
  if(e.name==='Machinegun Robot'){kind='plasma';a+=(shot-2)*.065;speed=400;}
  if(e.name==='Crabocolypse'){kind='orb';a+=(shot-2)*.15;speed=270;splash=25;}
  if(e.name==='Hell Bearer'){kind='flame';a+=(shot-2)*.09;splash=26;}
  if(e.name==='Warlord Samurai'){kind='orb';a+=(shot-2)*.16;speed=250;splash=0;}
  a+=(this.random()-.5)*(e.type==='turret'?.025:.055);
  e.flash=.09;
  const damage=e.damage*(e.team<0?this.difficulty.damage:1),range=e.range+e.w*.25;
  this.addBullet({x,y,angle:a,speed,range,team:e.team,damage,kind,splash,structure:['rocket','cannon','orb'].includes(kind)?1:kind==='flame'?.4:.24,shooter:e.type,homing:false});
  if(e.unitIndex===10){this.addBullet({x,y,angle:Math.PI/2+e.team*.12,speed:120,range:420,gravity:410,team:e.team,damage:e.damage,kind:'bomb',splash:100,structure:1,shooter:e.type,homing:false});}
  if(e.radial&&shot===4){for(let i=0;i<12;i++)this.addBullet({x,y,angle:i*Math.PI/6,speed:190,range:630,team:-1,damage:42,kind:'orb',shooter:'boss',homing:false,structure:.6});}
  if(Math.abs(e.x-this.player.x)<700)this.emit('shot',{kind,player:false});
 }
 hit(e,amount,shot){
  // Vehicle shells use larger numbers for vehicle combat; the commando takes a survivable blast hit.
  if(e.type==='player')amount=Math.min(amount,65+this.mission.id*8)*.4;
  else if(e.type==='base'||e.type==='turret')amount*=shot.structure??.22;
  else if(e.type!=='player'&&e.sprite>=2&&['pistol','rifle','shotgun','heavy-bullet'].includes(shot.kind))amount*=.62;
  return this.damage(e,amount,shot.team,shot.shooter);
 }
 updateBullets(dt){
  const targets=this.entities.filter(e=>e.hp>0);if(this.player.alive)targets.push(this.player);
  for(const b of this.bullets){
   if(b.life<=0)continue;
   b.life-=dt;b.age=(b.age||0)+dt;b.px=b.x;b.py=b.y;
   // Homing is exclusive to the player's C25. No enemy projectile can retarget.
   if(b.homing&&b.team===1){const target=targets.filter(e=>e.team!==b.team&&e.hp>0&&(e.x-b.x)*b.vx>0&&Math.hypot(e.x-b.x,e.y-e.h*.5-b.y)<520).sort((a,c)=>Math.hypot(a.x-b.x,a.y-a.h*.5-b.y)-Math.hypot(c.x-b.x,c.y-c.h*.5-b.y))[0];if(target){const speed=Math.hypot(b.vx,b.vy),angle=Math.atan2(target.y-target.h*.5-b.y,target.x-b.x);b.vx+=(Math.cos(angle)*speed-b.vx)*dt*3;b.vy+=(Math.sin(angle)*speed-b.vy)*dt*3;}}
   b.vy+=(b.gravity||0)*dt;
   const distance=Math.hypot(b.vx,b.vy)*dt,remaining=(b.range??1000)-(b.travel||0),fraction=distance>0?Math.min(1,Math.max(0,remaining)/distance):0;
   b.x+=b.vx*dt*fraction;b.y+=b.vy*dt*fraction;b.travel=(b.travel||0)+distance*fraction;
   if(b.trail){b.trail.push({x:b.x,y:b.y});if(b.trail.length>9)b.trail.shift();}
   if(['rocket','shell','flame','bomb'].includes(b.kind)){const life=b.kind==='rocket'?.36:.2;this.particles.push({x:b.x,y:b.y,vx:(this.random()-.5)*18,vy:-16,life,max:life,r:b.kind==='flame'?8:3,color:b.kind==='rocket'?'#c3c6b6':'#eda258',smoke:b.kind==='rocket'});}
   const hits=[];
   for(const e of targets){if(e.team===b.team||e.hp<=0||b.hitIds.includes(e.id))continue;const h=e.type==='player'&&e.crouch?36:e.h;const t=segmentHit(b.px,b.py,b.x,b.y,e.x-e.w*.42,e.y-h,e.x+e.w*.42,e.y);if(t!==false)hits.push({e,t});}
   hits.sort((a,c)=>a.t-c.t);
   for(const {e,t} of hits){
    const x=b.px+(b.x-b.px)*t,y=b.py+(b.y-b.py)*t;
    if(b.splash){this.explode(x,y,b.splash,b.damage,b.team,b.kind==='flame',b);b.hitIds.push(e.id);if(!b.pierce||b.hitIds.length>=b.pierce){b.life=0;break;}continue;}
    this.hit(e,b.damage,b);b.hitIds.push(e.id);this.spark(x,y,e.sprite>=2||e.type==='turret'?'#e7eef6':b.team>0?'#ffd866':'#e59053',4);
    if(!b.pierce||b.hitIds.length>=b.pierce){b.life=0;break;}
   }
   if(['grenade','bomb'].includes(b.kind)&&b.life>0){for(let lane=this.mission.lanes-1;lane>=0;lane--){const y=this.ground(b.x,lane);if(b.vy>0&&b.py<=y&&b.y>=y){this.explode(b.x,y-5,b.splash||80,b.damage,b.team,false,b);b.life=0;break;}}}
   if(b.travel>=(b.range??1000)||b.x<-100||b.x>WORLD_WIDTH+100||b.y>1100||b.y<-400)b.life=0;
  }
  this.bullets=this.bullets.filter(b=>b.life>0).slice(-700);
 }
 damage(e,amount,team,shooter='player'){
  if(e.hp<=0||e.team===team)return 0;
  if(e.type==='player'&&(!e.alive||e.invulnerable>0))return 0;
  const dealt=Math.min(e.hp,amount);e.hp-=dealt;e.flash=.09;
  if(e.type==='player'){e.invulnerable=this.difficulty.hitGrace;this.emit('hurt');this.screenShake=Math.max(this.screenShake,1.8);}
  if(team>0){const earned=dealt*.35*this.difficulty.income*(shooter==='player'?1:.25);this.money+=earned;this.stats.earned+=earned;this.stats.damage+=dealt;if(shooter==='player')this.stats.playerDamage+=dealt;else if(shooter==='unit')this.stats.armyDamage+=dealt;else this.stats.defenseDamage+=dealt;this.score+=Math.floor(dealt*2);}
  if(e.hp<=0){e.deadAt=this.time;this.spark(e.x,e.y-e.h*.45,e.type==='unit'&&e.sprite<0?'#e4b087':'#f8c15a',18);this.emit(e.type==='player'?'death':'explosion',{large:e.type==='boss'||e.type==='base'});
   if(e.type==='player'){e.alive=false;this.lives--;this.respawnTimer=2;this.toast('COMMANDO DOWN',e.x,e.y-110,'#ffb391');return dealt;}
   this.screenShake=Math.max(this.screenShake,e.type==='base'||e.type==='boss'?8:2);
   if(team>0){this.stats.kills++;const bounty=e.type==='boss'?12000:e.type==='base'?8500:e.type==='turret'?1800:Math.round(e.maxHp*.28);this.money+=bounty;this.score+=bounty;this.stats.earned+=bounty;this.toast('+'+bounty,e.x,e.y-e.h);if(this.random()<.36||e.type==='turret')this.pickups.push({x:e.x-24,y:this.ground(e.x,e.lane)-19,type:this.random()<.4?'health':'ammo',life:65});
    this.rewardKills++;
    if(['turret','base','boss'].includes(e.type)){this.pickups.push({x:e.x-46,y:this.ground(e.x,e.lane)-19,type:'health',life:90},{x:e.x+38,y:this.ground(e.x,e.lane)-19,type:'ammo',life:90});}
    if(e.type==='boss')this.dropWeaponReward(e,true);
    else if(e.type==='turret'||e.type==='base'||this.rewardKills%4===0||e.unitIndex>=5&&this.random()<.45)this.dropWeaponReward(e);
   }

   if(e.type==='base')this.banner={text:e.team<0?'ENEMY HQ DESTROYED':'ALLIED HQ LOST',detail:`FRONT ${e.lane+1}`,t:2.5};
  }return dealt;
 }
 explode(x,y,r,damage,team,small=false,shot={team,kind:'rocket',structure:1,shooter:'player'}){
  for(const e of [...this.entities,this.player]){if(e.hp<=0||e.team===team||shot.damagedIds?.includes(e.id))continue;const dx=Math.max(0,Math.abs(e.x-x)-e.w*.4),dy=Math.max(e.y-e.h-y,0,y-e.y);const d=Math.hypot(dx,dy);if(d<r){this.hit(e,damage*(.35+.65*(1-d/r)),shot);shot.damagedIds?.push(e.id);}}
  this.particles.push({x,y,vx:0,vy:0,life:small?.15:.42,max:small?.15:.42,r:r*.68,color:small?'#ff9f32':'#ffd57e',blast:true});if(!small){this.spark(x,y,'#f29b3e',10);if(Math.abs(x-this.player.x)<750){this.screenShake=Math.max(this.screenShake,2.5);this.emit('explosion',{large:false});}}
 }
 spark(x,y,color,count){for(let i=0;i<count;i++){const life=.2+this.random()*.5;this.particles.push({x,y,vx:(this.random()-.5)*180,vy:-this.random()*140,life,max:life,r:2+this.random()*4,color});}}
 updatePickups(dt){for(const item of this.pickups){item.life-=dt;item.delay=Math.max(0,(item.delay||0)-dt);if(!this.player.alive||item.delay>0)continue;const p=this.player;if(Math.hypot(p.x-item.x,p.y-24-item.y)>57)continue;
   if(item.type==='health'){p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.4);this.toast('HEALTH +40%',p.x,p.y-75,'#afea9b');}
   else if(item.type==='ammo'){let id=this.weapon.id;if(!Number.isFinite(WEAPON_MAP[id].ammo)||this.ammo[id]>=WEAPON_MAP[id].ammo)id=this.loadout.filter(Boolean).find(w=>Number.isFinite(WEAPON_MAP[w].ammo)&&this.ammo[w]<WEAPON_MAP[w].ammo)||this.weapon.id;this.ammo[id]=WEAPON_MAP[id].ammo;this.toast('AMMO REPLENISHED');}
   else this.collectWeapon(item.weapon);
   item.life=0;this.emit('pickup');
  }this.pickups=this.pickups.filter(i=>i.life>0);}
 updateEffects(dt){for(const p of this.particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(!p.blast)p.vy+=100*dt;}this.particles=this.particles.filter(p=>p.life>0).slice(-500);for(const t of this.texts){t.life-=dt;t.y-=22*dt;}this.texts=this.texts.filter(t=>t.life>0);}
 snapshot(){return {phase:this.phase,mission:this.mission.id,time:Math.round(this.time*10)/10,money:Math.floor(this.money||0),player:{x:Math.round(this.player?.x||0),y:Math.round(this.player?.y||0),hp:Math.round(this.player?.hp||0),lane:this.player?.lane,weapon:this.weapon?.name},alliedHQ:this.entities.filter(e=>e.type==='base'&&e.team>0&&e.hp>0).length,enemyHQ:this.entities.filter(e=>e.type==='base'&&e.team<0&&e.hp>0).length,allies:this.entities.filter(e=>e.type==='unit'&&e.team>0&&e.hp>0).length,enemies:this.entities.filter(e=>e.team<0&&e.hp>0).length,loadout:(this.loadout||[]).map(id=>id?WEAPON_MAP[id].name:null),wave:this.wave,reinforcements:this.deploymentPreview(),...this.stats};}
}
