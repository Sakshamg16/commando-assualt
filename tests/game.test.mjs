import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,segmentHit} from '../dist/simulation.js';
import {MISSIONS,UNITS,WEAPONS,WEAPON_MAP,VIEW} from '../dist/data.js';
const step=(g,n,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input);};
test('all five missions create the correct fronts, funds, HQs, barbettes and weapons',()=>{for(const m of MISSIONS){const g=new Game().start(m.id);assert.equal(g.money,m.money);for(const team of [1,-1]){assert.equal(g.entities.filter(e=>e.type==='base'&&e.team===team).length,m.lanes);assert.equal(g.entities.filter(e=>e.type==='turret'&&e.team===team).length,m.lanes*4);}assert.deepEqual(g.loadout,['knife',...m.loadout.slice(0,2),null,null,null]);}});
test('each reinforcement tier deploys every highlighted cohort for one wave price',()=>{for(let i=0;i<UNITS.length;i++){const g=new Game().start(2);g.money=UNITS[i].cost;const preview=g.deploymentPreview();assert.equal(preview.tier,i);assert.equal(g.dispatch(),true);assert.equal(g.money,0);const allies=g.entities.filter(e=>e.team>0&&e.type==='unit');assert.equal(allies.length,preview.units);for(let type=0;type<=i;type++)assert.equal(allies.filter(e=>e.unitIndex===type).length,UNITS[type].count);assert.equal(allies.some(e=>e.unitIndex>i),false);assert.ok(new Set(allies.map(e=>e.lane)).size>=2);assert.equal(g.stats.deployments,1);assert.equal(g.stats.unitsDeployed,preview.units);assert.equal(g.dispatch(i),false);}});
test('deployment rejects insufficient funds without mutating the battle',()=>{const g=new Game().start();g.money=999;const n=g.entities.length;assert.equal(g.dispatch(0),false);assert.equal(g.money,999);assert.equal(g.entities.length,n);});

