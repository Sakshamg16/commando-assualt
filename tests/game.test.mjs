import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,segmentHit} from '../dist/simulation.js';
import {MISSIONS,UNITS,WEAPONS,WEAPON_MAP} from '../dist/data.js';
const step=(g,n,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input);};
test('all five missions create the correct fronts, funds, HQs, barbettes and weapons',()=>{for(const m of MISSIONS){const g=new Game().start(m.id);assert.equal(g.money,m.money);for(const team of [1,-1]){assert.equal(g.entities.filter(e=>e.type==='base'&&e.team===team).length,m.lanes);assert.equal(g.entities.filter(e=>e.type==='turret'&&e.team===team).length,m.lanes*4);}assert.deepEqual(g.loadout,['knife',...m.loadout]);}});
test('each of the eleven squads spends its own cost and deploys its advertised cohort across fronts',()=>{for(let i=0;i<UNITS.length;i++){const g=new Game().start(2);g.money=100000;assert.equal(g.dispatch(i),true);assert.equal(g.money,100000-UNITS[i].cost);const allies=g.entities.filter(e=>e.team>0&&e.type==='unit');assert.equal(allies.length,UNITS[i].count);assert.ok(new Set(allies.map(e=>e.lane)).size>=2);assert.equal(g.dispatch(i),false);}});
test('deployment rejects insufficient funds without mutating the battle',()=>{const g=new Game().start();g.money=999;const n=g.entities.length;assert.equal(g.dispatch(0),false);assert.equal(g.money,999);assert.equal(g.entities.length,n);});
test('movement follows slopes, jumping reaches upper platforms and drop descends one floor',()=>{const a=new Game().start(0);step(a,60,{right:true});assert.ok(a.player.x>400);assert.ok(Math.abs(a.player.y-a.ground(a.player.x))<.01);const g=new Game().start(2);step(g,1,{jump:true});step(g,90);assert.equal(g.player.lane,1);assert.equal(g.player.grounded,true);g.dropDown();step(g,80);assert.equal(g.player.lane,0);assert.equal(g.player.grounded,true);});
test('swept collision catches fast bullets without tunneling',()=>{assert.ok(segmentHit(0,5,1000,5,100,0,110,10)!==false);assert.equal(segmentHit(0,15,1000,15,100,0,110,10),false);});
test('all weapons have distinct usable data, consume ammo and damage a hostile target',()=>{assert.equal(WEAPONS.length,24);for(const w of WEAPONS){const g=new Game().start();g.entities=[];g.loadout=['knife',w.id];g.weaponSlot=1;g.ammo[w.id]=w.ammo;const target=g.spawnUnit(7,-1,0,g.player.x+(w.range&&w.range<150?48:180));target.speed=0;target.range=0;target.hp=target.maxHp=100000;g.player.aim=Math.atan2(target.y-43-(g.player.y-43),target.x-g.player.x);g.firePlayer();for(let i=0;i<90;i++)g.updateBullets(1/60);assert.ok(target.hp<100000,`${w.id} should deal damage`);if(Number.isFinite(w.ammo))assert.equal(g.ammo[w.id],w.ammo-1);}});
test('friendly fire is ignored; hostile damage and respawn consume a life',()=>{const g=new Game().start();const p=g.player;p.invulnerable=0;const hp=p.hp;g.damage(p,40,1);assert.equal(p.hp,hp);g.damage(p,hp+1,-1);assert.equal(g.lives,2);assert.equal(p.alive,false);step(g,125);assert.equal(p.alive,true);assert.equal(p.hp,p.maxHp);});
test('ammo and health supplies apply; special weapons replace a non-default slot',()=>{const g=new Game().start();g.player.hp=100;g.ammo[g.weapon.id]=0;g.pickups=[{x:g.player.x,y:g.player.y-24,type:'ammo',life:2}];g.updatePickups(1/60);assert.equal(g.ammo[g.weapon.id],g.weapon.ammo);g.pickups=[{x:g.player.x,y:g.player.y-24,type:'health',life:2}];g.updatePickups(1/60);assert.ok(g.player.hp>100);g.weaponSlot=0;g.pickups=[{x:g.player.x,y:g.player.y-24,type:'weapon',weapon:'terminator',life:2}];g.updatePickups(1/60);assert.equal(g.weapon.id,'terminator');assert.equal(g.loadout[0],'knife');assert.equal(g.ammo.terminator,750);});
test('victory requires every enemy HQ; final battle also requires the Samurai',()=>{for(let i=0;i<5;i++){const g=new Game().start(i);const bases=g.entities.filter(e=>e.type==='base'&&e.team<0);for(const b of bases.slice(1))b.hp=0;step(g,1);assert.equal(g.phase,'playing');bases[0].hp=0;step(g,1);if(i===4){assert.equal(g.phase,'playing');assert.equal(g.samuraiSpawned,true);for(const e of g.entities)if(e.type==='boss')e.hp=0;step(g,1);}assert.equal(g.phase,'victory');}});
test('pause freezes simulation and mission restart resets transient state',()=>{const g=new Game().start();step(g,10);const time=g.time;g.setPause();step(g,50,{right:true});assert.equal(g.time,time);g.start(3);assert.equal(g.mission.id,3);assert.equal(g.time,0);assert.equal(g.money,75000);assert.equal(g.lives,3);});

test('C25 missiles steer toward elevated enemies and Dragon shells penetrate a formation',()=>{
 const homing=new Game().start(3);homing.entities=[];homing.weaponSlot=4;homing.player.aim=0;
 const aircraft=homing.spawnUnit(9,-1,0,610);aircraft.y=homing.player.y-135;aircraft.hp=aircraft.maxHp=10000;
 homing.firePlayer();for(let i=0;i<135;i++)homing.updateBullets(1/60);
 assert.ok(aircraft.hp<aircraft.maxHp,'tracking missiles should intercept an elevated target');
 const piercing=new Game().start(3);piercing.entities=[];piercing.weaponSlot=5;piercing.player.aim=0;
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
