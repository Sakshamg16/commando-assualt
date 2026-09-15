import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {playMission,playPassiveArmy} from './balance.mjs';

// A simple scripted policy is a repeatable difficulty probe, not an expert player.
// Recruit must remain clearable with active participation. The requested harder
// Regular campaign must defeat an unattended starting army and cannot pay for
// replacements from unassisted kills. Report every active Regular result without
// treating a scripted policy's victory as a requirement for the harder setting.
const fixtures=[{mission:0,seed:91},{mission:1,seed:42},{mission:2,seed:42},{mission:3,seed:91},{mission:4,seed:91}];
const results=[];
for(const {mission,seed} of fixtures){
 for(const scenario of [{difficulty:'recruit',army:true,seed:91},{difficulty:'regular',army:true,seed},{difficulty:'regular',army:false,seed}]){
  const result={seed:scenario.seed,...playMission(mission,{...scenario,maxTime:1200})};results.push(result);
  console.log(JSON.stringify({mission:mission+1,difficulty:result.difficulty,seed:result.seed,army:result.army,phase:result.phase,time:result.time,lives:result.lives,deployments:result.deployments,armyDamagePercent:result.armyDamagePercent}));
 }
 const passive={seed,...playPassiveArmy(mission,{seed})};results.push(passive);
 console.log(JSON.stringify({mission:mission+1,difficulty:passive.difficulty,passive:true,phase:passive.phase,time:passive.time,earned:passive.earned,money:passive.money}));
}
await fs.mkdir('artifacts',{recursive:true});
await fs.writeFile('artifacts/balance-report.json',JSON.stringify(results,null,2)+'\n');
for(let mission=1;mission<=5;mission++){
 const rows=results.filter(r=>r.mission===mission),recruit=rows.find(r=>r.difficulty==='recruit'),supported=rows.find(r=>r.difficulty==='regular'&&r.army&&!r.passive),solo=rows.find(r=>!r.army),passive=rows.find(r=>r.passive);
 assert.equal(recruit.phase,'victory',`Mission ${mission} Recruit campaign completion`);
 assert.ok(recruit.armyDamagePercent>30,`Mission ${mission} army contribution`);
 assert.ok(recruit.playerDamage>recruit.damage*.2,`Mission ${mission} player participation`);
 assert.ok(recruit.deployments>1,`Mission ${mission} requires reinforcement beyond the opening wave`);
 assert.notEqual(solo.phase,'victory',`Mission ${mission} unsupported comparison`);
 assert.ok(supported.armyDamage>10000,`Mission ${mission} army must do meaningful combat damage`);
 assert.ok(supported.playerDamage>10000&&supported.earned>0,`Mission ${mission} the active policy must participate in combat and earn its funds`);
 assert.equal(passive.phase,'defeat',`Mission ${mission} unattended army cannot win`);
 assert.ok(passive.enemyHQ>0,`Mission ${mission} unattended army cannot overrun every HQ`);
 assert.equal(passive.earned,0,`Mission ${mission} no income from unassisted kills`);
 assert.equal(passive.kills,0,`Mission ${mission} no kill credit without player contribution`);
 assert.equal(passive.money,passive.remainingFunds,`Mission ${mission} no passive money growth`);
}
console.log('All five Recruit missions clear with active play; Regular starting armies lose without player help and earn nothing; active Regular and solo outcomes are recorded for comparison.');
