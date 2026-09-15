import {WORLD_WIDTH} from './data.js';
const cap=(n,a,b)=>Math.max(a,Math.min(b,n));

// Corpse motion is cosmetic: the combat entity, loot and front stay at their original locations.
export function beginDeath(e,impact={},variation=0){
 const family=e.type==='base'||e.type==='turret'?'structure':e.type==='player'||e.sprite<0?'infantry':'vehicle';
 const kind=impact.kind||'rifle',blast=['rocket','grenade','bomb','shell','cannon','satchel','mine'].includes(kind);
 const dir=Math.sign(impact.knockX??impact.vx??impact.team??1)||1;
 return {family,kind,blast,dir,crouching:!!e.crouch,variant:Math.floor(variation*3),x:e.x,y:e.y,angle:0,landedAt:null,settled:false,bounces:0,
  vx:dir*(family==='vehicle'?(e.air?120:45):blast?230+variation*80:75+variation*35),
  vy:family==='vehicle'?(e.air?30:-45):-(blast?330:185)+cap(e.vy||0,-80,100)*.25,
  hold:family==='vehicle'?0:blast?.055:.12};
}

export function advanceDeath(e,time,dt,ground){
 const d=e.death;if(!d||d.family==='structure'||d.settled||time-e.deadAt<d.hold)return false;
 d.x=cap(d.x+d.vx*dt,35,WORLD_WIDTH-35);d.vy+=980*dt;d.y+=d.vy*dt;
 const floor=ground(d.x,e.lane);let firstImpact=false;
 if(d.y>=floor&&d.vy>0){
  d.y=floor;
  if(d.landedAt===null){d.landedAt=time;firstImpact=true;}
  if(d.bounces===0&&d.vy>180){d.vy=-Math.min(85,d.vy*.2);d.vx*=.42;d.bounces++;}
  else{d.vy=0;d.vx=0;d.settled=true;}
 }
 const age=time-e.deadAt;
 d.angle=d.family==='vehicle'?(e.air?d.dir*cap(age*.6,0,.32):Math.sin(age*22)*.07*Math.exp(-age*3)):d.landedAt===null?d.dir*Math.sin(age*8)*.06:0;
 return firstImpact;
}

export function deathFrame(e,time){
 const d=e.death,age=Math.max(0,time-e.deadAt);
 if(!d)return 4;
 if(d.landedAt!==null)return time-d.landedAt<.14?3:4;
 if(age<d.hold)return d.crouching?1:0;
 return age<(d.blast?.14:.27)?1:2;
}
