import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {playMission} from './balance.mjs';

// A simple scripted policy is a repeatable difficulty probe, not an expert player.
// The requested harder campaign should keep Recruit clearable while army support
// measurably improves Regular runs. Later Regular victories are reported, not guaranteed.
const fixtures=[{mission:0,seed:91},{mission:1,seed:42},{mission:2,seed:42},{mission:3,seed:91},{mission:4,seed:91}];
const results=[];
for(const {mission,seed} of fixtures){
 for(const scenario of [{difficulty:'recruit',army:true,seed:91},{difficulty:'regular',army:true,seed},{difficulty:'regular',army:false,seed}]){
  const result={seed:scenario.seed,...playMission(mission,{...scenario,maxTime:1200})};results.push(result);
  console.log(JSON.stringify({mission:mission+1,difficulty:result.difficulty,seed:result.seed,army:result.army,phase:result.phase,time:result.time,lives:result.lives,deployments:result.deployments,armyDamagePercent:result.armyDamagePercent}));
 }
}
await fs.mkdir('artifacts',{recursive:true});
await fs.writeFile('artifacts/balance-report.json',JSON.stringify(results,null,2)+'\n');
for(let mission=1;mission<=5;mission++){
 const rows=results.filter(r=>r.mission===mission),recruit=rows.find(r=>r.difficulty==='recruit'),supported=rows.find(r=>r.difficulty==='regular'&&r.army),solo=rows.find(r=>!r.army);
 assert.equal(recruit.phase,'victory',`Mission ${mission} Recruit campaign completion`);
 assert.ok(recruit.armyDamagePercent>40,`Mission ${mission} army contribution`);
 assert.notEqual(solo.phase,'victory',`Mission ${mission} unsupported comparison`);
 assert.ok(supported.armyDamagePercent>40,`Mission ${mission} army must remain useful after the tank reduction`);
 assert.ok(supported.damage>solo.damage*1.5,`Mission ${mission} deployments must meaningfully improve progress`);
 assert.ok(supported.time>solo.time||supported.phase==='victory',`Mission ${mission} supported survival`);
 if(mission===1)assert.equal(supported.phase,'victory','The introductory Regular mission must remain clearable');
}
console.log('All five Recruit missions clear; army support materially improves all five Regular sieges; unsupported runs do not clear.');