test('manual tier selection highlights and sends its full wave without spending on higher tiers',()=>{
 const g=new Game().start();g.money=75000;g.selectedUnit=2;assert.deepEqual(g.deploymentPreview(),{tier:2,cost:7500,types:3,units:9,affordable:true});
 assert.equal(g.dispatch(),true);assert.equal(g.money,67500);assert.equal(g.entities.filter(e=>e.team>0&&e.type==='unit').length,9);
 g.money=7000;assert.equal(g.deploymentPreview().affordable,false);
});
test('movement follows slopes, jumping reaches upper platforms and drop descends one floor',()=>{const a=new Game().start(0);step(a,60,{right:true});assert.ok(a.player.x>400);assert.ok(Math.abs(a.player.y-a.ground(a.player.x))<.01);const g=new Game().start(2);step(g,1,{jump:true});step(g,90);assert.equal(g.player.lane,1);assert.equal(g.player.grounded,true);g.dropDown();step(g,80);assert.equal(g.player.lane,0);assert.equal(g.player.grounded,true);});
test('swept collision catches fast bullets without tunneling',()=>{assert.ok(segmentHit(0,5,1000,5,100,0,110,10)!==false);assert.equal(segmentHit(0,15,1000,15,100,0,110,10),false);});
test('all weapons have distinct usable data, consume ammo and damage a hostile target',()=>{assert.equal(WEAPONS.length,24);for(const w of WEAPONS){const g=new Game().start();g.entities=[];g.loadout=['knife',w.id];g.weaponSlot=1;g.ammo[w.id]=w.ammo;const target=g.spawnUnit(7,-1,0,g.player.x+(w.range&&w.range<150?48:180));target.speed=0;target.range=0;target.hp=target.maxHp=100000;g.player.aim=Math.atan2(target.y-43-(g.player.y-43),target.x-g.player.x);g.firePlayer();for(let i=0;i<90;i++)g.updateBullets(1/60);assert.ok(target.hp<100000,`${w.id} should deal damage`);if(Number.isFinite(w.ammo))assert.equal(g.ammo[w.id],w.ammo-1);}});
test('friendly fire is ignored; hostile damage and respawn consume a life',()=>{const g=new Game().start();const p=g.player;p.invulnerable=0;const hp=p.hp;g.damage(p,40,1);assert.equal(p.hp,hp);g.damage(p,hp+1,-1);assert.equal(g.lives,2);assert.equal(p.alive,false);step(g,125);assert.equal(p.alive,true);assert.equal(p.hp,p.maxHp);});
test('ammo and health supplies apply; special weapons replace a non-default slot',()=>{const g=new Game().start();g.player.hp=100;g.ammo[g.weapon.id]=0;g.pickups=[{x:g.player.x,y:g.player.y-24,type:'ammo',life:2}];g.updatePickups(1/60);assert.equal(g.ammo[g.weapon.id],g.weapon.ammo);g.pickups=[{x:g.player.x,y:g.player.y-24,type:'health',life:2}];g.updatePickups(1/60);assert.ok(g.player.hp>100);g.weaponSlot=0;g.pickups=[{x:g.player.x,y:g.player.y-24,type:'weapon',weapon:'terminator',life:2}];g.updatePickups(1/60);assert.equal(g.weapon.id,'terminator');assert.equal(g.loadout[0],'knife');assert.equal(g.ammo.terminator,750);});
test('victory requires every enemy HQ; final battle also requires the Samurai',()=>{for(let i=0;i<5;i++){const g=new Game().start(i);const bases=g.entities.filter(e=>e.type==='base'&&e.team<0);for(const b of bases.slice(1))b.hp=0;step(g,1);assert.equal(g.phase,'playing');bases[0].hp=0;step(g,1);if(i===4){assert.equal(g.phase,'playing');assert.equal(g.samuraiSpawned,true);for(const e of g.entities)if(e.type==='boss')e.hp=0;step(g,1);}assert.equal(g.phase,'victory');}});
test('pause freezes simulation and mission restart resets transient state',()=>{const g=new Game().start();step(g,10);const time=g.time;g.setPause();step(g,50,{right:true});assert.equal(g.time,time);g.start(3);assert.equal(g.mission.id,3);assert.equal(g.time,0);assert.equal(g.money,75000);assert.equal(g.lives,3);});

test('C25 missiles steer toward elevated enemies and Dragon shells penetrate a formation',()=>{
 const homing=new Game().start(3);homing.entities=[];homing.collectWeapon('marrugo');homing.player.aim=0;
 const aircraft=homing.spawnUnit(9,-1,0,610);aircraft.y=homing.player.y-135;aircraft.hp=aircraft.maxHp=10000;
 homing.firePlayer();for(let i=0;i<135;i++)homing.updateBullets(1/60);
 assert.ok(aircraft.hp<aircraft.maxHp,'tracking missiles should intercept an elevated target');
 const piercing=new Game().start(3);piercing.entities=[];piercing.collectWeapon('dragon');piercing.player.aim=0;
 const column=[470,680,890].map(x=>{const e=piercing.spawnUnit(7,-1,0,x);e.hp=e.maxHp=10000;return e;});
 piercing.firePlayer();for(let i=0;i<90;i++)piercing.updateBullets(1/60);
 assert.ok(column.every(e=>e.hp<e.maxHp),'one shell should pass through multiple armored targets');
});

test('special melee enemies close the distance and attack while ranged officers fire projectiles',()=>{
 const g=new Game().start(2);g.player.invulnerable=0;
 const boxer=g.spawnEnemyVariant(5,0,g.player.x+95);const officer=g.spawnEnemyVariant(1,0,g.player.x+260);
 const before=boxer.x,hp=g.player.hp;g.entities=[boxer,officer,...g.entities.filter(e=>e.type==='base')];
 step(g,60);assert.ok(boxer.x<before,'melee fighters must approach targets');assert.ok(g.player.hp<hp,'nearby melee attacks must deal damage');
 assert.ok(g.events.some(e=>e.type==='shot'),'officers must use ranged attacks');
 assert.ok(g.entities.every(e=>Number.isFinite(e.hp)&&Number.isFinite(e.x)));
});

