import {playMission} from './balance.mjs';
import assert from 'node:assert/strict';

// Pair movement policies across the same seeds, resources and 60 Hz combat.
// An optional mission number allows individual stages to be rerun while tuning.
const mission=Number(process.argv[2]);
if(process.argv[2]&&(!Number.isInteger(mission)||mission<1||mission>5))throw new Error('Choose a mission from 1 to 5.');
const missions=mission?[mission]:[1,2,3,4,5];
let previousPressure=0;
for(const id of missions){
 const supported=[];
 for(const seed of [42,91,19,2026]){
  for(const evade of [true,false]){
   const r=playMission(id-1,{seed,evade});
   assert.ok(['victory','defeat'].includes(r.phase),`Mission ${id}, seed ${seed} timed out`);
   if(evade)supported.push(r);
   console.log(JSON.stringify({mission:id,seed,evade,result:r.phase,lives:r.lives,seconds:r.time,
    healthBarsLost:r.healthBarsLost,lowHealthSeconds:r.lowHealthSeconds,reserves:r.reserveSections,
    bracketSalvos:r.bracketSalvos,spottedSalvos:r.spottedSalvos}));
  }
 }
 assert.ok(supported.some(r=>r.phase==='victory'),`Mission ${id} has no demonstrated Regular clear`);
 const pressure=supported.reduce((sum,r)=>sum+r.healthBarsLost,0)/supported.length;
 assert.ok(pressure>previousPressure,`Mean health loss fell on mission ${id}`);
 previousPressure=pressure;
}
