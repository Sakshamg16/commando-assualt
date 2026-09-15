import {art,drawSprite,rectFor,drawMenu,cropSprite} from './assets.js';
import {WEAPON_MAP,UNITS,VIEW,WORLD_WIDTH,formatMoney} from './data.js';
import {clamp} from './simulation.js';
import {drawInfantry,drawArticulatedDeath,drawHeldWeapon,muzzleFlash} from './actor-renderer.js';
import {weaponPanelHit,WEAPON_PANEL} from './combat-geometry.js';
export class Renderer {
 constructor(ctx){this.ctx=ctx;this.shake=true;this.pointer={x:0,y:0};this.elapsed=0;this.mapIcons=new Map();this.weaponMenu=false;this.reducedMotion=false;}
 text(s,x,y,size=16,color='#e9e4c9',align='left',weight=700){const c=this.ctx;c.font=`${weight} ${size}px "Barlow Condensed",Arial,sans-serif`;c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y);}
 panel(x,y,w,h,fill='#263124'){const c=this.ctx;c.fillStyle='#111b15';c.fillRect(x-3,y-3,w+6,h+6);c.fillStyle=fill;c.fillRect(x,y,w,h);c.strokeStyle='#9ba38c';c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);c.strokeStyle='#485940';c.strokeRect(x+3.5,y+3.5,w-7,h-7);for(const dx of [6,w-6])for(const dy of [6,h-6]){c.fillStyle='#a7ad91';c.fillRect(x+dx,y+dy,2,2);}}
 render(g,dt=1/60){const c=this.ctx;this.elapsed+=dt;if(!g.player){drawMenu(c,this.elapsed);return;}c.clearRect(0,0,1024,768);this.background(g);c.save();c.beginPath();c.rect(0,VIEW.top,1024,VIEW.bottom-VIEW.top);c.clip();
  const shake=this.shake?g.screenShake:0;c.translate(-g.camera.x+(Math.random()-.5)*shake,VIEW.top-g.camera.y+(Math.random()-.5)*shake);
  this.terrain(g);
  for(const blast of g.delayed||[])if(blast.damage)this.targetRing(g,blast.x,g.ground(blast.x,blast.lane),blast.r);
  for(const b of g.bullets)if(b.impactX!=null)this.targetRing(g,b.impactX,b.impactY,b.splash,b.team);
  const entities=[...g.entities].sort((a,b)=>b.lane-a.lane||(a.air?1:0)-(b.air?1:0)||a.y-b.y);
  for(const e of entities)if(Math.abs(e.x-g.camera.x-512)<800)this.entity(g,e);
  for(const item of g.pickups)this.pickup(g,item);
  this.player(g);
  for(const b of g.bullets)this.bullet(b);
  for(const p of g.particles){c.save();c.globalAlpha=clamp(p.life/p.max,0,1);if(p.spriteName){c.save();c.translate(p.x,p.y);c.rotate(p.angle);drawSprite(c,p.spriteName,p.spriteIndex,0,0,p.w,p.h);c.restore();}else if(p.casing){c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.fillStyle=p.color;c.fillRect(-p.r,-1.5,p.r*2,3);c.restore();}else if(p.blast){const r=p.r*(1.3-p.life/p.max*.5);const grad=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);grad.addColorStop(0,'#fff9bf');grad.addColorStop(.3,p.color);grad.addColorStop(.65,'#ee5c18bb');grad.addColorStop(1,'#362f2600');c.fillStyle=grad;c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2);c.fill();}else{c.fillStyle=p.color;if(p.smoke){c.beginPath();c.arc(p.x,p.y,p.r*(2-p.life/p.max),0,Math.PI*2);c.fill();}else{c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(p.vy,p.vx));c.fillRect(-p.r,0,p.r*2,1.5);c.restore();}}c.restore();}
  for(const t of g.texts){c.save();c.globalAlpha=Math.min(1,t.life);c.strokeStyle='#172319';c.lineWidth=3;c.font='700 18px "Barlow Condensed",sans-serif';c.textAlign='center';c.strokeText(t.text,t.x,t.y);this.text(t.text,t.x,t.y,18,t.color,'center');c.restore();}
  this.hover(g);c.restore();this.atmosphere(g);this.lowHealth(g);this.hud(g);
  if(g.banner){const a=clamp(g.banner.t,0,1);c.save();c.globalAlpha=a;c.fillStyle='#152017bb';c.fillRect(182,175,660,92);c.fillStyle='#e1c268';c.fillRect(182,175,660,2);this.text(g.banner.text,512,216,31,'#f4d579','center',800);this.text(g.banner.detail,512,243,15,'#e5e5d1','center');c.restore();}
  if(!g.player.alive&&g.phase==='playing'&&g.time-g.player.deadAt>1.25){c.save();c.globalAlpha=clamp((g.time-g.player.deadAt-1.25)*2,0,1);c.fillStyle='#101a1544';c.fillRect(0,VIEW.top,1024,VIEW.bottom-VIEW.top);this.text(g.lives>0?'REGROUPING…':'COMMANDO DOWN',512,330,32,'#ffe8b4','center',800);this.text(`${g.lives} ${g.lives===1?'LIFE':'LIVES'} REMAINING`,512,358,18,'#dddfc6','center');c.restore();}
  if(g.phase==='playing'&&g.player.alive)this.crosshair(g);
 }
 background(g){const c=this.ctx,im=art['mission'+(g.mission.id+1)];if(!im){c.fillStyle='#222c23';c.fillRect(0,0,1024,768);return;}const sh=im.height,sw=Math.min(im.width,sh*1024/610),sx=clamp(g.camera.x/(WORLD_WIDTH-1024),0,1)*(im.width-sw);c.drawImage(im,sx,0,sw,sh,0,VIEW.top,1024,VIEW.bottom-VIEW.top);c.fillStyle=g.mission.id===2?'#15282944':'#18211a12';c.fillRect(0,VIEW.top,1024,VIEW.bottom-VIEW.top);}
 terrain(g){
  const c=this.ctx;for(let lane=g.mission.lanes-1;lane>=0;lane--){const left=Math.max(0,g.camera.x-140),right=Math.min(WORLD_WIDTH,g.camera.x+1180),thickness=lane===0?205:46;const palette=[['#896139','#caa566'],['#5c6f75','#e2edef'],['#303e43','#b0c6c7'],['#554233','#d19357'],['#665f6e','#d8ddec']][g.mission.id];
   c.beginPath();c.moveTo(left,g.ground(left,lane));for(let x=left;x<=right+24;x+=24)c.lineTo(x,g.ground(x,lane));c.lineTo(right+24,g.ground(right,lane)+thickness);c.lineTo(left,g.ground(left,lane)+thickness);c.closePath();c.fillStyle=palette[0];c.fill();
   c.save();c.clip();if(art.terrain){const tile=[0,1,3,2,1][g.mission.id],texture=cropSprite('terrain',tile);for(let x=Math.floor(left/16)*16;x<right+32;x+=16){const sx=((x%256+256)%256)/256*texture.width;c.drawImage(texture,sx,0,texture.width/16,texture.height,x,g.ground(x,lane)-4,17,thickness+12);}}
   const grad=c.createLinearGradient(0,g.ground(left,lane),0,g.ground(left,lane)+thickness);grad.addColorStop(0,'#0000');grad.addColorStop(1,'#141a16d0');c.fillStyle=grad;c.fillRect(left,0,right-left+30,1200);c.restore();
   c.beginPath();for(let x=left;x<=right+24;x+=24){const y=g.ground(x,lane);x===left?c.moveTo(x,y):c.lineTo(x,y);}c.strokeStyle=palette[1];c.lineWidth=g.mission.id===1||g.mission.id===4?8:5;c.stroke();c.lineWidth=1;
   for(let x=280;x<WORLD_WIDTH-180;x+=335){if(x<left-150||x>right+150)continue;if(g.mission.id===0)drawSprite(c,'structures',4,x,g.ground(x,lane)+5,145,78);if((lane+x)%2===0)drawSprite(c,'structures',7,x+132,g.ground(x+132,lane)+2,89,48);}

  }
 }
 entity(g,e){
  const c=this.ctx,dead=e.hp<=0,age=dead?g.time-(e.deadAt??g.time):0,stationary=e.type==='base'||e.type==='turret';
  c.save();
  if(stationary){
   const index=e.type==='turret'?e.tier||0:e.team>0?4:g.mission.id===4?6:5,sprite=cropSprite('fortifications',index);
   let h=e.h,w=e.w;if(e.type==='turret')w=Math.max(w,h*sprite.width/sprite.height);
   if(dead){const t=clamp(age/.7,0,1);h*=1-t*.66;w*=1+t*.12;c.globalAlpha=clamp(6-age,0,1);c.filter='grayscale(.8) brightness(.5)';}
   c.save();c.translate(e.x,e.y);if(e.facing<0)c.scale(-1,1);
   const split=sprite.height*.32,bodyH=h*.68;
   c.drawImage(sprite,0,split,sprite.width,sprite.height-split,-w/2,-bodyH,w,bodyH);
   c.translate(-(e.recoil||0)*6,0);c.drawImage(sprite,0,0,sprite.width,split,-w/2,-h,w,h*.32+.5);c.restore();
   if(!dead){const m=g.muzzle(e);muzzleFlash(c,m.x,m.y,e.aim??(e.facing>0?0:Math.PI),e.lastShotKind||e.attackKind,e.flash,1.25);}
  }else if(e.sprite<0&&!e.melee){
   const row=e.rigRow??(e.team>0?2:e.enemyRow===0?0:3);drawInfantry(c,e,WEAPON_MAP[e.weapon]||WEAPON_MAP.sg200,row,g.time,dead?age:null);
  }else if(e.melee){
   if(dead){c.globalAlpha=clamp(6-age,0,1);if(age>1)c.filter='saturate(.55) brightness(.72)';drawArticulatedDeath(c,e,3,g.time,true);c.restore();return;}
   const wind=e.attack?1-e.attack.timer/e.attack.totalWindup:0,lunge=e.flash>0?e.facing*13:e.attack?-e.facing*6*wind:0;
    c.translate(e.x+lunge,e.y);c.rotate(e.attack?-e.facing*.12*wind:e.flash>0?e.facing*.18:0);
   const index=e.enemyRow*4+(e.vx===0?0:1+Math.floor(e.frame)%3),r=rectFor('enemies',index),scale=e.h/(art.enemiesBounds.rowReferenceHeight?.[e.enemyRow]||200);
   drawSprite(c,'enemies',index,0,0,(r[2]-r[0])*scale,(r[3]-r[1])*scale,e.facing<0);c.restore();c.save();
   if(e.flash>0){c.strokeStyle='#fff1bd';c.lineWidth=6;c.beginPath();c.arc(e.x+e.facing*20,e.y-e.h*.55,42,e.facing>0?-.9:2.2,e.facing>0?.9:4);c.stroke();}
  }else{
   const bob=e.vx?Math.sin(e.frame*2)*1.2:0;
   let height=e.h;if(dead){height*=1-clamp(age/.8,0,1)*.30;c.filter='grayscale(.8) brightness(.48)';c.globalAlpha=clamp(6-age,0,1);}
   c.save();c.translate(dead&&e.death?e.death.x:e.x,dead&&e.death?e.death.y:e.y+bob);if(dead&&e.death)c.rotate(e.death.angle);if(e.facing<0)c.scale(-1,1);
   const im=cropSprite('vehicles',e.sprite);if(!dead&&e.recoil>0&&e.sprite>=2&&!e.air){const cut=im.height*.52;c.drawImage(im,0,cut,im.width,im.height-cut,-e.w/2,-height*.48,e.w,height*.48);c.drawImage(im,0,0,im.width,cut,-e.w/2-e.recoil*5,-height,e.w,height*.52);}
   else c.drawImage(im,-e.w/2,-height,e.w,height);c.restore();
   if(!dead){const m=g.muzzle(e);muzzleFlash(c,m.x,m.y,e.aim??(e.facing>0?0:Math.PI),e.attackKind||'cannon',e.flash);}
   if(!dead&&e.air){c.save();c.globalAlpha=.35;c.fillStyle='#d5e2c3';if(e.sprite===8){c.fillRect(e.x-e.w*.42,e.y-e.h+8,e.w*.84,3);}else if(e.sprite===6||e.sprite===7){c.fillStyle='#ffa341';c.beginPath();c.ellipse(e.x-e.facing*e.w*.23,e.y+1,6,9+Math.sin(g.time*45)*3,0,0,Math.PI*2);c.fill();}c.restore();}
  }
  c.restore();
  if(dead)return;
  if(e.healing){const target=g.entities.find(t=>t.id===e.healing.targetId&&t.hp>0);if(target){c.save();c.strokeStyle='#92dfaacc';c.lineWidth=3;c.setLineDash([5,6]);c.lineDashOffset=-g.time*35;c.beginPath();c.moveTo(e.x,e.y-e.h*.6);c.lineTo(target.x,target.y-target.h*.5);c.stroke();c.restore();}}
  if(e.attack&&e.attack.shot===0){const m=g.muzzle(e),charge=1-e.attack.timer/e.attack.totalWindup;
   c.save();c.strokeStyle=e.team<0?'#ff8760':'#c6e795';c.fillStyle=c.strokeStyle;c.lineWidth=2;c.beginPath();c.arc(m.x,m.y,8+charge*8,0,Math.PI*2);c.stroke();c.globalAlpha=.18+charge*.22;c.beginPath();c.arc(m.x,m.y,8+charge*6,0,Math.PI*2);c.fill();c.restore();
   if(e.pattern==='mortar'||e.role==='grenadier'){for(let i=0;i<e.burstCount;i++){const x=e.attack.target.x+(i-(e.burstCount-1)/2)*(e.pattern==='mortar'?65:45);this.targetRing(g,x,g.ground(x,e.lane),e.splash,e.team);}}
  }
  if(e.type==='boss'||stationary||e.hp<e.maxHp)this.health(e.x,e.y-e.h-10,Math.min(110,e.w),e.hp/e.maxHp,e.team>0?'#aac564':'#d7725f');
  if(e.type==='boss')this.text(e.name.toUpperCase(),e.x,e.y-e.h-21,15,'#ffd396','center',800);
 }
 targetRing(g,x,y,r=65,team=-1){const c=this.ctx;c.save();c.strokeStyle=team<0?'#ff895b':'#d3e99a';c.globalAlpha=.6;c.lineWidth=2;c.setLineDash([8,5]);c.lineDashOffset=-g.time*18;c.beginPath();c.ellipse(x,y-4,r*.68,8,0,0,Math.PI*2);c.stroke();c.setLineDash([]);c.beginPath();c.moveTo(x-6,y-4);c.lineTo(x+6,y-4);c.moveTo(x,y-10);c.lineTo(x,y+2);c.stroke();c.restore();}
 player(g){const p=g.player,c=this.ctx;c.save();if(p.alive&&!this.reducedMotion&&p.invulnerable>.3&&Math.floor(g.time*10)%2===0)c.globalAlpha=.62;drawInfantry(c,p,g.weapon,g.character,g.time,p.alive?null:g.time-p.deadAt);c.restore();if(p.alive)this.text('▼',p.x,p.y-p.h-9,14,'#f7dd81','center');}
 health(x,y,w,value,color){const c=this.ctx;c.fillStyle='#111910';c.fillRect(x-w/2-1,y-1,w+2,7);c.fillStyle='#3b4334';c.fillRect(x-w/2,y,w,5);c.fillStyle=color;c.fillRect(x-w/2,y,w*clamp(value,0,1),5);}
 bullet(b){
  const c=this.ctx,a=Math.atan2(b.vy,b.vx),friendly=b.team>0;c.save();
  if(b.trail?.length>1&&['rocket','shell','electric','plasma','orb'].includes(b.kind)){
   c.beginPath();b.trail.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));
   c.strokeStyle=b.kind==='electric'?'#a7e9ff80':b.kind==='plasma'?'#63c7ff90':friendly?'#ffcf7270':'#fc704455';c.lineWidth=b.kind==='shell'?7:3;c.stroke();
  }
  c.translate(b.x,b.y);c.rotate(a);
  if(b.kind==='electric'){
   c.shadowColor='#66caff';c.shadowBlur=15;c.strokeStyle='#77c5ff';c.lineWidth=6;c.beginPath();
   const length=Math.min(155,25+(b.age||0)*1050);for(let i=0;i<16;i++){const x=-i*length/15,y=Math.sin(i*2.6+(b.age||0)*43)*(i%3?7:2);i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();c.strokeStyle='#f4fdff';c.lineWidth=2;c.stroke();
   c.fillStyle='#eafcff';c.beginPath();c.arc(0,0,5,0,Math.PI*2);c.fill();
  }else if(b.kind==='grenade'){
   c.rotate(b.age*9);c.shadowColor='#ef6437';c.shadowBlur=7;c.fillStyle='#ef653d';c.strokeStyle='#362a20';c.lineWidth=2;c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#ffcf80';c.fillRect(-2,-5,3,10);c.fillStyle='#c8ce9b';c.fillRect(-2,-9,4,4);
  }else if(b.kind==='bomb'){
   c.strokeStyle='#242a26';c.lineWidth=2;c.fillStyle='#858b66';c.beginPath();c.ellipse(0,0,13,6,0,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#d5b456';c.fillRect(3,-5,3,10);c.fillStyle='#adb48c';c.beginPath();c.moveTo(-7,0);c.lineTo(-15,-9);c.lineTo(-15,9);c.closePath();c.fill();
  }else if(b.kind==='rocket'){
   if(b.kind==='rocket'){c.fillStyle='#ff742b';c.beginPath();c.moveTo(-10,-4);c.lineTo(-25-(b.age*80%10),0);c.lineTo(-10,4);c.fill();c.fillStyle='#ffe891';c.fillRect(-19,-2,10,4);}
   c.strokeStyle='#252a28';c.lineWidth=1.5;c.fillStyle=friendly?'#c6c4a1':'#929b83';c.beginPath();c.moveTo(-10,-4);c.lineTo(4,-4);c.lineTo(12,0);c.lineTo(4,4);c.lineTo(-10,4);c.closePath();c.fill();c.stroke();
   c.fillStyle=friendly?'#dba344':'#dd7955';c.fillRect(2,-3,4,6);c.fillStyle='#dee2c8';c.fillRect(-8,-5,4,2);c.fillRect(-8,3,4,2);
  }else if(['shell','cannon','flame'].includes(b.kind)){
   const radius=b.kind==='shell'?16:b.kind==='flame'?11+Math.min(12,b.age*22):9;
   c.shadowColor='#ff7324';c.shadowBlur=12;const gradient=c.createRadialGradient(0,0,1,0,0,radius);gradient.addColorStop(0,'#fffbc6');gradient.addColorStop(.3,'#ffe363');gradient.addColorStop(.65,'#ff9a27');gradient.addColorStop(1,'#fa431000');c.fillStyle=gradient;c.scale(1.65,1);c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();
  }else if(['orb','plasma'].includes(b.kind)){
   const blue=b.kind==='plasma',radius=blue?8:7;c.shadowColor=blue?'#3299ff':'#ff633b';c.shadowBlur=12;c.fillStyle=blue?'#2e82f3':'#f77438';c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();c.strokeStyle=blue?'#9becff':'#ffce76';c.lineWidth=2;c.stroke();c.fillStyle='#fff6cf';c.beginPath();c.arc(1,-1,2.5,0,Math.PI*2);c.fill();
  }else{
   const pellet=b.kind==='shotgun',heavy=b.kind==='heavy-bullet'||b.kind==='hybrid',length=pellet?6:heavy?19:b.weapon==='precision'?35:b.kind==='rifle'?23:12;
   c.shadowColor=friendly?'#ffd978':'#ff713c';c.shadowBlur=heavy?8:3;c.fillStyle=friendly?'#f8c85b':'#f99053';c.beginPath();c.ellipse(-length*.4,0,length*.65,pellet?1.8:heavy?3:2,0,0,Math.PI*2);c.fill();c.fillStyle='#fff9d3';c.fillRect(-length*.3,-.7,length*.7,1.4);
  }
  c.restore();
 }
 pickup(g,item){
  const c=this.ctx,y=item.y+Math.sin(g.time*3+item.x)*3,weapon=item.type==='weapon';c.save();
  c.fillStyle=weapon?'#ffe48635':item.type==='health'?'#99f09925':'#cbd99b22';c.beginPath();c.ellipse(item.x,item.y+20,weapon?29:21,5,0,0,Math.PI*2);c.fill();
  c.shadowColor=weapon?'#ffdc6f':item.type==='health'?'#bee98f':'#edda93';c.shadowBlur=9;
  if(weapon){const w=WEAPON_MAP[item.weapon],r=rectFor('weapons',w.sprite),h=Math.min(34,60*(r[3]-r[1])/(r[2]-r[0]));drawSprite(c,'weapons',w.sprite,item.x,y+13,60,h);}
  else{const index=item.type==='health'?(item.variant||0)%4:4+(item.variant||0)%4,r=rectFor('loot',index),h=item.type==='health'?30:32;drawSprite(c,'loot',index,item.x,y+14,h*(r[2]-r[0])/(r[3]-r[1]),h);}
  c.shadowBlur=0;if(weapon){c.fillStyle='#f9df85';c.beginPath();c.moveTo(item.x-4,y-27);c.lineTo(item.x+4,y-27);c.lineTo(item.x,y-21);c.fill();}
  const mx=this.pointer.x+g.camera.x,my=this.pointer.y-VIEW.top+g.camera.y;
  if(Math.hypot(mx-item.x,my-y)<36){const label=weapon?WEAPON_MAP[item.weapon].name:item.type==='health'?'HEALTH +40%':'AMMUNITION';this.text(label.toUpperCase(),item.x,y-34,14,'#fff2c5','center');}c.restore();
 }
 mapIcon(name,index,color){
  const key=name+'/'+index+'/'+color;if(this.mapIcons.has(key))return this.mapIcons.get(key);
  const sprite=cropSprite(name,index),icon=document.createElement('canvas');icon.width=sprite.width;icon.height=sprite.height;const c=icon.getContext('2d');c.drawImage(sprite,0,0);c.globalCompositeOperation='source-in';c.fillStyle=color;c.fillRect(0,0,icon.width,icon.height);this.mapIcons.set(key,icon);return icon;
 }
 minimap(g){
  const c=this.ctx,x=685,y=12,w=326,h=86;this.panel(x,y,w,h,'#1b2927');c.save();c.beginPath();c.rect(x+3,y+3,w-6,h-6);c.clip();
  const mx=wx=>x+9+wx/WORLD_WIDTH*(w-18),groundY=(wx,lane)=>y+h-9-lane*24+(g.ground(wx,lane)-g.ground(0,lane))*.045;
  c.fillStyle='#e8ddb510';c.fillRect(mx(g.camera.x),y+3,1024/WORLD_WIDTH*(w-18),h-6);
  for(let lane=0;lane<g.mission.lanes;lane++){
   c.beginPath();for(let wx=0;wx<=WORLD_WIDTH;wx+=40){const px=mx(wx),py=groundY(wx,lane);wx?c.lineTo(px,py):c.moveTo(px,py);}c.strokeStyle='#718f60';c.lineWidth=1.5;c.stroke();
   for(const e of g.entities){if(e.lane!==lane)continue;const px=mx(e.x),py=groundY(e.x,lane),alive=e.hp>0,col=alive?e.team>0?'#93d66f':'#f07e69':'#52625a';
    if(e.type==='base'||e.type==='turret'){
     const base=e.type==='base',ih=g.mission.lanes>1?(base?20:16):(base?40:30),iw=base?ih*.78:ih*.68;
     c.drawImage(this.mapIcon('fortifications',base?(e.team>0?4:5):(e.tier||0),col),px-iw/2,py-ih,iw,ih);
     if(alive&&e.hp<e.maxHp){c.fillStyle='#19231a';c.fillRect(px-iw/2,py+1,iw,2);c.fillStyle=col;c.fillRect(px-iw/2,py+1,iw*e.hp/e.maxHp,2);}
    }else if(alive){c.fillStyle=col;if(e.air){c.beginPath();c.moveTo(px-4,py-10);c.lineTo(px+4,py-10);c.lineTo(px,py-14);c.closePath();c.fill();}else if(e.sprite>=0){c.fillRect(px-3,py-4,6,3);c.fillRect(px-1,py-6,3,2);}else{c.fillRect(px-1,py-5,2,5);}}
   }
  }
  const p=g.player,px=mx(p.x),py=groundY(p.x,p.lane);c.strokeStyle='#fff0a1';c.lineWidth=1;c.strokeRect(px-4,py-12,8,13);this.text('P',px,py-15,11,'#fff5be','center');
  c.restore();
 }
 weaponRack(g){
  const c=this.ctx,p=WEAPON_PANEL;this.panel(p.x,p.top,p.w,204,'#17271fed');
  for(let i=0;i<6;i++){const x=p.x+i%2*p.cellW,y=p.top+Math.floor(i/2)*p.cellH,id=g.loadout[i],selected=g.weaponSlot===i;
   c.fillStyle=selected?'#6d5d2d':'#243127';c.fillRect(x+4,y+4,p.cellW-8,p.cellH-8);c.strokeStyle=selected?'#ead179':'#516044';c.strokeRect(x+4.5,y+4.5,p.cellW-9,p.cellH-9);
   if(id){const weapon=WEAPON_MAP[id],im=cropSprite('weapons',weapon.sprite),w=Math.min(92,30*im.width/im.height);drawSprite(c,'weapons',weapon.sprite,x+70,y+39,w,30);this.text(weapon.name,x+80,y+57,14,selected?'#fff1b4':'#d7dec7','center');const ammo=g.ammo[id];this.text(Number.isFinite(ammo)?String(ammo):'∞',x+145,y+26,16,'#ecd48e','right');}
   else this.text('EMPTY',x+80,y+41,14,'#81937c','center');
  }
 }
 pointerMoved(point){this.pointer=point;this.weaponMenu=!!weaponPanelHit(point.x,point.y,this.weaponMenu);}
 weaponClick(point,g){const hit=weaponPanelHit(point.x,point.y,this.weaponMenu);if(!hit)return false;if(hit.slot!==undefined){g.selectWeapon(hit.slot);this.weaponMenu=false;}else this.weaponMenu=true;return true;}
 atmosphere(g){const c=this.ctx;if([1,3,4].includes(g.mission.id)){c.save();c.beginPath();c.rect(0,VIEW.top,1024,VIEW.bottom-VIEW.top);c.clip();const snow=g.mission.id!==3;for(let i=0;i<60;i++){const x=(i*177.37+g.time*(snow?9:19))%1060,y=VIEW.top+(i*47+g.time*(snow?18:-24))%558;c.fillStyle=snow?'#e9f4f277':'#fcba6055';c.beginPath();c.arc(x,y,snow?1.5:1.2,0,Math.PI*2);c.fill();}c.restore();}}
 hud(g){
  const c=this.ctx,p=g.player,ratio=p.hp/p.maxHp;const grad=c.createLinearGradient(0,0,0,VIEW.top);grad.addColorStop(0,'#3a4533');grad.addColorStop(1,'#1a271e');c.fillStyle=grad;c.fillRect(0,0,1024,VIEW.top);c.fillStyle='#839171';c.fillRect(0,VIEW.top-3,1024,3);
  this.panel(12,12,78,86,'#17251a');c.save();c.beginPath();c.rect(15,15,72,80);c.clip();drawSprite(c,'infantry',0,51,183,101,176,false,g.character);c.restore();
  this.text(formatMoney(g.money),106,42,31,'#f3d479','left',800);this.text('×'+g.lives,318,41,24,'#e7cea0','right');
  const low=ratio<.25;c.fillStyle='#101b14';c.fillRect(104,60,216,31);c.fillStyle='#384535';c.fillRect(108,64,208,23);c.fillStyle=low?'#d94e3f':'#c2b257';c.fillRect(108,64,208*clamp(ratio,0,1),23);
  this.text(`${Math.ceil(Math.max(0,p.hp))} / ${p.maxHp}`,212,82,20,'#fff8d9','center',800);
  this.panel(341,12,323,86,'#263225');this.text(g.weapon.name.toUpperCase(),502,32,18,'#e3e5cc','center');
  const wi=cropSprite('weapons',g.weapon.sprite),gw=Math.min(150,60*wi.width/wi.height);drawSprite(c,'weapons',g.weapon.sprite,433,96,gw,60);
  const ammo=g.ammo[g.weapon.id];this.text(Number.isFinite(ammo)?String(ammo):'∞',565,79,40,ammo===0?'#ff8b6b':'#f2de92','center',800);if(Number.isFinite(ammo))this.text('/ '+g.weapon.ammo,625,81,17,'#adbba4','center');
  c.fillStyle='#cfbb7b';c.beginPath();c.moveTo(647,25);c.lineTo(657,25);c.lineTo(652,31);c.fill();this.minimap(g);
  if(this.weaponMenu)this.weaponRack(g);
 }
 lowHealth(g){const c=this.ctx,p=g.player;if(!p.alive)return;const ratio=p.hp/p.maxHp;if(ratio>=.25&&p.hurt<=0)return;c.save();const pulse=this.reducedMotion?.75:.65+Math.sin(g.time*Math.PI*2)*.12;const alpha=ratio<.25?pulse*.45:Math.min(.25,p.hurt*2);const gradient=c.createRadialGradient(512,390,190,512,390,600);gradient.addColorStop(0,'#a61e1000');gradient.addColorStop(1,`rgba(189,38,25,${alpha})`);c.fillStyle=gradient;c.fillRect(0,VIEW.top,1024,VIEW.bottom-VIEW.top);if(ratio<.25){c.strokeStyle='#d7523d';c.lineWidth=3;c.globalAlpha=pulse;c.strokeRect(2,VIEW.top+2,1020,VIEW.bottom-VIEW.top-4);}c.restore();}
 hover(g){const x=this.pointer.x+g.camera.x,y=this.pointer.y-VIEW.top+g.camera.y;const e=g.entities.find(e=>e.hp>0&&Math.abs(x-e.x)<e.w*.5&&y>e.y-e.h&&y<e.y);if(!e)return;const c=this.ctx;this.panel(e.x-90,e.y-e.h-72,180,45,'#1b2721df');this.text(e.name.toUpperCase(),e.x,e.y-e.h-52,15,e.team>0?'#cde7a7':'#f2b092','center');this.text(`${Math.ceil(e.hp)} / ${Math.ceil(e.maxHp)} HP`,e.x,e.y-e.h-36,13,'#dde3ce','center');}
 crosshair(g){const c=this.ctx,{x,y}=this.pointer;if(y<VIEW.top||y>VIEW.bottom||weaponPanelHit(x,y,this.weaponMenu))return;c.save();c.strokeStyle='#fff4c3';c.lineWidth=1.5;c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.moveTo(x-15,y);c.lineTo(x-5,y);c.moveTo(x+5,y);c.lineTo(x+15,y);c.moveTo(x,y-15);c.lineTo(x,y-5);c.moveTo(x,y+5);c.lineTo(x,y+15);c.stroke();c.fillStyle='#ffbc66';c.fillRect(x-1,y-1,2,2);c.restore();}
}
