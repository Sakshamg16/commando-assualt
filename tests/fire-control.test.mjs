import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/simulation.js';
import {AudioEngine} from '../dist/audio.js';

const dt=1/60;

// Compare trajectories at the same mark with the same ammunition and RNG.
function targetPractice(mission,seed,burst){
 const g=new Game(seed).start(mission);
 const aimX=g.player.x+350,aimY=g.player.y-80;
 let shots=0,hits=0,resumeAt=0;
 for(let frame=0;frame<1800 && shots<90;frame++){
  g.time+=dt;
  g.updatePlayer(dt,{aimX,aimY,fire:g.time>=resumeAt});
  const bullet=g.bullets.pop();
  if(!bullet)continue;
  const impactY=bullet.y+(aimX-bullet.x)*bullet.vy/bullet.vx;
  if(Math.abs(impactY-aimY)<=4)hits++;
  shots++;
  if(burst && shots%3===0)resumeAt=g.time+.29;
 }
 assert.equal(shots,90);
 return {hits,seconds:g.time};
}

test('three-round bursts put more rounds on a small mark, at a cost in firing time',()=>{
 for(const mission of [0,3]){
  for(const seed of [42,91]){
   const held=targetPractice(mission,seed,false),burst=targetPractice(mission,seed,true);
   assert.equal(burst.hits,90);
   assert.ok(held.hits<burst.hits*.75);
   assert.ok(held.seconds<burst.seconds);
  }
 }
});

test('the first three rifle shots stay tight, sustained spread caps, and accuracy recovers over time',()=>{
 for(const mission of [0,3]){
  const g=new Game().start(mission),w=g.weapon;
  g.random=()=>1; // Select the outer edge of the cone on every round.
  g.player.aim=0;
  const widths=[];
  for(let n=0;n<12;n++){
   g.time+=w.rate;g.firePlayer();
   const b=g.bullets.at(-1);widths.push(2*Math.atan2(b.vy,b.vx));
  }
  for(const width of widths.slice(0,3))assert.ok(Math.abs(width-w.spread)<1e-8);
  assert.ok(widths[3]>widths[2]);
  assert.ok(widths.every(width=>width<=w.sustainedSpread+1e-8));
  assert.ok(Math.abs(widths.at(-1)-w.sustainedSpread)<1e-8);

  g.selectWeapon(1);g.selectWeapon(2);
  const hot=g.playerSpread();
  g.setPause();g.update(dt);assert.equal(g.playerSpread(),hot);g.setPause(false);
  g.selectWeapon(1);g.time+=.23;g.selectWeapon(2);
  assert.ok(g.playerSpread()>w.spread && g.playerSpread()<hot);
  g.time+=.25;assert.equal(g.playerSpread(),w.spread);
  g.ammo[w.id]=0;g.firePlayer();assert.equal(g.rifleLoad(w),0);
  g.ammo[w.id]=12;
  for(let n=0;n<8;n++){g.time+=w.rate;g.firePlayer();}
  assert.ok(g.playerSpread()>w.spread);
  g.start(mission);assert.equal(g.playerSpread(),w.spread);
 }
 const g=new Game().start(2);
 for(let n=0;n<90;n++){g.time+=dt;g.updatePlayer(dt,{fire:true});}
 assert.equal(g.weapon.id,'catcher');
 assert.ok(g.bullets.length>=12);
 assert.equal(g.playerSpread(),g.weapon.spread);
});

function mortarEncounter(){
 const g=new Game(42).start(1);
 const tower=g.entities.find(e=>e.team<0 && e.lane===0 && e.pattern==='mortar');
 tower.x=1400;tower.y=g.ground(tower.x);tower.cooldown=0;
 const tank=g.spawnUnit(6,1,0,810);
 g.entities=[tower,tank];
 g.player.x=807;g.player.y=g.ground(g.player.x);g.player.invulnerable=0;
 return {g,tower,tank};
}

function drawMortarFire(bait){
 const {g,tower,tank}=mortarEncounter(),p=g.player;
 let lock=null;
 const shots=new Set();
 for(let frame=0;frame<300;frame++){
  g.time+=dt;
  g.updatePlayer(dt,{right:bait && frame>0});
  if(tower.attackCycle===0)g.updateEntity(tower,[p,tank],dt);
  if(frame===0)assert.equal(tower.attack.targetId,tank.id);
  if(tower.attack?.mortarLocked){
   if(lock===null)lock=tower.attack.target.x;
   assert.equal(tower.attack.targetId,bait?p.id:tank.id);
   assert.equal(tower.attack.target.x,lock);
  }
  for(const b of g.bullets)shots.add(b);
  g.updateBullets(dt);
 }
 assert.equal(g.events.filter(e=>e.type==='mortarLock').length,1);
 assert.equal(shots.size,tower.burstCount);
 assert.deepEqual([...shots].map(b=>b.impactX),
  Array.from({length:tower.burstCount},(_,shot)=>g.mortarImpactX(tower,{x:lock},shot)));
 assert.ok([...shots].every(b=>b.mortarLocked && !b.homing));
 assert.equal(g.bullets.length,0);
 return {tankDamage:tank.maxHp-tank.hp,playerDamage:p.maxHp-p.hp};
}

test('running ahead of a tank draws a mortar lock and reduces damage to the tank',()=>{
 const hold=drawMortarFire(false),bait=drawMortarFire(true);
 assert.ok(hold.tankDamage>0);
 assert.ok(bait.tankDamage<hold.tankDamage*.5);
 assert.equal(bait.playerDamage,0);
});

test('mortars cancel on lost contact before lock and finish a committed salvo after contact is lost',()=>{
 const {g,tower,tank}=mortarEncounter();
 g.updateEntity(tower,[tank],dt);
 g.updateEntity(tower,[],dt);
 assert.equal(tower.attack,null);
 // The player is on another front while the tower aims at an ally.
 g.player.lane=1;g.player.y=g.ground(g.player.x,1);
 for(let frame=0;frame<120 && !tower.attack?.mortarLocked;frame++)g.updateEntity(tower,[tank],dt);
 assert.ok(tower.attack?.mortarLocked);
 const locked=tower.attack.target.x;
 tank.x+=200;
 for(let frame=0;frame<110 && tower.attack;frame++){
  g.updateEntity(tower,frame<25?[tank]:[],dt);
 }
 assert.equal(tower.attackCycle,1);assert.equal(g.bullets.length,tower.burstCount);
 assert.ok(g.bullets.every((b,i)=>b.impactX===g.mortarImpactX(tower,{x:locked},i)));
 assert.ok(!g.events.some(e=>e.type==='mortarLock'));
});

test('the mortar cue plays a descending pair through the effects bus and honors mute',()=>{
 const audio=new AudioEngine(),tones=[];
 audio.ctx={currentTime:5};audio.fxBus={};
 audio.tone=(...args)=>tones.push(args);
 audio.event({type:'mortarLock'});
 assert.equal(tones.length,2);assert.ok(tones[1][0]<tones[0][0]);
 assert.ok(tones[1][4]>tones[0][4]);assert.ok(tones.every(t=>t[5]===audio.fxBus));
 audio.muted=true;audio.event({type:'mortarLock'});assert.equal(tones.length,2);
});