test('the player and landing surface stay visible throughout a jump on every front',()=>{
 for(let mission=0;mission<5;mission++)for(let lane=0;lane<MISSIONS[mission].lanes;lane++){
  const g=new Game().start(mission);g.player.x=1300;g.player.lane=lane;g.player.y=g.ground(1300,lane);g.camera.y=g.player.y-450;
  for(let frame=0;frame<100;frame++){
   g.updatePlayer(1/60,{jump:frame===0});g.updateCamera(1/60);
   const head=g.player.y-g.player.h-g.camera.y+VIEW.top,feet=g.player.y-g.camera.y+VIEW.top;
   const floor=g.ground(g.player.x,g.player.lane)-g.camera.y+VIEW.top;
   assert.ok(head>=VIEW.top&&feet<VIEW.bottom,`mission ${mission+1}, lane ${lane}, frame ${frame}: player visible`);
   assert.ok(floor>=VIEW.top&&floor<VIEW.bottom,`mission ${mission+1}: landing surface visible`);
  }
 }
});

test('basic guns cannot damage towers from outside their return-fire range',()=>{
 const g=new Game().start();const turret=g.entities.find(e=>e.type==='turret'&&e.team<0);g.entities=[turret];
 g.player.x=turret.x-760;g.player.y=g.ground(g.player.x);g.player.aim=Math.atan2(turret.y-70-(g.player.y-43),turret.x-g.player.x);
 assert.equal(g.canEngage(turret,g.player),false);const hp=turret.hp;
 for(let f=0;f<240;f++){if(f%6===0)g.firePlayer();g.updateBullets(1/60);}assert.equal(turret.hp,hp);
 g.player.x=turret.x-380;g.player.y=g.ground(g.player.x);assert.equal(g.canEngage(turret,g.player),true);
 assert.ok(turret.maxHp>=6200);assert.ok(new Game().start(4).entities.find(e=>e.type==='base'&&e.team<0).maxHp>=45000);
});

test('enemy bullets never home and wind-up fixes the burst aim before the player dodges',()=>{
 const g=new Game().start();const e=g.spawnBoss(0);e.x=g.player.x+320;e.y=g.player.y-140;e.cooldown=0;g.entities=[e];
 g.updateEntity(e,[g.player],1/60);assert.ok(e.attack);const locked=e.attack.angle;
 g.player.x-=200;g.player.y-=100;
 for(let n=0;n<48;n++)g.updateEntity(e,[g.player],1/60);
 assert.equal(e.attack.angle,locked);assert.ok(g.bullets.length>0);
 const b=g.bullets[0],vx=b.vx,vy=b.vy;g.player.x+=450;g.updateBullets(.02);
 assert.equal(b.vx,vx);assert.equal(b.vy,vy);assert.equal(b.homing,false);
 const far={...g.player,x:e.x-1800};assert.equal(g.canEngage(e,far),false);
});

test('kill rewards are collected into a bounded inventory and switching skips empty slots',()=>{
 const g=new Game().start();assert.equal(g.loadout.filter(Boolean).length,3);
 g.selectWeapon(2);g.switchWeapon(1);assert.equal(g.weapon.id,'knife');g.switchWeapon(-1);assert.equal(g.weapon.id,'sg200');
 const turret=g.entities.find(e=>e.type==='turret'&&e.team<0);g.damage(turret,turret.hp,1);const prize=g.pickups.find(p=>p.type==='weapon');assert.ok(prize);assert.equal(g.loadout.includes(prize.weapon),false);
 g.player.x=prize.x;g.player.y=g.ground(prize.x,0);g.updatePickups(.4);assert.ok(g.loadout.includes(prize.weapon));
 for(const id of ['nayberg','alx','lester','precision','terminator'])g.collectWeapon(id);
 assert.equal(g.loadout.length,6);assert.equal(g.loadout[0],'knife');assert.equal(g.loadout[1],'barreti');assert.equal(g.weapon.id,'terminator');
 const count=g.loadout.filter(Boolean).length;g.collectWeapon('terminator');assert.equal(g.loadout.filter(Boolean).length,count);
});

