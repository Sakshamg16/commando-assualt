import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {playMission} from './balance.mjs';

// Fixed scenarios exercise each complete siege. They are regression fixtures,
// not a claim that this simple policy wins every seed or that humans cannot solo.
const fixtures=[{mission:0,seed:91},{mission:1,seed:42},{mission:2,seed:42},{mission:3,seed:91},{mission:4,seed:91}];
const results=[];
for(const {mission,seed} of fixtures){
 for(const army of [true,false]){
  const result={seed,...playMission(mission,{seed,army,maxTime:1200})};results.push(result);
  console.log(JSON.stringify({mission:mission+1,seed,army,phase:result.phase,time:result.time,lives:result.lives,deployments:result.deployments,armyDamagePercent:result.armyDamagePercent}));
 }
}
await fs.mkdir('artifacts',{recursive:true});
await fs.writeFile('artifacts/balance-report.json',JSON.stringify(results,null,2)+'\n');
for(const result of results){
 if(result.army){assert.equal(result.phase,'victory',`Mission ${result.mission} army fixture`);assert.ok(result.armyDamagePercent>40);}
 else assert.notEqual(result.phase,'victory',`Mission ${result.mission} unsupported fixture`);
}
console.log('Five complete Regular sieges pass with army support; five unsupported comparison runs fail to clear.');
