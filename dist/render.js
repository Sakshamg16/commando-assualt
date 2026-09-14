import {art,drawSprite,rectFor,drawMenu,cropSprite} from './assets.js';
import {WEAPON_MAP,UNITS,VIEW,WORLD_WIDTH,formatMoney} from './data.js';
import {clamp} from './simulation.js';
export class Renderer {
 constructor(ctx){this.ctx=ctx;this.shake=true;this.pointer={x:0,y:0};this.elapsed=0;this.mapIcons=new Map();}
 text(s,x,y,size=16,color='#e9e4c9',align='left',weight=700){const c=this.ctx;c.font=`${weight} ${size}px "Barlow Condensed",Arial,sans-serif`;c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y);}
 panel(x,y,w,h,fill='#263124'){const c=this.ctx;c.fillStyle='#111b15';c.fillRect(x-3,y-3,w+6,h+6);c.fillStyle=fill;c.fillRect(x,y,w,h);c.strokeStyle='#9ba38c';c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);c.strokeStyle='#485940';c.strokeRect(x+3.5,y+3.5,w-7,h-7);for(const dx of [6,w-6])for(const dy of [6,h-6]){c.fillStyle='#a7ad91';c.fillRect(x+dx,y+dy,2,2);}}
 render(g,dt=1/60){const c=this.ctx;this.elapsed+=dt;if(!g.player){drawMenu(c,this.elapsed);return;}c.clearRect(0,0,1024,768);this.background(g);c.save();c.beginPath();c.rect(0,VIEW.top,1024,VIEW.bottom-VIEW.top);c.clip();
  const shake=this.shake?g.screenShake:0;c.translate(-g.camera.x+(Math.random()-.5)*shake,VIEW.top-g.camera.y+(Math.random()-.5)*shake);
  this.terrain(g);
  const entities=[...g.entities].sort((a,b)=>b.lane-a.lane||(a.air?1:0)-(b.air?1:0)||a.y-b.y);
  for(const e of entities)if(Math.abs(e.x-g.camera.x-512)<800)this.entity(g,e);
  for(const item of g.pickups)this.pickup(g,item);
  this.player(g);
  for(const b of g.bullets)this.bullet(b);
  for(const p of g.particles){c.save();c.globalAlpha=clamp(p.life/p.max,0,1);if(p.blast){const r=p.r*(1.3-p.life/p.max*.5);const grad=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);grad.addColorStop(0,'#fff9bf');grad.addColorStop(.3,p.color);grad.addColorStop(.65,'#ee5c18bb');grad.addColorStop(1,'#362f2600');c.fillStyle=grad;c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2);c.fill();}else{c.fillStyle=p.color;if(p.smoke){c.beginPath();c.arc(p.x,p.y,p.r*(2-p.life/p.max),0,Math.PI*2);c.fill();}else{c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(p.vy,p.vx));c.fillRect(-p.r,0,p.r*2,1.5);c.restore();}}c.restore();}
  for(const t of g.texts){c.save();c.globalAlpha=Math.min(1,t.life);c.strokeStyle='#172319';c.lineWidth=3;c.font='700 18px "Barlow Condensed",sans-serif';c.textAlign='center';c.strokeText(t.text,t.x,t.y);this.text(t.text,t.x,t.y,18,t.color,'center');c.restore();}
  this.hover(g);c.restore();this.atmosphere(g);this.hud(g);
  if(g.banner){const a=clamp(g.banner.t,0,1);c.save();c.globalAlpha=a;c.fillStyle='#152017bb';c.fillRect(182,175,660,92);c.fillStyle='#e1c268';c.fillRect(182,175,660,2);this.text(g.banner.text,512,216,31,'#f4d579','center',800);this.text(g.banner.detail,512,243,15,'#e5e5d1','center');c.restore();}
  if(!g.player.alive&&g.phase==='playing'){c.fillStyle='#101a1577';c.fillRect(0,91,1024,557);this.text('REGROUPING…',512,359,38,'#ffe8b4','center',800);this.text(`${g.lives} ${g.lives===1?'LIFE':'LIVES'} REMAINING`,512,391,18,'#dddfc6','center');}
  if(g.phase==='playing')this.crosshair(g);
 }
 background(g){const c=this.ctx,im=art['mission'+(g.mission.id+1)];if(!im){c.fillStyle='#222c23';c.fillRect(0,0,1024,768);return;}const sh=im.height,sw=Math.min(im.width,sh*1024/610),sx=clamp(g.camera.x/(WORLD_WIDTH-1024),0,1)*(im.width-sw);c.drawImage(im,sx,0,sw,sh,0,VIEW.top,1024,VIEW.bottom-VIEW.top);c.fillStyle=g.mission.id===2?'#15282944':'#18211a12';c.fillRect(0,91,1024,557);}
 terrain(g){
  const c=this.ctx;for(let lane=g.mission.lanes-1;lane>=0;lane--){const left=Math.max(0,g.camera.x-140),right=Math.min(WORLD_WIDTH,g.camera.x+1180),thickness=lane===0?205:46;const palette=[['#896139','#caa566'],['#5c6f75','#e2edef'],['#303e43','#b0c6c7'],['#554233','#d19357'],['#665f6e','#d8ddec']][g.mission.id];
   c.beginPath();c.moveTo(left,g.ground(left,lane));for(let x=left;x<=right+24;x+=24)c.lineTo(x,g.ground(x,lane));c.lineTo(right+24,g.ground(right,lane)+thickness);c.lineTo(left,g.ground(left,lane)+thickness);c.closePath();c.fillStyle=palette[0];c.fill();
   c.save();c.clip();if(art.terrain){const tile=[0,1,3,2,1][g.mission.id],texture=cropSprite('terrain',tile);for(let x=Math.floor(left/16)*16;x<right+32;x+=16){const sx=((x%256+256)%256)/256*texture.width;c.drawImage(texture,sx,0,texture.width/16,texture.height,x,g.ground(x,lane)-4,17,thickness+12);}}
   const grad=c.createLinearGradient(0,g.ground(left,lane),0,g.ground(left,lane)+thickness);grad.addColorStop(0,'#0000');grad.addColorStop(1,'#141a16d0');c.fillStyle=grad;c.fillRect(left,0,right-left+30,1200);c.restore();
   c.beginPath();for(let x=left;x<=right+24;x+=24){const y=g.ground(x,lane);x===left?c.moveTo(x,y):c.lineTo(x,y);}c.strokeStyle=palette[1];c.lineWidth=g.mission.id===1||g.mission.id===4?8:5;c.stroke();c.lineWidth=1;
   for(let x=280;x<WORLD_WIDTH-180;x+=335){if(x<left-150||x>right+150)continue;if(g.mission.id===0)drawSprite(c,'structures',4,x,g.ground(x,lane)+5,145,78);if((lane+x)%2===0)drawSprite(c,'structures',7,x+132,g.ground(x+132,lane)+2,89,48);}
   // Narrow metal route markers identify vertically stacked fronts.
   if(lane>0){for(const x of [1110,2100]){this.text('↑ FRONT '+(lane+1),x,g.ground(x,lane)-15,13,'#e1d9b1','center');}}
  }
 }
 entity(g,e){const c=this.ctx,dead=e.hp<=0;c.save();if(dead){c.globalAlpha=Math.max(0,.42-(g.time-e.deadAt)*.05);c.filter='grayscale(1) brightness(.4)';}
  if(e.type==='base'){drawSprite(c,'structures',e.team>0?0:1,e.x,e.y+3,e.w+35,e.h+16,e.team<0);}
  else if(e.type==='turret'){if(e.team<0)c.filter='sepia(.15) hue-rotate(320deg)';drawSprite(c,'vehicles',15,e.x,e.y+2,e.w+18,e.h,e.team<0);}
  else if(e.enemyRow!==undefined){const index=e.enemyRow*4+(e.vx===0?0:1+Math.floor(e.frame)%3),r=rectFor('enemies',index);if(r){const scale=e.h/(art.enemiesBounds.rowReferenceHeight?.[e.enemyRow]||200);drawSprite(c,'enemies',index,e.x,e.y,(r[2]-r[0])*scale,(r[3]-r[1])*scale,e.facing<0);}if(!e.melee&&!dead)this.gun(e.weapon,e.x+e.facing*8,e.y-e.h*.64,48,e.facing,0,e.flash);if(e.melee&&e.flash>0){c.strokeStyle='#f7e7ba';c.lineWidth=3;c.beginPath();c.arc(e.x+e.facing*32,e.y-e.h*.6,32,e.facing>0?-.7:2.4,e.facing>0?.7:3.8);c.stroke();}}
  else if(e.sprite<0){this.soldier(e.team>0?2:3,e.frame,e.x,e.y,e.h+3,e.facing,false,e.vx===0,dead);if(!dead)this.gun(e.weapon||'sg200',e.x+e.facing*8,e.y-e.h*.64,52,e.facing,0,e.flash);}
  else{if(e.team<0)c.filter='sepia(.38) saturate(.7)';const bob=!e.air&&e.vx?Math.sin(e.frame)*1.8:0;drawSprite(c,'vehicles',e.sprite,e.x,e.y+bob,e.w,e.h,e.facing<0);if(e.air&&e.sprite===8){c.save();c.globalAlpha=.34;c.fillStyle='#cad3b6';c.fillRect(e.x-e.w*.42,e.y-e.h+8,e.w*.84,3);c.restore();}if(!dead&&e.flash>0){c.fillStyle='#ffec8b';c.beginPath();c.arc(e.x+e.facing*e.w*.45,e.y-e.h*.52,10,0,Math.PI*2);c.fill();}}
  c.restore();if(!dead&&e.attack&&e.attack.shot===0){const m=g.muzzle(e);c.save();c.globalAlpha=.4+.4*Math.sin(g.time*35)**2;c.fillStyle=e.team<0?'#ff8058':'#f6e38e';c.shadowColor=c.fillStyle;c.shadowBlur=9;c.beginPath();c.arc(m.x,m.y,5,0,Math.PI*2);c.fill();c.restore();}if(!dead){const selected=e.type==='boss'||e.type==='base'||e.hp<e.maxHp;if(selected)this.health(e.x,e.y-e.h-13,Math.min(105,e.w),e.hp/e.maxHp,e.team>0?'#aac564':'#d7725f');if(e.type==='boss'){this.text(e.name.toUpperCase(),e.x,e.y-e.h-23,14,'#ffd396','center',800);}if(e.type==='base')this.text(e.team>0?'ALLIED HQ':'ENEMY HQ',e.x,e.y-e.h-24,14,e.team>0?'#d5e8ad':'#efb198','center');}
 }
 soldier(row,frame,x,y,h,facing,crouch=false,idle=false,dead=false){const index=crouch?7:idle?0:1+Math.floor(frame)%6;const r=rectFor('infantry',index,row);if(!r)return;const scale=h/210;const width=(r[2]-r[0])*scale,height=(r[3]-r[1])*scale;const c=this.ctx;c.save();if(dead){c.translate(x,y);c.rotate(facing*.5);x=0;y=0;}drawSprite(c,'infantry',index,x,y,width,height,facing<0,row);c.restore();}
 gun(id,x,y,w,facing=1,angle=0,flash=0){const c=this.ctx;const weapon=WEAPON_MAP[id];if(!weapon||!art.weapons)return;const rect=rectFor('weapons',weapon.sprite);const aspect=(rect[3]-rect[1])/(rect[2]-rect[0]);const h=Math.min(32,w*aspect);c.save();c.translate(x,y);if(facing<0)c.scale(-1,1);c.rotate(angle);drawSprite(c,'weapons',weapon.sprite,16,9,w,h);if(flash>0&&!['melee','drill'].includes(weapon.kind)){c.fillStyle=weapon.kind==='electric'?'#bdf5ff':'#fff4ae';c.beginPath();c.moveTo(w*.7,0);c.lineTo(w*.7+22,-7);c.lineTo(w*.7+16,1);c.lineTo(w*.7+23,8);c.closePath();c.fill();}c.restore();}
 player(g){const p=g.player;if(!p.alive)return;const c=this.ctx;c.save();if(p.invulnerable>.1&&Math.floor(g.time*14)%2===0)c.globalAlpha=.5;this.soldier(g.character,p.frame,p.x,p.y,68,p.facing,p.crouch,Math.abs(p.vx)<10);let a=p.aim;if(p.facing<0)a=Math.PI-a;this.gun(g.weapon.id,p.x+p.facing*8,p.y-(p.crouch?28:43),g.weapon.kind==='pistol'?33:59,p.facing,a,p.flash);c.restore();this.text('▼',p.x,p.y-81,12,'#f7dd81','center');}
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
  const c=this.ctx,y=item.y+Math.sin(g.time*3+item.x)*4;c.save();
  c.shadowColor=item.type==='weapon'?'#ffdb6f':item.type==='health'?'#b0edaa':'#b8d4b8';c.shadowBlur=12;
  c.fillStyle='#253523';c.fillRect(item.x-20,y-16,40,29);c.strokeStyle=item.type==='weapon'?'#f6d46f':'#a9c69b';c.strokeRect(item.x-20,y-16,40,29);c.shadowBlur=0;
  if(item.type==='weapon'){drawSprite(c,'weapons',WEAPON_MAP[item.weapon].sprite,item.x,y+9,39,23);this.text(WEAPON_MAP[item.weapon].name.toUpperCase(),item.x,y-25,12,'#fff0ac','center');c.fillStyle='#f6dd89';c.beginPath();c.moveTo(item.x-4,y-22);c.lineTo(item.x+4,y-22);c.lineTo(item.x,y-17);c.fill();}
  else this.text(item.type==='health'?'+':'AMMO',item.x,y+5,item.type==='health'?29:12,'#e1e7c6','center');c.restore();
 }
 mapIcon(name,index,color){
  const key=name+'/'+index+'/'+color;if(this.mapIcons.has(key))return this.mapIcons.get(key);
  const sprite=cropSprite(name,index),icon=document.createElement('canvas');icon.width=sprite.width;icon.height=sprite.height;const c=icon.getContext('2d');c.drawImage(sprite,0,0);c.globalCompositeOperation='source-in';c.fillStyle=color;c.fillRect(0,0,icon.width,icon.height);this.mapIcons.set(key,icon);return icon;
 }
 minimap(g){
  const c=this.ctx,x=710,y=10,w=303,h=68;this.panel(x,y,w,h,'#1b2927');c.save();c.beginPath();c.rect(x+3,y+3,w-6,h-6);c.clip();
  const mx=wx=>x+9+wx/WORLD_WIDTH*(w-18),groundY=(wx,lane)=>y+h-9-lane*18+(g.ground(wx,lane)-g.ground(0,lane))*.045;
  c.fillStyle='#e8ddb510';c.fillRect(mx(g.camera.x),y+3,1024/WORLD_WIDTH*(w-18),h-6);
  for(let lane=0;lane<g.mission.lanes;lane++){
   c.beginPath();for(let wx=0;wx<=WORLD_WIDTH;wx+=40){const px=mx(wx),py=groundY(wx,lane);wx?c.lineTo(px,py):c.moveTo(px,py);}c.strokeStyle='#718f60';c.lineWidth=1.5;c.stroke();
   for(const e of g.entities){if(e.lane!==lane)continue;const px=mx(e.x),py=groundY(e.x,lane),alive=e.hp>0,col=alive?e.team>0?'#93d66f':'#f07e69':'#52625a';
    if(e.type==='base'||e.type==='turret'){
     const base=e.type==='base',ih=g.mission.lanes>1?(base?16:12):(base?29:21),iw=base?ih*.78:ih*.68;
     c.drawImage(this.mapIcon(base?'structures':'vehicles',base?(e.team>0?0:1):15,col),px-iw/2,py-ih,iw,ih);
     if(alive&&e.hp<e.maxHp){c.fillStyle='#19231a';c.fillRect(px-iw/2,py+1,iw,2);c.fillStyle=col;c.fillRect(px-iw/2,py+1,iw*e.hp/e.maxHp,2);}
    }else if(alive){c.fillStyle=col;if(e.air){c.beginPath();c.moveTo(px-4,py-10);c.lineTo(px+4,py-10);c.lineTo(px,py-14);c.closePath();c.fill();}else if(e.sprite>=0){c.fillRect(px-3,py-4,6,3);c.fillRect(px-1,py-6,3,2);}else{c.fillRect(px-1,py-5,2,5);}}
   }
  }
  const p=g.player,px=mx(p.x),py=groundY(p.x,p.lane);c.strokeStyle='#fff0a1';c.lineWidth=1;c.strokeRect(px-4,py-12,8,13);this.text('P',px,py-15,11,'#fff5be','center');
  c.restore();const live=g.entities.filter(e=>e.type==='base'&&e.team<0&&e.hp>0).length;this.text(`${live} ENEMY HQ${live===1?'':'S'} REMAINING`,x+w,87,11,'#c1cead','right');
 }
 weaponRack(g){
  const c=this.ctx;for(let i=0;i<6;i++){const x=307+i*33,selected=g.weaponSlot===i,id=g.loadout[i];c.fillStyle=selected?'#746235':'#18241c';c.fillRect(x,63,31,20);c.strokeStyle=selected?'#f0d381':'#53624a';c.strokeRect(x+.5,63.5,30,19);if(id)drawSprite(c,'weapons',WEAPON_MAP[id].sprite,x+16,77,26,11);else this.text('·',x+16,77,14,'#8e9a83','center');this.text(String(i+1),x+3,70,8,selected?'#ffe5a1':'#9dada1');}
 }
 atmosphere(g){const c=this.ctx;if([1,3,4].includes(g.mission.id)){c.save();c.beginPath();c.rect(0,91,1024,557);c.clip();const snow=g.mission.id!==3;for(let i=0;i<60;i++){const x=(i*177.37+g.time*(snow?9:19))%1060,y=91+(i*47+g.time*(snow?18:-24))%558;c.fillStyle=snow?'#e9f4f277':'#fcba6055';c.beginPath();c.arc(x,y,snow?1.5:1.2,0,Math.PI*2);c.fill();}c.restore();}}
 hud(g){
  const c=this.ctx,p=g.player;const grad=c.createLinearGradient(0,0,0,91);grad.addColorStop(0,'#3a4533');grad.addColorStop(1,'#1d291f');c.fillStyle=grad;c.fillRect(0,0,1024,91);c.fillStyle='#839171';c.fillRect(0,88,1024,3);
  this.panel(11,11,56,64,'#17251a');c.save();c.beginPath();c.rect(12,12,54,61);c.clip();drawSprite(c,'infantry',0,40,147,72,126,false,g.character);c.restore();
  this.text('COMMANDO',80,26,14,'#bcc7a9');this.text('× '+g.lives,221,27,19,'#edc37c');this.text(formatMoney(g.money),80,50,25,'#f3d479', 'left',800);this.health(177,63,191,p.hp/p.maxHp,'#dec065');this.text(`${Math.ceil(Math.max(0,p.hp))} / ${p.maxHp}`,177,81,12,'#d6deca','center');
  this.text(g.weapon.name.toUpperCase(),410,23,16,'#e5e4c9','center');if(art.weapons)drawSprite(c,'weapons',g.weapon.sprite,362,54,67,25);const rounds=g.ammo[g.weapon.id];this.text(Number.isFinite(rounds)?String(rounds):'∞',424,48,24,'#efdb8e','center');this.text('CTRL / Q E',474,49,11,'#b1bfa0','center');this.weaponRack(g);
  this.text(g.mission.name.toUpperCase(),540,29,17,'#e4d39e');this.text('FRONT '+(p.lane+1)+' / '+g.mission.lanes,540,51,14,'#c1cdb4');this.text('ENEMY WAVE '+g.wave,540,75,12,'#d7ac82');this.minimap(g);
  c.fillStyle='#15221999';c.fillRect(360,611,304,28);this.text('W JUMP  ·  DOUBLE S DROP  ·  SPACE DEPLOY',512,630,13,'#eee1b2','center');
 }
 hover(g){const x=this.pointer.x+g.camera.x,y=this.pointer.y-VIEW.top+g.camera.y;const e=g.entities.find(e=>e.hp>0&&Math.abs(x-e.x)<e.w*.5&&y>e.y-e.h&&y<e.y);if(!e)return;const c=this.ctx;this.panel(e.x-90,e.y-e.h-72,180,45,'#1b2721df');this.text(e.name.toUpperCase(),e.x,e.y-e.h-52,15,e.team>0?'#cde7a7':'#f2b092','center');this.text(`${Math.ceil(e.hp)} / ${Math.ceil(e.maxHp)} HP`,e.x,e.y-e.h-36,13,'#dde3ce','center');}
 crosshair(g){const c=this.ctx,{x,y}=this.pointer;if(y<91||y>648)return;c.save();c.strokeStyle='#fff4c3';c.lineWidth=1.5;c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.moveTo(x-15,y);c.lineTo(x-5,y);c.moveTo(x+5,y);c.lineTo(x+15,y);c.moveTo(x,y-15);c.lineTo(x,y-5);c.moveTo(x,y+5);c.lineTo(x,y+15);c.stroke();c.fillStyle='#ffbc66';c.fillRect(x-1,y-1,2,2);c.restore();}
}
