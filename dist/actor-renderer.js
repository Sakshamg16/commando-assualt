import {art,cropSprite,frameFor,drawSprite} from './assets.js';
import {weaponPose} from './combat-geometry.js';
import {deathFrame} from './death-animation.js';
const cap=(n,a,b)=>Math.max(a,Math.min(b,n));

function limb(c,row,column,start,end,atlas='infantry-rig'){
 const image=cropSprite(atlas,row*6+column),meta=frameFor(atlas,row*6+column);
 if(!image)return;
 const p=meta.proximal||{x:.1,y:.5},d=meta.distal||{x:.9,y:.5};
 const ax=p.x*image.width,ay=p.y*image.height,dx=(d.x-p.x)*image.width,dy=(d.y-p.y)*image.height;
 const scale=Math.hypot(end.x-start.x,end.y-start.y)/Math.hypot(dx,dy);
 c.save();c.translate(start.x,start.y);c.rotate(Math.atan2(end.y-start.y,end.x-start.x)-Math.atan2(dy,dx));c.scale(scale,scale);c.drawImage(image,-ax,-ay);c.restore();
}
function arm(c,row,shoulder,wrist,h,facing,atlas='infantry-rig'){
 const dx=wrist.x-shoulder.x,dy=wrist.y-shoulder.y,l1=h*.23,l2=h*.26,d=cap(Math.hypot(dx,dy),1,l1+l2-.1);
 const a=Math.atan2(dy,dx),bend=Math.acos(cap((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));
 const elbow={x:shoulder.x+Math.cos(a+facing*bend)*l1,y:shoulder.y+Math.sin(a+facing*bend)*l1};
 limb(c,row,4,shoulder,elbow,atlas);limb(c,row,5,elbow,wrist,atlas);
}
export function muzzleFlash(c,x,y,angle,kind,life=.08,size=1){
 if(life<=0)return;c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
 const energy=['electric','plasma','orb'].includes(kind),heavy=['rocket','cannon','shell','shotgun'].includes(kind);
 const phase=Math.floor(life*1000)%3,fade=Math.min(1,life/.035);c.globalAlpha=fade;
 if(energy){
  c.strokeStyle='#e1f5ff';c.lineWidth=1.4;c.shadowColor='#86cced';c.shadowBlur=6;
  for(let i=0;i<4;i++){const side=i%2?-1:1;c.beginPath();c.moveTo(0,0);c.lineTo(7+i*3,side*(4+phase));c.lineTo(13+i*4,side*2);c.lineTo(17+i*4,side*(6+i));c.stroke();}
 }else if(kind==='grenade'){
  c.fillStyle='#e6dfc299';for(let i=0;i<4;i++){c.beginPath();c.arc(6+i*5,(i%2?1:-1)*3,5+i*1.1,0,Math.PI*2);c.fill();}
 }else{
  const length=(kind==='pistol'?15:kind==='shotgun'?32:heavy?30:kind==='flame'?35:21)*(1+phase*.12),width=heavy?12:kind==='pistol'?6:8;
  c.shadowColor='#ffbd55';c.shadowBlur=5;c.fillStyle='#efab43';
  c.beginPath();c.moveTo(-2,0);for(let i=0;i<11;i++){const a=(i/10-.5)*Math.PI,r=i%2?.5:1;c.lineTo(5+Math.cos(a)*length*r,Math.sin(a)*width*r);}c.closePath();c.fill();
  c.fillStyle='#fff7d0';c.beginPath();c.moveTo(0,0);c.lineTo(length*.55,-width*.33);c.lineTo(length*.78,0);c.lineTo(length*.47,width*.38);c.closePath();c.fill();
 }
 c.restore();
}
export function drawHeldWeapon(c,e,weapon){
 const p=weaponPose(e,weapon),v=weapon.visual,image=cropSprite('weapons',weapon.sprite);if(!image)return p;
 c.save();c.translate(p.grip.x,p.grip.y);c.rotate(p.angle);c.scale(1,p.facing);
 c.drawImage(image,-p.width*v.gx,-p.height*v.gy,p.width,p.height);c.restore();
 if(!['melee','drill'].includes(weapon.kind))muzzleFlash(c,p.muzzle.x,p.muzzle.y,p.angle,e.role==='flamer'?'flame':weapon.kind,e.flash);
 if(weapon.kind==='rocket'&&e.flash>0){const rear=p.fromGrip(-p.width*.35);muzzleFlash(c,rear.x,rear.y,p.angle+Math.PI,'flame',e.flash*.55,.45);}
 if(weapon.kind==='drill'&&e.flash>0){c.save();c.translate(p.muzzle.x,p.muzzle.y);c.rotate(p.angle);c.strokeStyle='#c9d0bc';c.lineWidth=1.5;for(let j=0;j<3;j++){c.beginPath();for(let i=0;i<15;i++){const x=i-15,y=Math.sin(i*.7+(e.shotSerial||0)*2+j*2.1)*(15-i)*.38;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}c.restore();}
 return p;
}
export function drawInfantry(c,e,weapon,row=0,time=0,deadAge=null){
 if(deadAge!==null){drawInfantryDeath(c,e,row,time);return;}
 const walk=Math.abs(e.vx||0)>8,bob=walk?Math.abs(Math.sin(e.frame*Math.PI*.5))*1.5:Math.sin(time*2+e.id)*.5;
 const atlas=e.rigAtlas||'infantry-rig',index=e.crouch||e.role==='raider'&&!e.boostTime?3:walk?[1,0,2,0][Math.floor(e.frame)%4]:0;
 const meta=frameFor(atlas,row*6+index);if(!meta)return;
 const b=meta.bounds,scale=e.h/art[atlas+'Bounds'].rowReferenceHeight[row],w=(b[2]-b[0])*scale,h=(b[3]-b[1])*scale;
 const shoulder={x:e.x+e.facing*(meta.shoulder.x-(b[0]+b[2])/2)*scale,y:e.y+(meta.shoulder.y-b[3])*scale-bob};
 const p=weaponPose(e,weapon);if(weapon.kind==='shotgun'&&(e.shotAge||0)>.1&&(e.shotAge||0)<.38){const pump=Math.sin((e.shotAge-.1)/.28*Math.PI)*e.h*.09;p.support.x-=p.axis.x*pump;p.support.y-=p.axis.y*pump;}const s2={x:shoulder.x+e.facing*e.h*.06,y:shoulder.y+2};
 if(e.planting){const reach=1-e.planting.timer/.9;p.grip={x:e.x+e.facing*e.h*(.2+reach*.16),y:e.y-e.h*(.25-reach*.1)};p.support={x:p.grip.x+e.facing*8,y:p.grip.y+3};}
 c.save();
 if(e.role==='raider'){
  const power=e.boostTime>0?1.5:1,jetX=e.x-e.facing*e.h*.31,jetY=e.y-e.h*(index===3?.28:.48);
  muzzleFlash(c,jetX,jetY,Math.PI/2,'flame',.04+Math.sin(time*55)*.012,.45*power);
  muzzleFlash(c,jetX+e.facing*9,jetY+1,Math.PI/2,'flame',.04+Math.cos(time*52)*.012,.33*power);
 }
 c.save();c.filter='brightness(.75)';arm(c,row,s2,p.support,e.h,e.facing,atlas);c.restore();
 drawSprite(c,atlas,row*6+index,e.x,e.y-bob,w,h,e.facing<0);
 if(e.planting)drawSprite(c,'enemy-reinforcements',18,p.grip.x+e.facing*6,p.grip.y+9,29,18);
 else drawHeldWeapon(c,e,weapon);
 arm(c,row,shoulder,p.grip,e.h,e.facing,atlas);
 if(e.guard)drawSprite(c,'fortifications',7,e.x+e.facing*e.w*.47,e.y-3,e.h*.42,e.h*.75,e.facing<0);
 if(e.hurt>0){c.save();c.globalAlpha=(e.type==='player'?.55:.25)*Math.min(1,e.hurt/(e.type==='player'?.2:.14));c.globalCompositeOperation='screen';drawSprite(c,atlas,row*6+index,e.x,e.y-bob,w,h,e.facing<0);c.restore();}
 c.restore();
}

export function drawInfantryDeath(c,e,row,time){
 const d=e.death;if(!d)return;
 const age=time-e.deadAt,frame=deathFrame(e,time);
 // The generated sheet has six complete identities. Keep the original rig for the
 // hooded grenadier and medic so a death never changes the character's uniform.
 const atlasRow=e.rigAtlas?null:row===7?6:row<5?row:null;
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
 const atlas=e.rigAtlas||'infantry-rig',image=legacy?cropSprite('enemies',e.enemyRow*4):cropSprite(atlas,row*6);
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
  arm(c,row,{x:shoulder.x-w*.09,y:shoulder.y},{x:shoulder.x-localDir*h*.17,y:-h*.08-(1-fall)*h*.12},h,1,atlas);
  arm(c,row,shoulder,{x:shoulder.x+localDir*h*.12,y:-h*.055-(1-fall)*h*.16},h,1,atlas);
 }
 c.restore();
}
