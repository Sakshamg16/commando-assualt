import assert from 'node:assert/strict';
import {Game} from '../dist/simulation.js';
import {launcherOpen,launcherPort} from '../dist/fortification-rig.js';
import {playMission} from './balance.mjs';

// Isolate aim from loadout, pathfinding and economy. Same rifle, range and
// siege crew in every trial. The shooter stays at a fixed firing position.
function measureVolleys(style,seed){
 const g=new Game(seed).start(0);
 const tower=g.entities.find(e=>e.team<0 && e.pattern==='siege' && e.type==='turret');
 const p=g.player;
 g.entities=[tower];g.player.x=tower.x-295;p.y=g.ground(p.x);g.banner=null;
 const dt=1/60;
 for(let frame=0;frame<60*60;frame++){
  g.time+=dt;
  let x=tower.x,y=tower.y-tower.h*.45;
  if(style!=='body' && launcherOpen(tower) && tower.attack.timer<=(style==='precise'?.68:.48)){
   const port=launcherPort(tower);
   x=port.x;y=port.y+(style==='precise'?3:26)*Math.sin(frame*.031+seed);
  }
  g.updatePlayer(dt,{aimX:x,aimY:y,fire:true});
  g.updateEntity(tower,[p],dt);
  g.updateBullets(dt);
  // Isolate sustained pressure for a minute. Campaign trials use ordinary HP/ammo.
  p.hp=p.maxHp;tower.hp=tower.maxHp;g.ammo[g.weapon.id]=g.weapon.ammo;
  g.events=[];g.particles=[];g.impacts=[];g.texts=[];
 }
 return {scenario:'60s siege',seed,style,jams:g.stats.launcherJams,volleys:g.stats.siegeVolleys};
}

const styles=['body','approximate','precise'],seeds=[42,91];
const rows=seeds.flatMap(seed=>styles.map(style=>measureVolleys(style,seed)));
console.table(rows);
for(const seed of seeds){
 const [body,approximate,precise]=rows.filter(r=>r.seed===seed);
 assert.equal(body.jams,0);
 assert.ok(precise.jams>0 && precise.volleys<body.volleys);
 for(const r of [approximate,precise])assert.ok(r.jams<=r.volleys+1,'A protected volley must follow each jam');
}
const veteranOnly=process.argv.includes('--veteran-only');
if(!process.argv.includes('--encounter-only')){
 // One, two and three fronts, including the repair-truck mission. Hold the
 // rest of the combat policy fixed and run the same seed for all three styles.
 const batches=veteranOnly?[]:[{difficulty:'regular',missions:[0,1,2]}];
 batches.push({difficulty:'veteran',missions:[4]});
 for(const {difficulty,missions} of batches){
  for(const mission of missions)for(const seed of seeds)for(const style of styles){
   const r=playMission(mission,{seed,difficulty,interruptAim:style});
   console.log(JSON.stringify({mission:mission+1,difficulty,seed,style,outcome:r.phase,seconds:r.time,
    lives:r.lives,jams:r.launcherJams,volleys:r.siegeVolleys,trucks:r.repairSorties,repairs:r.repairsCompleted}));
   assert.ok(['victory','defeat'].includes(r.phase));
  }
 }
}