test('early enemy waves include motorbikes and armor; later missions include aircraft',()=>{
 for(let mission=0;mission<5;mission++){
  const g=new Game().start(mission);const seen=new Set();
  for(let wave=0;wave<8;wave++){g.enemyTimer=0;g.updateSpawns(1/60);for(const e of g.entities)if(e.team<0&&e.type==='unit')seen.add(e.unitIndex);g.entities=g.entities.filter(e=>e.type==='base'||e.type==='turret');}
  assert.ok(seen.has(4),'motorbikes must appear');assert.ok(seen.has(6)||seen.has(7),'tanks must appear');
  if(mission>=2)assert.ok(seen.has(9)||seen.has(10),'aircraft must appear');
 }
});

test('explosive penetration does not repeatedly damage the same neighboring tower',()=>{
 const g=new Game().start(3);g.entities=[];g.collectWeapon('dragon');g.player.aim=0;
 const targets=[440,550,660].map(x=>({id:g.nextId++,type:'turret',team:-1,x,y:g.player.y,w:60,h:120,hp:50000,maxHp:50000,lane:0}));g.entities=targets;g.firePlayer();
 for(let i=0;i<100;i++)g.updateBullets(1/60);
 for(const target of targets){assert.ok(target.hp<50000);assert.ok(50000-target.hp<=WEAPON_MAP.dragon.damage,'one shell can only damage each target once');}
});

test('sustained drill fire cannot lift the commando and ground out of view',()=>{
 for(let mission=0;mission<5;mission++){
  const g=new Game().start(mission);g.collectWeapon('driller');g.player.x=1300;g.player.y=g.ground(1300);g.camera.y=g.player.y-450;
  for(let frame=0;frame<240;frame++){
   g.updatePlayer(1/60,{jump:frame===0,fire:true});g.updateCamera(1/60);
   assert.ok(g.player.y-g.player.h-g.camera.y>=0);
   assert.ok(g.ground(g.player.x,g.player.lane)-g.camera.y<VIEW.bottom-VIEW.top);
  }
  assert.equal(g.player.grounded,true);assert.equal(g.player.drillBoosts,2);
 }
});

test('crouching avoids a committed horizontal burst and towers respect the occupied front',()=>{
 const g=new Game().start(2);g.random=()=>.5;const p=g.player;p.invulnerable=0;
 const enemy=g.spawnUnit(0,-1,0,p.x+280);g.entities=[enemy];
 g.fireEntity(enemy,p);p.crouch=true;const hp=p.hp;
 for(let frame=0;frame<60;frame++)g.updateBullets(1/60);
 assert.equal(p.hp,hp);
 const tower={...enemy,type:'turret',range:610,lane:1,y:g.ground(enemy.x,1)};
 assert.equal(g.canEngage(tower,p),false);p.lane=1;p.y=g.ground(p.x,1);assert.equal(g.canEngage(tower,p),true);
});

test('enemy formations share a wave across fronts instead of multiplying it by floor count',()=>{
 const g=new Game().start(2);g.entities=g.entities.filter(e=>e.type==='base'||e.type==='turret');g.enemyTimer=0;
 g.updateSpawns(1/60);const units=g.entities.filter(e=>e.type==='unit');
 assert.equal(units.length,6);assert.equal(new Set(units.map(e=>e.lane)).size,3);
});

test('large deployed armies do not remove live headquarters during debris cleanup',()=>{
 const g=new Game().start();const bases=g.entities.filter(e=>e.type==='base');
 for(let i=0;i<230;i++)g.spawnUnit(0,1,0,210,{range:0,speed:0});
 step(g,1);assert.ok(bases.every(base=>g.entities.includes(base)));assert.equal(g.phase,'playing');
});
