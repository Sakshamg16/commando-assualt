import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {art,drawMenu} from '../dist/assets.js';
import {Renderer} from '../dist/render.js';
import {Game} from '../dist/simulation.js';
import {WEAPON_MAP,WORLD_WIDTH} from '../dist/data.js';
import {drawInfantry} from '../dist/actor-renderer.js';
const require=createRequire(import.meta.url);const {createCanvas,loadImage}=require(process.argv[2]||'@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
await fs.mkdir('artifacts',{recursive:true});
for(const name of ['infantry','vehicles','structures','weapons','mission1','mission2','mission3','mission4','mission5','terrain','enemies','infantry-rig','fortifications','loot','infantry-deaths','enemy-reinforcements','siege-effects']){art[name]=await loadImage(`dist/assets/${name}.png`);if(['infantry','vehicles','structures','weapons','terrain','enemies','infantry-rig','fortifications','loot','infantry-deaths','enemy-reinforcements','siege-effects'].includes(name))art[name+'Bounds']=JSON.parse(await fs.readFile(`dist/assets/${name}.bounds.json`));}
const canvas=createCanvas(1024,768),ctx=canvas.getContext('2d');drawMenu(ctx,0);await fs.writeFile('artifacts/menu-art.png',canvas.toBuffer('image/png'));
for(let i=0;i<5;i++){const g=new Game().start(i);g.banner=null;g.player.x=1350;g.player.y=g.ground(1350);g.camera={x:920,y:g.player.y-450};g.time=12;g.spawnUnit(7,1,0,1270);g.spawnUnit(0,1,0,1180);g.spawnUnit(2,1,0,1450);g.spawnUnit(4,-1,0,1710);g.spawnUnit(6,-1,0,1910);if(i>=2)g.spawnBoss(i===4?6:i===3?4:3,Math.min(1,g.mission.lanes-1));g.banner=null;const r=new Renderer(ctx);r.pointer={x:800,y:430};r.render(g);await fs.writeFile(`artifacts/mission-${i+1}.png`,canvas.toBuffer('image/png'));}
console.log('Rendered menu artwork and five battlefields using the game renderer.');
// The new front spacing and rigged specialist animations, rendered without a browser.
{
 const g=new Game().start(2);g.banner=null;g.player.x=3100;g.player.y=g.ground(g.player.x);g.player.invulnerable=0;g.camera={x:g.player.x-400,y:g.player.y-450};
 const r=new Renderer(ctx);r.shake=false;r.render(g);await fs.writeFile('artifacts/front-focused.png',canvas.toBuffer('image/png'));
 const sequence=createCanvas(2048,768),s=sequence.getContext('2d');
 for(const [column,taps]of [[0,[0]],[1,[0,8]]]){
  const jump=new Game().start(2);jump.banner=null;jump.player.x=3100;jump.player.y=jump.ground(3100);jump.player.invulnerable=0;jump.camera={x:2700,y:350};
  for(let f=0;f<42;f++){jump.updatePlayer(1/60,{jump:taps.includes(f)});jump.updateCamera(1/60);}
  r.render(jump);s.drawImage(canvas,column*1024,0);s.fillStyle='#f5dc97';s.font='bold 18px sans-serif';s.fillText(column?'WW — CLIMB':'W — SAME FRONT',column*1024+32,735);
 }
 await fs.writeFile('artifacts/front-jumps.png',sequence.toBuffer('image/png'));
 const sheet=createCanvas(1260,720),c=sheet.getContext('2d'),poses=['STANDING','ADVANCING','ATTACK','IMPACT','FALL','LANDED'];
 c.fillStyle='#243129';c.fillRect(0,0,sheet.width,sheet.height);
 for(let row=0;row<3;row++)for(let column=0;column<6;column++){
  const battle=new Game().start(2);battle.entities=[];battle.banner=null;battle.time=3;
  const e=battle.spawnEnemyVariant(12+row,0,105+column*210);e.y=row*230+210;e.h=140;e.w=72;e.facing=1;e.aim=0;e.frame=column===1?2:column;e.vx=column===1?60:0;
  if(column===2){e.crouch=row!==1;e.flash=.055;e.recoil=.6;e.shotAge=.04;if(row===1)e.boostTime=.65;if(row===2)e.planting={x:e.x+40,timer:.35};}
  if(column>=3){e.y=800;battle.damage(e,e.hp,1,'player',{kind:column===3?'rifle':'rocket',vx:500});const age=[.07,.36,1.5][column-3];for(let i=0;i<age*120;i++){battle.time+=1/120;battle.updateDeaths(1/120);}c.save();c.translate(e.x-e.death.x,row*230+210-800);}
  drawInfantry(c,e,WEAPON_MAP[e.weapon],e.rigRow,battle.time,column>=3?battle.time-e.deadAt:null);if(column>=3)c.restore();
  c.fillStyle='#e7d49c';c.font='12px sans-serif';c.fillText(`${e.name.toUpperCase()} · ${poses[column]}`,column*210+10,row*230+24);
 }
 await fs.writeFile('artifacts/new-enemy-poses.png',sheet.toBuffer('image/png'));
 const battle=new Game().start(2);battle.entities=[];battle.banner=null;battle.player.x=2500;battle.player.y=800;battle.player.invulnerable=0;battle.camera={x:2150,y:350};
 const marksman=battle.spawnEnemyVariant(12,0,2920);marksman.cooldown=0;battle.updateEntity(marksman,[battle.player],1/60);marksman.attack.timer=.3;
 const raider=battle.spawnEnemyVariant(13,0,2810);raider.boostTime=.65;raider.passDir=-1;raider.vx=-100;raider.frame=1;raider.aim=Math.PI+.3;battle.fireEntity(raider,battle.player,Math.PI+.3,3);
 const sapper=battle.spawnEnemyVariant(14,0,3080);sapper.planting={x:3040,timer:.3};sapper.crouch=true;sapper.aim=Math.PI-.6;
 const mine=battle.spawnMine(sapper,2690);mine.age=2;mine.fuse=.3;battle.time=4;r.render(battle);await fs.writeFile('artifacts/new-enemy-attacks.png',canvas.toBuffer('image/png'));
}
const gallery=new Game().start(2);gallery.banner=null;gallery.camera={x:650,y:260};gallery.time=4;
gallery.entities=[];gallery.player.x=740;gallery.player.y=800;
for(let i=0;i<8;i++){const e=gallery.spawnEnemyVariant(i,0,860+i*98);e.vx=-60;e.frame=i;}
const gr=new Renderer(ctx);gr.render(gallery);await fs.writeFile('artifacts/enemy-formation.png',canvas.toBuffer('image/png'));
for(const i of [4,6]){const g=new Game().start(i===4?3:4);g.banner=null;g.camera={x:2176,y:310};g.player.x=2390;g.player.y=g.ground(g.player.x);g.player.invulnerable=0;const b=g.spawnBoss(i);b.x=2880;b.y=g.ground(b.x)-105;g.banner=null;g.collectWeapon('dragon');g.player.aim=-.1;g.firePlayer();for(let j=0;j<30;j++)g.updateBullets(1/60);new Renderer(ctx).render(g);await fs.writeFile(`artifacts/boss-${i}.png`,canvas.toBuffer('image/png'));}
for(const mission of [0,2]){
 const g=new Game().start(mission);g.player.x=1300;g.player.y=g.ground(1300);g.camera={x:900,y:g.player.y-450};g.banner=null;g.player.invulnerable=0;
 for(let frame=0;frame<(mission===0?24:30);frame++){g.updatePlayer(1/60,{jump:frame===0});g.updateCamera(1/60);}
 new Renderer(ctx).render(g);await fs.writeFile(`artifacts/jump-${mission+1}.png`,canvas.toBuffer('image/png'));
}

// Contact sheet of the actual death renderer, at the same scale and floor baseline.
{
 const sheet=createCanvas(1380,1120),c=sheet.getContext('2d'),times=[.04,.2,.4,.57,.82,1.4];
 c.fillStyle='#223028';c.fillRect(0,0,sheet.width,sheet.height);
 const labels=['JACK','MARY','ALLIED INFANTRY','ENEMY INFANTRY','SHIELD TROOPER','GRENADIER','MEDIC','FLAME TROOPER'];
 for(let row=0;row<8;row++)for(let column=0;column<times.length;column++){
  const g=new Game().start(2);g.entities=[];g.character=Math.min(row,1);const e=row<2?g.player:g.spawnEnemyVariant(row>=4?row+4:1,0,0);
  e.x=0;e.y=800;e.h=88;e.invulnerable=0;e.facing=1;g.damage(e,e.hp,e.team>0?-1:1,'player',{kind:'rifle',vx:600});
  for(let i=0;i<Math.ceil(times[column]*120);i++){g.time+=1/120;g.updateDeaths(1/120);}
  const x=column*230+110,y=row*136+127,dx=e.death.x;c.save();c.translate(x-dx,y-800);
  drawInfantry(c,e,WEAPON_MAP.sg200,row,g.time,g.time-e.deadAt);c.restore();
  c.fillStyle='#e5d69f';c.font='12px sans-serif';c.fillText(`${column===0?labels[row]+' · ':''}${times[column]}s`,column*230+10,row*136+16);
  c.strokeStyle='#60705b';c.beginPath();c.moveTo(column*230+8,y+1);c.lineTo(column*230+221,y+1);c.stroke();
 }
 await fs.writeFile('artifacts/death-poses.png',sheet.toBuffer('image/png'));
 const g=new Game().start(0);g.banner=null;g.player.x=WORLD_WIDTH-2000;g.player.y=g.ground(g.player.x);g.player.invulnerable=0;g.camera={x:g.player.x-400,y:g.player.y-450};g.damage(g.player,g.player.hp,-1,'unit',{kind:'rocket',vx:-500});
 for(let i=0;i<60;i++){g.time+=1/60;g.updateDeaths(1/60);g.updateEffects(1/60);}new Renderer(ctx).render(g);await fs.writeFile('artifacts/player-death.png',canvas.toBuffer('image/png'));
 const overview=createCanvas(1300,390),o=overview.getContext('2d');o.fillStyle='#223028';o.fillRect(0,0,1300,390);o.save();o.translate(0,-20);o.scale(1300/WORLD_WIDTH,.43);const r=new Renderer(o),layout=new Game().start(2);layout.banner=null;
 for(let lane=0;lane<3;lane++){o.strokeStyle='#9dad84';o.lineWidth=4;o.beginPath();o.moveTo(0,layout.ground(0,lane));o.lineTo(WORLD_WIDTH,layout.ground(0,lane));o.stroke();}
 for(const e of layout.entities.filter(e=>['base','turret'].includes(e.type)))r.entity(layout,e);o.restore();await fs.writeFile('artifacts/tower-spacing.png',overview.toBuffer('image/png'));
}
ctx.fillStyle='#15221c';ctx.fillRect(0,0,1024,768);const effects=new Renderer(ctx);
effects.text('PROJECTILE EFFECTS — ACTUAL GAME RENDERER',40,48,26,'#efdda6');
const kinds=['pistol','rifle','shotgun','heavy-bullet','rocket','grenade','electric','shell','cannon','plasma','orb','flame'];
for(let i=0;i<kinds.length;i++){
 const x=60+(i%3)*325,y=145+Math.floor(i/3)*160;effects.text(kinds[i].toUpperCase(),x,y-35,17,'#bed0b0');
 for(const [team,dy]of [[1,0],[-1,47]]){effects.bullet({x:x+215,y:y+dy,vx:600,vy:0,age:.18,team,kind:kinds[i],trail:Array.from({length:9},(_,j)=>({x:x+135+j*10,y:y+dy}))});}
}
await fs.writeFile('artifacts/projectile-effects.png',canvas.toBuffer('image/png'));
// Combat revision: actual actor poses, selectable HUD, loot and death frames.
{
 const g=new Game().start(2);g.banner=null;g.time=12;g.player.invulnerable=0;g.player.x=1090;g.player.y=g.ground(1090);g.camera={x:730,y:350};g.entities=[];g.player.hp=120;
 g.collectWeapon('nayberg');g.collectWeapon('moonshadow');g.collectWeapon('dragon');g.selectWeapon(2);g.player.aim=-.2;g.firePlayer();
 for(let i=0;i<4;i++){const e=g.spawnEnemyVariant(8+i,0,1290+i*135);e.aim=Math.PI;e.guard=i===0;e.cooldown=0;if(i===1)g.updateEntity(e,[g.player],1/60);if(i===2){e.healing={targetId:g.entities[0].id,timer:.5};}if(i===3){g.damage(e,e.hp,1);}}
 g.pickups=[{x:1170,y:781,type:'health',variant:0,lane:0,life:50},{x:1210,y:781,type:'health',variant:1,lane:0,life:50},{x:1450,y:781,type:'ammo',variant:4,lane:0,life:50},{x:1510,y:777,type:'weapon',weapon:'alx',lane:0,life:50}];
 g.time+=.35;g.updateEffects(.35);g.texts=[];const r=new Renderer(ctx);r.weaponMenu=true;r.pointer={x:470,y:65};r.render(g);await fs.writeFile('artifacts/combat-revision.png',canvas.toBuffer('image/png'));
 ctx.fillStyle='#1e2c25';ctx.fillRect(0,0,1024,768);r.text('ACTUAL CHARACTER RIG · AIM AND RECOIL',30,35,25,'#f2dd9f');
 for(let i=0;i<8;i++){const a={...g.player,x:135+(i%4)*252,y:365+Math.floor(i/4)*350,h:190,w:90,facing:i%2?-1:1,aim:[0,Math.PI+.4,-.9,Math.PI-.8][i%4],recoil:i<4?0:1,flash:i<4?0:.08,crouch:i===7};
  const {drawInfantry}=await import('../dist/actor-renderer.js');drawInfantry(ctx,a,(await import('../dist/data.js')).WEAPON_MAP[['sg200','barreti','nayberg','dragon'][i%4]],i<4?0:1,0);}
 await fs.writeFile('artifacts/character-rig.png',canvas.toBuffer('image/png'));
}
// Aim joints, impacts, and weapon effects are inspected offline with the production renderer.
{
 const sheet=createCanvas(1260,1330),c=sheet.getContext('2d'),r=new Renderer(c),g=new Game().start(4);
 c.fillStyle='#223028';c.fillRect(0,0,sheet.width,sheet.height);
 for(let row=0;row<7;row++)for(let col=0;col<6;col++){
  const e={...g.entities.find(e=>e.type===(row<4?'turret':'base')),id:70+row,type:row<4?'turret':'base',tier:row,fortSprite:row,x:col*210+105,y:row*185+174,w:row<4?118:180,h:145,team:col<3?1:-1,facing:col<3?1:-1,aim:col<3?[-.65,0,.35][col]:Math.PI-[-.65,0,.35][col-3],hp:100,maxHp:100,attack:null,flash:.035,recoil:.3};
  r.entity(g,e);c.fillStyle='#ead9a5';c.font='12px sans-serif';c.fillText(`${['CANNON','SUPPRESSOR','MORTAR','SIEGE','ALLIED HQ','ENEMY HQ','FINAL HQ'][row]} · ${Math.round(e.aim*180/Math.PI)}°`,col*210+10,row*185+19);
 }
 await fs.writeFile('artifacts/tower-aim.png',sheet.toBuffer('image/png'));
 const fx=createCanvas(1240,980),f=fx.getContext('2d'),rr=new Renderer(f);
 f.fillStyle='#1d2b24';f.fillRect(0,0,1240,980);
 const guns=['barreti','sg200','poncho','nayberg','alx','moonshadow','dragon','marrugo','dominator','precision','driller','terminator'];
 for(let i=0;i<guns.length;i++){
  const g=new Game(91).start(2);g.entities=[];g.player.x=65;g.player.y=120;g.player.invulnerable=0;g.player.aim=0;g.collectWeapon(guns[i]);g.firePlayer();
  const y=Math.floor(i/2)*160,x=i%2*620;f.save();f.translate(x,y);g.player.shotAge=.035;drawInfantry(f,g.player,g.weapon,0,.1);for(let j=0;j<14;j++)g.updateBullets(1/60);
  for(const b of g.bullets)rr.bullet(b);const {drawDischarge}=await import('../dist/weapon-effects.js');for(const b of g.discharges)drawDischarge(f,b);
  f.fillStyle='#ead9a5';f.font='14px sans-serif';f.fillText(g.weapon.name,12,21);f.restore();
 }
 await fs.writeFile('artifacts/weapon-firing.png',fx.toBuffer('image/png'));
 const hit=createCanvas(1000,240),hc=hit.getContext('2d'),hr=new Renderer(hc);hc.fillStyle='#25332a';hc.fillRect(0,0,1000,240);
 for(let i=0;i<5;i++){const g=new Game().start(2);g.player.x=100+i*200;g.player.y=800;g.player.invulnerable=0;g.player.aim=0;if(i){g.hit(g.player,80,{team:-1,kind:'rifle',shooter:'unit',vx:-500});for(let j=0;j<Math.round([0,0,.06,.13,.25][i]*120);j++)g.updatePlayer(1/120,{});}hc.save();hc.translate(0,-600);hr.player(g);hc.restore();hc.fillStyle='#ead9a5';hc.font='14px sans-serif';hc.fillText(['BEFORE','IMPACT','0.06 s','0.13 s','RECOVERED'][i],i*200+48,30);}
 await fs.writeFile('artifacts/player-hit.png',hit.toBuffer('image/png'));
}
