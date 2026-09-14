import {art,cropSprite,frameFor,drawSprite} from './assets.js';
import {weaponPose} from './combat-geometry.js';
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
 const dead=deadAge!==null,walk=Math.abs(e.vx||0)>8,bob=walk?Math.abs(Math.sin(e.frame*Math.PI*.5))*1.5:Math.sin(time*2+e.id)*.5;
 const index=e.crouch?3:walk?[1,0,2,0][Math.floor(e.frame)%4]:0;
 const meta=frameFor('infantry-rig',row*6+index);if(!meta)return;
 const b=meta.bounds,scale=e.h/art['infantry-rigBounds'].rowReferenceHeight[row],w=(b[2]-b[0])*scale,h=(b[3]-b[1])*scale;
 const shoulder={x:e.x+e.facing*(meta.shoulder.x-(b[0]+b[2])/2)*scale,y:e.y+(meta.shoulder.y-b[3])*scale-bob};
 const p=weaponPose(e,weapon),s2={x:shoulder.x+e.facing*e.h*.06,y:shoulder.y+2};
 c.save();if(dead){const t=cap(deadAge/.55,0,1),fall=1-(1-t)**3,dir=e.death?.dir||1;c.translate(e.x+dir*24*fall,e.y-Math.sin(t*Math.PI)*19);c.rotate(dir*fall*Math.PI*.49);c.translate(-e.x,-e.y);c.globalAlpha*=cap(6-deadAge,0,1);if(deadAge>1)c.filter='saturate(.35) brightness(.65)';}
 c.save();c.filter='brightness(.75)';arm(c,row,s2,dead?{x:s2.x+e.facing*12,y:s2.y+e.h*.38}:p.support,e.h,e.facing);c.restore();
 drawSprite(c,'infantry-rig',row*6+index,e.x,e.y-bob,w,h,e.facing<0);
 if(!dead)drawHeldWeapon(c,e,weapon);
 arm(c,row,shoulder,dead?{x:shoulder.x-e.facing*6,y:shoulder.y+e.h*.39}:p.grip,e.h,e.facing);
 if(e.guard&&!dead)drawSprite(c,'fortifications',7,e.x+e.facing*e.w*.47,e.y-3,e.h*.42,e.h*.75,e.facing<0);
 if(e.hurt>0&&!dead){c.save();c.globalAlpha=.25*e.hurt/.14;c.globalCompositeOperation='screen';drawSprite(c,'infantry-rig',row*6+index,e.x,e.y-bob,w,h,e.facing<0);c.restore();}
 c.restore();
}
