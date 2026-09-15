import {art,cropSprite,frameFor,drawSprite} from './assets.js';
import {weaponPose} from './combat-geometry.js';
import {deathFrame} from './death-animation.js';
const cap=(n,a,b)=>Math.max(a,Math.min(b,n));

function limb(c,row,column,start,end){
 const image=cropSprite('infantry-rig',row*6+column),meta=frameFor('infantry-rig',row*6+column);
 if(!image)return;
 const p=meta.proximal||{x:.1,y:.5},d=meta.distal||{x:.9,y:.5};
 const ax=p.x*image.width,ay=p.y*image.height,dx=(d.x-p.x)*image.width,dy=(d.y-p.y)*image.height;
 const scale=Math.hypot(end.x-start.x,end.y-start.y)/Math.hypot(dx,dy);
 c.save();c.translate(start.x,start.y);c.rotate(Math.atan2(end.y-start.y,end.x-start.x)-Math.atan2(dy,dx));c.scale(scale,scale);c.drawImage(image,-ax,-ay);c.restore();
}
function arm(c,row,shoulder,wrist,h,facing){
 const dx=wrist.x-shoulder.x,dy=wrist.y-shoulder.y,l1=h*.23,l2=h*.26,d=cap(Math.hypot(dx,dy),1,l1+l2-.1);
 const a=Math.atan2(dy,dx),bend=Math.acos(cap((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));
 const elbow={x:shoulder.x+Math.cos(a+facing*bend)*l1,y:shoulder.y+Math.sin(a+facing*bend)*l1};
 limb(c,row,4,shoulder,elbow);limb(c,row,5,elbow,wrist);
}
export function muzzleFlash(c,x,y,angle,kind,life=.08,size=1){
 if(life<=0)return;c.save();c.translate(x,y);c.rotate(angle);
 const energy=['electric','plasma','orb'].includes(kind),flame=kind==='flame',heavy=['rocket','cannon','shell','shotgun'].includes(kind);
 const length=(heavy?38:energy?27:flame?42:24)*size*(.8+life*4),width=(heavy?13:energy?9:6)*size;
 c.shadowColor=energy?'#5bd3ff':'#ffa347';c.shadowBlur=16;c.fillStyle=energy?'#75d4ff':'#ffae3c';
 c.beginPath();c.moveTo(-4,0);c.lineTo(9,-width*.7);c.lineTo(length*.45,-width);c.lineTo(length*.65,-2);c.lineTo(length,0);c.lineTo(length*.55,4);c.lineTo(length*.4,width);c.lineTo(4,width*.5);c.closePath();c.fill();
 c.shadowBlur=0;c.fillStyle='#fff8d9';c.beginPath();c.ellipse(6,0,length*.35,width*.35,0,0,Math.PI*2);c.fill();c.restore();
}
export function drawHeldWeapon(c,e,weapon){
 const p=weaponPose(e,weapon),v=weapon.visual,image=cropSprite('weapons',weapon.sprite);if(!image)return p;
 c.save();c.translate(p.grip.x,p.grip.y);c.rotate(p.angle);c.scale(1,p.facing);
 c.drawImage(image,-p.width*v.gx,-p.height*v.gy,p.width,p.height);c.restore();
 if(!['melee','drill'].includes(weapon.kind))muzzleFlash(c,p.muzzle.x,p.muzzle.y,p.angle,e.role==='flamer'?'flame':weapon.kind,e.flash);
 if(weapon.kind==='drill'&&e.flash>0){c.save();c.strokeStyle='#b8e9f9';c.lineWidth=1.5;c.beginPath();c.ellipse(p.muzzle.x,p.muzzle.y,6,11,0,0,Math.PI*2);c.stroke();c.restore();}
 return p;
}
export function drawInfantry(c,e,weapon,row=0,time=0,deadAge=null){
 if(deadAge!==null){drawInfantryDeath(c,e,row,time);return;}
 const walk=Math.abs(e.vx||0)>8,bob=walk?Math.abs(Math.sin(e.frame*Math.PI*.5))*1.5:Math.sin(time*2+e.id)*.5;
 const index=e.crouch?3:walk?[1,0,2,0][Math.floor(e.frame)%4]:0;
 const meta=frameFor('infantry-rig',row*6+index);if(!meta)return;
 const b=meta.bounds,scale=e.h/art['infantry-rigBounds'].rowReferenceHeight[row],w=(b[2]-b[0])*scale,h=(b[3]-b[1])*scale;
 const shoulder={x:e.x+e.facing*(meta.shoulder.x-(b[0]+b[2])/2)*scale,y:e.y+(meta.shoulder.y-b[3])*scale-bob};
 const p=weaponPose(e,weapon),s2={x:shoulder.x+e.facing*e.h*.06,y:shoulder.y+2};
 c.save();
 c.save();c.filter='brightness(.75)';arm(c,row,s2,p.support,e.h,e.facing);c.restore();
 drawSprite(c,'infantry-rig',row*6+index,e.x,e.y-bob,w,h,e.facing<0);
 drawHeldWeapon(c,e,weapon);
 arm(c,row,shoulder,p.grip,e.h,e.facing);
 if(e.guard)drawSprite(c,'fortifications',7,e.x+e.facing*e.w*.47,e.y-3,e.h*.42,e.h*.75,e.facing<0);
 if(e.hurt>0){c.save();c.globalAlpha=.25*e.hurt/.14;c.globalCompositeOperation='screen';drawSprite(c,'infantry-rig',row*6+index,e.x,e.y-bob,w,h,e.facing<0);c.restore();}
 c.restore();
}

export function drawInfantryDeath(c,e,row,time){
 const d=e.death;if(!d)return;
 const age=time-e.deadAt,frame=deathFrame(e,time);
 // The generated sheet has six complete identities. Keep the original rig for the
 // hooded grenadier and medic so a death never changes the character's uniform.
 const atlasRow=row===7?6:row<5?row:null;
 c.save();c.globalAlpha*=cap(6-age,0,1);
 if(age>1)c.filter='saturate(.55) brightness(.72)';
 if(atlasRow!==null&&art['infantry-deaths']){
  const index=atlasRow*5+frame,b=frameFor('infantry-deaths',index).bounds;
  const scale=e.h/art['infantry-deathsBounds'].rowReferenceHeight[atlasRow];
  c.save();c.translate(d.x,d.y);c.rotate(d.angle);drawSprite(c,'infantry-deaths',index,0,0,(b[2]-b[0])*scale,(b[3]-b[1])*scale,e.facing<0);c.restore();
 }else drawArticulatedDeath(c,e,row,time);
 if(d.kind==='electric'&&age<.4){
  c.strokeStyle='#b4f1ff';c.lineWidth=1.7;c.shadowColor='#43b8ff';c.shadowBlur=8;c.beginPath();
  for(let i=0;i<9;i++){const x=d.x+(i%2?-1:1)*(8+Math.sin(age*91+i)*8),y=d.y-e.h*.12-i*e.h*.09;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
 }
 c.restore();
}

// Bend separately at the hips and shoulders for identities without a matching
// death sheet. These are pieces of the existing painted sprite, never a new silhouette.
export function drawArticulatedDeath(c,e,row,time,legacy=false){
 const d=e.death;if(!d)return;const age=time-e.deadAt,t=cap((age-.08)/.48,0,1),fall=t*t*(3-2*t);
 const image=legacy?cropSprite('enemies',e.enemyRow*4):cropSprite('infantry-rig',row*6);
 if(!image)return;
 const h=e.h,w=h*image.width/image.height,cut=image.height*.59,hipY=-h*(.41*(1-fall)+.13*fall),angle=d.dir*fall*1.49;
 c.save();c.translate(d.x,d.y);c.scale(e.facing<0?-1:1,1);
 const localDir=d.dir*e.facing,tilt=angle*e.facing;
 for(let leg=0;leg<2;leg++){
  c.save();c.translate((leg?1:-1)*w*.13,hipY);c.rotate(localDir*fall*(leg?1.4:1.72));
  c.drawImage(image,leg*image.width/2,cut,image.width/2,image.height-cut,-w*.18,-2,w*.5,h*.41+2);c.restore();
 }
 c.save();c.translate(0,hipY);c.rotate(tilt);c.drawImage(image,0,0,image.width,cut,-w/2,-h*.59,w,h*.59);c.restore();
 if(!legacy){
  const shoulder={x:Math.sin(tilt)*h*.38,y:hipY-Math.cos(tilt)*h*.38};
  arm(c,row,{x:shoulder.x-w*.09,y:shoulder.y},{x:shoulder.x-localDir*h*.17,y:-h*.08-(1-fall)*h*.12},h,1);
  arm(c,row,shoulder,{x:shoulder.x+localDir*h*.12,y:-h*.055-(1-fall)*h*.16},h,1);
 }
 c.restore();
}
