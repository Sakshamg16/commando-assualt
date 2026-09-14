import {Game} from '../dist/simulation.js';
import {WEAPON_MAP} from '../dist/data.js';
const difficulty=process.argv[2]||'recruit';
for(let m=0;m<5;m++){
 const g=new Game(91).start(m,difficulty);let lastDeploy=-10;const dt=1/60;
 for(let frame=0;frame<60*420&&g.phase==='playing';frame++){
  const p=g.player;let enemy=g.entities.filter(e=>e.team<0&&e.hp>0&&(e.air||Math.abs(e.y-e.h*.5-(p.y-35))<160)).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
  if(g.money>=20000&&g.time-lastDeploy>3){g.dispatch();lastDeploy=g.time;}
  const slots=g.loadout.map((id,i)=>({w:WEAPON_MAP[id],i})).filter(({w})=>w.kind!=='melee'&&w.kind!=='drill'&&(g.ammo[w.id]>0||!Number.isFinite(w.ammo))); slots.sort((a,b)=>(b.w.damage*b.w.pellets/b.w.rate)-(a.w.damage*a.w.pellets/a.w.rate));g.weaponSlot=slots[0]?.i||1;
  const desiredLane=g.entities.find(e=>e.type==='base'&&e.team<0&&e.hp>0)?.lane||0;
  let jump=false;if(!enemy&&p.grounded&&p.lane<desiredLane)jump=true;if(!enemy&&p.grounded&&p.lane>desiredLane)g.dropDown();
  const target=enemy||{x:2900,y:g.ground(2900,p.lane),h:50};const distance=g.weapon.range?g.weapon.range*.65:540;const desired=enemy?target.x-distance:2850;
  g.update(dt,{right:p.x<desired-12,left:p.x>desired+25,jump,fire:true,aimX:target.x,aimY:target.y-target.h*.5-(g.weapon.gravity||0)*Math.pow(Math.abs(target.x-p.x)/g.weapon.speed,2)*.5});
 }
 console.log(JSON.stringify({difficulty,...g.snapshot(),mission:m+1,lives:g.lives,bosses:g.entities.filter(e=>e.type==='boss'&&e.hp>0).map(e=>e.name)}));
}
